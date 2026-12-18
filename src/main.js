import { gild } from './lettering.js'
import { actions, defaultKeys, moves, rebind, restoreKeys, shortcuts } from './controls.js'
import { stageCombat } from './combatTiming.js'
import { roll } from './scroll.js'
import './style.css'
import { ironwork } from './ironwork.js'
import { Game, items, floors } from './game.js'
import { View, stepMs } from './view.js'
import { TitleScene } from './title.js'
import {
  bindHint,
  confirmTrade,
  cycleClass,
  updateMode,
  hud,
  itemMenu,
  notify,
  panel,
  show,
  teachDodge,
  updateAim,
  updateBelt,
} from './ui.js'
import { enable as enableAudio, sound, music, volumes, setVolumes, previewVolume } from './audio.js'
import { hearing, idleCue, playMovement, positions, soundscape } from './soundscape.js'
import { rank } from './scores.js'
import { ropeAt } from './shaft.js'
// Vite emits separate files on the web and embeds these URLs in the offline edition.
const recordings = import.meta.glob('./samples/*.mp3', { eager: true, query: '?url', import: 'default' })
const enable = (silent) => enableAudio(silent, recordings)
ironwork()
const canvas = document.querySelector('#world')
const view = new View(canvas)
const ambience = soundscape()
const saveKey = 'hollow-crown.run.1'
const scoreKey = 'hollow-crown.scores.1'
const backdrop = new TitleScene()
let titleButton
function frameTitle() {
  if (titleButton) backdrop.frame(titleButton.getBoundingClientRect(), innerWidth, innerHeight)
}
const titleFrame = new ResizeObserver(frameTitle)
document.addEventListener('visibilitychange', () => backdrop.pause())
function rotateTitle() {
  // Copy the outgoing WebGL frame before the browser clears its drawing buffer.
  // Only the new dungeon needs to be rendered during the crossfade.
  const previous = document.createElement('canvas')
  previous.className = 'title-fade'
  previous.width = canvas.width
  previous.height = canvas.height
  previous.getContext('2d').drawImage(canvas, 0, 0)
  backdrop.next()
  view.sync(backdrop.game)
  titleButton.setAttribute('aria-label', backdrop.label)
  frameTitle()
  canvas.after(previous)
  const fade = previous.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 1200,
    easing: 'ease-in-out',
    fill: 'forwards',
  })
  fade.onfinish = () => previous.remove()
}
let onTitle = true,
  canResume = false,
  scores = []
const volumeKey = 'hollow-crown.volumes.1'
try {
  setVolumes(JSON.parse(localStorage.getItem(volumeKey)))
} catch {}
const mouseKey = 'hollow-crown.mouse.1'
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const controls = {
  left: 0,
  right: 1,
  speed: 100,
  thirdPerson: false,
  zoom: 1,
  hotkeys: defaultKeys,
  headBob: !reducedMotion.matches,
}
let mouseMode = 'free'
let unlockTime = -Infinity,
  retryLock,
  retryOnFailure = false,
  capturedBefore = false
let resumeLook = false
let pausePending = false
let pendingGame
let campaign
let game = new Game(),
  muted = false,
  screen = '',
  selected = 0,
  first = true,
  ready = 0,
  dirty = true,
  storageWarned = false,
  volumeWarned = false
try {
  const data = JSON.parse(localStorage.getItem(saveKey))
  if (data?.levels?.[data.depth] && !data.end) {
    game.restore(data)
    canResume = true
  }
  const history = JSON.parse(localStorage.getItem(scoreKey))
  if (Array.isArray(history)) scores = history.slice(0, 10)
  muted = localStorage.getItem('hollow-crown.mute') === '1'
  const prefs = JSON.parse(localStorage.getItem(mouseKey))
  for (const key of ['left', 'right']) {
    if (Number.isInteger(prefs?.[key]) && defaultKeys[prefs[key]]) controls[key] = prefs[key]
  }
  controls.hotkeys = restoreKeys(prefs?.hotkeys)
  if (typeof prefs?.headBob === 'boolean') controls.headBob = prefs.headBob
  controls.thirdPerson = prefs?.thirdPerson === true
  if ([1, 2, 3].includes(prefs?.zoom)) controls.zoom = prefs.zoom
  if (Number.isInteger(prefs?.speed) && prefs.speed >= 25 && prefs.speed <= 250) controls.speed = prefs.speed
} catch {
  notify('Local save unavailable')
}
const keys = new Set()
let stepAfter = 0
let buffered,
  mouseReady = 0
