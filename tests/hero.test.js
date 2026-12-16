import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Game, items, roles } from '../src/game.js'
import { heroModel } from '../src/heroes.js'
import { cameraClearance, followHero, Orbit } from '../src/camera.js'
import { tile } from '../src/dungeon.js'

test('Each class can wear every weapon and coat, then go unarmed or return to class defaults', () => {
  const mat = new T.MeshBasicMaterial()
  for (const [role, { kit, armor }] of Object.entries(roles)) {
    const hero = heroModel(role, mat, false)
    hero.startingGear()
    const mesh = (name) => hero.root.getObjectByName(name)
    const original = mesh(kit)
    assert.ok(original && mesh(armor))
    const keys = (slot) => Object.keys(items).filter((k) => items[k][1] === slot)
    for (const weapon of keys('hand')) {
      hero.wear(weapon, armor)
      assert.equal(mesh(weapon).parent.name, 'arm-1')
      assert.equal(mesh('arm-1').children.length, 1)
    }
    for (const coat of keys('body')) {
      hero.wear(kit, coat)
      assert.equal(mesh(coat).parent.name, 'spine')
      const spine = mesh('spine')
      assert.equal(spine.children.filter((c) => keys('body').includes(c.name)).length, 1)
    }
    hero.wear('fist', undefined)
    hero.pose(0.5, { angle: 0, stride: 1, slash: 1, swing: 1 })
    assert.ok(mesh('tunic'))
    assert.equal(mesh('arm-1').children.length, 0)
    assert.equal(mesh(armor), undefined)
    hero.startingGear()
    assert.equal(mesh(kit), original)
    assert.equal(mesh('tunic'), undefined)
  }
})
test('Shoulder camera cannot pass a closed door, diagonal corner or ladder', () => {
  const game = new Game(5)
  game.f.tiles = { '0,0': '.', '0,1': '+', '0,2': '.', '1,1': '.' }
  game.f.objects = []
  const sweep = (x, z) => cameraClearance(game, 0, 0, x, z)
  assert.ok(sweep(0, 3.5) < 0.33)
  assert.ok(sweep(tile, tile) < 0.5)
  game.f.tiles['0,1'] = '.'
  assert.equal(sweep(0, 3.5), 1)
  game.f.objects.push({ kind: 'up', x: 0, z: 1 })
  assert.ok(sweep(0, 3.5) < 0.8)
})
test('Third person preserves eye position and facing and eases back from a wall', () => {
  const game = new Game(6)
  game.f.objects = []
  const camera = new T.PerspectiveCamera(66, 1.77, 0.035, 33)
  camera.position.set(14 * tile, 1.58, 23 * tile)
  const eye = camera.position.clone()
  const view = { camera, chase: camera.clone(), yaw: 0, pitch: 0, lowAim: 0 }
  assert.equal(followHero(view, game, 0.016), 1)
  game.f.tiles['14,24'] = '+'
  const tight = followHero(view, game, 0.016)
  assert.ok(tight < 0.3)
  game.f.tiles['14,24'] = '.'
  const expanding = followHero(view, game, 0.016)
  assert.ok(expanding > tight && expanding < 1)
  assert.deepEqual(camera.position, eye)
  assert.equal(view.yaw, 0)
  assert.equal(game.s.turn, 0)
})
test('Third-person taps, long holds, drags and cancelled presses stay distinct', () => {
  const orbit = new Orbit()
  orbit.start(0)
  orbit.move(1, 1, 0.004)
  assert.equal(orbit.release(90), true)
  orbit.start(200)
  orbit.update(480, 0.1)
  assert.ok(orbit.blend > 0)
  assert.equal(orbit.release(510), false)
  orbit.start(700)
  orbit.move(7, 0, 0.004)
  assert.equal(orbit.release(730), false)
  orbit.start(800)
  orbit.reset()
  assert.equal(orbit.release(830), false)
  assert.equal(orbit.angle, 0)
})

