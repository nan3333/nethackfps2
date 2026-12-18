import { version } from '../package.json'
import changelog from '../CHANGELOG.md?raw'
import { availableKeys, defaultKeys } from './controls.js'
import { rites } from './throne.js'
import { volumeLabels, volumes } from './audio.js'
import { prologue } from './prologue.js'
import { codices } from './loot.js'
import { gild, ink, titleMark } from './lettering.js'
import { inspectGear, prepareStudio, previewHero } from './portraits.js'
import { img } from './icons.js'
import { themes } from './themes.js'
import { result } from './scores.js'
import {
  items,
  volleys,
  foes,
  roles,
  floors,
  key,
  price,
  salePrice,
  difficulties,
  sightRange,
  dodgeCooldown,
} from './game.js'
const $ = (s) => document.querySelector(s)
const pad = (n) => String(n).padStart(2, '0')
const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const slotName = (kind) => (kind === null ? 'Empty' : items[kind]?.[0] || 'Fists')
const button = (action, label, cls = '') =>
  '<button class="' + cls + '" data-do="' + action + '">' + label + '</button>'
const nameOf = (o, s) =>
  o.kind === 'vial' && s.identified
    ? s.identified + ' vial'
    : items[o.kind]?.[0] + (o.bonus ? ' +' + o.bonus : '')