function save() {
  if (onTitle || game.s.bossPractice) return
  game.s.yaw = view.yaw
  try {
    localStorage.setItem(saveKey, JSON.stringify(game.s))
  } catch {
    if (!storageWarned) notify('Run could not be saved')
    storageWarned = true
  }
}
function refresh(events = []) {
  view.sync(game, events)
  hud(game, controls.hotkeys)
  dirty = true
}
function menu(t = '', i = 0) {
  if (view.busy) return
  if (titleButton) {
    titleFrame.disconnect()
    titleButton.onpointermove = titleButton.onpointerleave = null
    titleButton = null
    document.querySelector('.title-fade')?.remove()
    backdrop.pause()
    backdrop.pointer = 0
  }
  panel.querySelector('.item-menu')?.remove()
  if (!t && screen === 'sound' && !onTitle) t = 'menu'
  if (t !== 'prologue') pendingGame = null
  if (t === 'welcome') {
    if (!onTitle) {
      save()
      backdrop.next()
    }
    if (campaign) {
      game = campaign
      campaign = null
    }
    onTitle = true
    document.body.classList.add('at-title')
    document.querySelector('#notices').replaceChildren()
    view.sync(backdrop.game)
  }
  if (onTitle && !['new', 'controls', 'sound', 'scores', 'changelog', 'prologue'].includes(t)) t = 'welcome'
  else if (!onTitle && game.s.end && !['new', 'scores', 'prologue'].includes(t)) t = 'end'
  const paperWasOpen = !!screen && !['welcome', 'new'].includes(screen)
  if (!screen && t) {
    resumeLook = mouseMode !== 'free'
    releaseMouse()
  }
  if (screen && !t) mouseReady = performance.now() + 180
  drag = null
  screen = t
  selected = i
  keys.clear()
  buffered = null
  if (!t) {
    const visible = panel.open
    panel.close()
    if (visible) updateBelt(game, controls.hotkeys)
    if (visible && paperWasOpen) roll(panel, false)
    dirty = true
    if (resumeLook) captureMouse(true)
    resumeLook = false
    return
  }
  const display = () => {
    show(pendingGame ?? game, t, view.yaw, selected, muted, controls, {
      onTitle,
      canResume,
      scores,
      backdrop,
    })
    if (t === 'welcome') {
      titleButton = panel.querySelector('.encounter')
      titleFrame.observe(titleButton)
      titleButton.onpointermove = (ev) => {
        const { left, width } = ev.currentTarget.getBoundingClientRect()
        backdrop.pointer = ((ev.clientX - left) / width) * 2 - 1
      }
      titleButton.onpointerleave = () => (backdrop.pointer = 0)
    }
  }
  if (t === 'welcome' && paperWasOpen) return roll(panel, false, display)
  panel.inert = false
  display()
  if (!['welcome', 'new'].includes(t) && !paperWasOpen) roll(panel, true)
}
function pause() {
  // Finish an in-progress turn (such as opening a chest) before showing the menu.
  if (view.busy) {
    pausePending = true
    return
  }
  menu('menu')
}
function startPlaying() {
  onTitle = false
  backdrop.elapsed = 0
  if (!game.s.bossPractice) canResume = true
  document.body.classList.remove('at-title')
  document.querySelector('#notices').replaceChildren()
  view.pitch = -0.025
  first = true
  ready = 0
  refresh()
  menu()
  save()
  nextCall = performance.now() + 1800
  lastCaller = null
  sound({ type: 'start' })
  if (matchMedia('(pointer:fine)').matches) captureMouse()
}
function updateMixer(values) {
  setVolumes(values)
  const levels = volumes()
  try {
    localStorage.setItem(volumeKey, JSON.stringify(levels))
    localStorage.setItem('hollow-crown.mute', muted ? '1' : '0')
  } catch {
    if (!volumeWarned) notify('Volume settings apply to this session only')
    volumeWarned = true
  }
  for (const slider of panel.querySelectorAll('[data-volume]')) {
    const n = levels[slider.dataset.volume]
    slider.value = n
    slider.style.setProperty('--fill', n + '%')
    slider.setAttribute('aria-valuetext', n + '%')
    slider.nextElementSibling.value = n + '%'
    const preview = slider.parentElement.querySelector('.audition')
    if (preview) preview.disabled = muted || !levels.master || !n
  }
  const mute = panel.querySelector('[data-do=audio]')
  mute.textContent = muted ? 'Unmute' : 'Mute all'
  mute.setAttribute('aria-pressed', muted)
}
panel.addEventListener('input', (ev) => {
  const volume = ev.target.dataset.volume
  if (volume) return updateMixer({ ...volumes(), [volume]: ev.target.valueAsNumber })
  if (ev.target.name === 'difficulty') return updateMode()
  if (ev.target.id === 'magic-choice') return bindSlot(1, ev.target.value)
  if (ev.target.dataset.hotkey !== undefined)
    return setHotkeys(rebind(controls.hotkeys, Number(ev.target.dataset.hotkey), ev.target.value))
  const key = ev.target.dataset.mouse
  if (!key) return
  if (key === 'headBob') view.headBob = controls.headBob = ev.target.checked
  else controls[key] = Number(ev.target.value)
  if (key === 'speed') panel.querySelector('output').value = controls.speed + '%'
  saveControls()
})
function setHotkeys(hotkeys) {
  controls.hotkeys = hotkeys
  saveControls()
  const page = panel.querySelector('.page-content') || panel.querySelector('.paper')
  const scroll = page.scrollTop
  const focus = document.activeElement.dataset.hotkey
  menu('controls')
  const next = panel.querySelector('.page-content') || panel.querySelector('.paper')
  next.scrollTop = scroll
  const target = focus === undefined ? '[data-do=reset-keys]' : '[data-hotkey="' + focus + '"]'
  panel.querySelector(target).focus({ preventScroll: true })
  if (!onTitle) {
    hud(game, hotkeys)
    dirty = true
  }
}
function saveControls() {
  try {
    localStorage.setItem(mouseKey, JSON.stringify(controls))
  } catch {
    notify('Control settings apply to this session only')
  }
}
view.zoomStep = controls.thirdPerson ? controls.zoom : 0
view.headBob = controls.headBob
function setView(step) {
  if (step === view.zoomStep) return
  if (!step) view.orbit.reset()
  const thirdPerson = step > 0
  const changed = controls.thirdPerson !== thirdPerson
  view.zoomStep = step
  controls.thirdPerson = thirdPerson
  if (step) controls.zoom = step
  saveControls()
  if (screen) menu(screen, selected)
  else if (changed) notify(controls.thirdPerson ? 'Third person' : 'First person')
}
function toggleView() {
  setView(controls.thirdPerson ? 0 : controls.zoom)
}
function action(type, arg) {
  const dressing =
    screen === 'character' &&
    type === 'use' &&
    ['hand', 'body', 'neck', 'ring'].includes(items[arg?.kind]?.[1])
  if (view.busy || onTitle || (screen && !dressing && !(screen === 'shop' && type === 'trade'))) return
  if (performance.now() < ready && !screen) {
    if (type === 'jump' || type === 'dodge' || ready - performance.now() < 155) buffered = [type, arg]
    return
  }
  buffered = null
  // Delay the entire turn until the lid opens. An interrupted save still has a closed chest.
  if (type === 'interact' && !arg) {
    const o = game.nearby(view.yaw)
    if (o?.kind === 'chest') {
      keys.clear()
      const prompt = document.querySelector('#prompt')
      prompt.textContent = items[o.inside]?.[0] ?? 'Treasure'
      document.body.classList.add('opening-chest')
      view.openChest(o)
      sound({ type: 'open', kind: 'chest' })
      return
    }
  }
  const before = muted ? null : positions(game)
  const events = game.act(type, arg, view.yaw)
  stageCombat(events)
  // A held direction must never spend the response turn of a royal warning.
  if (events.some((e) => e.type === 'aim' && e.m.aim?.rite)) keys.clear()
  first = false
  dirty = true
  let delay = type === 'step' ? stepMs : 275
  if (type === 'jump') delay = 520
  if (events.some((e) => e.type === 'swing')) delay = 347
  if (events.some((e) => e.type === 'shot')) delay = 445
  if (events.some((e) => e.type === 'pickup')) delay = 480
  if (events.some((e) => e.action === 'drink')) delay = 1040
  if (events.some((e) => e.action === 'eat')) delay = 790
  if (events.some((e) => e.type === 'cast')) delay = 410
  if (type === 'dodge') delay = events.some((e) => e.dodge) ? 360 : 0
  const rush = events.find((e) => e.type === 'attack' && e.aim?.rite === 'charge')
  if (rush) delay = Math.max(delay, (rush.contact + 0.18) * 1000)
  if (!events.length && type === 'step') {
    ready = performance.now() + 70
    return
  }
  ready = performance.now() + delay
  const shop = events.find((e) => e.type === 'shop')
  if (shop) {
    menu('shop')
    return
  }
  const travel = events.find((e) => e.type === 'travel')
  if (travel) {
    keys.clear()
    view.climb(game, travel)
    if (travel.final) {
      releaseMouse()
      ending.classList.remove('salute')
      document.body.append(ending)
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) skipEnding()
    }
    if (!travel.final) {
      const marker = document.createElement('div')
      marker.className = 'arrival'
      marker.innerHTML =
        '<span>Depth ' +
        game.s.depth +
        ' / ' +
        game.s.crownDepth +
        (game.crowned ? ' · The ascent' : '') +
        '</span>' +
        gild(floors[game.biome - 1], 2)
      document.body.append(marker)
      marker.addEventListener('animationend', () => marker.remove(), { once: true })
    }
    document.body.classList.add('climbing')
    travel.rope = ropeAt(game.s.depth, !travel.ascending)
  }
  for (const e of events) {
    if (!muted) sound(e, e.m ? hearing(game, view, e.m) : undefined)
    if (e.m) nextCall = performance.now() + 4100
    if (e.type === 'text' && (!travel || e.msg !== floors[game.biome - 1])) notify(e.msg)
    if (e.type === 'hurt' && !reducedMotion.matches) {
      const poison = e.cause === 'Venom'
      const peak = poison ? 0.38 : Math.min(0.95, 0.48 + e.n / game.s.max)
      document
        .querySelector(poison ? '#venom' : '#blood')
        .animate([{ opacity: 0 }, { opacity: peak, offset: 0.09 }, { opacity: 0 }], {
          duration: poison ? 690 : 490,
          delay: (e.delay ?? 0) * 1000,
        })
    }
  }
  if (before && !travel && !game.s.end) playMovement(game, view, before, events)
  teachDodge(game, events)
  if (!travel) refresh(events)
  if (view.study) {
    keys.clear()
    document.body.classList.add('reading')
  }
  save()
  if (game.s.end) {
    if (game.s.bossPractice) return menu('end')
    canResume = false
    scores = rank(scores, game.s)
    try {
      localStorage.setItem(scoreKey, JSON.stringify(scores))
    } catch {
      notify('Score saved for this session only')
    }
    if (!travel?.final) menu('end')
  } else if (events.some((e) => e.type === 'crowned')) menu('crown')
  else if (events.some((e) => e.type === 'recruited')) menu('hound')
  else if (dressing) {
    if (events.some((e) => e.type === 'hurt')) return menu()
    menu('character', game.s.pack.indexOf(arg))
    const hint = panel.querySelector('#belt-hint')
    hint.textContent =
      events.find((e) => e.type === 'text')?.msg ||
      (arg.on ? 'Equipped ' : 'Removed ') + items[arg.kind][0] + ' · One turn'
    panel.querySelector('.page-content').scrollTop = 0
  }
}
// Numeric selections are backpack indices. Spells keep their own kind as the selection.
function selectedKind(index) {
  return game.spells.includes(index) ? index : game.s.pack[index]?.kind
}
function bindSlot(slot, kind, index = selected) {
  const item = game.s.pack[index]
  const hint = panel.querySelector('#belt-hint')
  if (slot === 0) {
    if (items[item?.kind]?.[1] !== 'hand') return (hint.textContent = 'The first slot is for weapons.')
    if (item.on) return (hint.textContent = 'Already equipped.')
    return action('use', item)
  }
  if (slot === null) delete game.s.shortcuts
  else if (!game.assign(slot, kind))
    return (hint.textContent = 'Choose a consumable or a spell for these slots.')
  save()
  hud(game, controls.hotkeys)
  dirty = true
  menu('character', index)
  panel.querySelector('#belt-hint').textContent =
    slot === null ? 'Default items restored.' : controls.hotkeys[slot].toUpperCase() + ' · ' + items[kind][0]
}
let dragging
panel.addEventListener('contextmenu', (ev) => {
  const cell = ev.target.closest('.grid button[data-do]')
  if (screen !== 'character' || !cell || !HTMLElement.prototype.showPopover) return
  ev.preventDefault()
  const index = Number(cell.dataset.do.slice(4))
  menu('character', index)
  itemMenu(game, index, controls.hotkeys, ev.clientX, ev.clientY)
})
function endDrag() {
  dragging = null
  panel.querySelectorAll('.drop-target').forEach((b) => b.classList.remove('drop-target'))
}
panel.addEventListener('dragstart', (e) => {
  const cell = e.target.closest('.grid button[draggable=true], .spellbook button[draggable=true]')
  if (!cell) return
  const index = cell.dataset.spell ?? Number(cell.dataset.do.slice(4))
  const kind = selectedKind(index)
  if (!kind) return
  dragging = { kind, index }
  e.dataTransfer.effectAllowed = 'copy'
  e.dataTransfer.setData('text/plain', items[kind][0])
  const weapon = items[dragging.kind][1] === 'hand'
  panel.querySelector('#belt-hint').textContent = weapon
    ? 'Drop on the first slot to equip · One turn'
    : 'Drop on any slot after the first · Free'
})
function dropSlot(e) {
  const slot = e.target.closest('.belt-editor .slot')
  if (!slot || !dragging || screen !== 'character') return
  const i = Number(slot.dataset.do.slice(4))
  if ((items[dragging.kind][1] === 'hand') !== (i === 0)) return
  e.preventDefault()
  return slot
}
panel.addEventListener('dragover', (e) => {
  const slot = dropSlot(e)
  if (!slot) return
  e.dataTransfer.dropEffect = 'copy'
  slot.classList.add('drop-target')
})
panel.addEventListener('dragleave', (e) => e.target.closest('.slot')?.classList.remove('drop-target'))
panel.addEventListener('dragend', () => {
  if (dragging) {
    const hint = panel.querySelector('#belt-hint')
    if (hint) hint.textContent = bindHint
  }
  endDrag()
})
panel.addEventListener('drop', (e) => {
  const slot = dropSlot(e)
  if (!slot) return
  const { kind, index } = dragging
  endDrag()
  if (kind === selectedKind(index)) bindSlot(Number(slot.dataset.do.slice(4)), kind, index)
})
function hot(i) {
  if (screen || view.trip) return
  if (i === 0) return action('swing')
  action('quick', i)
}
function look(x, z = 0) {
  if (view.busy) return
  view.yaw += x
  view.pitch = Math.max(-1.24, Math.min(1.12, view.pitch - z))
  dirty = true
}
function activate(cmd) {
  if (view.busy) return
  if (cmd === 'taunt' && screen === 'welcome') {
    const attack = backdrop.taunt(performance.now() / 1000)
    if (attack) {
      view.sync(backdrop.game, [attack])
      sound(attack)
    }
    return
  }
  if (cmd === 'view') return toggleView()
  if (cmd === 'reset-keys') return setHotkeys(defaultKeys)
  if (cmd === 'play') {
    if (canResume) return startPlaying()
    pendingGame = new Game()
    return menu('prologue')
  }
  if (cmd === 'descend' && screen === 'prologue' && pendingGame) {
    campaign = null
    game = pendingGame
    return startPlaying()
  }
  if (cmd.startsWith('pet-') && screen === 'character') {
    const order = cmd.slice(4)
    if (order === 'carry' || order === 'release') {
      ready = 0
      menu()
      action('hound', order)
    } else {
      game.act('hound', order)
      view.sync(game)
      save()
      menu('character', selected)
    }
    return
  }
  if (screen === 'character') {
    if (cmd === 'companion') {
      panel.querySelector('.item-menu')?.remove()
      panel.querySelector('.companion')?.scrollIntoView({ block: 'nearest' })
      return
    }
    if (cmd.startsWith('spell-')) return menu('character', cmd.slice(6))
    if (cmd === 'reset-belt') return bindSlot(null)
    if (cmd === 'ready-magic') return bindSlot(1, game.s.pack[selected].kind)
    if (cmd.startsWith('bind')) return bindSlot(Number(cmd.slice(4)), selectedKind(selected))
  }
  if (cmd.startsWith('item')) return menu('character', +cmd.slice(4))
  if (cmd.startsWith('quick')) return hot(+cmd.slice(5))
  if (screen === 'new' && (cmd === 'next' || cmd === 'previous')) return cycleClass(cmd === 'next' ? 1 : -1)
  if (cmd === 'retry-boss' && game.s.bossPractice) {
    const { seed, role, name, difficulty } = game.s
    document.querySelector('#notices').replaceChildren()
    game = Game.bossPractice(seed, role, name, difficulty)
    return startPlaying()
  }
  if (screen === 'new' && (cmd.startsWith('start-') || cmd === 'practice-boss')) {
    document.querySelector('#notices').replaceChildren()
    const name = panel.querySelector('#hero').value.trim().slice(0, 16) || 'Aldric'
    const seed = panel.querySelector('#seed').value.trim()
    const options = [
      (/^\d+$/.test(seed) ? Number(seed) : Date.now()) >>> 0,
      panel.dataset.role,
      name,
      panel.querySelector('[name=difficulty]:checked').value,
    ]
    if (cmd === 'practice-boss') {
      campaign ??= game
      game = Game.bossPractice(...options)
      return startPlaying()
    }
    pendingGame = new Game(...options)
    return menu('prologue')
  }
  if (screen === 'shop') {
    if (cmd === 'wares' || cmd === 'barter') return menu('shop', Number(cmd === 'barter'))
    if (cmd.startsWith('buy-') || cmd.startsWith('sell-')) {
      confirmTrade(game, cmd, (trade, sell) => {
        const prev = game.s.turn,
          scroll = panel.querySelector('.paper').scrollTop
        action('trade', trade)
        if (game.s.end) return
        const merchant = game.nearby(view.yaw)
        if (merchant?.kind !== 'merchant') return menu()
        menu('shop', Number(sell))
        panel.querySelector('.receipt').textContent =
          prev === game.s.turn
            ? sell
              ? 'Cannot sell that item.'
              : 'Not enough gold.'
            : game.s.log.find((line) => line.startsWith(sell ? 'Sold ' : 'Bought '))
        panel.querySelector('.paper').scrollTop = scroll
      })
      return
    }
  }
  if (screen === 'sound') {
    if (cmd.startsWith('preview-')) return previewVolume(cmd.slice(8), hearing(game, view))
    if (cmd === 'reset-audio') return updateMixer()
    if (cmd === 'audio') {
      muted = !muted
      enable(muted)
      return updateMixer(volumes())
    }
  }
  if (cmd === 'use' || cmd === 'drop') {
    const item = game.s.pack[selected]
    if (cmd === 'use' && ['hand', 'body', 'neck', 'ring'].includes(items[item.kind][1]))
      return action(cmd, item)
    ready = 0
    menu()
    action(cmd, item)
    return
  }
  if (cmd === 'left' || cmd === 'right') return look(((cmd === 'left' ? -1 : 1) * Math.PI) / 4)
  if (cmd === 'forward' || cmd === 'back') return action('step', view.yaw + (cmd === 'back' ? Math.PI : 0))
  if (cmd.startsWith('dodge-')) {
    const offset = { left: -Math.PI / 2, forward: 0, back: Math.PI, right: Math.PI / 2 }
    return action('dodge', view.yaw + offset[cmd.slice(6)])
  }
  if (cmd === 'interact' || cmd === 'swing' || cmd === 'jump') return action(cmd)
  menu(cmd === 'close' ? '' : cmd)
}
document.addEventListener('click', (ev) => {
  const btn = ev.target.closest('button')
  if (btn?.dataset.do && (screen ? panel.contains(btn) : !panel.contains(btn))) {
    ev.stopPropagation()
    enable(muted)
    activate(btn.dataset.do)
  }
})
panel.addEventListener('cancel', (ev) => {
  ev.preventDefault()
  menu()
})
// A browser Back gesture may dismiss a dialog even if cancel was prevented.
panel.addEventListener('close', () => {
  if (!panel.open && screen) menu()
})
function move(dodge = false) {
  const x = +keys.has('d') - keys.has('a'),
    z = +keys.has('w') - keys.has('s')
  if (!x && !z) return false
  stepAfter = 0
  if (dodge) for (const key of moves) keys.delete(key)
  action(dodge ? 'dodge' : 'step', view.yaw + Math.atan2(x, z))
  return true
}
addEventListener('keydown', (ev) => {
  if (panel.querySelector('.deal[open]')) return
  if (ev.key === 'Escape' && screen) {
    ev.preventDefault()
    if (!ev.repeat && screen !== 'welcome') menu()
    return
  }
  if (
    ev.altKey ||
    ev.ctrlKey ||
    ev.metaKey ||
    ev.target.id === 'hero' ||
    ev.target.id === 'seed' ||
    ev.target.name === 'difficulty'
  )
    return
  const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key
  if ((k === 'Tab' && !screen) || (k === ' ' && !screen) || (k.startsWith('Arrow') && !screen))
    ev.preventDefault()
  if (ev.repeat) return
  enable(muted)
  if (view.trip?.final && ['Escape', ' ', 'Enter'].includes(k)) return skipEnding()
  if (k === 'Escape') {
    if (mouseMode === 'locked') unlockTime = performance.now()
    ev.preventDefault()
    return pause()
  }
  if (view.busy) return
  if (screen === 'prologue' || (k === 'Tab' && screen)) return
  if (screen === 'new' && (k === 'ArrowLeft' || k === 'ArrowRight')) {
    ev.preventDefault()
    return cycleClass(k === 'ArrowLeft' ? -1 : 1)
  }
  if (shortcuts[k]) return menu(screen === shortcuts[k] ? '' : shortcuts[k])
  if (screen) return
  if (k === 'v') return toggleView()
  keys.add(k)
  // Allow a movement + Space chord before committing the first step.
  // A quick tap still moves immediately on key release.
  if (moves.includes(k)) {
    stepAfter = performance.now() + 105
    return
  }
  if (k === ' ' && move(true)) return
  const slot = k.length === 1 ? controls.hotkeys.indexOf(k) : -1
  if (slot >= 0) return hot(slot)
  if (actions[k]) action(...actions[k])
})
addEventListener('keyup', (ev) => {
  const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key
  if (stepAfter && moves.includes(k) && keys.has(k)) move()
  keys.delete(k)
})
addEventListener('blur', () => {
  keys.clear()
  buffered = null
  releaseMouse()
  save()
})
addEventListener('pagehide', save)
addEventListener('resize', () => {
  view.resize()
  dirty = true
})
canvas.addEventListener('contextmenu', (ev) => ev.preventDefault())
function releaseMouse() {
  clearTimeout(retryLock)
  view.orbit.reset()
  if (mouseMode === 'free') return
  mouseMode = 'free'
  first = true
  dirty = true
  keys.clear()
  buffered = null
  if (document.pointerLockElement === canvas) document.exitPointerLock()
}
function fallbackLook() {
  if (mouseMode !== 'pending' || screen) return
  // Native Escape temporarily rejects even a user-initiated Resume. Retry
  // that gesture once after the cooldown, never after blur or another menu.
  if (capturedBefore) {
    mouseMode = 'free'
    if (retryOnFailure) {
      const wait = Math.max(220, unlockTime + 1400 - performance.now())
      mouseMode = 'retry'
      retryLock = setTimeout(() => {
        mouseMode = 'free'
        if (document.hasFocus()) captureMouse()
      }, wait)
    } else {
      first = dirty = true
      notify('Click the dungeon to recapture the mouse')
    }
    return
  }
  mouseMode = 'fallback'
  notify('Mouse look limited to this window · Esc pauses')
}
function captureMouse(resuming = false) {
  if (screen || mouseMode !== 'free') return
  retryOnFailure = resuming
  mouseMode = 'pending'
  first = false
  dirty = true
  if (!canvas.requestPointerLock) return fallbackLook()
  try {
    canvas.requestPointerLock()?.catch(fallbackLook)
  } catch {
    fallbackLook()
  }
}
document.addEventListener('pointerlockerror', fallbackLook)
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === canvas) {
    if (screen || mouseMode === 'free') return document.exitPointerLock()
    mouseMode = 'locked'
    capturedBefore = true
    clearTimeout(retryLock)
  } else if (mouseMode === 'locked') {
    // Browsers can consume Escape without delivering a keydown. Intentional
    // releases (dialogs, blur, ending) already changed mouseMode to free.
    unlockTime = performance.now()
    if (!screen && document.hasFocus()) pause()
    else releaseMouse()
  }
})
// Accumulate small trackpad deltas. Keep each physical notch to a single stop.
let wheelDelta = 0,
  wheelTime = -Infinity
