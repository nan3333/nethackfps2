import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { Game, key, roles } from '../src/game.js'
import { bowRange } from '../src/loot.js'
import { arrowRelease, stageCombat } from '../src/combatTiming.js'
import { heroModel } from '../src/heroes.js'

function archery(weapon, range, role = 'Ranger') {
  const g = new Game(1, role)
  g.s.pack[0].kind = weapon
  for (let i = 0; i <= 8; i++) g.f.tiles[key(14, 23 - i)] = '.'
  g.f.mobs = [{ kind: 'knight', x: 14, z: 23 - range, hp: 100, max: 100, energy: 0, frozen: 30 }]
  g.roll = () => 1
  return g
}

test('Bows have finite reach, hit the nearest visible enemy and cannot shoot through a door', () => {
  for (const [kind, reach] of Object.entries(bowRange)) {
    const g = archery(kind, reach + 1)
    const far = g.f.mobs[0]
    g.act('swing')
    assert.equal(far.hp, 100)
    far.z++
    assert.equal(g.target(0, g.weaponRange), far)
    g.f.tiles[key(14, 21)] = '+'
    g.act('swing')
    assert.equal(far.hp, 100)
    assert(!g.s.practice[kind])
    g.f.tiles[key(14, 21)] = '.'
    g.act('swing')
    assert(far.hp < 100)
    const near = { ...far, z: 21, hp: 100 }
    g.f.mobs.push(near)
    const hp = far.hp
    g.act('swing')
    assert(near.hp < 100)
    assert.equal(far.hp, hp)
    assert.equal(g.s.turn, 4)
    assert.equal(g.s.practice[kind], 2)
    assert.equal(g.s.mp, g.s.mana)
  }
})

test('Only Rangers gain distance damage, and stepping into a foe fires at point blank', () => {
  for (const role of Object.keys(roles)) {
    const close = archery('briar', 1, role)
    const ranged = archery('briar', 2, role)
    assert(close.act('step', 0).some((e) => e.type === 'shot'))
    assert.equal(close.s.z, 23)
    ranged.act('swing')
    assert.equal(close.f.mobs[0].hp - ranged.f.mobs[0].hp, role === 'Ranger' ? 3 : 0)
  }
  const damage = (range) =>
    archery('yew', range)
      .act('swing')
      .find((e) => e.type === 'hit').n
  assert.equal(damage(4) - damage(3), 2)
})

test('Ember recurve counts hits across a save, and misses do not consume a charged arrow', () => {
  const g = archery('emberbow', 3)
  const fire = (game) => game.act('swing').find((e) => e.type === 'hit').n
  const normal = fire(g)
  assert.equal(fire(g), normal)
  const copy = new Game()
  copy.restore(JSON.parse(JSON.stringify(g.s)))
  copy.roll = () => 1
  copy.act('swing', null, Math.PI)
  assert.equal(fire(copy), normal + 4)
  assert.equal(fire(copy), normal)
})

test('Arrow arrival scales with range and schedules impact and death together', () => {
  let last = arrowRelease
  for (const range of [1, 4, 7]) {
    const g = archery('yew', range)
    g.f.mobs[0].hp = 1
    const events = g.act('swing')
    stageCombat(events)
    const arrival = events.find((e) => e.type === 'shot').contact
    assert(arrival > last && arrival < 0.445)
    assert.equal(events.find((e) => e.type === 'hit').delay, arrival)
    assert.equal(events.find((e) => e.type === 'slain').delay, arrival)
    last = arrival
  }
})

test('Both bow limbs flex on draw, the arrow leaves the wrist and the bow returns to rest', () => {
  const hero = heroModel('Ranger', new T.MeshBasicMaterial(), false)
  for (const kind in bowRange) {
    hero.wear(kind, 'hide')
    const bow = hero.root.getObjectByName(kind)
    const shaft = bow.getObjectByName('nocked')
    const pose = (elapsed) => hero.pose(0, { motion: 'shot', elapsed, angle: 0 })
    pose(0)
    const rest = shaft.position.z
    pose(0.138)
    assert(shaft.visible && shaft.position.z > rest + 0.2)
    for (const s of [-1, 1]) {
      assert(bow.getObjectByName('limb' + s).rotation.x * s > 0)
      assert.equal(bow.getObjectByName('string' + s).position.distanceTo(shaft.position), 0)
    }
    assert(
      hero.palm.getWorldPosition(new T.Vector3()).distanceTo(shaft.getWorldPosition(new T.Vector3())) < 0.15
    )
    pose(0.18)
    assert(!shaft.visible)
    pose(0.45)
    assert.equal(shaft.position.z, rest)
    hero.root.updateMatrixWorld()
    hero.root.traverse((o) => assert(o.matrixWorld.elements.every(Number.isFinite)))
  }
})
