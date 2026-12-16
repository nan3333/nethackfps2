import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { movementCues, positions, hearing } from '../src/soundscape.js'

function encounter() {
  const g = new Game(23)
  g.f.mobs = [{ kind: 'goblin', x: 14, z: 20, energy: 0, hp: 12, alert: true }]
  return g
}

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