addEventListener(
  'wheel',
  (ev) => {
    if (screen || panel.open || onTitle || view.busy || ev.ctrlKey || ev.metaKey || !ev.deltaY) return
    ev.preventDefault()
    if (ev.timeStamp - wheelTime > 180 || wheelDelta * ev.deltaY < 0) wheelDelta = 0
    wheelTime = ev.timeStamp
    wheelDelta += ev.deltaY * (ev.deltaMode === 1 ? 40 : ev.deltaMode === 2 ? innerHeight : 1)
    if (Math.abs(wheelDelta) < 35) return
    setView(Math.max(0, Math.min(3, view.zoomStep + Math.sign(wheelDelta))))
    wheelDelta = 0
  },
  { passive: false }
)
let drag = null
canvas.addEventListener('pointerdown', (ev) => {
  if (screen || panel.open || view.busy || performance.now() < mouseReady) return
  enable(muted)
  if (ev.pointerType === 'touch') {
    drag = [ev.clientX, ev.clientY]
    return
  }
  if (ev.button !== 0 && ev.button !== 2) return
  if (mouseMode === 'free') {
    if (game.s.turn === 0) notify('WASD move  ·  Space jump  ·  E interact  ·  H controls')
    return captureMouse()
  }
  if (mouseMode === 'pending' || mouseMode === 'retry') return
  if (ev.button === 2 && controls.thirdPerson) return view.orbit.start(ev.timeStamp)
  hot(ev.button === 0 ? controls.left : controls.right)
})
addEventListener('mouseup', (ev) => {
  if (ev.button !== 2 || !view.orbit.press) return
  const tap = view.orbit.release(ev.timeStamp)
  if (tap && !screen && !panel.open && !view.busy) hot(controls.right)
})
// Some embedded browsers decline pointer lock. Still allow hands-free look
// inside the window, keeping the cursor visible so its edges are apparent.
addEventListener('mousemove', (ev) => {
  if (screen || (mouseMode !== 'locked' && mouseMode !== 'fallback')) return
  const scale = 0.0028 * (controls.speed / 100)
  if (view.orbit.press) return view.orbit.move(ev.movementX, ev.movementY, scale)
  look(ev.movementX * scale, ev.movementY * scale)
})
addEventListener('pointermove', (ev) => {
  if (!screen && ev.pointerType === 'touch' && drag) {
    look((ev.clientX - drag[0]) * 0.006, (ev.clientY - drag[1]) * 0.006)
    drag = [ev.clientX, ev.clientY]
  }
})
addEventListener('pointerup', () => (drag = null))
addEventListener('pointercancel', () => {
  drag = null
  view.orbit.reset()
})
let last = 0,
  nextCall = 0,
  lastCaller
