import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, difficulties, foes, key } from '../src/game.js'
import { rank, result } from '../src/scores.js'
import { ropeAt } from '../src/shaft.js'

test('each shaft has matching ladder materials upstairs and downstairs', () => {
  const types = new Set()
  for (let depth = 1; depth < 8; depth++) {
    assert.equal(ropeAt(depth, false), ropeAt(depth + 1, true))
    types.add(ropeAt(depth, false))
  }
  assert.equal(types.size, 2)
})

test('only finished runs rank and returning the crown keeps credit for the deepest floor', () => {
  const game = new Game(12)
  assert.deepEqual(rank([], game.s), [])
  game.enter(8)
  game.enter(1, true)
  Object.assign(game.s, { kills: 4, gold: 17, level: 3, end: 'won' })
  const victory = result(game.s)
  assert.equal(victory.depth, 8)
  assert.equal(victory.points, 6227)
  assert.equal(result({ ...game.s, end: 'dead' }).points, victory.points - 5000)
})

test('local records retain ten highest scores, breaking ties by fewest turns', () => {
  const game = new Game(1)
  let records = []
  for (let turn = 12; turn >= 1; turn--) records = rank(records, { ...game.s, end: 'dead', turn })
  records = rank(records, { ...game.s, turn: 100, end: 'dead', gold: 1 })
  assert.deepEqual(
    records.map((v) => v.turn),
    [100, 1, 2, 3, 4, 5, 6, 7, 8, 9]
  )
})

test('Only the Crown resets enemies on ascent, with increasing strength and persistent rooms and loot', () => {
  for (const [name, mode] of Object.entries(difficulties)) {
    const g = new Game(68, 'Warden', 'Aldric', name)
    for (let d = 1; d <= 8; d++) {
      g.enter(d)
      g.f.objects.find((o) => o.kind === 'merchant').stock.pop()
      g.f.mobs = []
      g.f.ticks = 73
      g.f.arrivals = mode.limit
    }
    g.enter(7, true)
    assert.equal(g.f.mobs.length, 0)
    assert.equal(g.threat, 7)
    g.enter(8)
    g.f.objects.unshift({ kind: 'crown', x: 14, z: 22 })
    const events = g.act('interact')
    assert(events.some((e) => e.type === 'crowned'))
    assert(g.crowned)
    for (let d = 7; d > 0; d--) {
      const f = g.s.levels[d]
      const snapshot = structuredClone({ tiles: f.tiles, objects: f.objects })
      const replay = new Game()
      replay.restore(structuredClone(g.s))
      g.enter(d, true)
      replay.enter(d, true)
      assert.deepEqual(g.s, replay.s)
      assert.equal(g.threat, 16 - d)
      assert.deepEqual({ tiles: f.tiles, objects: f.objects }, snapshot)
      assert.equal(f.arrivals, 0)
      assert.equal(f.ticks, 0)
      assert.equal(f.mobs.length, 9 + mode.extra + Math.floor((7 - d) / 2))
      const occupied = new Set(f.objects.map((o) => key(o.x, o.z)))
      for (const m of f.mobs) {
        assert(!occupied.has(key(m.x, m.z)))
        occupied.add(key(m.x, m.z))
        assert(g.walk(m.x, m.z))
        assert(Math.max(Math.abs(m.x - g.s.x), Math.abs(m.z - g.s.z)) >= 4)
        assert.notEqual(m.kind, 'king')
        assert.equal(m.hp, Math.round(((foes[m.kind][1] + 17 + 2 * (8 - d)) * mode.health) / 100))
      }
    }
    assert(!g.s.end)
    g.enter(2)
    g.enter(1, true)
    assert.equal(g.f.wave, 2)
    assert.equal(g.threat, 15)
    g.s.x = 14
    g.s.z = 24
    g.act('interact')
    assert.equal(g.s.end, 'won')
  }
})
test('Returning patrols, melee and ranged damage use the same effective depth', () => {
  const g = new Game(6)
  g.s.pack = [{ kind: 'crown' }]
  g.enter(1, true)
  const s = g.s
  Object.assign(s, { x: 14, z: 23 })
  g.f.mobs = []
  for (let i = 0; i < 24; i++) g.act('wait')
  assert.equal(g.f.arrivals, 1)
  const patrol = g.f.mobs[0]
  assert.equal(patrol.hp, Math.round(((foes[patrol.kind][1] + 31) * difficulties.Normal.health) / 100))
  g.roll = () => 1
  g.f.mobs = [{ kind: 'goblin', x: 14, z: 22, energy: 0, hp: 30 }]
  const prior = s.hp
  g.act('wait')
  assert.equal(prior - s.hp, 10)
  g.f.mobs = [{ kind: 'oracle', x: 14, z: 21, energy: 0, hp: 30, aim: { x: 14, z: 23 } }]
  g.act('wait')
  assert.equal(prior - s.hp, 21)
})
