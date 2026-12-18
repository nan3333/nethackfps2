import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, foes, difficulties, key, monsterHealth, populations } from '../src/game.js'
import { model } from '../src/models.js'
import { earlyModel } from '../src/earlyCreatures.js'
import { floorGap } from '../src/heroMotion.js'
import { rig, pose } from '../src/motion.js'

const earlyKinds = new Set(populations.slice(0, 4).flat())
test('The first four floors keep their early forms until the crown return, including across saves', () => {
  for (const difficulty of Object.keys(difficulties)) {
    const g = new Game(12, 'Warden', 'Aldric', difficulty)
    g.enter(5)
    for (const kind of earlyKinds) assert.equal(earlyModel(g, kind), undefined)
    for (const returning of [false, true]) {
      if (returning) g.s.pack.push({ kind: 'crown' })
      for (let depth = 4; depth >= 1; depth--) {
        g.enter(depth, true)
        const replay = new Game(12)
        replay.restore(structuredClone(g.s))
        for (const kind of populations[depth - 1]) {
          assert.equal(!!earlyModel(g, kind), !returning, kind)
          assert.equal(earlyModel(replay, kind), earlyModel(g, kind))
        }
        for (const m of g.f.mobs)
          assert.equal(m.max, monsterHealth(m.kind, g.threat, difficulties[difficulty]))
      }
    }
  }
})
test('Every early creature has distinct geometry and an animated combat rig', () => {
  const g = new Game(12)
  for (const kind of earlyKinds) {
    const body = earlyModel(g, kind)(undefined, kind).clone()
    const actor = { kind, body, ...rig(body, 2) }
    const late = model(kind)
    assert.notDeepEqual(
      body.geometry.attributes.position.array,
      late.geometry.attributes.position.array,
      kind
    )
    assert.notDeepEqual(
      actor.parts.head.geometry.attributes.position.array,
      late.getObjectByName('head').geometry.attributes.position.array,
      kind
    )
    for (let i = 0; i < 90; i++) {
      pose(actor, i / 10)
      if (actor.parts.leg1 || actor.parts['leg1:0']) assert.ok(Math.abs(floorGap(body)) < 0.025, kind)
    }
    actor.strike = 10
    for (const [t, walk, death] of [
      [9, 1, 0],
      [10.17, 0, 0],
      [11, 0, 0.54],
      [12, 0, 1],
    ]) {
      pose(actor, t, walk, death)
      body.updateMatrixWorld()
      body.traverse((part) => assert.ok(part.matrixWorld.elements.every(Number.isFinite), kind))
    }
  }
})

test('Difficulty adds enemies and health while keeping layout, loot and boss count stable', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const standard = new Game(seed)
    for (const [name, mode] of Object.entries(difficulties)) {
      const game = new Game(seed, 'Reaver', 'Mer', name)
      for (let depth = 1; depth <= mode.crown; depth++) {
        if (depth < 8) standard.enter(depth)
        game.enter(depth)
        const f = game.f
        if (depth < 8) {
          assert.deepEqual(f.tiles, standard.f.tiles)
          assert.deepEqual(f.objects, standard.f.objects)
          assert.equal(f.mobs.length, standard.f.mobs.length + mode.extra)
        }
        assert.equal(
          f.objects.some((o) => o.kind === 'down'),
          depth < mode.crown
        )
        assert.equal(f.mobs.filter((m) => m.kind === 'king').length, depth === mode.crown ? 1 : 0)
        assert.equal(new Set(f.mobs.map((m) => key(m.x, m.z))).size, f.mobs.length)
        for (const m of f.mobs) {
          assert.equal(
            m.max,
            Math.round(
              ((foes[m.kind][1] + [1, 3, 6, 8, 10, 13, 15, 17, 19, 21, 23, 25][depth - 1]) * mode.health) /
                100
            )
          )
          assert(game.walk(m.x, m.z))
        }
      }
    }
  }
})
test('Patrols arrive offscreen on spent turns, are deterministic after reload and stop at the floor cap', () => {
  for (const [name, mode] of Object.entries(difficulties)) {
    const g = new Game(6, 'Warden', 'Mer', name)
    g.f.mobs = []
    for (let n = 0; n < mode.limit; n++) {
      for (let i = 1; i < mode.interval; i++) g.act('wait')
      assert.equal(g.f.mobs.length, 0)
      const replay = new Game(13)
      replay.s = JSON.parse(JSON.stringify(g.s))
      const events = g.act('wait')
      replay.act('wait')
      assert.deepEqual(replay.s, g.s)
      const m = g.f.mobs[0]
      assert.equal(events.find((e) => e.type === 'greet').m, m)
      assert(!g.sight(g.s, m))
      assert(Math.max(Math.abs(g.s.x - m.x), Math.abs(g.s.z - m.z)) >= 4)
      assert(!g.f.objects.some((o) => o.x === m.x && o.z === m.z))
      assert.equal(m.energy, 0)
      assert.equal(m.hp, Math.round(((foes[m.kind][1] + 1) * mode.health) / 100))
      g.f.mobs = []
    }
    for (let i = 0; i < mode.interval * 2; i++) g.act('wait')
    assert.equal(g.f.mobs.length, 0)
  }
})
test('Older saves still use fixed populations', () => {
  const g = new Game(6)
  delete g.s.difficulty
  g.f.mobs = []
  for (let i = 0; i < 110; i++) g.act('wait')
  assert.equal(g.f.mobs.length, 0)
  g.enter(2)
  assert(
    g.f.mobs.every((m) => m.max === Math.round(((foes[m.kind][1] + 3) * difficulties.Normal.health) / 100))
  )
})
test('Creature joint poses animate independently and stay finite through movement, attacks and collapse', () => {
  for (const kind of [...Object.keys(foes), 'hound', 'merchant']) {
    const original = model(kind),
      body = original.clone(),
      actor = { kind, body, ...rig(body, 4) }
    const snapshot = () => {
      body.updateMatrixWorld()
      return Object.values(actor.parts).flatMap((p) => p.matrixWorld.toArray())
    }
    pose(actor, 1)
    const idle = snapshot()
    pose(actor, 1.53)
    assert.notDeepEqual(snapshot(), idle)
    actor.strike = 1.36
    pose(actor, 1.53)
    assert.notDeepEqual(snapshot(), idle)
    for (let i = 0; i <= 20; i++) {
      pose(actor, 1.53 + i * 0.05, i === 0 ? 1 : 0, i * 0.05)
      assert(snapshot().every(Number.isFinite))
    }
    assert.equal(original.getObjectByName('head').rotation.z, 0)
  }
})
test('Health rises at every depth and every difficulty, including the return', () => {
  for (const kind of Object.keys(foes)) {
    let previous = [0, 0, 0]
    for (let d = 1; d <= 15; d++) {
      const hp = Object.values(difficulties).map((mode) => monsterHealth(kind, d, mode))
      assert.ok(hp[0] < hp[1] && hp[1] < hp[2])
      assert.ok(hp.every((n, i) => n > previous[i]))
      previous = hp
    }
  }
  assert.equal(monsterHealth('wraith', 5, difficulties.Veteran), 31)
})
