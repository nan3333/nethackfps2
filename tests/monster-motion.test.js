import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, ShaderMaterial, Vector3 } from 'three'
import { foes, Game } from '../src/game.js'
import { model } from '../src/models.js'
import { floorGap } from '../src/heroMotion.js'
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

const groundEnemies = ['goblin', 'knight', 'bones', 'furnace', 'king', 'newt', 'spider', 'scorpion']
test('Ground enemies look both ways, shift their stance and keep a foot planted on their tile', () => {
  for (const kind of groundEnemies) {
    const a = spawn(kind)
    const feet = Object.values(a.legs)
    const bounds = new Box3()
    const origin = a.g.position.set(2.4, 0, 4.8).clone()
    let left = 0,
      right = 0,
      lift = 0
    const last = feet.map(() => new Vector3())
    for (let i = 0; i <= 300; i++) {
      advance(a, i / 30, 1 / 30, 0, false, false)
      const gap = floorGap(a.body)
      assert.ok(Math.abs(gap) < 0.025, kind + ' lost floor contact')
      assert.ok(a.g.position.equals(origin), kind)
      const p = a.body.position
      bounds.expandByPoint(p)
      assert.ok(Math.hypot(p.x, p.z) < 0.5, kind)
      left = Math.min(left, a.parts.head.rotation.y)
      right = Math.max(right, a.parts.head.rotation.y)
      let planted = false
      for (const [j, leg] of feet.entries()) {
        const foot = leg.tip.getWorldPosition(new Vector3())
        const height = foot.y - leg.end.y * a.body.scale.x
        lift = Math.max(lift, height)
        if (Math.abs(height) < 0.005 && foot.distanceTo(last[j]) < 0.001) planted = true
        last[j].copy(foot)
      }
      if (i) assert.ok(planted, kind + ' slid across the floor')
    }
    const span = bounds.getSize(new Vector3())
    assert.ok(span.x > 0.1 && span.z > 0.05 && lift > 0.035, kind)
    assert.ok(left < -0.2 && right > 0.2, kind)
  }
})
test('Ground idles pause under frost and yield to combat poses', () => {
  for (const kind of groundEnemies) {
    const a = spawn(kind)
    advance(a, 1, 0.1, 0, true, false)
    const frozen = a.body.position.clone()
    const gaze = a.parts.head.quaternion.clone()
    advance(a, 5, 0.1, 0, true, false)
    advance(a, 6, 0.1, 0, false, false)
    assert.ok(a.body.position.equals(frozen), kind)
    assert.ok(a.parts.head.quaternion.equals(gaze), kind)
    a.strike = 6
    pose(a, 6.17)
    assert.equal(a.body.position.x, 0, kind)
  }
})

test('Idle fliers bank and drift over their shadows without leaving their tile', () => {
  for (const kind of Object.keys(foes)) {
    const a = spawn(kind)
    if (!a.parts.wing1 && kind !== 'wraith') continue
    const bounds = new Box3()
    const origin = a.g.position.set(2.4, 0, 4.8).clone()
    const shadow = a.g.children[1]
    for (let i = 0; i <= 600; i++) {
      const previous = a.body.position.clone()
      advance(a, i / 60, 1 / 60, 0, false, false)
      const p = a.body.position
      bounds.expandByPoint(p)
      assert.ok(a.g.position.equals(origin), kind)
      assert.ok(Math.hypot(p.x, p.z) < 0.42, kind)
      assert.equal(shadow.position.x, p.x)
      assert.equal(shadow.position.z, p.z)
      if (i) assert.ok(p.distanceTo(previous) < 0.055, kind)
    }
    const span = bounds.getSize(new Vector3())
    assert.ok(span.x > 0.3 && span.z > 0.18 && span.y > 0.15, kind)
  }
})
test('Fliers resume their frozen hover smoothly and center for attacks', () => {
  const a = spawn('moth')
  advance(a, 2, 0.1, 0, true, false)
  const frozen = a.body.position.clone()
  assert.ok(Math.abs(frozen.x) > 0.1)
  advance(a, 6, 0.1, 0, true, false)
  assert.ok(a.body.position.equals(frozen))
  advance(a, 7, 0.1, 0, false, false)
  assert.ok(a.body.position.equals(frozen))
  for (let i = 1; i <= 30; i++) advance(a, 7 + i / 60, 1 / 60, 0, false, true)
  assert.ok(Math.hypot(a.body.position.x, a.body.position.z) < 0.001)
  const attack = { type: 'attack', m: a, aim: player }
  stageCombat([attack])
  strikeAt(a, attack, 7.5)
  advance(a, 7.67, 0.17, 0, false, false)
  assert.equal(a.body.position.x, 0)
  advance(a, 8.2, 0.1, 0, false, false)
  assert.ok(Math.hypot(a.body.position.x, a.body.position.z) > 0.1)
})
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
test('Every defeat lands or dissipates, then takes its shadow with it', () => {
  for (const kind of Object.keys(foes)) {
    const a = spawn(kind)
    const effect = defeat(a, 7)
    for (let j = 0; j <= 40; j++) {
      const u = j / 40
      const last = a.body.quaternion.clone()
      effect.animate(7 + u * effect.duration, u)
      if (j) assert.ok(last.angleTo(a.body.quaternion) < 0.94, kind + ' snapped mid-fall')
      if (j === 30) {
        const bounds = new Box3().setFromObject(a.body, true)
        if (kind === 'wraith') assert.ok(a.body.scale.x < 0.4)
        else assert.ok(Math.abs(bounds.min.y) < 0.002, kind + ' missed the floor')
      }
    }
    assert.equal(a.material.uniforms.decay.value, 1)
    assert.equal(a.g.children[1].scale.x, 0)
    effect.material.dispose()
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
