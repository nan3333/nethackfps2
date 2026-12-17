import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, difficulties, foes, key } from '../src/game.js'
import { rank, result } from '../src/scores.js'
import { ropeAt } from '../src/shaft.js'
import { scoreTempo } from '../src/music.js'

test('Escape music quickens on every climb regardless of biome order or route length', () => {
  for (const difficulty of Object.keys(difficulties)) {
    const game = new Game(19, 'Warden', 'Aldric', difficulty)
    let last = 0
    for (let depth = game.s.crownDepth; depth >= 1; depth--) {
      game.enter(depth)
      const bpm = scoreTempo(game.biome, 'escape', game.s)
      assert(bpm > last && bpm > scoreTempo(game.biome), difficulty + ' depth ' + depth)
      if (depth === game.s.crownDepth) assert.equal(bpm, scoreTempo(game.biome, 'rage'))
      last = bpm
    }
    assert.equal(last, 172)
  }
})

test('each shaft has matching ladder materials upstairs and downstairs', () => {
  const types = new Set()
  for (let depth = 1; depth < 12; depth++) {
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
    for (let d = 1; d <= mode.crown; d++) {
      g.enter(d)
      g.f.objects.find((o) => o.kind === 'merchant').stock.pop()
      g.f.mobs = []
      g.f.ticks = 73
      g.f.arrivals = mode.limit
    }
    g.enter(7, true)
    assert.equal(g.f.mobs.length, 0)
    assert.equal(g.threat, 7)
    g.enter(mode.crown)
    g.f.objects.unshift({ kind: 'crown', x: 14, z: 22 })
    const events = g.act('interact')
    assert(events.some((e) => e.type === 'crowned'))
    assert(g.crowned)
    for (let d = mode.crown - 1; d > 0; d--) {
      const f = g.s.levels[d]
      const snapshot = structuredClone({ tiles: f.tiles, objects: f.objects })
      const replay = new Game()
      replay.restore(structuredClone(g.s))
      g.enter(d, true)
      replay.enter(d, true)
      assert.deepEqual(g.s, replay.s)
      assert.equal(g.threat, mode.crown * 2 - d)
      assert.deepEqual({ tiles: f.tiles, objects: f.objects }, snapshot)
      assert.equal(f.arrivals, 0)
      assert.equal(f.ticks, 0)
      assert.equal(f.mobs.length, 9 + mode.extra + Math.floor((mode.crown - 1 - d) / 2))
      const occupied = new Set(f.objects.map((o) => key(o.x, o.z)))
      for (const m of f.mobs) {
        assert(!occupied.has(key(m.x, m.z)))
        occupied.add(key(m.x, m.z))
        assert(g.walk(m.x, m.z))
        assert(Math.max(Math.abs(m.x - g.s.x), Math.abs(m.z - g.s.z)) >= 4)
        assert.notEqual(m.kind, 'king')
        assert.equal(m.hp, Math.round(((foes[m.kind][1] + 1 + 2 * (mode.crown * 2 - d)) * mode.health) / 100))
      }
    }
    assert(!g.s.end)
    g.enter(2)
    g.enter(1, true)
    assert.equal(g.f.wave, 2)
    assert.equal(g.threat, mode.crown * 2 - 1)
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
test('Each setting leads through distinct environments to one throne and back to town', () => {
  for (const [name, crown] of Object.entries({ Normal: 8, Veteran: 10, Nightmare: 12 })) {
    const g = new Game(23, 'Warden', 'Ash', name)
    const seen = new Set()
    const take = (kind) => {
      const o = g.f.objects.find((v) => v.kind === kind)
      assert(o, kind)
      Object.assign(g.s, { x: o.x, z: o.z })
      return g.act('interact')
    }
    for (let d = 1; d <= crown; d++) {
      assert.equal(g.s.depth, d)
      seen.add(g.biome)
      assert.equal(
        g.f.mobs.some((m) => m.kind === 'king'),
        d === crown
      )
      if (d === crown) break
      take('down')
    }
    assert.equal(seen.size, crown)
    assert.equal(g.biome, 8)
    assert(!g.f.objects.some((o) => o.kind === 'down'))
    g.s.pack.push({ kind: 'crown' })
    while (g.s.depth > 1) take('up')
    const finale = take('up')
    assert.equal(g.s.end, 'won')
    assert.equal(finale.filter((e) => e.type === 'travel' && e.final).length, 1)
    assert.deepEqual(g.act('interact'), [])
  }
})
test('Legacy saves keep an existing throne, expand an unvisited route and keep collected gear', () => {
  const game = new Game()
  for (const generated of [true, false]) {
    const old = new Game(33)
    if (generated) old.enter(8)
    old.s.difficulty = 'Nightmare'
    delete old.s.crownDepth
    old.s.levels[1].objects.push({ kind: 'saber', x: 13, z: 21, bonus: 1 })
    old.s.pack.push({ kind: 'saber', bonus: 1 })
    game.restore(old.s)
    assert.equal(game.s.crownDepth, generated ? 8 : 12)
    assert(!game.s.levels[1].objects.some((o) => o.kind === 'saber' && o.x === 13 && o.z === 21))
    assert(game.s.pack.some((o) => o.kind === 'saber'))
    game.enter(8)
    assert.equal(game.biome, generated ? 8 : 9)
    assert.equal(
      game.f.objects.some((o) => o.kind === 'down'),
      !generated
    )
  }
})
test('No new entrance contains the guaranteed saber, and only new spells produce a study event', () => {
  for (let seed = 0; seed < 64; seed++) {
    const g = new Game(seed)
    assert(!g.f.objects.some((o) => o.kind === 'saber' && Math.abs(o.x - 14) <= 2 && Math.abs(o.z - 23) <= 2))
  }
  const g = new Game(17)
  g.f.mobs = []
  for (const kind of ['book', 'emberBook', 'lifeBook', 'riftBook']) {
    g.s.pack.push({ kind, n: 2 })
    const copy = g.s.pack.at(-1)
    const before = g.s.turn
    assert(g.act('use', copy).some((e) => e.type === 'study' && e.kind === kind))
    assert(!g.act('use', copy).some((e) => e.type === 'study'))
    assert.equal(g.s.turn, before + 1)
    assert(g.s.pack.includes(copy))
  }
})
