import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { populations, rng } from '../src/game.js'
import { tile } from '../src/dungeon.js'
import { TitleScene } from '../src/title.js'

const roster = [...new Set(populations.slice(0, 4).flat())]

test('The title rotates every 15 visible seconds and pauses without losing elapsed time', () => {
  const scene = new TitleScene()
  assert.equal(scene.due(1000), false)
  assert.equal(scene.due(15999), false)
  assert.equal(scene.due(16000), true)
  assert.equal(scene.due(21000), false)
  scene.pause()
  assert.equal(scene.due(91000), false)
  assert.equal(scene.due(100999), false)
  assert.equal(scene.due(101012), true)
  assert.equal(scene.due(115999), false)
  assert.equal(scene.due(116000), true)
})

test('Every shuffle shows all nine residents once and changes floors even across cycle boundaries', () => {
  assert.equal(roster.length, 9)
  for (const random of [rng(42), () => 0, () => 0.999]) {
    const scene = new TitleScene(random)
    let lastKind, lastDepth
    for (let cycle = 0; cycle < 5; cycle++) {
      const seen = new Set()
      for (let i = 0; i < roster.length; i++) {
        if (cycle || i) scene.next()
        const { depth } = scene.game.s
        const { kind } = scene.enemy
        assert.notEqual(depth, lastDepth)
        assert.notEqual(kind, lastKind)
        assert.ok(depth >= 1 && depth <= 4)
        assert.ok(populations[depth - 1].includes(kind))
        assert.equal(scene.taunt(i).m, scene.enemy)
        seen.add(kind)
        lastKind = kind
        lastDepth = depth
      }
      assert.deepEqual(seen, new Set(roster))
    }
  }
})

test('The order is reshuffled after a full cycle', () => {
  const scene = new TitleScene(rng(123))
  const cycle = () =>
    roster.map(() => {
      const kind = scene.enemy.kind
      scene.next()
      return kind
    })
  assert.notDeepEqual(cycle(), cycle())
})

test('Each title encounter frames one native enemy in the open entrance of depths 1–4', () => {
  for (const [i, pool] of populations.slice(0, 4).entries()) {
    for (const kind of pool) {
      const rolls = [(roster.indexOf(kind) + 0.5) / roster.length, (i + 0.5) / 4]
      const scene = new TitleScene(() => rolls.shift() ?? 0.19)
      const { game, enemy, camera } = scene
      assert.equal(game.s.depth, i + 1)
      assert.equal(enemy.kind, kind)
      assert.deepEqual(game.f.mobs, [enemy])
      assert.ok(game.walk(enemy.x, enemy.z))
      for (const [w, h, rect] of [
        [1440, 900, { left: 760, top: 100, width: 620, height: 640 }],
        [390, 844, { left: 15, top: 180, width: 360, height: 240 }],
      ]) {
        scene.frame(rect, w, h)
        scene.update(1, 0.016, true)
        camera.updateMatrixWorld()
        const point = new Vector3(enemy.x * tile, 1, enemy.z * tile).project(camera)
        const x = ((point.x + 1) * w) / 2
        const y = ((1 - point.y) * h) / 2
        assert.ok(Math.abs(x - (rect.left + rect.width / 2)) < 1, kind)
        assert.ok(y > rect.top && y < rect.top + rect.height, kind)
      }
    }
  }
})

test('Taunts trigger a single attack without advancing play and reduced motion locks the camera', () => {
  const scene = new TitleScene(() => 0.5)
  const before = structuredClone(scene.game.s)
  scene.update(0, 0.1, true)
  const rest = scene.camera.position.clone()
  scene.pointer = 1
  const event = scene.taunt(1)
  assert.equal(event.type, 'attack')
  assert.equal(event.m, scene.enemy)
  assert.equal(scene.taunt(1.1), undefined)
  scene.update(1.3, 0.1, false)
  assert.ok(scene.camera.position.x > rest.x)
  assert.ok(scene.camera.position.z > rest.z)
  scene.update(1.32, 0.02, true)
  assert.deepEqual(scene.camera.position, rest)
  assert.ok(scene.taunt(2))
  assert.deepEqual(scene.game.s, before)
})