function gearChange(o, game) {
  const [, slot, power] = items[o.kind]
  if (o.on || !['hand', 'body', 'ring', 'neck'].includes(slot) || !game.equipped(slot)) return 0
  return power + (o.bonus || 0) - game.stat(slot)
}
const signedChange = (delta) => '(' + (delta > 0 ? '+' : '') + delta + ')'
function pickupLabel(o, game) {
  const change = gearChange(o, game)
  const label = 'Take ' + nameOf(o, game.s)
  if (!change) return label
  const slot = items[o.kind][1]
  const stat = slot === 'ring' ? ' melee' : slot === 'neck' ? ' mana / 4 turns' : ''
  return (
    label +
    ' <strong class="' +
    (change > 0 ? 'upgrade' : 'downgrade') +
    '">' +
    signedChange(change) +
    stat +
    '</strong>'
  )
}
const descriptions = {
  door: 'Open door',
  chest: 'Open chest',
  up: 'Climb up',
  down: 'Climb down',
  altar: 'Receive blessing',
  hound: 'Feed hound',
  gold: 'Collect gold',
  merchant: 'Trade',
}
export function notify(msg) {
  const p = document.createElement('div')
  p.textContent = msg
  const el = $('#notices')
  if (el.children.length >= 3) el.querySelector('div:not(.dodge-tip)').remove()
  el.append(p)
  p.addEventListener('animationend', () => p.remove(), { once: true })
  return p
}
const touchInput = matchMedia('(pointer:coarse)')
export function teachDodge(game, events) {
  const s = game.s
  if (s.dodgeReady || s.end || game.f.mobs.some((m) => m.aim)) {
    $('#notices .dodge-tip')?.remove()
    return
  }
  if (s.dodgeTipShown || !events.some((e) => e.type === 'step')) return
  s.dodgeTipShown = true
  const tip = touchInput.matches ? 'Tap ⇠, ⇡, ⇣ or ⇢ to dodge' : 'Hold W, A, S or D and tap Space to dodge'
  notify(tip).classList.add('dodge-tip')
}
function attackWarning(game, threat, rite) {
  if (!threat) return ''
  if (rite === rites.tide && touchInput.matches) return rite.name + ' · Tap Jump'
  const attack = rite ? rite.name : volleys[threat.kind][0] + ' incoming'
  if (!rite && !game.dodgeWait)
    return attack + (touchInput.matches ? ' · Roll through with ⇡' : ' · Roll through with W + Space')
  const counter = rite ? rite.counter : 'Move to dodge'
  const canEvade = rite === rites.fall || rite === rites.charge
  if (canEvade && !game.s.dodgeReady) {
    if (touchInput.matches) return attack + ' · Dodge ⇠ ⇡ ⇣ ⇢'
    const move = rite === rites.charge ? 'Dodge off the line' : 'Dodge off your tile'
    return attack + ' · ' + move + ' · WASD + Space'
  }
  return attack + ' · ' + counter
}
function meter(value, max, icon) {
  const name = { heart: 'Health', gem: 'Mana', food: 'Hunger' }[icon]
  const low = (icon === 'food' && value <= 40) || (icon === 'heart' && value <= max * 0.3)
  const amount = Math.min(max, Math.max(0, value))
  return `<div class="meter ${icon}${low ? ' low' : ''}" role="meter" aria-label="${name}" title="${name}"
    aria-valuenow="${amount}" aria-valuemin="0" aria-valuemax="${max}">
    <div style="width:${(100 * amount) / max}%"></div>
    <span>${amount} <small>/</small> ${max}</span>${img(icon)}
  </div>`
}
export const bindHint = 'Drag an item or spell here, or select it and tap a slot.'
function spellbook(game, belt, selected, labels) {
  const entries = game.spells
    .map((kind) => {
      const [name, , , , description] = items[kind]
      const cost = game.spellCost(kind)
      const bound = belt.flatMap((k, i) => (k === kind ? [labels[i]] : []))
      return `<button type="button" draggable="true" data-do="spell-${kind}" data-spell="${kind}" aria-pressed="${kind === selected}" title="${description}">
   ${img(kind)}<span>${name}<small>${cost} MP${bound.length ? ' · ' + (bound.length > 1 ? 'Keys ' : 'Key ') + bound.join(' / ') : ''}</small></span>
   </button>`
    })
    .join('')
  return `<div class="spellbook" role="group" aria-label="Spellbook">
 <label>${ink('Spellbook')} <span>${game.s.mp} / ${game.s.mana} MP</span></label>
 <div>${entries}${game.spells.length === 1 ? '<small class="study">Read codices found in the dungeon or at traders.</small>' : ''}</div></div>`
}
function beltSlots(game) {
  return game.belt.map((k, i) => {
    const o = game.s.pack.find((o) => o.kind === k)
    const qty = !k || i === 0 ? null : items[k][1] === 'cast' ? game.spellCost(k) : o ? '×' + (o.n || 1) : 0
    const icon = k ? img(k) : '<span class="vacant" aria-hidden="true"></span>'
    return {
      title: slotName(k),
      compact: !k || qty === 0,
      cls: !i ? 'slot active' : qty === 0 ? 'slot empty' : 'slot',
      content: icon + (qty !== null ? '<em>' + qty + '</em>' : ''),
    }
  })
}
function beltEditor(game, labels) {
  return beltSlots(game)
    .map(({ content, cls }, i) => button('bind' + i, '<b>' + labels[i] + '</b>' + content, cls))
    .join('')
}
// Keep the buttons mounted so size transitions survive subsequent turns.
export function updateBelt(game, hotkeys) {
  const belt = $('#hud .belt')
  const labels = hotkeys.toUpperCase()
  beltSlots(game).forEach(({ title, compact, cls, content }, i) => {
    const slot = belt.children[i] ?? belt.appendChild(document.createElement('button'))
    const key = slot.firstElementChild ?? slot.appendChild(document.createElement('b'))
    key.textContent = labels[i]
    slot.dataset.do = 'quick' + i
    slot.className = compact ? cls + ' compact' : cls
    while (key.nextSibling) key.nextSibling.remove()
    if (!compact) slot.insertAdjacentHTML('beforeend', content)
    slot.title = title
    slot.setAttribute('aria-label', labels[i] + ' · ' + title)
  })
}
const classIcon = { Warden: 'helm', Hexblade: 'cowl', Reaver: 'horns', Ranger: 'hood' }
const effectNames = { aegis: 'Aegis', ward: 'Ward', haste: 'Haste', guard: 'Guard', poison: 'Venom' }
function effectMeters(game) {
  const { effects, barrier } = game.s
  return Object.entries(effectNames)
    .map(([kind, name]) => {
      const turns = effects[kind]
      if (!turns || (kind === 'poison' && game.wearing('salt'))) return ''
      const shield = kind === 'aegis'
      const label =
        (shield ? 'Glass aegis · ' + barrier + ' damage left to absorb' : name) +
        ' · ' +
        turns +
        (turns === 1 ? ' turn' : ' turns') +
        ' remaining'
      return `<span class="effect-meter ${kind}" role="img" aria-label="${label}" title="${label}">${img(kind)}<span>${name}</span>${shield ? '<b>' + barrier + '</b>' : ''}<small>${turns}t</small></span>`
    })
    .join('')
}
export function hud(game, hotkeys) {
  const s = game.s
  const theme = themes[game.biome - 1]
  $('#hud').style.setProperty('--firelight', '#' + theme.fire.toString(16).padStart(6, '0'))
  if (!panel.open) updateBelt(game, hotkeys)
  const boss = game.boss
  const low = s.hp > 0 && s.hp <= s.max * 0.3
  const poison = s.effects.poison && !game.wearing('salt')
  const shade = $('#shade')
  shade.classList.toggle('wounded', low)
  shade.classList.toggle('critical', low && s.hp <= s.max * 0.15)
  shade.classList.toggle('poisoned', !!poison)
  const conditions = [
    s.bossPractice ? 'Boss practice' : '',
    boss && !boss.stunned && boss.guardTurn === s.turn ? items[boss.guardedSpell][0] + ' · ½ damage' : '',
    low ? '<strong class="injury">Low health</strong>' : '',
    s.hunger === 0 ? 'Starving' : s.hunger <= 40 ? 'Hungry' : '',
    game.load > game.capacity ? 'Burdened' : '',
    s.effects.poison ? '<strong class="toxin">' + (poison ? 'Poisoned' : 'Poison blocked') + '</strong>' : '',
  ]
  $('#readouts').innerHTML = `
 <div class="zone">
 <div class="location">${img('standard')}<div><h1>${gild(floors[game.biome - 1])}</h1><label>Depth ${pad(s.depth)} <i>◆</i> Turn ${s.turn}</label></div></div>
 <div class="zone-tools">
  <div class="links"><button data-do="controls" aria-label="Help" title="Help (H)"><kbd>H</kbd>${gild('Help')}</button></div>
  ${game.crowned ? `<div class="return-goal">${img('crown')}${s.depth === 1 ? 'Take the up ladder to escape' : 'Ascend to depth 1'}</div>` : ''}
 </div></div>
  <canvas id="compass" width="720" height="104" ${boss ? 'hidden' : ''}></canvas>
  ${
    boss
      ? `<div class="sovereign ${boss.enraged ? 'enraged' : ''}">
    ${gild('The Cinder King')}
    <div class="royal-life" role="meter" aria-label="King's health" aria-valuemin="0" aria-valuenow="${boss.hp}" aria-valuemax="${boss.max}">
    <i style="width:${(100 * boss.hp) / boss.max}%"></i></div>
    <span>${boss.recovery ? (boss.stunned ? 'Stunned' : 'Recovering') + ' · ' + boss.recovery + (boss.recovery === 1 ? ' turn' : ' turns') : boss.enraged ? 'II · Broken crown' : 'I · Lord of ash'} · ${boss.hp} / ${boss.max}</span>
    </div>`
      : ''
  }
 <button id="mini" class="frame" data-do="map" aria-label="Map"><canvas id="radar" width="196" height="196"></canvas></button>
 <div class="vitals"><button class="portrait frame" data-do="character" data-role="${s.role}" aria-label="Character" title="${s.role} · Level ${s.level}">${img(classIcon[s.role])}<strong>${s.level}</strong></button>
 <div class="bars">${meter(s.hp, s.max, 'heart')}${meter(s.mp, s.mana, 'gem')}${meter(s.hunger, 350, 'food')}
 <div class="xp"><div style="width:${(s.xp / (s.level * 16)) * 100}%"></div></div></div>
 <div class="combat-status">
 <div class="dodge-meter" aria-label="Dodge ${game.dodgeWait ? 'in ' + game.dodgeWait + ' turns' : 'ready'}">${Array.from({ length: dodgeCooldown }, (_, i) => '<i class="' + (i < dodgeCooldown - game.dodgeWait ? 'lit' : '') + '"></i>').join('')}${game.dodgeWait ? '<small><span>Dodge · </span>' + game.dodgeWait + '</small>' : ''}</div>
 ${effectMeters(game)}</div>
 <div class="conditions">${conditions.filter(Boolean).join(' · ')}</div></div>
 <div id="reticle"><i></i></div><div id="prompt"></div><div id="target"></div>
 <div id="warning"></div>
 <div class="touch">${[
   ['left', '↶'],
   ['forward', '↑'],
   ['right', '↷'],
   ['interact', 'E'],
   ['back', '↓'],
   ['swing', game.weaponRange > 2 ? '➶' : '⚔'],
   ['dodge-left', '⇠'],
   ['dodge-forward', '⇡'],
   boss?.aim?.rite === 'tide' ? ['jump', 'Jump'] : ['dodge-back', '⇣'],
   ['dodge-right', '⇢'],
 ]
   .map(([k, v]) => button(k, v))
   .join('')}</div>
 `
}
function map(canvas, g, yaw, full = false) {
  const c = canvas.getContext('2d'),
    w = canvas.width,
    s = g.s
  const unit = full ? w / 30 : 18
  const x = (a) => Math.round(w / 2 + (a - (full ? 14 : s.x)) * unit),
    z = (a) => Math.round(w / 2 + (a - (full ? 14 : s.z)) * unit)
  c.clearRect(0, 0, w, w)
  c.fillStyle = '#171415'
  c.fillRect(0, 0, w, w)
  for (let i = 0; i < w; i += unit) {
    c.fillStyle = '#c5b08b0a'
    c.fillRect(i, 0, 1, w)
    c.fillRect(0, i, w, 1)
  }
  for (const pass of [0, 1])
    for (const id in g.f.seen) {
      const [a, b] = id.split(',').map(Number)
      c.fillStyle = !pass ? '#a08a63' : g.f.tiles[id] === '+' ? '#d8a450' : '#514738'
      const side = Math.ceil(unit) + (pass ? 0 : 4)
      c.fillRect(x(a) - side / 2, z(b) - side / 2, side, side)
    }
  if (g.boss?.aim?.lane) {
    c.fillStyle = '#ffb328'
    for (const p of g.boss.aim.lane)
      c.fillRect(x(p.x) - unit * 0.35, z(p.z) - unit * 0.35, unit * 0.7, unit * 0.7)
  }
  for (const o of [...g.f.objects, ...g.f.mobs, ...(s.pet ? [s.pet] : [])]) {
    if (!g.f.seen[key(o.x, o.z)] || o.hidden) continue
    if (o.hp && (!g.sight(s, o) || Math.hypot(o.x - s.x, o.z - s.z) > 7)) continue
    const col = {
      up: '#93dcff',
      down: '#fff1bb',
      trap: '#eb6c33',
      merchant: '#8ee39b',
      altar: '#d9a2ff',
      hound: '#78e9ba',
    }[o.kind]
    c.fillStyle = col || (o.hp ? '#ff5d46' : o === s.pet ? '#78e9ba' : '#d2ab66')
    if (o.kind === 'up' || o.kind === 'down') {
      c.font = 'bold ' + unit + 'px monospace'
      c.textAlign = 'center'
      c.fillText(o.kind === 'down' ? '>' : '<', x(o.x), z(o.z) + unit * 0.33)
    } else {
      const size = o.hp || col ? 8 : 5
      c.fillRect(x(o.x) - size / 2, z(o.z) - size / 2, size, size)
    }
  }
  if (!full) {
    // Sample the arrow on the minimap grid so turning never blurs its edges.
    const cos = Math.cos(yaw),
      sin = Math.sin(yaw)
    for (let j = -5; j <= 5; j++)
      for (let i = -5; i <= 5; i++) {
        const across = Math.abs(i * cos + j * sin)
        const along = j * cos - i * sin
        const edge = Math.max(across - (along + 4) * 0.45, along - 1.45 - across * 0.55, along - 3)
        if (edge > 0.9) continue
        c.fillStyle = edge > 0 ? '#21160f' : across < 0.7 ? '#fff1bc' : '#ffcf65'
        c.fillRect(x(s.x) + i * 3 - 1, z(s.z) + j * 3 - 1, 3, 3)
      }
    return
  }
  c.save()
  c.translate(x(s.x), z(s.z))
  c.rotate(yaw)
  c.beginPath()
  c.moveTo(0, -12)
  c.lineTo(9, 9)
  c.lineTo(0, 5)
  c.lineTo(-9, 9)
  c.closePath()
  c.strokeStyle = '#21160f'
  c.lineWidth = 3
  c.stroke()
  c.fillStyle = '#ffdd87'
  c.fill()
  c.restore()
}
function compass(yaw) {
  const c = $('#compass').getContext('2d')
  c.clearRect(0, 0, 720, 104)
  c.fillStyle = '#efcd91'
  c.textAlign = 'center'
  const rot = (yaw * 180) / Math.PI
  for (let i = Math.floor(rot / 5) - 14; i <= Math.floor(rot / 5) + 14; i++) {
    const x = 360 + (i * 5 - rot) * 5
    c.globalAlpha = Math.min(1, Math.max(0, (356 - Math.abs(x - 360)) / 125))
    const h = i % 9 === 0 ? 18 : i % 3 === 0 ? 12 : 6
    c.fillRect(Math.round(x), 62 - h, 2, h)
    if (i % 9 === 0) {
      c.font = i % 18 === 0 ? 'bold 34px Georgia' : '24px Georgia'
      c.fillText(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][(((i / 9) % 8) + 8) % 8], x, 36)
    }
  }
  c.globalAlpha = 1
  c.beginPath()
  c.moveTo(349, 70)
  c.lineTo(371, 70)
  c.lineTo(360, 84)
  c.fill()
}
export function updateAim(game, yaw, first) {
  map($('#radar'), game, yaw)
  compass(yaw)
  const near = game.nearby(yaw)
  // Prefer the monster the equipped weapon would actually hit, even at the edge of a swing.
  const inReach = game.target(yaw, game.weaponRange)
  const m = inReach ?? game.target(yaw, sightRange)
  $('#target').innerHTML =
    m && m !== game.boss
      ? foes[m.kind][0] +
        (m.venom ? ' · Poisoned' : '') +
        (m.frozen ? ' · Frozen' : '') +
        '<div><div style="width:' +
        (100 * m.hp) / m.max +
        '%"></div></div>'
      : ''
  const threat = game.f.mobs.find((v) => v.aim)
  const rite = rites[threat?.aim.rite]
  const warning = $('#warning')
  warning.style.color = rite ? 'color-mix(in srgb, #' + rite.color.toString(16) + ' 55%, white)' : ''
  warning.textContent = attackWarning(game, threat, rite)
  $('#reticle').classList.toggle('hot', !!inReach)
  const v = near
    ? '<kbd>E</kbd> ' +
      (near.kind === 'up' && game.crowned && game.s.depth === 1
        ? 'Escape with the crown'
        : descriptions[near.kind] || pickupLabel(near, game))
    : first
      ? '<span class="intro">' + gild('Click to look') + '</span>'
      : ''
  $('#prompt').innerHTML = v
}
export const panel = $('#panel')
const tabs = (t) =>
  '<nav>' +
  ['character', 'map', 'journal', 'controls']
    .map((k) => button(k, ink(k), t === k ? 'current' : ''))
    .join('') +
  '</nav>'
