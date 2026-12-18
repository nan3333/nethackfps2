import { treasures } from '../src/loot.js'
import metadata from '../package.json' with { type: 'json' }
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { preview } from 'vite'
import { Game, populations } from '../src/game.js'
import { checkSounds } from './audio.js'
import { existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { mkdir } from 'node:fs/promises'

// A headless browser can still grab the desktop cursor. Install this before
// any game script runs, including after reloads and the standalone redirect.
// Playwright supplies mouse events, so only the lock state needs simulation.
async function gamePage(browser, options, allowLock = true) {
  const page = await browser.newPage(options)
  await page.addInitScript((allowed) => {
    let locked = null
    function change(element) {
      if (locked === element) return
      locked = element
      queueMicrotask(() => document.dispatchEvent(new Event('pointerlockchange')))
    }
    Object.defineProperty(Element.prototype, 'requestPointerLock', {
      writable: true,
      value: async function () {
        if (!allowed) throw new Error('Unavailable')
        change(this)
      },
    })
    Object.defineProperties(document, {
      pointerLockElement: { get: () => locked },
      exitPointerLock: { value: () => change(null) },
    })
  }, allowLock)
  return page
}

const server = await preview({ preview: { host: '127.0.0.1', port: 5201 } })
await mkdir('test-output', { recursive: true })
const browser = await chromium.launch({
  ...(process.env.TEST_BROWSER_PATH
    ? { executablePath: process.env.TEST_BROWSER_PATH }
    : { channel: 'msedge' }),
  args: ['--enable-unsafe-swiftshader'],
})
try {
  await checkSounds(browser)
  const page = await gamePage(browser, { viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  page.on('console', (e) => console.log(e.type(), e.text().slice(0, 500)))
  await page.goto(server.resolvedUrls.local[0], { waitUntil: 'networkidle' })
  await page.waitForTimeout(700)
  const shot = async (name) => page.screenshot({ path: 'test-output/' + name + '.jpg', quality: 93 })
  const press = async (key) => {
    await page.keyboard.press(key)
    await page.waitForTimeout(525)
  }
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('hollow-crown.run.1')))
  const checkGarnets = async (button) => {
    const [width, height] = await button.evaluate((el) =>
      getComputedStyle(el, '::before').backgroundSize.split(' ').map(parseFloat)
    )
    assert(width > 0 && width === height, 'Button garnets must stay square')
  }
  const play = async (tab = page) => {
    let entryButton
    const start = await tab.locator('[data-do=play]').textContent()
    await tab.locator('[data-do=play]').click({ timeout: 3500 })
    if (start === 'Start playing') {
      await tab.locator('.oath').waitFor({ timeout: 3500 })
      assert.match(
        await tab.locator('.oath').textContent(),
        /depth 8.*Hollow Crown.*Take the crown and escape up the ladder on depth 1\./s
      )
      await tab.keyboard.press('w')
      await tab.keyboard.press('1')
      assert.equal(await tab.evaluate(() => localStorage.getItem('hollow-crown.run.1')), null)
      await tab.waitForTimeout(520)
      await checkGarnets(tab.locator('.oath .primary'))
      assert(
        await tab.locator('.belfry').evaluate((img) => img.naturalWidth === 184 && img.naturalHeight === 52)
      )
      if (tab === page) await shot('prologue')
      entryButton = await tab.locator('[data-do=descend]').boundingBox()
      await tab.locator('[data-do=descend]').click()
    } else assert.equal(await tab.locator('.oath').count(), 0)
    await tab.waitForTimeout(280)
    return entryButton
  }
  const checkTitle = async (tab, label) => {
    assert(await tab.getByRole('heading', { name: 'NetHack FPS II' }).isVisible())
    assert(await tab.getByRole('button', { name: label }).isVisible())
    const { width, height } = tab.viewportSize()
    assert.equal(await tab.locator('.game-version').innerText(), 'v' + metadata.version)
    const preview = tab.getByRole('button', { name: /^.+ on depth [1-4], / })
    assert(await preview.isVisible())
    assert.equal(await preview.innerHTML(), '')
    assert.doesNotMatch(await preview.getAttribute('aria-label'), /taunt/i)
    for (const selector of ['.title-art', '.choices', '.game-version', '.encounter']) {
      const box = await tab.locator(selector).boundingBox()
      assert(box.width > 0 && box.height > 0)
      assert(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height)
    }
    assert(
      await tab.locator('.splash img').evaluateAll((images) => images.every((img) => img.naturalWidth > 0))
    )
  }
  await checkTitle(page, 'Start playing')
  await shot('title')
  const encounter = page.locator('[data-do=taunt]')
  const resident = await encounter.getAttribute('aria-label')
  await encounter.click()
  assert(await encounter.isVisible())
  assert.equal(await state(), null)
  await page.locator('[data-do=changelog]').click()
  const latest = await page.locator('.changelog details[open] summary').innerText()
  assert.ok(latest.startsWith('v' + metadata.version + ' '), latest)
  await page.locator('.changelog summary').nth(1).click()
  assert.match(await page.locator('.changelog details').nth(1).innerText(), /v1\.2\.0/)
  await shot('changelog')
  await press('Escape')
  assert.equal(await encounter.getAttribute('aria-label'), resident)
  const mixer = page.locator('#panel.sound')
  const openMixer = () => page.locator('[data-do=sound]').click({ timeout: 3000 })
  await openMixer()
  const master = mixer.locator('[data-volume=master]')
  await master.press('PageDown')
  await mixer.locator('[data-volume=music]').press('PageDown')
  await mixer.locator('[data-do=preview-music]').click()
  await mixer.locator('[data-volume=movement]').press('Home')
  assert.equal(await mixer.locator('[data-do=preview-movement]').isDisabled(), true)
  await mixer.locator('[data-do=preview-calls]').click()
  await mixer.locator('[data-do=audio]').click()
  await page.reload({ waitUntil: 'networkidle' })
  await openMixer()
  assert.equal(await master.inputValue(), '90')
  assert.equal(await mixer.locator('[data-volume=music]').inputValue(), '90')
  assert.equal(await mixer.locator('[data-volume=movement]').inputValue(), '0')
  assert.equal(await mixer.locator('[data-do=audio]').getAttribute('aria-pressed'), 'true')
  await mixer.locator('[data-do=audio]').click()
  await mixer.locator('[data-do=reset-audio]').click()
  assert.equal(await master.inputValue(), '100')
  await shot('volume')
  await press('Escape')
  await page.locator('[data-do=controls]').click({ timeout: 3000 })
  await page.locator('[data-mouse=left]').waitFor({ timeout: 3000 })
  await press('Escape')
  await page.locator('[data-do=scores]').click({ timeout: 3000 })
  await press('Escape')
  assert.equal(await state(), null)
  await play()
  await page.locator('.belt').waitFor({ timeout: 5000 })
  await shot('hall')
  // The starting goblin is visible two tiles away, beyond the sword's reach.
  assert.match(await page.locator('#target').textContent(), /Goblin/)
  assert.equal(await page.locator('#reticle.hot').count(), 0)
  const checkLabel = async (selector) => {
    const [background, opacity] = await page.locator(selector).evaluate((el) => {
      const style = getComputedStyle(el)
      return [style.backgroundColor, style.opacity]
    })
    const alpha = background.match(/^rgba\(20, 15, 17, ([\d.]+)\)$/)?.[1]
    assert(Math.abs(Number(alpha) - 0.25) <= 1 / 255, background)
    assert.equal(opacity, '1')
  }
  await checkLabel('#target')
  const classPortraits = new Set()
  const checkPortrait = async (role) => {
    const portrait = page.locator('#hud .portrait')
    assert.equal(await portrait.getAttribute('data-role'), role)
    classPortraits.add(await portrait.locator('img').getAttribute('src'))
  }
  await checkPortrait('Warden')
  assert.equal((await page.locator('.belt .slot b').allTextContents()).join(''), '1234567890')
  const checkBelt = async (tab) => {
    const { width, height } = tab.viewportSize()
    const zone = await tab.locator('#hud .location').boundingBox()
    const help = await tab.locator('#hud .links button').boundingBox()
    assert(help.y >= zone.y + zone.height - 1 && help.x < zone.x + zone.width, 'Help below zone at ' + width)
    const map = await tab.locator('#mini').boundingBox()
    assert(
      map.x > width / 2 &&
        map.y > height / 2 &&
        Math.abs(width - map.x - map.width - (height - map.y - map.height)) < 1,
      'Map anchored bottom right at ' + width
    )
    const touch = await tab.locator('#hud .touch').boundingBox()
    if (touch) assert(touch.y + touch.height <= map.y - 10, 'Touch controls clear the map at ' + width)
    const belt = await tab.locator('#hud .belt').boundingBox()
    assert(belt.x >= 0 && belt.x + belt.width <= width, 'Hotbar fits at ' + width)
    for (const selector of ['.vitals', '.links', '#mini']) {
      const box = await tab.locator('#hud ' + selector).boundingBox()
      assert(
        box.y + box.height <= belt.y || box.x + box.width <= belt.x || box.x >= belt.x + belt.width,
        selector + ' overlaps the hotbar at ' + width
      )
    }
  }
  for (const width of [320, 621, 831, 1051, 1181, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await checkBelt(page)
  }
  assert.deepEqual(await page.locator('.links kbd').allTextContents(), ['H'])
  // Simulate the native Escape cooldown rejecting the first Resume.
  await page.evaluate(() => {
    const world = document.querySelector('#world')
    world.requestPointerLock = () => {
      delete world.requestPointerLock
      document.dispatchEvent(new Event('pointerlockerror'))
      return Promise.reject(new Error('Unlock cooldown'))
    }
    document.exitPointerLock()
  })
  await page.locator('#panel.menu[open]').waitFor({ timeout: 2500 })
  await checkGarnets(page.locator('#panel.menu .primary'))
  await page.locator('#panel.menu .primary').click()
  await page.waitForFunction(() => !!document.pointerLockElement)
  assert.equal(
    await page.evaluate(() =>
      Object.getOwnPropertyDescriptor(Document.prototype, 'pointerLockElement').get.call(document)
    ),
    null,
    'Only the simulated lock may be active'
  )
  await press('Escape')
  assert(await page.locator('#panel.menu[open]').isVisible())
  await page.locator('#panel.menu .primary').click()
  await page.waitForTimeout(250)
  await press('p')
  await openMixer()
  await mixer.locator('[data-do=preview-combat]').click()
  await press('Escape')
  await page.locator('#panel.menu .primary').click()
  await page.waitForTimeout(250)
  assert.equal((await state()).turn, 0)
  const viewPrefs = () => page.evaluate(() => JSON.parse(localStorage.getItem('hollow-crown.mouse.1')))
  const wheel = async (delta) => {
    await page.mouse.wheel(0, delta)
    await page.waitForTimeout(300)
  }
  await wheel(120)
  assert.equal((await viewPrefs()).thirdPerson, true)
  await wheel(120)
  await wheel(120)
  assert.equal((await viewPrefs()).zoom, 3)
  await shot('zoom-far')
  await press('i')
  await wheel(-120)
  assert.equal((await viewPrefs()).zoom, 3)
  await press('i')
  await wheel(-120)
  await wheel(-120)
  assert.equal((await viewPrefs()).zoom, 1)
  await wheel(-120)
  assert.equal((await viewPrefs()).thirdPerson, false)
  assert.equal((await state()).turn, 0)
  await press('i')
  await shot('character')
  await press('m')
  await shot('map')
  await press('m')
  await press('w')
  assert.equal((await state()).turn, 1)
  assert.match(await page.locator('.dodge-tip').textContent(), /Hold W, A, S or D and tap Space to dodge/)
  assert.equal((await state()).dodgeTipShown, true)
  await shot('combat')
  assert.equal(await page.locator('#reticle.hot').count(), 1)
  for (let i = 0; i < 3 && !(await state()).kills; i++) await press('1')
  assert.equal((await state()).kills, 1)
  assert(!(await state()).levels[1].objects.some((o) => o.x === 13 && o.z === 21 && o.kind === 'saber'))
  await press('d')
  await press('d')
  await press('s')
  const priorGold = (await state()).gold
  await press('e')
  assert.equal((await state()).gold, priorGold + 8)
  await shot('pickup')
  await page.reload({ waitUntil: 'networkidle' })
  await checkTitle(page, 'Continue')
  await shot('title-resume')
  const beforePractice = await state()
  await encounter.press('Enter')
  assert.deepEqual(await state(), beforePractice)
  await page.locator('[data-do=new]').click()
  await page.locator('[data-do=previous]').click()
  await page.locator('[data-do=previous]').click()
  await page.locator('[data-do=practice-boss]').click()
  await page.locator('.sovereign').waitFor({ timeout: 3000 })
  await checkPortrait('Ranger')
  await press('.')
  assert.match(await page.locator('#warning').textContent(), /Cinderfall.*WASD \+ Space/)
  await page.keyboard.down('a')
  await page.keyboard.press('Space')
  await page.keyboard.up('a')
  await page.waitForTimeout(550)
  assert.equal(await page.locator('.dodge-meter .lit').count(), 0)
  assert.match(await page.locator('.sovereign').innerText(), /Recovering · 2 turns/i)
  await press('p')
  await page.locator('[data-do=retry-boss]').click()
  await page.waitForTimeout(450)
  assert.equal(await page.locator('.dodge-meter .lit').count(), 4)
  await press('p')
  await page.locator('[data-do=welcome]').click()
  await page.locator('[data-do=play]').waitFor({ timeout: 3000 })
  await checkTitle(page, 'Continue')
  assert.deepEqual(await state(), beforePractice)
  await play()
  assert.equal((await state()).gold, priorGold + 8)
  assert((await state()).pack.some((o) => o.kind === 'sword' && o.on))
  await press('p')
  await page.locator('[data-do=welcome]').click()
  assert.equal(await page.locator('[data-do=play]').textContent(), 'Continue')
  await page.locator('[data-do=new]').click()
  const beforePreview = await state()
  const preview = async (role, gear, stats) => {
    assert.equal(await page.locator('#panel').getAttribute('data-role'), role)
    assert.match(await page.locator('.hero-model').getAttribute('aria-label'), gear)
    assert.deepEqual(await page.locator('.base-stats b').allTextContents(), stats.map(String))
    assert(
      await page.locator('.hero-model').evaluate((c) =>
        c
          .getContext('2d')
          .getImageData(0, 0, c.width, c.height)
          .data.some((v) => v)
      )
    )
    await shot('class-' + role)
  }
  await preview('Warden', /Iron longsword and Scale mail/, [32, 12, 3, 3, 2])
  await page.locator('input[value=Veteran]').check()
  await checkGarnets(page.locator('.setup .difficulty input:checked + span'))
  await page.locator('#hero').fill('Rowan')
  await page.locator('#seed').fill('6')
  await page.locator('[data-do=previous]').click()
  await preview('Reaver', /Ash axe and Leather coat/, [40, 8, 1, 5, 0])
  await page.keyboard.press('ArrowLeft')
  await preview('Ranger', /Briar bow and Leather coat/, [22, 10, 1, 2, 1])
  await page.keyboard.press('ArrowLeft')
  await preview('Hexblade', /Glass saber and Leather coat/, [18, 28, 1, 0, 6])
  await page.locator('[data-do=next]').click()
  await page.keyboard.press('ArrowLeft')
  assert.deepEqual(await state(), beforePreview)
  assert.match(await page.locator('.mode-stats').textContent(), /130%/)
  await shot('difficulty')
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('difficulty-phone')
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.locator('[data-do=start-Hexblade]').click()
  await page.waitForTimeout(520)
  await shot('commission')
  assert.match(await page.locator('.oath').textContent(), /depth 10/)
  assert.deepEqual(await state(), beforePreview)
  assert.match(await page.locator('.oath h3').textContent(), /Rowan/)
  await page.keyboard.press('Enter')
  await page.waitForTimeout(230)
  assert.equal((await state()).name, 'Rowan')
  assert.equal((await state()).seed, 6)
  assert.equal((await state()).role, 'Hexblade')
  await checkPortrait('Hexblade')
  assert.equal((await state()).difficulty, 'Veteran')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(250)
  await shot('mobile')
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.waitForTimeout(250)
  await shot('wide')
  await page.keyboard.press('2')
  await page.waitForTimeout(66)
  await shot('lightning')
  await page.waitForTimeout(420)
  assert.equal((await state()).mp, 24)
  await page.keyboard.press('4')
  await page.waitForTimeout(375)
  await shot('drink')
  await page.waitForTimeout(800)
  assert.equal((await state()).mp, 28)
  const fixture = new Game(6)
  await page.addInitScript(() => {
    const fixture = sessionStorage.getItem('test-fixture')
    if (fixture) {
      localStorage.setItem('hollow-crown.run.1', fixture)
      sessionStorage.removeItem('test-fixture')
    }
  })
  async function loadScene(name, source = fixture) {
    source.reveal()
    await page.evaluate((s) => sessionStorage.setItem('test-fixture', JSON.stringify(s)), source.s)
    await page.reload({ waitUntil: 'networkidle' })
    await play()
    await page.waitForTimeout(250)
    await shot(name)
  }
  const archer = new Game(29, 'Ranger')
  archer.f.mobs = [{ kind: 'knight', x: 14, z: 19, max: 52, hp: 52, energy: 0, frozen: 8 }]
  for (const k of ['briar', 'yew', 'emberbow']) {
    archer.s.pack[0].kind = k
    archer.s.practice[k] = 2
    await loadScene('ranger-' + k, archer)
    await checkPortrait('Ranger')
    await page.keyboard.press('1')
    await page.waitForTimeout(115)
    await shot('ranger-draw-' + k)
    await page.waitForTimeout(400)
    const fired = await state()
    assert.equal(fired.turn, 1)
    assert.equal(fired.mp, archer.s.mp)
    assert(fired.levels[1].mobs[0].hp < 52)
  }
  await press('v')
  await page.waitForTimeout(450)
  await page.keyboard.press('1')
  await page.waitForTimeout(140)
  await shot('ranger-third')
  await press('v')
  const blade = new Game(42)
  const beltTest = new Game(19)
  beltTest.f.mobs = [{ kind: 'knight', x: 14, z: 21, hp: 48, max: 48, energy: 0 }]
  await loadScene('empty-belt', beltTest)
  const liveBar = page.locator('#hud .belt')
  const lastSlot = page.locator('[data-do=quick9]')
  const fullSize = (await page.locator('[data-do=quick0]').boundingBox()).width
  const compactBar = (await liveBar.boundingBox()).width
  for (const element of [liveBar, lastSlot]) {
    const background = await element.evaluate((el) => {
      const style = getComputedStyle(el)
      return [style.backgroundImage, style.backgroundColor, style.boxShadow]
    })
    assert.deepEqual(background, ['none', 'rgba(0, 0, 0, 0)', 'none'])
  }
  const checkCompact = async () => {
    const slot = await lastSlot.boundingBox()
    assert(Math.abs(slot.width - fullSize / 2) < 1 && slot.height === slot.width)
    assert((await lastSlot.evaluate((el) => Number(getComputedStyle(el).opacity))) < 1)
  }
  await checkCompact()
  await press('i')
  const editorWidths = await page
    .locator('.belt-editor .slot')
    .evaluateAll((slots) => slots.map((slot) => slot.getBoundingClientRect().width))
  assert.equal(editorWidths.length, 10)
  assert(Math.max(...editorWidths) - Math.min(...editorWidths) < 1)
  await page.locator('[data-do=item5]').click()
  await page.locator('[data-do=bind9]').click()
  await press('i')
  assert.equal((await lastSlot.boundingBox()).width, fullSize)
  assert((await liveBar.boundingBox()).width > compactBar)
  await press('0')
  assert.equal((await state()).turn, 1)
  assert.equal(await lastSlot.getAttribute('title'), 'Empty')
  await checkCompact()
  assert.equal((await liveBar.boundingBox()).width, compactBar)
  await press('h')
  const lastKey = page.locator('[data-hotkey="9"]')
  assert.equal(await lastKey.locator('option[value=w]').count(), 0)
  await lastKey.selectOption('q')
  await page.locator('[data-mouse=headBob]').uncheck()
  await page.locator('[data-mouse=left]').selectOption('9')
  await page.reload({ waitUntil: 'networkidle' })
  await play()
  await press('h')
  assert.equal(await lastKey.inputValue(), 'q')
  assert.equal(await page.locator('[data-mouse=headBob]').isChecked(), false)
  assert.equal(await page.locator('[data-mouse=left]').inputValue(), '9')
  await page.locator('[data-mouse=left]').selectOption('0')
  await page.locator('[data-mouse=headBob]').check()
  await press('i')
  await page.locator('[data-spell=bolt]').click()
  await page.locator('[data-do=bind9]').click()
  await press('i')
  assert.equal(await page.locator('[data-do=quick9] b').textContent(), 'Q')
  await press('q')
  assert.equal((await state()).mp, 8)
  await press('h')
  await page.locator('[data-do=reset-keys]').click()
  assert.equal(await lastKey.inputValue(), '0')
  blade.f.objects.push({ x: 14, z: 22, kind: 'saber' })
  blade.f.mobs = []
  await loadScene('saber-test', blade)
  assert.equal(await page.locator('#prompt .upgrade').textContent(), '(+1)')
  await press('e')
  const pickedUp = (await state()).pack
  assert(pickedUp.some((o) => o.kind === 'sword' && o.on))
  const saberIndex = pickedUp.findIndex((o) => o.kind === 'saber' && !o.on)
  assert(saberIndex >= 0)
  await press('i')
  const itemMenu = page.locator('.item-menu:popover-open')
  const rightClickItem = (index) => page.locator('[data-do=item' + index + ']').click({ button: 'right' })
  await rightClickItem(4)
  assert.deepEqual(await itemMenu.getByRole('menuitem').allTextContents(), ['Eat', 'Drop'])
  const itemDetails = page.locator('#panel .detail h3')
  assert.equal(await itemDetails.innerText(), 'Travel bread')
  await press('Escape')
  assert(await itemMenu.isHidden())
  assert.equal(await itemDetails.innerText(), 'Travel bread')
  assert(await page.locator('.grid').isVisible())
  assert.equal((await state()).turn, 1)
  await rightClickItem(saberIndex)
  await itemMenu.getByRole('menuitem', { name: 'Equip' }).click()
  assert((await state()).pack.some((o) => o.kind === 'saber' && o.on))
  await rightClickItem(4)
  await itemMenu.getByRole('menuitem', { name: 'Eat' }).click()
  assert.equal((await state()).pack[4].n, 2)
  assert.equal((await state()).turn, 3)
  const armor = new Game(42)
  armor.f.mobs = []
  armor.f.objects.unshift({ x: 14, z: 22, kind: 'hide', bonus: 1 })
  await loadScene('armor-comparison', armor)
  assert.equal(await page.locator('#prompt .downgrade').textContent(), '(-1)')
  const collection = new Game(21)
  collection.s.pack = Object.keys(treasures).map((kind) => ({ kind, on: kind === 'trident' }))
  collection.f.mobs = []
  await loadScene('tide-fork', collection)
  await press('i')
  const portraits = await page.locator('.grid img').evaluateAll((images) => images.map((img) => img.src))
  assert.equal(new Set(portraits).size, Object.keys(treasures).length)
  const previewGear = () => page.locator('.mirror canvas').getAttribute('aria-label')
  assert.match(await previewGear(), /Tide fork and a tunic/)
  const inventoryItem = (kind) =>
    page.locator('[data-do=item' + collection.s.pack.findIndex((o) => o.kind === kind) + ']')
  await inventoryItem('fang').click()
  await shot('loot')
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('pack-phone')
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.locator('[data-do=use]').click()
  assert((await state()).pack.some((o) => o.kind === 'fang' && o.on))
  assert.match(await previewGear(), /Viper fang/)
  await inventoryItem('scout').click()
  await page.locator('[data-do=use]').click()
  assert.match(await previewGear(), /Viper fang and Wayfarer coat/)
  await shot('equipped')
  await page.locator('[data-do=use]').click()
  assert.match(await previewGear(), /Viper fang and a tunic/)
  await page.locator('[data-do=view]').click()
  assert.equal((await state()).turn, 3)
  await press('i')
  await shot('third-person')
  const facing = () => page.locator('#compass').evaluate((c) => c.toDataURL())
  const originalFacing = await facing()
  const rightButton = { button: 'right' }
  await page.mouse.down(rightButton)
  await page.waitForTimeout(250)
  await page.evaluate(() =>
    window.dispatchEvent(new MouseEvent('mousemove', { movementX: 724, movementY: -65, buttons: 2 }))
  )
  await page.waitForTimeout(280)
  assert.equal(await facing(), originalFacing)
  assert.equal(await page.locator('body.orbiting').count(), 1)
  await shot('orbit')
  await page.mouse.up(rightButton)
  await page.waitForTimeout(500)
  assert.equal(await page.locator('body.orbiting').count(), 0)
  assert.equal(await facing(), originalFacing)
  assert.equal((await state()).turn, 3)
  await page.mouse.down(rightButton)
  await press('i')
  await page.mouse.up(rightButton)
  assert.equal((await state()).turn, 3)
  await press('i')
  await page.reload({ waitUntil: 'networkidle' })
  await play()
  await press('i')
  assert.equal(await page.locator('[data-do=view]').textContent(), 'Third person')
  await press('i')
  await press('w')
  await press('1')
  await press('v')
  assert.equal((await state()).turn, 5)
  assert.equal((await state()).z, 22)
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage.getItem('hollow-crown.mouse.1')).thirdPerson),
    false
  )
  await page.waitForTimeout(760)
  await shot('fang')
  const magic = new Game(3)
  magic.enter(4)
  magic.s.pack.push({ kind: 'shard' })
  magic.f.mobs = [{ kind: 'moth', x: 14, z: 21, hp: 32, max: 32, energy: 0 }]
  await loadScene('spell-test', magic)
  await press('i')
  await page.locator('[data-do=item6]').click()
  await shot('spell-choice')
  const dragToSlot = (item, slot) =>
    page
      .locator('[data-do=item' + item + ']')
      .dragTo(page.locator('[data-do=bind' + (slot - 1) + ']'), { timeout: 4000 })
  await dragToSlot(5, 5)
  assert.equal((await state()).shortcuts[4], 'map')
  await page.locator('[data-do=reset-belt]').click()
  assert(!(await state()).shortcuts)
  await dragToSlot(6, 2)
  await shot('spell-ready')
  assert.equal(await page.locator('#magic-choice').inputValue(), 'shard')
  assert.equal((await state()).turn, 0)
  await press('i')
  await press('.')
  await shot('volley')
  assert.match(await page.locator('#warning').textContent(), /Roll through with W \+ Space/)
  // Preserve the aim established before opening the inventory.
  await page.mouse.down({ button: 'right' })
  await page.mouse.up({ button: 'right' })
  await page.waitForTimeout(540)
  assert.equal((await state()).levels[4].mobs[0].frozen, 4)
  assert.equal((await state()).mp, 12)
  assert.equal((await state()).turn, 2)
  assert.equal(await page.locator('[data-do=quick1]').getAttribute('title'), 'Lightning bolt')
  const hallway = new Game(12, 'Ranger')
  hallway.enter(2)
  hallway.f.mobs = [{ kind: 'ray', x: 14, z: 21, hp: 30, max: 30, energy: 0 }]
  hallway.act('wait')
  await loadScene('forward-roll', hallway)
  await page.keyboard.down('w')
  await page.keyboard.press('Space')
  await page.keyboard.up('w')
  await page.waitForTimeout(450)
  const rolled = await state()
  assert.equal(rolled.z, 20)
  assert.equal(rolled.hp, hallway.s.hp)
  assert.equal(rolled.mp, hallway.s.mp)
  assert.equal(rolled.turn, 2)
  const learned = new Game(6, 'Hexblade')
  learned.s.ice = true
  learned.s.log = Array.from({ length: 55 }, (_, i) => 'Test journal entry ' + i)
  learned.f.mobs = [{ kind: 'knight', x: 14, z: 21, hp: 48, max: 48, energy: 0 }]
  await loadScene('learned', learned)
  await press('i')
  const spell = (kind) => page.locator('[data-spell=' + kind + ']')
  const destination = (number) => page.locator('[data-do=bind' + (number - 1) + ']')
  await spell('bolt').dragTo(destination(2), { timeout: 4000 })
  await spell('ice').dragTo(destination(3), { timeout: 4000 })
  assert.equal((await state()).turn, 0)
  assert.equal((await state()).shortcuts[1], 'bolt')
  assert.equal((await state()).shortcuts[2], 'ice')
  await shot('spellbook')
  for (const width of [1366, 390, 320]) {
    await page.setViewportSize({ width, height: width === 1366 ? 768 : 844 })
    const size = await page.locator('#panel').boundingBox()
    const nav = await page.locator('nav').boundingBox()
    for (const tab of ['map', 'journal', 'controls', 'character']) {
      await page.locator('nav [data-do=' + tab + ']').click({ timeout: 3000 })
      assert.deepEqual(await page.locator('#panel').boundingBox(), size)
      assert.deepEqual(await page.locator('nav').boundingBox(), nav)
      const overflow = await page.locator('.page-content').evaluate((el) => el.scrollWidth - el.clientWidth)
      assert.equal(overflow, 0, tab + ' at ' + width)
      if (width === 1366) await shot('tab-' + tab)
    }
    if (width === 390) await shot('spellbook-mobile')
  }
  await spell('ice').click()
  await destination(4).click()
  assert.equal((await state()).shortcuts[3], 'ice')
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.reload({ waitUntil: 'networkidle' })
  await play()
  await press('3')
  assert.equal((await state()).mp, 21)
  assert.equal((await state()).levels[1].mobs[0].frozen, 2)
  await press('2')
  assert.equal((await state()).mp, 17)
  assert.equal((await state()).turn, 2)
  const vault = new Game(34, 'Hexblade')
  vault.f.mobs = []
  vault.f.objects.push({ x: 14, z: 22, kind: 'chest', inside: 'emberBook' })
  vault.s.hunger = 41
  await loadScene('coffer', vault)
  await page.keyboard.press('e')
  await page.waitForTimeout(304)
  await page.keyboard.press('e')
  assert.equal((await state()).turn, 0)
  assert(!(await state()).pack.some((v) => v.kind === 'emberBook'))
  await shot('lid')
  await page.waitForTimeout(300)
  await shot('treasure')
  await page.waitForTimeout(785)
  assert.equal((await state()).turn, 1)
  assert.equal((await state()).pack.filter((v) => v.kind === 'emberBook').length, 1)
  assert.equal(
    await page
      .locator('.meter.food.low')
      .innerText()
      .then((t) => t.replace(/\s/g, '')),
    '40/350'
  )
  await press('i')
  await page.locator('[data-do=item6]').click()
  await shot('new-book')
  await rightClickItem(6)
  await shot('book-menu')
  await itemMenu.getByRole('menuitem', { name: 'Read' }).click()
  assert((await state()).learned.includes('fireball'))
  await page.waitForSelector('body.reading', { state: 'attached', timeout: 1500 })
  await page.keyboard.press('Space')
  await page.waitForTimeout(923)
  await shot('reading')
  await page.waitForSelector('body:not(.reading)', { state: 'attached', timeout: 3600 })
  assert.equal((await state()).turn, 2)
  const wizard = new Game(3, 'Hexblade')
  wizard.f.mobs = [{ kind: 'knight', x: 14, z: 20, hp: 76, max: 76, energy: 0 }]
  wizard.s.hp = 5
  wizard.s.learned = ['ice', 'fireball', 'healing', 'teleport']
  wizard.s.pack.push(...['book', 'emberBook', 'lifeBook', 'riftBook'].map((kind) => ({ kind })))
  await loadScene('mage', wizard)
  assert(await page.locator('#shade.wounded:not(.critical)').isVisible())
  await press('i')
  for (const [id, slot] of [
    ['fireball', 2],
    ['healing', 3],
    ['teleport', 4],
  ]) {
    await page
      .locator('[data-spell=' + id + ']')
      .dragTo(page.locator('[data-do=bind' + (slot - 1) + ']'), { timeout: 3500 })
  }
  await shot('five-spells')
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('five-mobile')
  await page.setViewportSize({ width: 1366, height: 768 })
  await press('i')
  for (const [key, spellName, ms] of [
    ['2', 'fireball', 124],
    ['3', 'healing', 235],
    ['4', 'teleport', 139],
  ]) {
    await page.keyboard.press(key)
    await page.waitForTimeout(ms)
    await shot(spellName)
    await page.waitForTimeout(560)
  }
  assert.equal((await state()).mp, 7)
  assert.equal((await state()).hp, 15)
  assert.equal(await page.locator('#shade.wounded').count(), 0)
  assert.equal((await state()).z, 18)
  assert.equal((await state()).turn, 3)
  const walker = new Game(5, 'Reaver')
  walker.f.mobs = []
  await loadScene('walk-start', walker)
  await checkPortrait('Reaver')
  assert.equal(classPortraits.size, 4)
  await page.keyboard.down('w')
  await page.waitForTimeout(798)
  await page.keyboard.up('w')
  await page.waitForTimeout(460)
  const walked = await state()
  assert(walked.turn >= 3)
  assert.equal(walked.z, 23 - walked.turn)
  assert.equal(walked.hunger, walker.s.hunger - walked.turn)
  const views = []
  for (let depth = 1; depth <= 12; depth++) {
    const source = new Game(11, 'Warden', 'Aldric', 'Nightmare')
    source.enter(depth)
    const native = source.f.mobs.find((m) => m.kind === populations[source.biome - 1][0])
    Object.assign(native, { x: 14, z: 21 })
    source.f.mobs = [native]
    await loadScene('depth-' + depth, source)
    views.push(await page.screenshot({ type: 'jpeg', quality: 90 }))
    await press('w')
    await shot('native-' + depth)
  }
  const gallery = await browser.newPage({ viewport: { width: 1280, height: 2160 } })
  await gallery.setContent(
    '<style>body{margin:0;display:grid;grid-template-columns:1fr 1fr;background:#141117}img{width:640px;height:360px}</style>' +
      views.map((frame) => '<img src="data:image/jpeg;base64,' + frame.toString('base64') + '">').join('')
  )
  await gallery.screenshot({ path: 'test-output/depths.jpg', quality: 93 })
  await gallery.close()
  const rescue = new Game(16)
  rescue.enter(3)
  rescue.f.mobs = []
  const pup = rescue.f.objects.find((o) => o.kind === 'hound')
  Object.assign(rescue.s, { x: pup.x, z: pup.z + 1 })
  await loadScene('pup', rescue)
  await press('e')
  assert.equal((await state()).pet.mode, 'defensive')
  await shot('hound-joined')
  const introduction = page.locator('#panel.hound[open]')
  assert.match(await introduction.innerText(), /Defensive/i)
  assert.match(await introduction.innerText(), /Aggressive/i)
  await introduction.locator('[data-do=character]').click()
  await page.locator('[data-do=pet-aggressive]').click({ timeout: 3000 })
  assert.equal((await state()).turn, 1)
  await page.locator('[data-do=pet-carry]').click({ timeout: 3000 })
  await press('i')
  await shot('companion')
  assert.equal((await state()).pack.find((o) => o.kind === 'hound').mode, 'aggressive')
  await page.reload({ waitUntil: 'networkidle' })
  await play()
  await press('i')
  await page.locator('[data-do=pet-release]').click({ timeout: 3000 })
  assert.equal((await state()).pet.mode, 'aggressive')
  assert.equal(await introduction.count(), 0)
  for (const kind of ['rune', 'axe']) {
    fixture.s.pack[0].kind = kind
    await loadScene(kind)
  }
  fixture.s.pack[0].kind = 'sword'
  const goblin = fixture.f.mobs[0]
  goblin.z = 22
  await loadScene('goblin')
  await press('i')
  await page.locator('[data-do=item4]').click()
  for (const key of ['w', '1', '2', 'e', '5', '.']) await page.keyboard.press(key)
  await page.mouse.click(25, 25, { button: 'right' })
  await page.mouse.click(25, 25)
  assert.equal((await state()).turn, 0)
  await page.locator('[data-do=use]').click()
  await page.mouse.click(500, 350)
  await page.waitForTimeout(316)
  await shot('bread')
  await page.waitForTimeout(670)
  const afterEat = await state()
  assert.equal(afterEat.turn, 1)
  assert.equal(afterEat.pack[4].n, 2)
  assert.deepEqual(afterEat.practice, {})
  assert.equal(afterEat.levels[1].mobs[0].hp, goblin.hp)
  fixture.s.pet = { kind: 'hound', x: 14, z: 22 }
  goblin.x = 12
  await loadScene('creature-hound')
  delete fixture.s.pet
  goblin.x = 14
  for (const kind of ['newt', 'spider', 'knight', 'wraith', 'king']) {
    Object.assign(goblin, { kind, energy: 6, hp: 2 })
    await loadScene('creature-' + kind)
    await page.keyboard.press('.')
    await page.waitForTimeout(138)
    await shot('attack-' + kind)
    await page.waitForTimeout(302)
    await page.keyboard.press('2')
    await page.waitForTimeout(448)
    assert.equal((await state()).kills, 1)
    await shot('fallen-' + kind)
  }
  Object.assign(goblin, { kind: 'goblin', energy: 0, hp: 10, z: 21 })
  fixture.enter(2)
  const hole = fixture.f.objects.find((o) => o.kind === 'down')
  fixture.f.mobs = []
  Object.assign(fixture.s, { x: hole.x, z: hole.z + 1, yaw: 0 })
  await loadScene('pit')
  await page.keyboard.press('e')
  await page.waitForTimeout(552)
  await shot('descending')
  await page.keyboard.press('w')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(2050)
  assert(await page.locator('#panel.menu[open]').isVisible())
  assert.equal((await state()).depth, 3)
  assert.equal((await state()).turn, 1)
  fixture.enter(3)
  fixture.s.yaw = Math.PI
  await loadScene('ladder-up')
  await page.keyboard.press('e')
  await page.waitForTimeout(722)
  await shot('ascending')
  await page.waitForTimeout(1950)
  assert.equal((await state()).depth, 2)
  await shot('returned')
  fixture.enter(3)
  fixture.s.yaw = 0
  const trader = fixture.f.objects.find((o) => o.kind === 'merchant')
  Object.assign(fixture.s, { x: trader.x, z: trader.z + 1, gold: 15 })
  await loadScene('trader')
  await press('e')
  await page.mouse.move(8, 8)
  await shot('trader-buy')
  await page.locator('[data-do=buy-maul]').click()
  assert(await page.locator('.deal [value=accept]').isDisabled())
  await shot('trader-gear')
  await page.locator('.deal [value=cancel]').click()
  const buy = page.locator('[data-do=buy-heal]')
  const turn = (await state()).turn
  await buy.hover()
  assert.match(await page.locator('.quote').innerText(), /8 gold left/)
  await buy.click({ timeout: 3000 })
  await shot('confirm-buy')
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('deal-phone')
  await page.setViewportSize({ width: 1366, height: 768 })
  assert.equal((await state()).turn, turn)
  await press('Escape')
  assert.equal((await state()).gold, 15)
  await buy.click()
  await page.locator('.deal [value=accept]').click()
  await page.locator('.deal').waitFor({ state: 'detached' })
  assert.equal((await state()).turn, turn + 1)
  assert.equal((await state()).gold, 8)
  await page.locator('[data-do=barter]').click()
  await shot('trader-sell')
  assert.equal(await page.locator('[data-do=sell-0]').count(), 0)
  const sell = page.locator('[data-do=sell-2]')
  await sell.click()
  await page.locator('.deal [value=cancel]').click()
  assert.equal((await state()).turn, turn + 1)
  await sell.click()
  await page.locator('.deal [value=accept]').click()
  await page.locator('.deal').waitFor({ state: 'detached' })
  assert.equal((await state()).turn, turn + 2)
  assert.equal((await state()).gold, 11)
  assert.equal((await state()).pack[2].n, 2)
  assert.equal((await state()).turn, 2)
  assert.match(await page.locator('.receipt').textContent(), /Sold Crimson flask/)
  await page.locator('[data-do=wares]').click()
  assert.equal(await page.locator('[data-do=buy-heal]').count(), 0)
  const shrine = new Game(4)
  shrine.f.mobs = []
  shrine.s.hp = 12
  shrine.f.objects.unshift({ kind: 'altar', x: 14, z: 22 })
  await loadScene('sanctuary', shrine)
  await press('e')
  await shot('blessing')
  assert.equal((await state()).effects.ward, 15)
  assert.equal(await page.locator('.combat-status .effect-meter.ward small').textContent(), '15t')
  await page.waitForTimeout(550)
  await shot('blessing-ward')
  const additions = new Game(11, 'Hexblade')
  additions.s.learned = ['lance', 'aegis', 'siphon']
  additions.f.mobs = [21, 22].map((z) => ({
    kind: 'knight',
    x: 14,
    z,
    energy: 0,
    max: 68,
    hp: 68,
    frozen: 9,
  }))
  for (const [i, weapon] of ['pike', 'crozier', 'khopesh'].entries()) {
    additions.s.pack[0].kind = weapon
    additions.assign(9, additions.s.learned[i])
    await loadScene(weapon, additions)
    await page.keyboard.press('0')
    await page.waitForTimeout(175)
    await shot('cast-' + additions.s.learned[i])
    assert.equal((await state()).turn, 1)
    if (additions.s.learned[i] === 'aegis') {
      const shield = page.locator('.combat-status .effect-meter.aegis')
      assert.equal(await shield.locator('b').textContent(), '9')
      assert.equal(await shield.locator('small').textContent(), '3t')
      // The screenshot above is mid-cast. Let the 410 ms gesture finish.
      await page.waitForTimeout(275)
      await press('.')
      assert.equal(await shield.locator('small').textContent(), '2t')
      await press('.')
      await press('.')
      assert.equal(await shield.count(), 0)
    }
  }
  fixture.enter(8)
  const boss = fixture.f.mobs.find((o) => o.kind === 'king')
  Object.assign(fixture.s, { x: boss.x, z: boss.z + 1 })
  await loadScene('king')
  await checkLabel('.sovereign')
  await press('.')
  assert.match(await page.locator('#warning').textContent(), /Cinderfall/)
  await shot('king-windup')
  await page.keyboard.press('a')
  await page.waitForTimeout(223)
  await shot('king-impact')
  boss.hp = Math.floor(boss.max / 2)
  await loadScene('king-phase', fixture)
  await press('.')
  await shot('king-enraged')
  assert.match(await page.locator('#warning').textContent(), /Soul tithe/)
  await press('1')
  assert((await state()).log.some((line) => line.includes('averted')))
  const charging = new Game(17, 'Ranger')
  charging.enter(8)
  const charger = charging.f.mobs.find((m) => m.kind === 'king')
  Object.assign(charging.s, { x: charger.x, z: charger.z + 4 })
  charger.nextRite = 'charge'
  charging.act('wait')
  await loadScene('royal-charge', charging)
  assert.match(await page.locator('#warning').textContent(), /Royal Charge.*WASD \+ Space/)
  await page.keyboard.down('d')
  await page.keyboard.press('Space')
  await page.keyboard.up('d')
  await page.waitForTimeout(750)
  const dodged = await state()
  assert.equal(dodged.turn, 2)
  assert.equal(dodged.x, charger.x + 3)
  assert.equal(dodged.hp, dodged.max)
  assert.match(await page.locator('.sovereign').innerText(), /Stunned · 2 turns/i)
  charging.s.dodgeReady = dodged.dodgeReady
  await loadScene('charge-cooldown', charging)
  assert.equal(await page.locator('#warning').textContent(), 'Royal Charge · Sidestep the line')
  const crownRun = new Game(14)
  crownRun.enter(7)
  crownRun.f.mobs = []
  crownRun.enter(8)
  crownRun.f.mobs = []
  crownRun.f.objects.unshift({ kind: 'crown', x: 14, z: 22 })
  await loadScene('crown-found', crownRun)
  await press('e')
  await shot('crown-claimed')
  assert.match(await page.locator('.coronation').innerText(), /depth 1/)
  await press('w')
  assert.equal((await state()).turn, 1)
  await page.locator('.coronation .primary').click()
  await page.reload({ waitUntil: 'networkidle' })
  await play()
  assert.match(await page.locator('.return-goal').innerText(), /depth 1/i)
  await press('s')
  await press('e')
  await page.waitForTimeout(2200)
  const upper = (await state()).levels[7]
  assert.equal(upper.threat, 9)
  assert.equal(upper.mobs.length, 9)
  await shot('crown-ascent')
  fixture.s.hp = 1
  fixture.s.effects.poison = 2
  await loadScene('final-turn')
  assert(await page.locator('#shade.critical.poisoned').isVisible())
  await press('.')
  await page.locator('[data-do=scores]').click({ timeout: 2500 })
  assert.equal(await page.locator('.record').count(), 1)
  await shot('scores')
  await page.reload({ waitUntil: 'networkidle' })
  await page.locator('[data-do=scores]').click({ timeout: 2500 })
  assert.equal(await page.locator('.record').count(), 1)
  const home = new Game(23)
  const stair = home.f.objects.find((o) => o.kind === 'up')
  home.f.mobs = []
  Object.assign(home.s, { x: stair.x, z: stair.z })
  home.s.pack.push({ kind: 'crown' }, { kind: 'hound' })
  await loadScene('home', home)
  await press('e')
  assert.equal((await state()).end, 'won')
  await page.waitForSelector('#homecoming.salute', { timeout: 11500 })
  await page.waitForTimeout(940)
  await shot('victory')
  await page.locator('#homecoming button').click()
  await page.locator('#panel.end[open]').waitFor({ timeout: 3000 })
  await page.locator('[data-do=scores]').click()
  assert.equal(await page.locator('.record').count(), 2)
  const standalone = 'play/NetHack FPS II.html'
  if (existsSync(standalone)) {
    await page.goto(pathToFileURL('index.html').href, { waitUntil: 'commit' })
    await page.waitForURL(pathToFileURL(standalone).href, { timeout: 5000 })
    await play()
    await page.waitForSelector('.belt', { timeout: 5000 })
    assert(
      await page.evaluate(() =>
        [...document.fonts].some((font) => font.family.includes('Jersey') && font.status === 'loaded')
      )
    )
    await press('w')
    assert.equal((await state()).turn, 1)
    await shot('standalone')
    await page.waitForFunction(() => document.pointerLockElement === document.querySelector('#world'), null, {
      timeout: 2500,
    })
    assert.equal((await state()).turn, 1)
    const heading = await page.locator('#compass').evaluate((c) => c.toDataURL())
    await page.mouse.move(725, 350, { steps: 4 })
    await page.waitForTimeout(200)
    assert.equal(
      await page.locator('#compass').evaluate((c, before) => c.toDataURL() !== before, heading),
      true,
      'mouse movement without dragging should turn the camera'
    )
    await page.mouse.click(665, 350)
    await page.waitForTimeout(450)
    assert.equal((await state()).turn, 2)
    await press('i')
    assert.equal(await page.evaluate(() => !!document.pointerLockElement), false)
    await press('i')
    await page.waitForFunction(() => !!document.pointerLockElement, null, { timeout: 2500 })
    await press('h')
    await shot('controls')
    const left = page.locator('[data-mouse=left]')
    const right = page.locator('[data-mouse=right]')
    assert.equal(await left.inputValue(), '0')
    assert.equal(await right.inputValue(), '1')
    await left.selectOption('1')
    await right.selectOption('0')
    await page.reload({ waitUntil: 'networkidle' })
    await play()
    await press('h')
    assert.equal(await left.inputValue(), '1')
    assert.equal(await right.inputValue(), '0')
    await press('h')
    await page.waitForFunction(() => !!document.pointerLockElement, null, { timeout: 2500 })
    await page.mouse.click(665, 350, { button: 'right' })
    await page.waitForTimeout(450)
    assert.equal((await state()).turn, 3)
    assert.equal((await state()).mp, 12)
  }
  const embedded = await gamePage(browser, {}, false)
  await embedded.goto(server.resolvedUrls.local[0], { waitUntil: 'networkidle' })
  // In fallback mode movement starts at the last click on the opening scroll.
  const playButton = await play(embedded)
  const x = playButton.x + playButton.width / 2 + 40,
    y = playButton.y + playButton.height / 2
  await embedded.mouse.move(x, y, { steps: 4 })
  await embedded.mouse.click(x, y, { button: 'right' })
  await embedded.waitForTimeout(400)
  const readEmbedded = () => embedded.evaluate(() => JSON.parse(localStorage.getItem('hollow-crown.run.1')))
  const cast = await readEmbedded()
  assert.equal(cast.turn, 1)
  assert.equal(cast.mp, 8)
  assert(Math.abs(cast.yaw) > 0.05)
  await embedded.keyboard.down('Space')
  await embedded.waitForTimeout(210)
  await embedded.screenshot({ path: 'test-output/jump.jpg' })
  await embedded.waitForTimeout(480)
  await embedded.keyboard.down('Space')
  await embedded.keyboard.up('Space')
  const jumped = await readEmbedded()
  assert.equal(jumped.turn, 2)
  assert.equal(jumped.x, cast.x)
  assert.equal(jumped.z, cast.z)
  assert.deepEqual(jumped.practice, cast.practice)
  await embedded.keyboard.press('Escape')
  await embedded.locator('#panel.menu[open]').waitFor({ timeout: 2500 })
  await embedded.close()
  const phone = await gamePage(browser, {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  phone.on('pageerror', (e) => errors.push(e.message))
  await phone.goto(server.resolvedUrls.local[0], { waitUntil: 'networkidle' })
  await checkTitle(phone, 'Start playing')
  await phone.screenshot({ path: 'test-output/title-phone.jpg' })
  await phone.locator('[data-do=taunt]').tap()
  assert.equal(await phone.evaluate(() => localStorage.getItem('hollow-crown.run.1')), null)
  await phone.locator('[data-do=play]').tap({ timeout: 3500 })
  await phone.waitForTimeout(520)
  await phone.screenshot({ path: 'test-output/prologue-phone.jpg' })
  await phone.locator('[data-do=descend]').tap({ timeout: 3500 })
  await phone.locator('[data-do=forward]').tap({ timeout: 3500 })
  await phone.waitForTimeout(440)
  assert.match(await phone.locator('.dodge-tip').textContent(), /Tap ⇠, ⇡, ⇣ or ⇢ to dodge/)
  await phone.locator('[data-do=swing]').tap({ timeout: 3500 })
  await phone.waitForTimeout(490)
  assert.equal(await phone.evaluate(() => JSON.parse(localStorage.getItem('hollow-crown.run.1')).turn), 2)
  await phone.screenshot({ path: 'test-output/touch.jpg' })
  await checkBelt(phone)
  await phone.setViewportSize({ width: 667, height: 375 })
  await checkBelt(phone)
  await phone.screenshot({ path: 'test-output/touch-landscape.jpg' })
  await phone.locator('#mini').tap()
  await phone.locator('#fullmap').waitFor({ timeout: 3000 })
  await phone.keyboard.press('Escape')
  await phone.locator('.links button').tap()
  await phone.locator('#panel.controls[open]').waitFor({ timeout: 3000 })
  await phone.addInitScript(() => {
    const scene = sessionStorage.getItem('test-fixture')
    if (scene) localStorage.setItem('hollow-crown.run.1', scene)
  })
  async function loadPhoneScene(source) {
    await phone.evaluate((s) => sessionStorage.setItem('test-fixture', JSON.stringify(s)), source.s)
    await phone.reload({ waitUntil: 'networkidle' })
    await play(phone)
  }
  await loadPhoneScene(hallway)
  assert.match(await phone.locator('#warning').textContent(), /Roll through with ⇡/)
  await phone.locator('[data-do=dodge-forward]').tap({ timeout: 3000 })
  await phone.waitForTimeout(450)
  const touchRoll = await phone.evaluate(() => JSON.parse(localStorage.getItem('hollow-crown.run.1')))
  assert.equal(touchRoll.z, 20)
  assert.equal(touchRoll.hp, hallway.s.hp)
  assert.equal(touchRoll.mp, hallway.s.mp)
  const duel = new Game(23, 'Hexblade')
  duel.enter(duel.s.crownDepth)
  const king = duel.f.mobs.find((m) => m.kind === 'king')
  Object.assign(duel.s, { x: king.x, z: king.z + 2 })
  king.nextRite = 'tide'
  duel.act('wait')
  await loadPhoneScene(duel)
  assert.equal(await phone.locator('#warning').textContent(), 'Ash tide · Tap Jump')
  for (const [width, height] of [
    [667, 375],
    [320, 640],
    [390, 844],
  ]) {
    await phone.setViewportSize({ width, height })
    await phone.waitForTimeout(200)
    const label = await phone.locator('.sovereign span').boundingBox()
    const warning = await phone.locator('#warning').boundingBox()
    assert(label.y + label.height <= warning.y, 'King health must clear the warning at ' + width)
  }
  await phone.screenshot({ path: 'test-output/king-touch.jpg', quality: 93 })
  await phone.locator('[data-do=jump]').tap({ timeout: 3000 })
  await phone.waitForTimeout(320)
  const afterJump = await phone.evaluate(() => JSON.parse(localStorage.getItem('hollow-crown.run.1')))
  assert.equal(afterJump.turn, 2)
  assert.equal(afterJump.hp, duel.s.hp)
  await phone.close()
  assert.deepEqual(errors, [])
  console.log(
    'Passed: themed floors, hound inventory, buying and selling, movement, combat, pickup, autosave, gear change, class selection, seed, magic, shop, standalone, simulated mouse capture, touch controls'
  )
} finally {
  await browser.close()
  server.httpServer.close()
}
