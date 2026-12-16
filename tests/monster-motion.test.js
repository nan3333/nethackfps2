import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, ShaderMaterial, Vector3 } from 'three'
import { foes, Game } from '../src/game.js'
import { model } from '../src/models.js'
import { rig, track, advance, pose, react, strikeAt, defeat, houndFacing } from '../src/motion.js'
import { stageCombat, swingTime, meleeContact } from '../src/combatTiming.js'

function spawn(kind, mat = new ShaderMaterial()) {
  const g = new Group(),
    body = model(kind, mat).clone()
  g.add(body, new Group())
  return { kind, g, body, ...rig(body, 1) }
}
const player = { x: 0, z: 1 }
const wound = (m, spell = null) => ({ type: 'hit', m, spell, n: 6, x: 0, z: 0 })

test('A tile drives the gait and returns all creatures to a settled stance', () => {
  for (const kind of [...Object.keys(foes), 'hound']) {
    const a = spawn(kind)
    track(a, 0, 2.4, 1)
    const leg = a.parts.leg1 ?? a.parts['leg1:0'] ?? a.parts.wing1 ?? a.parts.rag1
    const idle = spawn(kind)
    pose(idle, 1.068)
    advance(a, 1.068, 0.068, 0, false, false)
    assert.ok(a.g.position.z > 0 && a.g.position.z < 1.2, kind)
    assert.ok(leg.quaternion.angleTo(idle.parts[leg.name].quaternion) > 0.01, kind)
    advance(a, 1.217, 0.1, 0, false, false)
    assert.equal(a.g.position.z, 2.4)
    assert.equal(a.move, null)
    pose(idle, 1.217)
    assert.ok(leg.quaternion.angleTo(idle.parts[leg.name].quaternion) < 0.001, kind)
  }
})
test('Real-time impacts recoil and recover even while frozen, without lighting another instance', () => {
  const mat = new ShaderMaterial()
  for (const kind of Object.keys(foes)) {
    const a = spawn(kind, mat),
      other = spawn(kind, mat)
    const hit = wound({ max: 18 })
    stageCombat([hit])
    a.freezeTime = 1
    react(a, hit, 1, player)
    pose(a, 1.11)
    const rest = a.body.position.clone()
    const glow = a.material.uniforms.contact.value
    assert.equal(glow.length(), 0)
    pose(a, 1.18)
    assert.ok(glow.length() > 0, kind)
    assert.ok(a.body.position.z < rest.z - 0.1, kind)
    assert.equal(other.parts.head.material, mat)
    assert.notEqual(a.parts.head.material, mat)
    pose(a, 1.4)
    assert.equal(glow.length(), 0)
    assert.ok(a.body.position.distanceTo(rest) < 0.001)
    assert.equal(a.hits.length, 0)
  }
})
test('Only a connected swing catches the blade, and a counter lands after the flinch', () => {
  const m = { max: 18 },
    a = spawn('knight')
  const hit = wound(m),
    attack = { type: 'attack', m },
    hurt = { type: 'hurt' }
  stageCombat([hit, attack, hurt])
  assert.equal(swingTime(0.15, false), 0.15)
  assert.equal(swingTime(0.15, true), meleeContact)
  assert.equal(swingTime(0.347, true), 0.347)
  react(a, hit, 1, player)
  strikeAt(a, attack, 1)
  pose(a, 1.18)
  assert.ok(a.body.position.z < 0)
  pose(a, 1 + hurt.delay)
  assert.ok(a.body.position.z > 0.35)
  assert.equal(hurt.delay, attack.contact)
  const tip = a.parts['elbow-1'].localToWorld(new Vector3(-0.296, 1.027, 0.686))
  assert.ok(tip.z > 1.95 && tip.y > 1.24 && Math.abs(tip.x) < 0.48)
})
test('Fast creatures finish the first lunge before their next one', () => {
  const m = { kind: 'bat' },
    a = spawn(m.kind)
  const attacks = [
    { type: 'attack', m },
    { type: 'attack', m },
  ]
  stageCombat(attacks)
  assert.ok(attacks[0].contact < attacks[1].delay)
  for (const e of attacks) strikeAt(a, e, 1)
  for (const e of attacks) {
    pose(a, 1 + e.delay + 0.05)
    assert.ok(a.body.position.z < 0)
    pose(a, 1 + e.contact)
    assert.ok(a.body.position.z > 0.65)
  }
})
test('Lethal fireball and companion bites start the collapse at contact', () => {
  const m = { max: 5 }
  const bite = { type: 'attack', m: { kind: 'hound', x: 1, z: 0 }, target: m }
  for (const events of [[bite, wound(m)], [wound(m, 'fireball')]]) {
    const slain = { type: 'slain', m },
      hit = events.at(-1)
    stageCombat([...events, slain])
    assert.equal(slain.delay, hit.spell ? 0.23 : bite.contact)
    const a = spawn('newt')
    react(a, hit, 1, player)
    const death = defeat(a, 1 + slain.delay)
    death.animate(1.1, 0)
    assert.equal(a.material.uniforms.contact.value.length(), 0)
    death.animate(death.t + 0.04, 0.04 / death.duration)
    assert.ok(a.material.uniforms.contact.value.length() > 0)
    if (!hit.spell) assert.ok(a.body.position.x < -0.1)
    death.animate(death.t + death.duration, 1)
    assert.equal(a.material.uniforms.decay.value, 1)
  }
})
test('The hound watches visible threats without breaking defensive orders and keeps its heading when alone', () => {
  const game = new Game(23)
  const pet = { kind: 'hound', mode: 'defensive', x: 14, z: 22 }
  const a = spawn('hound')
  const near = { kind: 'goblin', x: 15, z: 22 },
    far = { kind: 'goblin', x: 14, z: 20 }
  game.s.pet = pet
  game.f.mobs = [far, near]
  assert.deepEqual(game.houndTargets(pet), { prey: undefined, watch: near })
  a.watch = near
  assert.equal(houndFacing(a, pet, null, 1), Math.PI / 2)
  far.retaliateUntil = game.s.turn + 2
  assert.deepEqual(game.houndTargets(pet), { prey: far, watch: far })
  assert.equal(houndFacing(a, pet, far, 1), Math.PI)
  pet.mode = 'aggressive'
  assert.deepEqual(game.houndTargets(pet), { prey: near, watch: near })
  game.f.mobs = [far]
  game.f.tiles['14,21'] = '+'
  a.watch = game.houndTargets(pet).watch
  assert.equal(a.watch, undefined)
  assert.ok(Math.abs(houndFacing(a, pet, null, 2) - Math.PI) < 0.3)
  track(a, -2.4, 0, 3)
  assert.ok(Math.abs(houndFacing(a, pet, null, 3) - -Math.PI / 2) < 0.3)
  assert.equal(game.s.turn, 0)
})