const stat = (k, v) => '<div class="stat">' + k + '<b>' + v + '</b></div>'
const close = '<button type="button" class="close" data-do="close" aria-label="Close">×</button>'
const objective = (s) =>
  s.pack.some((o) => o.kind === 'crown')
    ? 'Carry the Hollow Crown back to the ladder on depth 1.'
    : 'Defeat the Cinder King on depth ' + s.crownDepth + ' and bring the Hollow Crown back to the entrance.'
function companionPanel(game) {
  const pet = game.companion,
    active = !!game.s.pet
  return `<div class="companion">
   <div class="wear">${img('hound')}<div><label>Ash hound</label>${active ? 'Roaming' : 'In pack'} · Weight 0</div></div>
   <div class="orders">${['defensive', 'aggressive'].map((mode) => `<button data-do="pet-${mode}" aria-pressed="${pet.mode === mode}">${mode}</button>`).join('')}</div>
   <p>${pet.mode === 'aggressive' ? 'Hunts nearby enemies.' : 'Protects you from recent attackers.'} Bites every other turn for 2–4 damage.</p>
   ${button(active ? 'pet-carry' : 'pet-release', active ? 'Carry in pack' : 'Let out of pack', 'primary')}
   </div>`
}
// The bundled Markdown is also available from file://. Skip the website's link rows.
function releaseNotes() {
  const sections = changelog.split(/^## /m).slice(1)
  const releases = sections.map((section, index) => {
    const [title, ...lines] = section.trim().split(/\r?\n/)
    let list = false,
      body = ''
    for (const line of lines) {
      const bullet = line.startsWith('- ')
      if (bullet !== list) body += bullet ? '<ul>' : '</ul>'
      list = bullet
      if (!line || line.startsWith('[')) continue
      const tag = bullet ? 'li' : line.startsWith('### ') ? 'h3' : 'p'
      const text = esc(line.replace(/^(### |- )/, '')).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      body += `<${tag}>${text}</${tag}>`
    }
    return `<details ${index ? '' : 'open'}><summary>${esc(title)}</summary>${body}${list ? '</ul>' : ''}</details>`
  })
  return `<h2>${ink('Changelog', 2)}</h2>${releases.join('')}${button('close', 'Back', 'primary')}`
}
function titleMenu(s, resume, backdrop) {
  const choice = (action, icon, text) =>
    button(
      action,
      img(icon) +
        '<span class="choice-label">' +
        text +
        '</span><span aria-hidden="true">' +
        gild(text) +
        '</span>',
      action === 'play' ? 'begin' : ''
    )
  return `<div class="splash">
    <div class="title-art">
      <div class="insignia">${img('standard')}</div>
      <h1>${titleMark()}</h1>
      <div class="subtitle">${gild('The Hollow Crown', 4)}</div>
    </div>
    <div class="choices">
      ${choice('play', 'blade', resume ? 'Continue' : 'Start playing')}
      ${resume ? `<div class="saveinfo">${esc(s.name)} · ${s.role} · ${esc(s.difficulty || 'Classic')} · Depth ${pad(s.depth)}</div>` : '<div class="saveinfo">Warden · Normal difficulty</div>'}
      ${choice('new', 'helm', resume ? 'New descent' : 'Choose character')}
      ${choice('controls', 'map', 'Controls')}
      ${choice('sound', 'chime', 'Sound')}
      ${choice('scores', 'trophy', 'High scores')}
      ${choice('changelog', 'book', 'Changelog')}
    </div>
    <button class="encounter" data-do="taunt" aria-label="${backdrop.label}"></button>
    <small class="game-version">v${version}</small>
  </div>`
}
function newDescent(canResume) {
  return `<div class="creation">
    <header>${img('standard')}<h2>${gild('Choose your calling', 2)}</h2></header>
    <div class="creation-body">
      <div class="turntable">
        <div class="hero-stage"></div>
        <div class="cycle">
          <button data-do="previous" aria-label="Previous class">◀</button>
          <div aria-live="polite" class="calling"></div>
          <button data-do="next" aria-label="Next class">▶</button>
        </div>
      </div>
      <section class="setup">
        <div class="starting-kit"></div>
        <div class="identity">
          <label>Hero name<input id="hero" maxlength="16" placeholder="Aldric" value="Aldric"></label>
          <label>Dungeon seed<input id="seed" aria-label="Optional dungeon seed" placeholder="Random" inputmode="numeric" maxlength="10"></label>
        </div>
        <fieldset class="difficulty"><legend>Difficulty</legend>
          ${Object.keys(difficulties)
            .map(
              (name) => `<label>
          <input type="radio" name="difficulty" value="${name}" ${name === 'Normal' ? 'checked' : ''}>
          <span>${name}</span></label>`
            )
            .join('')}
        </fieldset>
        <output class="mode-stats"></output>
        <div class="start-options">
          ${button('start-Warden', gild('Begin descent', 2), 'begin-run primary')}
          ${button('practice-boss', 'Boss practice', 'practice-boss')}
        </div>
        <small>${canResume ? 'Begin descent replaces your save. ' : 'Death is permanent. '}Practice skips to the King without saving.</small>
      </section>
    </div>
  </div>`
}
export function updateMode() {
  const mode = difficulties[panel.querySelector('[name=difficulty]:checked').value]
  panel.querySelector('.mode-stats').textContent =
    mode.crown +
    ' floors · ' +
    mode.health +
    '% enemy HP · ' +
    (mode.extra ? '+' + mode.extra + ' foes per floor · ' : '') +
    'Patrol / ' +
    mode.interval +
    ' turns'
}
export function cycleClass(direction) {
  const names = Object.keys(roles)
  const index = panel.dataset.role
    ? (names.indexOf(panel.dataset.role) + direction + names.length) % names.length
    : 0
  const name = names[index]
  const r = roles[name]
  panel.dataset.role = name
  panel.querySelector('.hero-stage').innerHTML =
    `<canvas class="hero-model" width="342" height="372" role="img" aria-label="${name} with ${items[r.kit][0]} and ${items[r.armor][0]}"></canvas>`
  panel.querySelector('.calling').innerHTML =
    gild(name) +
    '<div>' +
    names.map((v, i) => '<i class="' + (i === index ? 'chosen' : '') + '"></i>').join('') +
    '</div>'
  const stat = (label, value) => `<div><small>${label}</small><b>${value}</b></div>`
  const gear = (k, label) => `<div>${img(k)}<div><small>${label}</small>${items[k][0]}</div></div>`
  panel.querySelector('.starting-kit').innerHTML = `
    <div class="base-stats">
      ${stat('Health', r.hp)}${stat('Mana', r.mp)}${stat('Armor', items[r.armor][2])}${stat('Power', r.power)}${stat('Magic', r.magic)}
    </div>
    <div class="loadout">${gear(r.kit, 'Weapon')}${gear(r.armor, 'Armor')}</div>
    <div class="trait">${r.trait}</div>
  `
  panel.querySelector('.begin-run').dataset.do = 'start-' + name
  previewHero(panel, name)
}
function attributes(o, game) {
  const [, slot, power, weight] = items[o.kind]
  const value = power + (o.bonus || 0)
  const stats = []
  if (slot === 'hand' || slot === 'body') {
    const stat = slot === 'hand' ? 'Damage d' : 'Armor '
    const change = gearChange(o, game)
    stats.push(stat + value + (change ? ' ' + signedChange(change) : ''))
  } else if (slot === 'ring' && o.bonus) stats.push('+' + o.bonus + ' melee')
  else if (slot === 'neck' && o.bonus) stats.push('+' + o.bonus + ' mana / 4 turns')
  else if (slot === 'zap') stats.push('Base damage ' + power)
  stats.push('Weight ' + weight + (o.n > 1 ? ' each' : ''))
  if (slot === 'hand' && game.s.practice[o.kind]) stats.push(game.s.practice[o.kind] + ' hits')
  return stats.join(' · ')
}
function offer(o, game) {
  return (
    img(o.kind) +
    '<span>' +
    nameOf(o, game.s) +
    (o.n > 1 ? ' × ' + o.n : '') +
    (o.curse ? ' · Cursed' : '') +
    '<small>' +
    attributes(o, game) +
    ' · ' +
    items[o.kind][4] +
    '</small></span>'
  )
}
function quote(game, cmd) {
  const selling = cmd.startsWith('sell-')
  const item = selling ? game.s.pack[Number(cmd.slice(5))] : { kind: cmd.slice(4) }
  const cost = selling ? -salePrice(item) : price(item.kind)
  const gold = game.s.gold - cost
  const load = game.load + items[item.kind][3] * (selling ? -1 : 1)
  const summary =
    (gold < 0 ? 'Short by ' + -gold + ' gold' : gold + ' gold left') +
    ' · Load ' +
    load +
    ' / ' +
    game.capacity +
    (load > game.capacity ? ' · Burdened' : '')
  return { selling, item, cost, gold, summary }
}

export function confirmTrade(game, cmd, commit) {
  const { selling, item, cost, gold, summary } = quote(game, cmd)
  const dialog = document.createElement('dialog')
  dialog.className = 'deal'
  dialog.setAttribute('aria-labelledby', 'deal-name')
  dialog.innerHTML = `<form method="dialog">
 <label>${selling ? 'Sell to' : 'Buy from'} the lantern trader</label>
 <div class="detail">${img(item.kind)}<div><h3 id="deal-name">${nameOf(item, game.s)}${item.curse ? ' · Cursed' : ''}</h3>
 <small>${attributes(item, game)}</small></div></div>
 <p>${items[item.kind][4]}</p>
 <div class="balance">${summary}</div>
 <p>One item · One turn</p>
 <div class="row"><button value="cancel" autofocus>Cancel</button>
 <button value="accept" class="primary" ${gold < 0 ? 'disabled' : ''}>${selling ? 'Sell' : 'Buy'} for ${Math.abs(cost)} gold</button></div></form>`
  panel.append(dialog)
  dialog.addEventListener(
    'close',
    () => {
      dialog.remove()
      if (dialog.returnValue === 'accept' && panel.open && panel.className === 'shop')
        commit(selling ? { sell: item } : item.kind, selling)
    },
    { once: true }
  )
  dialog.showModal()
  inspectGear(dialog, item.kind)
}

function itemActions(game, item, labels) {
  const k = item.kind
  const action = items[k][1]
  const actions = []
  const magic = !codices[k] && ['zap', 'read'].includes(action)
  if (magic && game.belt[1] !== k) actions.push(['ready-magic', 'Set to ' + labels[1], 'primary'])
  if (!['sell', 'relic', 'companion'].includes(action)) {
    const use = ['hand', 'body', 'neck', 'ring'].includes(action)
      ? item.on
        ? 'Unequip'
        : 'Equip'
      : action[0].toUpperCase() + action.slice(1)
    actions.push(['use', use, magic ? '' : 'primary'])
  }
  if (k !== 'crown' && k !== 'hound') actions.push(['drop', 'Drop'])
  return actions
}

export function itemMenu(game, index, hotkeys, x, y) {
  const item = game.s.pack[index]
  const actions = itemActions(game, item, hotkeys.toUpperCase())
  if (item.kind === 'hound') actions.push(['companion', 'Companion'])
  if (!actions.length) return
  const cell = $('.grid').children[index]
  const popup = document.createElement('div')
  popup.className = 'item-menu'
  popup.popover = 'auto'
  popup.setAttribute('role', 'menu')
  popup.setAttribute('aria-label', nameOf(item, game.s))
  popup.innerHTML = `<header>${img(item.kind)}${nameOf(item, game.s)}</header>
    ${item.curse ? '<strong>Cursed</strong>' : ''}`
  const buttons = actions.map(([cmd, label]) => {
    const entry = document.createElement('button')
    entry.setAttribute('role', 'menuitem')
    entry.dataset.do = cmd
    entry.textContent = label
    popup.append(entry)
    return entry
  })
  popup.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      ev.preventDefault()
      ev.stopPropagation()
      popup.hidePopover()
      cell.focus({ preventScroll: true })
    } else if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
      ev.preventDefault()
      const next = buttons.indexOf(document.activeElement) + (ev.key === 'ArrowUp' ? -1 : 1)
      buttons[(next + buttons.length) % buttons.length].focus()
    } else if (ev.key === 'Tab') popup.hidePopover()
  })
  popup.addEventListener('toggle', (ev) => {
    if (ev.newState === 'closed') popup.remove()
  })
  panel.append(popup)
  popup.showPopover()
  const bounds = cell.getBoundingClientRect()
  const left = x || bounds.left + bounds.width / 2
  const top = y || bounds.bottom
  popup.style.left = Math.max(6, Math.min(left, innerWidth - popup.offsetWidth - 6)) + 'px'
  popup.style.top = Math.max(6, Math.min(top, innerHeight - popup.offsetHeight - 6)) + 'px'
  buttons[0].focus({ preventScroll: true })
}

