import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, populations } from '../src/game.js'
import { strides } from '../src/recordings.js'
import { idleCue, movementCues, positions, hearing, houndWarning } from '../src/soundscape.js'

function encounter() {
  const g = new Game(23)
  g.f.mobs = [{ kind: 'goblin', x: 14, z: 20, energy: 0, hp: 12, alert: true }]
  return g
}

test('Each early enemy has a gait and switches voices with its crowned return model', () => {
  const g = encounter()
  const view = { yaw: 0, orbit: { angle: 0 } }
  const m = g.f.mobs[0]
  for (const kind of new Set(populations.slice(0, 4).flat())) {
    m.kind = kind
    assert.ok(strides[kind], kind)
    assert.equal(hearing(g, view, m).early, true, kind)
    g.s.pack.push({ kind: 'crown' })
    assert.equal(hearing(g, view, m).early, false, kind)
    g.s.pack.pop()
  }
})

test('An unseen creature carries around an open bend but is muffled behind a door', () => {
  const g = encounter()
  const m = g.f.mobs[0]
  Object.assign(g.s, { x: 0, z: 0 })
  g.f.tiles = { '0,0': '.', '0,1': '.', '0,2': '.', '1,2': '.', '2,2': '.', '3,2': '.' }
  Object.assign(m, { x: 3, z: 2 })
  const before = positions(g)
  m.x--
  assert.equal(idleCue(g).blocked, true)
  assert.equal(idleCue(g).corner, true)
  assert.equal(movementCues(g, before, [], 0)[0].corner, true)
  g.f.tiles['0,2'] = '+'
  assert.equal(idleCue(g).corner, false)
  assert.equal(movementCues(g, before, [], 0)[0].corner, false)
  delete g.f.tiles['0,2']
  assert.equal(idleCue(g).corner, false)
})

test('Idle calls favor a nearby bend, rotate speakers and skip frozen or aiming enemies', () => {
  const g = encounter()
  const hidden = g.f.mobs[0]
  Object.assign(g.s, { x: 0, z: 0 })
  Object.assign(hidden, { x: 1, z: 2 })
  g.f.tiles = { '0,0': '.', '0,1': '.', '0,2': '.', '1,2': '.' }
  const visible = { kind: 'bat', x: 0, z: 1, hp: 3 }
  g.f.mobs.push(visible)
  const state = JSON.stringify(g.s)
  assert.equal(idleCue(g).m, hidden)
  assert.equal(idleCue(g, hidden).m, visible)
  assert.equal(JSON.stringify(g.s), state)
  hidden.frozen = 2
  visible.aim = { x: 0, z: 0 }
  assert.equal(idleCue(g), undefined)
})

test('The active hound warns once when a visible enemy gets close, then rearms after danger passes', () => {
  const g = encounter()
  const check = houndWarning()
  const pet = { kind: 'hound', x: 14, z: 22, mode: 'defensive' }
  assert.equal(check(g, 0), undefined)
  g.s.pet = pet
  g.f.tiles['14,21'] = '+'
  assert.equal(check(g, 10), undefined)
  g.s.turn++
  g.f.tiles['14,21'] = '.'
  const state = JSON.stringify(g.s)
  assert.deepEqual(check(g, 100), { type: 'growl', m: pet })
  assert.equal(check(g, 150), undefined)
  assert.equal(JSON.stringify(g.s), state)
  g.s.turn++
  assert.equal(check(g, 1100), undefined)
  g.s.turn++
  g.f.mobs[0].z = 17
  assert.equal(check(g, 1600), undefined)
  g.s.turn++
  g.f.mobs[0].z = 21
  assert.equal(check(g, 2100), undefined)
  assert.deepEqual(check(g, 3700), { type: 'growl', m: pet })
  g.s.turn++
  assert.equal(check(g, 15000), undefined)
  g.act('hound', 'carry')
  assert.equal(check(g, 20000), undefined)
})

test('A pursuing creature makes one movement cue per moving turn, and attacks in place are silent underfoot', () => {
  const g = encounter()
  for (let i = 0; i < 3; i++) {
    const old = positions(g)
    const events = g.act('wait')
    const state = JSON.stringify(g.s)
    const cues = movementCues(g, old, events, Math.PI)
    assert.equal(cues.length, i < 2 ? 1 : 0)
    if (i < 2) {
      assert.equal(cues[0].m, g.f.mobs[0])
      assert.equal(cues[0].from.z, 20 + i)
      assert.equal(cues[0].m.z, 21 + i)
      assert.equal(cues[0].blocked, false)
    }
    assert.equal(JSON.stringify(g.s), state)
  }
})

test('Movement respects delayed hit reactions, sight lines and the free camera', () => {
  const g = encounter()
  const m = g.f.mobs[0]
  const old = positions(g)
  g.f.tiles['14,22'] = '+'
  m.z = 21
  const listener = hearing(g, { yaw: Math.PI / 2, orbit: { angle: Math.PI / 2 } }, m)
  assert.equal(listener.yaw, Math.PI)
  assert.equal(listener.blocked, true)
  const [cue] = movementCues(g, old, [{ type: 'hit', m, delay: 0.23 }], listener.yaw)
  assert.equal(cue.blocked, true)
  assert.equal(cue.delay, 0.23)
})

test('A frozen or removed foe, new arrival, or packed pet produces no false steps', () => {
  const g = encounter()
  const m = g.f.mobs[0]
  g.s.pet = { kind: 'hound', x: 13, z: 22 }
  const old = positions(g)
  m.frozen = 3
  g.act('hound', 'carry')
  m.z++
  g.f.mobs.push({ kind: 'bat', x: 13, z: 23 })
  assert.deepEqual(movementCues(g, old, [], 0), [])
  m.frozen = 0
  g.f.mobs.shift()
  assert.deepEqual(movementCues(g, old, [], 0), [])
  g.f.mobs = []
  const packed = positions(g)
  g.act('hound', 'release')
  assert.deepEqual(movementCues(g, packed, [], 0), [])
})

test('A crowd leaves space for nearby rear approaches even when the hound is closer', () => {
  const g = encounter()
  g.s.x = 0
  g.s.z = 0
  g.sight = () => true
  g.f.mobs = [-1, -2, -3, -4, -5, 3, 10].map((z) => ({ kind: 'knight', x: 0, z: z + Math.sign(z) }))
  g.s.pet = { kind: 'hound', x: 2, z: 0 }
  const old = positions(g)
  for (const m of g.f.mobs) m.z -= Math.sign(m.z)
  g.s.pet.x--
  const cues = movementCues(g, old, [], 0)
  assert.equal(cues.length, 4)
  assert.ok(cues.some((e) => e.m.z === 3))
  assert.ok(cues.every((e) => e.m !== g.s.pet && e.m.z !== 10))
})
