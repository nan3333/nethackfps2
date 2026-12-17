import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, items, roles, price, salePrice } from '../src/game.js'
import { treasures } from '../src/loot.js'
import { model, hand } from '../src/models.js'

const monster = (kind, x = 14, z = 22) => ({ kind, x, z, hp: 60, max: 60, energy: 0 })
function arena(...gear) {
  const g = new Game(22)
  g.s.pack = gear.map((kind) => ({ kind, on: true }))
  g.f.mobs = []
  g.roll = () => 1
  return g
}
function use(g, kind) {
  const item = { kind }
  g.add(item)
  return g.act('use', item)
}

test('All depths have stable local loot, rotating stock and single purchases across saves', () => {
  const found = new Set()
  for (let depth = 1; depth <= 12; depth++) {
    const stocks = new Set()
    for (let seed = 0; seed < 14; seed++) {
      const game = new Game(seed, 'Warden', 'Test', 'Nightmare')
      game.enter(depth)
      const trader = game.f.objects.find((o) => o.kind === 'merchant')
      const drops = game.f.objects.map((o) => o.inside).filter(Boolean)
      assert.equal(new Set(drops).size, 8)
      drops.forEach((k) => found.add(k))
      assert.equal(new Set(trader.stock).size, 8)
      stocks.add(trader.stock.join())
      for (const k of trader.stock) {
        assert(price(k) > 0 && price(k) > salePrice({ kind: k }))
      }
      const weapon = trader.stock[4]
      assert.equal(items[weapon][1], 'hand')
      assert(trader.stock.includes(trader.exclusive))
      assert(!drops.includes(trader.exclusive))
      assert.equal(trader.stock.slice(4, 7).filter((k) => drops.includes(k)).length, 2)
      const copy = new Game(seed, 'Hexblade', 'Test', depth < 8 ? 'Normal' : 'Nightmare')
      copy.enter(depth)
      assert.deepEqual(trader.stock, copy.f.objects.find((o) => o.kind === 'merchant').stock)
      game.f.mobs = []
      Object.assign(game.s, { x: trader.x, z: trader.z + 1, gold: price(weapon) })
      game.act('trade', weapon)
      assert.equal(game.s.gold, 0)
      assert.equal(game.s.pack.at(-1).kind, weapon)
      copy.restore(JSON.parse(JSON.stringify(game.s)))
      assert(!copy.nearby(0).stock.includes(weapon))
      copy.act('trade', { sell: copy.s.pack.at(-1) })
      assert.equal(copy.s.gold, Math.floor(price(weapon) / 2))
    }
    assert(stocks.size > 1)
  }
  for (const kind of Object.keys(treasures)) assert(found.has(kind))
})
test('All new models have finite geometry on the ground and in hand', () => {
  for (const [k, [, slot]] of Object.entries(treasures)) {
    const meshes = [model(k, null)]
    if (slot === 'hand') meshes.push(hand(null, k))
    for (const mesh of meshes)
      for (const attr of Object.values(mesh.geometry.attributes)) {
        assert(attr.count > 30 && attr.array.every(Number.isFinite), k)
      }
  }
})
test('Starter kits fit the saber, a spare set of plate and supplies before becoming burdened', () => {
  for (const role of Object.keys(roles)) {
    const g = new Game(1, role)
    for (const kind of ['saber', 'plate', 'food', 'heal', 'ring']) g.add({ kind })
    assert(g.load <= g.capacity)
    const normal = g.capacity
    g.f.mobs = []
    use(g, 'scout')
    assert.equal(g.capacity, normal + 12)
  }
})
test('Fang poison ticks exactly three times and Winter star freezes on every third hit', () => {
  const g = arena('fang'),
    m = monster('knight')
  g.f.mobs = [m]
  g.act('swing')
  assert.equal(m.hp, 52)
  g.act('wait')
  g.act('wait')
  assert.equal(m.hp, 48)
  assert.equal(m.venom, 0)
  g.s.pack[0].kind = 'rime'
  for (let i = 0; i < 3; i++) g.act('swing')
  assert.equal(m.frozen, 1)
})
test('Melee specialties cover heavy armor, splash damage, leech and critical builds', () => {
  const g = arena('maul', 'magnet'),
    m = monster('furnace'),
    b = monster('goblin', 13),
    c = monster('goblin', 15)
  g.f.mobs = [m, b, c]
  g.s.mp = 0
  g.act('swing')
  assert.equal(m.hp, 50)
  assert.equal(g.s.mp, 2)
  g.s.pack[0].kind = 'trident'
  g.act('swing')
  assert.deepEqual([b.hp, c.hp], [55, 60])
  g.s.pack[0].kind = 'cleaver'
  g.act('swing')
  assert.deepEqual([b.hp, c.hp], [51, 56])
  const f = arena('needle', 'iris', 'star')
  f.roll = (n) => (n === 4 ? 0 : 1)
  f.f.mobs = [{ ...monster('goblin'), frozen: 3 }]
  f.act('swing')
  assert.equal(f.f.mobs[0].hp, 35)
  f.s.hp = 9
  f.s.pack[0].kind = 'rapier'
  f.act('swing')
  assert.equal(f.s.hp, 14)
  f.s.pack[0].kind = 'reaper'
  f.s.pack[1].kind = 'hunger'
  f.f.mobs[0].hp = 12
  f.act('swing')
  assert.equal(f.s.hp, 18)
})
test('Reflections and venom kills do not skip the next attacker', () => {
  const g = arena('boiler', 'anvil')
  g.f.mobs = [monster('goblin'), monster('goblin', 13), monster('goblin', 15)]
  g.f.mobs.forEach((m) => (m.hp = 1))
  g.f.mobs[1].venom = 1
  assert.equal(g.armor, 7)
  g.act('wait')
  assert.equal(g.s.kills, 3)
})
test('Protective gear shields resources and absorbs blows, the phoenix only revives once', () => {
  const g = arena('ermine', 'coal')
  g.s.gold = 20
  g.f.mobs = [monster('mask'), monster('oracle', 15)]
  g.act('wait')
  assert.equal(g.s.gold, 20)
  assert.equal(g.s.mp, g.s.mana)
  g.f.mobs = [monster('goblin')]
  g.s.pack[0].kind = 'reef'
  const hp = g.s.hp
  g.act('wait')
  assert.equal(g.s.hp, hp)
  assert.equal(g.s.mp, g.s.mana - 1)
  g.f.mobs = []
  g.s.hp = 1
  g.s.effects.poison = 4
  g.act('wait')
  assert.equal(g.s.hp, 16)
  assert(!g.equipped('neck'))
  g.s.hp = 1
  g.act('wait')
  assert.equal(g.s.end, 'dead')
})
test('Pack magic respects targeting, charges, ice, lightning and undead damage', () => {
  const g = arena('crownfire')
  use(g, 'storm')
  assert.equal(g.s.turn, 0)
  const a = monster('bones'),
    b = monster('goblin', 13),
    c = monster('goblin', 15)
  g.f.mobs = [a, b, c]
  g.act('use', g.s.pack[1])
  assert.equal(g.s.pack.length, 1)
  assert.deepEqual([a.hp, b.hp, c.hp], [42, 51, 51])
  use(g, 'bell')
  assert.deepEqual([a.hp, b.hp, c.hp], [16, 35, 35])
  a.hp = 60
  use(g, 'shard')
  assert.equal(a.frozen, 4)
  assert.equal(g.s.mp, g.s.mana)
})
test('Spell costs, healing and kill bonuses can be combined', () => {
  const g = arena('lens', 'eclipse')
  g.s.hp = 14
  g.s.mp = 3
  g.f.mobs = [{ ...monster('goblin'), frozen: 2 }]
  g.act('cast', 'bolt')
  assert.equal(g.s.mp, 0)
  assert.equal(g.s.hp, 15)
  g.s.pack[0].kind = 'tide'
  g.f.mobs[0].hp = 1
  g.act('swing')
  assert.equal(g.s.mp, 7) // Ebb ring plus the Warden's spell-to-melee bonus
  g.s.effects.poison = 4
  use(g, 'mirror')
  assert.equal(g.s.hp, g.s.max)
  assert.equal(g.s.effects.poison, undefined)
  use(g, 'wind')
  assert.equal(g.s.effects.haste, 12)
})
test('Exploration gear modifies trap, gold and regeneration rules', () => {
  const g = arena('basalt', 'penny')
  g.f.objects = [
    { kind: 'trap', x: 14, z: 22 },
    { kind: 'gold', x: 14, z: 22, value: 4 },
  ]
  g.act('step', 0)
  assert.equal(g.s.hp, g.s.max)
  g.act('interact')
  assert.equal(g.s.gold, 6)
  g.s.pack[0].kind = 'salt'
  g.s.pack[1].kind = 'seedling'
  g.s.hp = 20
  g.s.effects.poison = 5
  for (let i = 0; i < 3; i++) g.act('wait')
  assert.equal(g.s.hp, 21)
})
test('Slot two uses pack charges, survives reload and reverts to learned magic when empty', () => {
  const g = arena()
  g.s.ice = true
  g.add({ kind: 'shard', n: 2 })
  g.assign(1, 'shard')
  assert.equal(g.belt[1], 'shard')
  assert.equal(g.s.turn, 0)
  g.act('quick', 1)
  assert.equal(g.s.turn, 0)
  assert.equal(g.s.pack[0].n, 2)
  g.f.mobs = [monster('furnace')]
  g.act('quick', 1)
  assert.equal(g.s.pack[0].n, 1)
  assert.equal(g.f.mobs[0].frozen, 4)
  const copy = new Game(1)
  copy.restore(JSON.parse(JSON.stringify(g.s)))
  assert.equal(copy.belt[1], 'shard')
  copy.act('quick', 1)
  assert.equal(copy.s.mp, copy.s.mana)
  assert.equal(copy.belt[1], 'ice')
  copy.assign(1, 'bolt')
  copy.act('quick', 1)
  assert.equal(copy.s.mp, copy.s.mana - 4)
})
test('Scroll assignment is free and a dropped or sold last item clears the selection', () => {
  const g = arena()
  g.add({ kind: 'wind' })
  g.assign(1, 'wind')
  g.act('quick', 1)
  assert.equal(g.s.effects.haste, 12)
  assert.equal(g.belt[1], 'bolt')
  g.add({ kind: 'bell' })
  g.assign(1, 'bell')
  g.act('drop', g.s.pack[0])
  assert.equal(g.belt[1], 'bolt')
  g.add({ kind: 'storm' })
  g.assign(1, 'storm')
  g.f.objects = [{ kind: 'merchant', x: 14, z: 22, stock: [] }]
  g.act('trade', { sell: g.s.pack[0] })
  assert.equal(g.belt[1], 'bolt')
  g.assign(1, 'ice')
  assert.equal(g.belt[1], 'bolt')
})
test('Spellbook entries persist independently of the pack and cast from different slots', () => {
  const g = arena('lens')
  assert.deepEqual(g.spells, ['bolt'])
  assert.equal(g.assign(2, 'ice'), false)
  use(g, 'book')
  assert.deepEqual(g.spells, ['bolt', 'ice'])
  assert.equal(g.assign(0, 'bolt'), false)
  assert(g.assign(1, 'bolt'))
  assert(g.assign(4, 'ice'))
  assert.equal(g.s.turn, 1)
  const copy = new Game(3)
  copy.restore(JSON.parse(JSON.stringify(g.s)))
  assert.deepEqual(copy.belt.slice(1), ['bolt', 'heal', 'ether', 'ice', null, null, null, null, null])
  const mana = copy.s.mp
  copy.f.mobs = [monster('knight')]
  assert(copy.act('quick', 4).some((e) => e.type === 'cast' && e.kind === 'ice'))
  assert.equal(copy.s.mp, mana - 6)
  assert(copy.act('quick', 1).some((e) => e.type === 'cast' && e.kind === 'bolt'))
  assert.equal(copy.s.mp, mana - 9)
  assert.equal(copy.s.turn, 3)
  assert.deepEqual(copy.spells, ['bolt', 'ice'])
  assert.equal(copy.s.pack.length, 1)
})
test('A chest gives one reward and takes exactly one turn, preserving equipment rolls', () => {
  const g = arena()
  g.f.objects.push({ kind: 'chest', inside: 'rune', bonus: 3, curse: true, x: 14, z: 22 })
  const events = g.act('interact')
  assert.equal(events.find((e) => e.type === 'pickup').kind, 'rune')
  assert.equal(g.s.turn, 1)
  assert.deepEqual(g.s.pack, [{ kind: 'rune', bonus: 3, curse: true }])
  assert.equal(g.weapon, 'fist')
  g.act('interact')
  assert.equal(g.s.pack.length, 1)
  assert.equal(g.s.turn, 1)
  g.act('drop', g.s.pack[0])
  assert.equal(g.s.pack.length, 0)
  assert.equal(g.nearby(0).kind, 'rune')
})
test('Each codex appears on floors and at traders and teaches its spell once', () => {
  const shelf = new Set(),
    loot = new Set()
  for (let seed = 1; seed < 38; seed++) {
    const g = new Game(seed)
    for (let d = 1; d <= 8; d++) {
      g.enter(d)
      for (const o of g.f.objects) {
        if (o.inside) loot.add(o.inside)
        if (o.stock) o.stock.forEach((k) => shelf.add(k))
      }
    }
  }
  const g = arena()
  for (const [title, k] of [
    ['book', 'ice'],
    ['emberBook', 'fireball'],
    ['lifeBook', 'healing'],
    ['riftBook', 'teleport'],
    ['sunBook', 'lance'],
    ['thornBook', 'siphon'],
    ['glassBook', 'aegis'],
  ]) {
    assert(shelf.has(title) && loot.has(title))
    assert(!g.assign(1, k))
    use(g, title)
    assert(g.assign(1, k))
    const mana = g.s.mana,
      turn = g.s.turn
    use(g, title)
    assert.equal(g.s.mana, mana)
    assert.equal(g.s.turn, turn)
    assert(g.s.pack.some((o) => o.kind === title))
    assert(salePrice({ kind: title }) > 0)
  }
  const copy = new Game(5)
  copy.restore(JSON.parse(JSON.stringify(g.s)))
  assert.deepEqual(copy.spells, [
    'bolt',
    'ice',
    'fireball',
    'healing',
    'teleport',
    'lance',
    'siphon',
    'aegis',
  ])
  assert.equal(copy.belt[1], 'aegis')
})
test('Fireball splashes only nearby foes with a clear line from the impact', () => {
  const g = arena()
  use(g, 'emberBook')
  const [a, b, c, d] = (g.f.mobs = [
    monster('knight'),
    monster('goblin', 13, 22),
    monster('knight', 15, 21),
    monster('newt', 16, 22),
  ])
  g.f.tiles['15,22'] = '+'
  g.act('cast', 'fireball', Math.PI)
  assert.equal(g.s.turn, 1)
  assert.equal(g.s.mp, 14)
  const events = g.act('cast', 'fireball', 0)
  assert.deepEqual(
    events.filter((e) => e.type === 'hit').map((e) => e.n),
    [13, 6]
  )
  assert.deepEqual([a.hp, b.hp, c.hp, d.hp], [47, 54, 60, 60])
  assert.equal(g.s.mp, 6)
  g.act('cast', 'fireball')
  assert.equal(g.s.turn, 2)
})
test('Healing caps at full and teleport skips occupied destinations but respects doors', () => {
  const g = arena()
  use(g, 'lifeBook')
  use(g, 'riftBook')
  g.act('cast', 'healing')
  assert.equal(g.s.turn, 2)
  assert.equal(g.s.mp, 16)
  g.s.hp -= 6
  g.act('cast', 'healing')
  assert.equal(g.s.hp, g.s.max)
  assert.equal(g.s.mp, 9)
  g.f.tiles['14,22'] = '+'
  g.act('cast', 'teleport', 0)
  assert.equal(g.s.turn, 3)
  assert.equal(g.s.mp, 9)
  g.f.tiles['14,22'] = '.'
  g.f.mobs = [{ ...monster('knight'), frozen: 3 }]
  g.f.objects.push({ x: 14, z: 19, kind: 'trap', hidden: true })
  g.f.tiles['14,18'] = '+'
  g.act('cast', 'teleport', 0)
  assert.equal(g.s.z, 20)
  assert.equal(g.s.turn, 4)
  assert.equal(g.s.mp, 4)
  assert.equal(g.s.hp, g.s.max)
})