function previewOffers(game) {
  const preview = panel.querySelector('.quote')
  const rows = panel.querySelector('.wares')
  function update() {
    const button = rows.querySelector('button:hover') || rows.querySelector('button:focus-visible')
    preview.textContent = button ? quote(game, button.dataset.do).summary : ''
  }
  for (const event of ['pointerover', 'pointerleave', 'focusin', 'focusout'])
    rows.addEventListener(event, update)
}

export function show(
  game,
  type,
  yaw,
  index = 0,
  muted = false,
  controls,
  { onTitle, canResume, scores, backdrop }
) {
  const s = game.s
  let body = ''
  const labels = controls.hotkeys.toUpperCase()
  const viewButton = button('view', controls.thirdPerson ? 'Third person' : 'First person', 'view-toggle')
  if (type === 'welcome') body = titleMenu(s, canResume, backdrop)
  else if (type === 'changelog') body = releaseNotes()
  else if (type === 'scores') {
    body =
      `<label>Local records</label><h2>${ink('High scores', 2)}</h2>` +
      (scores.length
        ? scores
            .map(
              (v, i) =>
                `<div class="record"><label>${pad(i + 1)}</label><div>${esc(v.name)} · ${esc(v.role)} · ${esc(v.difficulty || 'Classic')} <small>${v.won ? 'Crown returned' : 'Depth ' + pad(v.depth)} · ${v.turn} turns · Seed ${v.seed}</small></div><b>${v.points}</b></div>`
            )
            .join('')
        : '<p>Your first finished run will appear here. The best ten scores stay on this browser.</p>') +
      '<p>Earn 100 points per depth reached, 125 per level gained, 40 per kill and 1 per gold held. Returning the crown adds 5,000.</p>' +
      button('close', 'Back', 'primary')
  } else if (type === 'character') {
    const spell = game.spells.includes(index) ? index : null
    const o = spell ? undefined : s.pack[index] || s.pack[0]
    const k = o?.kind,
      info = items[k]
    const belt = game.belt
    const ready = belt.indexOf(k, 1)
    const magicList = game.usable
      .map((kind) => {
        const v = s.pack.find((item) => item.kind === kind)
        return (
          '<option value="' +
          kind +
          '" ' +
          (kind === game.belt[1] ? 'selected' : '') +
          '>' +
          items[kind][0] +
          (v ? ' ×' + (v.n || 1) : ' · ' + game.spellCost(kind) + ' MP') +
          '</option>'
        )
      })
      .join('')
    const slots = ['hand', 'body', 'ring', 'neck']
      .map((slot) => {
        const eq = game.equipped(slot)
        return (
          '<div class="wear">' +
          (eq ? img(eq.kind) : '<span>◇</span>') +
          '<div><label>' +
          slot +
          '</label>' +
          (eq ? nameOf(eq, s) : 'Empty') +
          '</div></div>'
        )
      })
      .join('')
    body = `<div class="sheet">
   <aside><div class="likeness">
    <div class="mirror"><canvas class="hero-model" width="342" height="372" role="img" aria-label="${s.role} with ${items[game.weapon]?.[0] || 'bare hands'} and ${items[game.equipped('body')?.kind]?.[0] || 'a tunic'}"></canvas></div>
    <div class="profile"><div><h2>${esc(s.name)}</h2><label>Level ${s.level} · ${s.role} · ${esc(s.difficulty || 'Classic')}</label><small>Drag to rotate</small>${viewButton}</div></div></div>
   <div class="vitals">${stat('Health', s.hp + ' / ' + s.max)}${stat('Mana', s.mp + ' / ' + s.mana)}${stat('Experience', s.xp + ' / ' + s.level * 16)}
   ${stat('Armor', game.armor)}${stat('Hunger', s.hunger + ' / 350')}${stat('Gold', s.gold)}</div>
   <div class="worn">${slots}</div>
 <div class="magic-slot">${img(game.belt[1])}<div><label for="magic-choice">Key ${labels[1]}</label><select id="magic-choice">${magicList}</select></div></div>
   ${game.companion ? companionPanel(game) : ''}</aside>
   <section><label>${ink('Backpack')} <span style="float:right">Load ${game.load} / ${game.capacity}</span></label>
   <div class="grid">${s.pack.map((v, i) => button('item' + i, img(v.kind) + (v.on ? '<b>◆</b>' : belt.includes(v.kind, 1) ? '<b>' + labels[belt.indexOf(v.kind, 1)] + '</b>' : '') + (v.n > 1 ? '<em>' + v.n + '</em>' : ''), 'slot ' + (v === o ? 'active' : ''))).join('')}${Array.from({ length: Math.max(0, 14 - s.pack.length) }, () => '<div class="slot"></div>').join('')}</div>
   ${spellbook(game, belt, spell, labels)}
   <div class="belt-editor"><div class="belt-label"><label>${ink('Hotbar')}</label><button data-do="reset-belt">Reset</button></div>${beltEditor(game, labels)}</div>
 <div id="belt-hint" role="status">${spell ? 'Choose any slot after the first for ' + items[spell][0] + '.' : bindHint}</div>
   ${
     spell
       ? `<div class="detail spell-detail">${img(spell)}<div><label>Learned · ${game.spellCost(spell)} MP</label><h3>${items[spell][0]}</h3><p>${items[spell][4]}</p></div></div>`
       : k === 'hound'
         ? '<p>Ash hound · Weight 0. Use companion controls to let your hound out.</p>'
         : o
           ? `<div class="detail">${img(k)}<div><label>${o.on ? 'Equipped' : ready > 0 ? 'Ready · Key ' + labels[ready] : info[1]} ${o.curse ? ' · Cursed' : ''}</label><h3>${nameOf(o, s)}</h3><small>${attributes(o, game)}</small></div></div>
 <p>${codices[k] && game.spells.includes(codices[k].spell) ? 'Already learned. Sell this copy to a trader.' : info[4]}</p>
    <div class="row actions">${itemActions(game, o, labels)
      .map((args) => button(...args))
      .join('')}</div>`
           : '<p>Your pack is empty.</p>'
   }
   </section></div>`
  } else if (type === 'map') {
    body =
      '<h2>' +
      ink(floors[game.biome - 1], 2) +
      '</h2><canvas id="fullmap" width="540" height="540"></canvas><p class="legend">&lt; Up　 &gt; Down　 <span style="color:#f65">■ Enemy</span>　 <span style="color:#fc8">▪ Loot</span>　 <span style="color:#9db">■ Friend</span>　 <span style="color:#dab3ff">■ Altar</span></p>'
  } else if (type === 'journal') {
    body =
      `<h2>${ink('The Hollow Crown', 2)}</h2><p>` +
      objective(s) +
      '</p><label>Turn ' +
      s.turn +
      ' · ' +
      s.kills +
      ' slain · Seed ' +
      s.seed +
      '</label><div class="log">' +
      s.log.map((v) => '<p>' + esc(v) + '</p>').join('') +
      '</div>'
  } else if (type === 'sound') {
    const levels = volumes()
    const slider = (key, label) => `<div class="level-line">
      <label for="volume-${key}">${label}</label>
      <input id="volume-${key}" data-volume="${key}" type="range" min="0" max="100" value="${levels[key]}" aria-valuetext="${levels[key]}%" style="--fill:${levels[key]}%">
      <output for="volume-${key}">${levels[key]}%</output>
      ${key === 'master' ? img('chime') : `<button class="audition" data-do="preview-${key}" aria-label="Preview ${label}" title="Preview ${label}" ${muted || !levels.master || !levels[key] ? 'disabled' : ''}></button>`}
    </div>`
    body = `<div class="mixer">
      <h2>${ink('Sound', 3)}</h2>
      <p>Use the play buttons to hear each sound.</p>
      ${Object.entries(volumeLabels)
        .map(([key, label]) => slider(key, label))
        .join('')}
      <div class="row">
        <button data-do="audio" aria-pressed="${muted}">${muted ? 'Unmute' : 'Mute all'}</button>
        ${button('reset-audio', 'Reset')}
        ${button('close', 'Done', 'primary')}
      </div>
    </div>`
  } else if (type === 'controls') {
    const belt = game.belt
    const hotkeys = belt
      .map((kind, i) => {
        const options = availableKeys
          .map(
            (key) =>
              `<option value="${key}" ${key === controls.hotkeys[i] ? 'selected' : ''}>${key.toUpperCase()}</option>`
          )
          .join('')
        return `<label title="${slotName(kind)}">Slot ${defaultKeys[i]}<select data-hotkey="${i}" aria-label="Hotkey for slot ${defaultKeys[i]} · ${slotName(kind)}">${options}</select></label>`
      })
      .join('')
    const bindings = ['left', 'right']
      .map((key) => {
        const label = key === 'left' ? 'Left click' : 'Right click'
        const options = belt
          .map(
            (kind, slot) =>
              `<option value="${slot}" ${controls[key] === slot ? 'selected' : ''}>${labels[slot]} · ${slotName(kind)}</option>`
          )
          .join('')
        return stat(label, `<select data-mouse="${key}" aria-label="${label}">${options}</select>`)
      })
      .join('')
    const chapter = (icon, title, rows) =>
      '<section><h3>' +
      img(icon) +
      ink(title) +
      '</h3>' +
      rows
        .map(([name, keys]) =>
          stat(
            name,
            keys
              .split(' ')
              .map((k) => '<kbd>' + k + '</kbd>')
              .join(' ')
          )
        )
        .join('') +
      '</section>'
    const touch = touchInput.matches
    body = `<div class="guide"><h2>${ink('Dungeon guide', 2)}</h2>
    <p>${objective(s)} Looking around and browsing menus cost no turns.</p>
    <div class="chapters">
    ${chapter('standard', 'Exploration', [
      ['Move and strafe', 'W A S D'],
      ['Look around', '← ↑ ↓ →'],
      ['Zoom or switch view', 'Wheel V'],
      ['Take, open or climb', 'E'],
      ['Search for traps', 'R'],
      ['Jump or wait', 'Space .'],
      ['Dodge', 'WASD + Space'],
      ['Character, map, journal', 'I M J'],
    ])}
    ${chapter('saber', 'Combat', [
      ['Weapon attack', labels[0]],
      [items[belt[1]][0], labels[1]],
      ['Always cast lightning', 'F'],
      ['Assign items', 'I'],
      ['Pause menu', 'Esc P'],
      ['Orbit in third person', 'Hold RMB'],
      ['Open this guide', 'H ?'],
    ])}
    </div>
    <p class="tip"><strong>Dodge</strong> ${touch ? 'Tap ⇠, ⇡, ⇣ or ⇢ to dodge.' : 'Hold a movement key and tap Space.'} Roll forward under incoming shots and through enemies if you can land beyond them. Move up to two tiles, or three as a Ranger. The four pips below your health refill in four turns. Dodge sideways out of Royal Charge. A jump in place counters Ash tide.</p>
    <div class="hotkey-heading"><h3>${ink('Hotbar keys')}</h3>${button('reset-keys', 'Reset keys', 'view-toggle')}</div>
    <div class="hotkeys">${hotkeys}</div>
    <p>Reserved keys are omitted. Choosing a key already in use swaps the two hotkeys.</p>
    <h3>${ink(touch ? 'Touch and mouse' : 'Camera and mouse')}</h3>
    <p>${touch ? 'Drag to look around. Tap the arrows to move or turn, the weapon to attack and E to interact.' : 'Click to look around. Esc opens the pause menu and releases the cursor. In third person, hold right-click and move to look around. Release to return, or tap to use the bound slot.'}</p>
    ${stat('Camera · V', viewButton)}
    ${stat('Head bob', `<input type="checkbox" aria-label="Head bob" data-mouse="headBob" ${controls.headBob ? 'checked' : ''}>`)}
    ${bindings}
    ${stat('Sensitivity', `<input type="range" aria-label="Sensitivity" data-mouse="speed" min="25" max="250" step="5" value="${controls.speed}"><output>${controls.speed}%</output>`)}
    <p class="tip"><strong>Gear</strong> Open your pack with I. Right-click an item for actions like Eat, Read or Equip. Escape dismisses the item menu for free. Drag a weapon to the first slot to equip it for one turn. Arrows are unlimited. Assign spells or usable items to any of the nine remaining slots for free.</p>
    ${onTitle ? '' : button('menu', 'Pause menu', 'view-toggle')}</div>`
  } else if (type === 'shop') {
    const merchant = game.nearby(yaw)
    const sell = index === 1
    const offers = sell
      ? s.pack.flatMap((o, i) => {
          const amount = salePrice(o)
          return amount ? [button('sell-' + i, offer(o, game) + '<b>+' + amount + ' gold</b>')] : []
        })
      : merchant.stock.map((k) =>
          button(
            'buy-' + k,
            offer({ kind: k }, game) + '<b>' + price(k) + ' gold</b>',
            k === merchant.exclusive ? 'exclusive' : ''
          )
        )
    body = `<label>${floors[game.biome - 1]} · ${s.gold} gold · Load ${game.load} / ${game.capacity}</label><div class="shop-title"><h2>${ink('Lantern trader', 2)}</h2><output class="quote"></output></div>
    <div class="orders"><button data-do="wares" aria-pressed="${!sell}">Buy</button><button data-do="barter" aria-pressed="${sell}">Sell</button></div>
    <p class="receipt" role="status">${sell ? 'Choose one item to sell. Unequip gear first.' : 'Each trade costs one turn. ◆ marks a trader specialty.'}</p>
    <div class="wares">${offers.join('') || (sell ? '<p>No spare items to sell.</p>' : '<p>Sold out.</p>')}</div>`
  } else if (type === 'new') {
    body = newDescent(canResume)
  } else if (type === 'prologue') {
    body = prologue(esc(s.name), canResume, s.crownDepth)
  } else if (type === 'hound') {
    body = `<div class="coronation">
      ${img('hound')}
      <h2>${ink('The ash hound', 2)}</h2>
      <p>The hound swallows the last morsel and falls into step beside you.</p>
      <p>Your hound starts on <strong>Defensive</strong> and goes after foes that hurt you. On <strong>Aggressive</strong>, it hunts nearby enemies. It can bite every other turn for 2–4 damage.</p>
      <p>Open <strong>Character (I)</strong> to change orders for free. Carrying the hound or letting it out takes one turn. It weighs nothing and cannot fight from your pack.</p>
      <div class="row">
        ${button('character', 'Give orders')}
        ${button('close', 'Travel together', 'primary')}
      </div>
    </div>`
  } else if (type === 'crown') {
    body = `<div class="coronation">
      ${img('crown')}
      <h2>${ink('Hollow Crown claimed', 2)}</h2>
      <p><strong>Climb back to depth 1 and take the up ladder to escape.</strong></p>
      <p>Each climb brings fresh enemies. They grow stronger as you approach the surface.</p>
      ${button('close', 'Begin the ascent', 'primary')}
    </div>`
  } else if (type === 'end' && s.bossPractice) {
    body = `<label>Boss practice · ${s.role} · ${s.difficulty}</label>
      <h2>${ink(s.end === 'won' ? 'Crown claimed' : 'You have fallen', 2)}</h2>
      <p>${s.end === 'won' ? 'You defeated the Cinder King.' : 'Lost to ' + esc(s.cause) + '.'} Turn ${s.turn} · Seed ${s.seed}</p>
      <p>Practice does not change your saved descent or high scores.</p>
      <div class="menu">${button('retry-boss', 'Retry duel', 'primary')}${button('new', 'Choose character')}${button('welcome', 'Title screen')}</div>`
  } else if (type === 'end') {
    body =
      '<label>Depth ' +
      pad(s.depth) +
      ' · Turn ' +
      s.turn +
      '</label><h2>' +
      ink(s.end === 'won' ? 'The crown returns' : 'You have fallen', 2) +
      '</h2><p>' +
      (s.end === 'won'
        ? 'The bells sound above the vault. The old gates open.'
        : 'Lost to ' + esc(s.cause) + '.') +
      ' ' +
      s.kills +
      ' monsters slain. ' +
      s.gold +
      ' gold recovered.</p><label>' +
      result(s).points +
      ' points</label><div class="menu">' +
      button('new', 'New descent', 'primary') +
      button('scores', 'High scores') +
      button('welcome', 'Title screen') +
      '</div>'
  } else {
    body =
      `<div class="title"><label>${ink('The Hollow Crown', 3)}</label><h2>${titleMark()}</h2><p>` +
      (s.bossPractice
        ? 'Boss practice · Defeat the King and take the crown. Your saved descent is safe.'
        : objective(s)) +
      '</p></div><div class="menu">' +
      button('close', 'Resume', 'primary') +
      (s.bossPractice ? button('retry-boss', 'Restart duel') : '') +
      button('controls', 'Controls') +
      button('sound', muted ? 'Sound · Muted' : 'Sound') +
      button('new', s.bossPractice ? 'Choose character' : 'New descent') +
      button('welcome', 'Title screen') +
      '</div>'
  }
  const browsing = panel.open && panel.className === 'character' && type === 'character'
  const scroll = browsing ? $('.page-content').scrollTop : 0
  const gridScroll = browsing ? $('.grid').scrollTop : 0
  panel.className = type
  if (type === 'welcome') panel.innerHTML = body
  else if (type === 'new') {
    prepareStudio()
    panel.innerHTML = close + body
  } else {
    prepareStudio()
    const nav = !onTitle && ['character', 'map', 'journal', 'controls'].includes(type) ? tabs(type) : ''
    const page = nav
      ? '<div class="paper tabbed">' + nav + '<div class="page-content">' + body + '</div></div>'
      : '<div class="paper">' + body + '</div>'
    panel.innerHTML = (type === 'end' ? '' : close) + page
  }
  if (!panel.open) panel.showModal()
  if (type === 'new') {
    delete panel.dataset.role
    panel.scrollTop = 0
    updateMode()
    cycleClass(0)
  }
  if (browsing) $('.page-content').scrollTop = scroll
  if (type === 'character') {
    if (!browsing) delete panel.dataset.angle
    previewHero(panel, s.role, { weapon: game.weapon, armor: game.equipped('body')?.kind })
    $('.grid').scrollTop = gridScroll
    if (!game.spells.includes(index)) inspectGear(panel, (s.pack[index] || s.pack[0])?.kind)
  }
  if (type === 'welcome') panel.querySelector('.begin').focus({ preventScroll: true })
  if (['crown', 'prologue', 'hound'].includes(type))
    panel.querySelector('.primary').focus({ preventScroll: true })
  if (type === 'shop') previewOffers(game)
  if (type === 'map') map($('#fullmap'), game, yaw, true)
  if (type === 'character')
    game.belt.forEach((kind, i) => {
      const slot = $('[data-do=bind' + i + ']')
      slot.title = 'Key ' + labels[i] + ' · ' + slotName(kind)
      slot.setAttribute('aria-label', slot.title)
    })
  if (type === 'character')
    s.pack.forEach((o, i) => {
      const cell = $('.grid').children[i]
      cell.title = nameOf(o, s)
      cell.setAttribute('aria-haspopup', 'menu')
      cell.draggable = items[o.kind][1] === 'hand' || game.usable.includes(o.kind)
      cell.setAttribute('aria-label', cell.title)
    })
}
