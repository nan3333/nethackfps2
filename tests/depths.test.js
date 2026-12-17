import assert from 'node:assert/strict'
import test from 'node:test'
import { Game, houndDepth, populations, salePrice, key } from '../src/game.js'

test('Unique residents are confined to their own floor, including patrol pools', () => {
  for (let seed = 0; seed < 60; seed++) {
    const g = new Game(seed)
    for (let d = 1; d <= 8; d++) {
      g.enter(d)
      const kind = populations[d - 1][0]
      assert.equal(g.mob(14, 14).kind, kind)
      assert.equal(populations.filter((pool) => pool.includes(kind)).length, 1)
      assert(g.f.mobs.every((m) => populations[d - 1].includes(m.kind) || (d === 8 && m.kind === 'king')))
    }
  }
})

test('Hound locations vary by seed with at most one encounter on depth 3 or deeper', () => {
  const places = new Set(),
    depths = new Set()
  for (let seed = 1; seed <= 100; seed++) {
    const g = new Game(seed)
    let found = 0
    depths.add(houndDepth(seed))
    for (let d = 1; d <= 8; d++) {
      g.enter(d)
      const pup = g.f.objects.find((o) => o.kind === 'hound')
      if (!pup) continue
      assert(d >= 3)
      assert.equal(d, houndDepth(seed))
      found++
      assert.equal(g.mob(pup.x, pup.z), undefined)
      assert.equal(g.f.objects.filter((o) => o.x === pup.x && o.z === pup.z).length, 1)
      const clone = new Game(seed, 'Warden', 'Aldric', d < 8 ? 'Nightmare' : 'Normal')
      clone.enter(d)
      assert.deepEqual(
        clone.f.objects.find((o) => o.kind === 'hound'),
        pup
      )
      places.add(key(pup.x, pup.z))
    }
    assert.equal(found, houndDepth(seed) ? 1 : 0)
  }
  assert(places.size > 15)
  assert.equal(depths.size, 7)
})
function companion() {
  const g = new Game(16)
  g.enter(3)
  g.f.mobs = []
  const pup = g.f.objects.find((o) => o.kind === 'hound')
  g.s.x = pup.x
  g.s.z = pup.z + 1
  g.act('interact')
  assert.equal(g.s.pet.mode, 'defensive')
  assert(!('hp' in g.s.pet))
  g.enter(4)
  g.f.mobs = []
  return g
}
test('Pet wanders, stays near hero and can be stored weightlessly without duplication on reload', () => {
  const g = companion(),
    s = g.s
  const visited = new Set()
  for (let i = 0; i < 21; i++) {
    g.act('wait')
    visited.add(key(s.pet.x, s.pet.z))
    assert(Math.max(Math.abs(s.x - s.pet.x), Math.abs(s.z - s.pet.z)) <= 2)
  }
  assert(visited.size > 3)
  const load = g.load,
    turn = s.turn
  g.act('hound', 'aggressive')
  assert.equal(s.turn, turn)
  g.act('hound', 'carry')
  assert(!s.pet)
  assert.equal(g.load, load)
  assert.equal(salePrice(g.companion), 0)
  const foe = { kind: 'goblin', x: 14, z: 22, hp: 12, energy: 0 }
  g.f.mobs.push(foe)
  g.act('wait')
  assert.equal(foe.hp, 12)
  const replay = new Game()
  replay.restore(JSON.parse(JSON.stringify(s)))
  replay.enter(3)
  assert(!replay.f.objects.some((o) => o.kind === 'hound'))
  replay.act('hound', 'release')
  assert.equal(replay.s.pet.mode, 'aggressive')
  assert(!replay.s.pack.some((o) => o.kind === 'hound'))
  assert.equal(replay.load, load)
})
test('Defensive responds to actual attackers. Aggressive bites are capped and do not draw attacks', () => {
  const g = companion(),
    s = g.s
  const m = { kind: 'goblin', x: 15, z: 22, hp: 40, max: 40, energy: 0 }
  const other = { kind: 'newt', x: 13, z: 22, hp: 20, max: 20, energy: 0, frozen: 9 }
  g.f.mobs.push(m, other)
  g.roll = () => 1
  const attacks = g.act('wait')
  assert(attacks.some((e) => e.type === 'hurt'))
  assert.equal(m.hp, 40)
  Object.assign(s.pet, { x: 14, z: 22 })
  g.act('wait')
  assert.equal(m.hp, 37)
  assert.equal(other.hp, 20)
  g.act('wait')
  assert.equal(m.hp, 37)
  g.f.mobs = [other]
  g.act('hound', 'aggressive')
  g.act('wait')
  assert.equal(other.hp, 17)
  assert.equal(other.alert, true)
  assert.equal(s.pet.hp, undefined)
})
test('Trading sells one unit at the displayed price and rejects worn gear, companions and quest items', () => {
  const g = companion(),
    s = g.s
  g.act('hound', 'carry')
  const merchant = g.f.objects.find((o) => o.kind === 'merchant')
  Object.assign(s, { x: merchant.x, z: merchant.z + 1 })
  const food = s.pack.find((o) => o.kind === 'food')
  const n = food.n,
    gold = s.gold
  g.act('trade', { sell: food })
  assert.equal(food.n, n - 1)
  assert.equal(s.gold, gold + salePrice(food))
  const pearl = { kind: 'pearl' },
    crown = { kind: 'crown' },
    saber = { kind: 'saber', bonus: 2 }
  s.pack.push(pearl, crown, saber)
  g.act('trade', { sell: pearl })
  assert.equal(s.gold, gold + 17)
  g.act('trade', { sell: saber })
  assert(!s.pack.includes(saber))
  assert.equal(s.gold, gold + 17 + salePrice(saber))
  const turn = s.turn
  for (const item of [s.pack[0], g.companion, crown, saber, { kind: 'food' }]) g.act('trade', { sell: item })
  assert.equal(turn, s.turn)
  assert(s.pack.includes(crown))
})
