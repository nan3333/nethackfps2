import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Game, items, roles } from '../src/game.js'
import { heroModel } from '../src/heroes.js'
import { gauntlet, hand } from '../src/models.js'
import { firstPersonBow } from '../src/bows.js'
import { castPose, swingPose } from '../src/firstPerson.js'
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
test('Each outfit changes the moving guards and cloth without replacing the rig or grip', () => {
  const coats = Object.keys(items).filter((k) => items[k][1] === 'body')
  for (const [role, { kit }] of Object.entries(roles)) {
    const hero = heroModel(role, new T.MeshBasicMaterial(), false)
    hero.wear(kit)
    const find = (name) => hero.root.getObjectByName(name)
    const weapon = find(kit)
    const nodes = [
      'apron',
      'tail0',
      'tail1',
      ...[-1, 1].flatMap((s) => ['shoulder', 'elbow', 'arm', 'knee', 'boot'].map((name) => name + s)),
    ].map(find)
    const plain = nodes.map((part) => part.geometry)
    const shoulders = new Set()
    for (const coat of coats) {
      hero.wear(kit, coat)
      hero.pose(0.2, { angle: 0, roll: 0.42, rollDirection: 1.2 })
      hero.root.updateMatrixWorld()
      assert.equal(find(kit), weapon)
      for (const [i, node] of nodes.entries()) {
        assert.equal(find(node.name), node)
        assert.notEqual(node.geometry, plain[i])
        assert.ok(node.matrixWorld.elements.every(Number.isFinite))
        for (const attr of Object.values(node.geometry.attributes))
          assert.ok(attr.array.every(Number.isFinite), role + ' ' + coat + ' ' + node.name)
      }
      const shoulder = find('shoulder1').geometry
      shoulders.add(shoulder.attributes.position.array.join(','))
      hero.wear(kit)
      nodes.forEach((node, i) => assert.equal(node.geometry, plain[i]))
      hero.wear(kit, coat)
      assert.equal(find('shoulder1').geometry, shoulder)
    }
    assert.equal(shoulders.size, coats.length)
  }
})