function nearbyCall(time) {
  if (time < nextCall || muted || document.hidden) return
  const cue = idleCue(game, lastCaller)
  // In an empty hall, check again soon enough to catch the next approach.
  if (!cue) {
    nextCall = time + 480
    return
  }
  lastCaller = cue.m
  nextCall = time + 3900 + Math.random() * 3400
  sound(cue, hearing(game, view, cue.m, cue.blocked))
}
const ending = document.createElement('div')
ending.id = 'homecoming'
ending.innerHTML = '<div>' + gild('The bells ring again', 2) + '</div><button>Skip</button>'
function skipEnding() {
  if (view.trip?.final) view.trip.skip = true
}
ending.querySelector('button').onclick = skipEnding
function draw(time) {
  const dt = Math.min(0.1, (time - last) / 1000)
  last = time
  if (view.opening && time / 1000 - view.opening.t >= view.opening.duration) {
    document.body.classList.remove('opening-chest')
    view.opening = null
    action('interact', true)
  }
  if (pausePending && !view.busy) {
    pausePending = false
    if (!screen) pause()
  }
  if (!screen && !view.busy) {
    nearbyCall(time)
    const x = +keys.has('ArrowRight') - keys.has('ArrowLeft'),
      z = +keys.has('ArrowDown') - keys.has('ArrowUp')
    if (x || z) look(x * dt * 2.33, z * dt * 1.6)
    if (time >= ready) {
      if (buffered) action(...buffered)
      else if (time >= stepAfter) move()
    }
    if (dirty) {
      updateAim(game, view.yaw, first)
      dirty = false
    }
  }
  if (view.busy || screen) view.orbit.reset()
  else view.orbit.update(time, dt)
  ambience(game, view, time, !screen && !view.busy && !muted && !document.hidden)
  document.body.classList.toggle('orbiting', view.orbit.blend > 0)
  const score = onTitle ? 0 : view.town ? 13 : view.trip?.final ? null : game.biome
  const mood =
    onTitle || view.town || view.trip?.final
      ? undefined
      : game.boss
        ? game.boss.enraged
          ? 'rage'
          : 'king'
        : game.crowned
          ? 'escape'
          : undefined
  music(document.hidden ? null : score, !!screen && screen !== 'welcome', mood, game.s)
  const traveling = !!view.trip,
    reading = !!view.study
  if (onTitle) backdrop.update(time / 1000, dt, reducedMotion.matches)
  view.render(onTitle ? backdrop.game : game, time / 1000, dt, onTitle ? backdrop.camera : null)
  if (titleButton && !document.hidden && backdrop.due(time)) rotateTitle()
  if (reading && !view.study) document.body.classList.remove('reading')
  if (view.trip?.final && view.town) ending.classList.toggle('salute', time / 1000 - view.town.start > 5.4)
  if (traveling && !view.trip) {
    ending.remove()
    document.body.classList.remove('climbing')
    hud(game, controls.hotkeys)
    dirty = true
    if (game.s.end) menu('end')
  }
  requestAnimationFrame(draw)
}
menu('welcome')
requestAnimationFrame(draw)