test('A complete orbit keeps the hero facing forward and returns on the shorter arc', () => {
  const game = new Game(6)
  game.f.objects = []
  const camera = new T.PerspectiveCamera(66, 1.77, 0.035, 33)
  camera.position.set(14 * tile, 1.58, 23 * tile)
  const orbit = new Orbit()
  const view = { camera, chase: camera.clone(), yaw: 0, pitch: 0, lowAim: 0, orbit }
  followHero(view, game, 0.016)
  const start = view.chase.position.clone()
  orbit.start(100)
  orbit.move(760, 20, 0.0028)
  orbit.update(290, 0.1)
  orbit.update(390, 0.1)
  followHero(view, game, 0.1)
  assert.ok(view.chase.position.z < camera.position.z)
  assert.ok(orbit.angle > Math.PI)
  assert.equal(orbit.release(400), false)
  assert.ok(orbit.angle < 0)
  const a = orbit.angle
  orbit.update(590, 0.1)
  assert.ok(orbit.angle > a && orbit.angle < 0)
  orbit.update(800, 0.1)
  followHero(view, game, 0.1)
  assert.ok(start.distanceTo(view.chase.position) < 0.001)
  assert.equal(view.yaw, 0)
  assert.equal(view.pitch, 0)
  assert.equal(game.s.turn, 0)
})
test('Walking and strafing alternate supporting feet and leave the soles grounded', () => {
  const hero = heroModel('Warden', new T.MeshBasicMaterial(), false)
  hero.startingGear()
  const sample = (phase, dir) => {
    hero.pose(0.8, { angle: 0, phase, ...dir })
    return [-1, 1].map((s) => hero.root.getObjectByName('boot' + s).getWorldPosition(new T.Vector3()))
  }
  for (const dir of [{ stride: 1 }, { stride: -1 }, { strafe: 1 }, { strafe: -1 }]) {
    const [a, b] = sample(Math.PI / 2, dir),
      [c, d] = sample(1.5 * Math.PI, dir)
    assert.ok(a.y > b.y + 0.16 && d.y > c.y + 0.16)
    assert.ok(Math.abs(b.y - 0.125) < 0.005 && Math.abs(c.y - 0.125) < 0.005)
    for (let j = 0; j <= 32; j++) {
      const [left, right] = sample((Math.PI * j) / 16, dir)
      assert.ok(left.x < right.x && left.y > 0.12 && right.y > 0.12)
    }
  }
})
test('Weapons follow the wrist and flasks follow the free hand to the face, then disappear', () => {
  for (const role of Object.keys(roles)) {
    const hero = heroModel(role, new T.MeshBasicMaterial(), false)
    hero.startingGear()
    const pos = (name) => hero.root.getObjectByName(name).getWorldPosition(new T.Vector3())
    for (const k of ['sword', 'maul', 'rapier']) {
      hero.wear(k, 'mail')
      hero.pose(1, { angle: 0 })
      const rest = pos(k)
      hero.pose(1, { angle: 0, motion: 'swing', elapsed: 0.145 })
      assert.ok(pos(k).distanceTo(rest) > 0.16)
      assert.ok(pos(k).distanceTo(pos('arm-1')) < 0.001)
    }
    hero.pose(1, { angle: 0, motion: 'drink', kind: 'ether', useTime: 0.5, drink: 1 })
    const bottle = hero.root.getObjectByName('ether')
    assert.equal(bottle.parent, hero.palm)
    const mouth = bottle.localToWorld(new T.Vector3(0, 0.5, 0))
    assert.ok(mouth.distanceTo(new T.Vector3(0, 1.64, 0.23)) < 0.22)
    hero.pose(1, { angle: 0, motion: 'cast', kind: 'bolt', elapsed: 0.15 })
    assert.equal(bottle.parent, null)
    assert.ok(pos('arm1').z > 0.59)
  }
})