test('First-person outfits share a glove between weapons and held supplies', () => {
  const colors = new Set()
  for (const [kind, [, slot]] of Object.entries(items)) {
    if (slot !== 'body') continue
    const glove = gauntlet(kind)
    for (const attr of Object.values(glove.attributes)) assert.ok(attr.array.every(Number.isFinite))
    colors.add(glove.attributes.shade.array.join(','))
    for (const held of ['sword', 'briar', 'heal', 'food']) {
      const mesh = hand(null, held, glove)
      assert.equal(mesh.geometry, glove)
      assert.ok(mesh.children.length)
    }
  }
  assert.equal(colors.size, Object.values(items).filter(([, slot]) => slot === 'body').length)
})
test('Every class rolls in the travel direction, clears the floor and returns to its stance', () => {
  for (const role of Object.keys(roles)) {
    const hero = heroModel(role, new T.MeshBasicMaterial(), false)
    hero.startingGear()
    const body = hero.root.getObjectByName('spine').parent
    hero.pose(1, { angle: 0 })
    const rest = hero.palm.getWorldPosition(new T.Vector3())
    for (let i = 0; i < 8; i++) {
      const direction = (i * Math.PI) / 4
      let turns = 0
      for (let j = 1; j <= 16; j++) {
        const prev = body.quaternion.clone()
        hero.pose(1, { angle: 0, roll: j / 16, rollDirection: direction })
        turns += prev.angleTo(body.quaternion)
        // Exclude the bow's hidden nocked arrow and stowed props.
        body.updateWorldMatrix(true, true)
        const bounds = new T.Box3(),
          vertex = new T.Vector3()
        body.traverseVisible((part) => {
          if (!part.isMesh) return
          const points = part.geometry.attributes.position
          for (let n = 0; n < points.count; n++)
            bounds.expandByPoint(vertex.fromBufferAttribute(points, n).applyMatrix4(part.matrixWorld))
        })
        assert.ok(bounds.min.y >= -0.005 && bounds.min.y < 0.05, role)
        if (j === 5) {
          const top = new T.Vector3(0, 1, 0).applyQuaternion(body.quaternion)
          assert.ok(top.dot(new T.Vector3(-Math.sin(direction), 0, Math.cos(direction))) > 0.9)
        }
        if (j === 8) assert.ok(new T.Vector3(0, 1, 0).applyQuaternion(body.quaternion).y < -0.98)
      }
      assert.ok(Math.abs(turns - 2 * Math.PI) < 0.001)
      assert.ok(hero.palm.getWorldPosition(new T.Vector3()).distanceTo(rest) < 0.001)
    }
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
test('Third-person idles turn the head and shift weight without moving either boot', () => {
  for (const role of Object.keys(roles)) {
    const hero = heroModel(role, new T.MeshBasicMaterial(), false)
    hero.startingGear()
    const body = hero.root.getObjectByName('spine').parent
    const helm = hero.root.getObjectByName('helm')
    const feet = [-1, 1].map((s) => hero.root.getObjectByName('boot' + s))
    const position = (part) => part.getWorldPosition(new T.Vector3())
    hero.pose(0, { angle: 0, idle: 1 })
    const start = feet.map(position)
    let left = 0,
      right = 0,
      lean = 0
    for (let j = 1; j <= 180; j++) {
      hero.pose(j / 20, { angle: 0, idle: 1 })
      left = Math.min(left, helm.rotation.y)
      right = Math.max(right, helm.rotation.y)
      lean = Math.max(lean, Math.abs(body.position.x))
      feet.forEach((foot, i) => assert.ok(position(foot).distanceTo(start[i]) < 0.001, role))
      assert.equal(body.rotation.y, 0)
    }
    assert.ok(left < -0.38 && right > 0.38 && lean > 0.08, role)
    hero.pose(1.6, { angle: 0, idle: 1, stride: 1 })
    const walking = helm.quaternion.clone()
    hero.pose(1.6, { angle: 0, stride: 1 })
    assert.ok(walking.equals(helm.quaternion))
  }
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

test('Every attack has three distinct poses, with a common rest pose and a connected draw hand', () => {
  const mat = new T.MeshBasicMaterial()
  const hero = heroModel('Hexblade', mat, false)
  const pos = (node) => node.getWorldPosition(new T.Vector3())
  for (const [motion, weapon] of [
    ['swing', 'sword'],
    ['cast', 'saber'],
    ['shot', 'yew'],
  ]) {
    hero.wear(weapon, 'mail')
    const held = hand(mat, weapon)
    const track = motion === 'cast' ? hero.palm : hero.root.getObjectByName(weapon)
    function pose(variant, elapsed) {
      hero.pose(1, { angle: 0, motion, kind: motion === 'cast' ? 'bolt' : weapon, variant, elapsed })
      held.position.set(0, 0, 0)
      held.rotation.set(0, 0, 0)
      if (motion === 'shot') firstPersonBow(held, weapon, elapsed, 0, 0, 0, variant)
      if (motion === 'cast') castPose(held, elapsed, variant, 0)
      if (motion === 'swing') swingPose(held, elapsed, variant, 0)
      track.updateWorldMatrix(true, false)
      held.updateMatrixWorld()
      return [track.matrixWorld.toArray(), held.matrixWorld.toArray()]
    }
    const rest = pose(0, 0.5)
    const seen = [new Set(), new Set()]
    for (let variant = 0; variant < 3; variant++) {
      const active = pose(variant, 0.138)
      active.forEach((transform, i) => {
        assert.ok(transform.every(Number.isFinite))
        seen[i].add(transform.join(','))
      })
      if (motion === 'shot') {
        const nock = track.getObjectByName('nocked')
        assert.ok(pos(hero.palm).distanceTo(pos(nock)) < 0.15)
        assert.ok(pos(held.getObjectByName('draw')).distanceTo(pos(held.getObjectByName('nocked'))) < 0.001)
        pose(variant, 0.17)
        assert.equal(nock.visible, false)
        assert.equal(held.getObjectByName('nocked').visible, false)
      }
      assert.deepEqual(pose(variant, 0.5), rest)
    }
    for (const variants of seen) assert.equal(variants.size, 3, motion)
  }
})
