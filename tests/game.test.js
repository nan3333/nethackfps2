import test from 'node:test'
import { bowRange } from '../src/loot.js'
import assert from 'node:assert/strict'
import { Game, dirs, key, start, roles, items } from '../src/game.js'

test('Jump advances exactly one ordinary wait turn without moving or striking', () => {
  const jumping = new Game(35)
  const waiting = new Game(35)
  const events = jumping.act('jump')
  waiting.act('wait')
  assert.equal(events.filter((e) => e.type === 'jump').length, 1)
  assert.equal(jumping.s.turn, 1)
  assert.deepEqual(jumping.s, waiting.s)
  assert.equal(jumping.f.mobs[0].z, start.z - 1)
})

function route(g, goal) {
  const q = [{ ...start, x: g.s.x, z: g.s.z, steps: [] }],
    seen = new Set()
  for (const { x, z, steps } of q) {
    if (x === goal.x && z === goal.z) return steps
    for (const [dx, dz] of dirs.filter(([a, b]) => !(a * b))) {
      const a = x + dx,
        b = z + dz,
        id = key(a, b)
      if (seen.has(id) || !g.tile(a, b)) continue
      seen.add(id)
      q.push({ x: a, z: b, steps: [...steps, Math.atan2(dx, -dz)] })
    }
  }
  throw new Error('Unreachable target')
}
test('The generated floors have a path to the objective, shops and altars', () => {
  for (let seed = 0; seed < 100; seed++) {
    const g = new Game(seed)
    for (let depth = 1; depth <= 8; depth++) {
      g.enter(depth)
      for (const kind of ['merchant', 'altar', depth === 8 ? 'throne' : 'down'])
        route(
          g,
          g.f.objects.find((v) => v.kind === kind)
        )
    }
  }
})
test('Looking around, inspecting items and blocked moves cost no time', () => {
  const g = new Game(42)
  const before = JSON.stringify(g.s)
  for (let a = -6; a < 6; a += 0.01) {
    g.target(a)
    g.nearby(a)
  }
  assert.equal(JSON.stringify(g.s), before)
  g.act('interact')
  assert.equal(g.s.turn, 0)
  g.s.x = 12
  g.s.z = 21
  g.act('step', -Math.PI / 2)
  assert.equal(g.s.turn, 0)
})
test('A cursed weapon only binds when deliberately equipped, not on pickup', () => {
  const g = new Game(42)
  g.s.x = 13
  g.s.z = 22
  g.f.objects.push({ kind: 'saber', x: 13, z: 21, curse: true })
  const sword = g.equipped('hand')
  const events = g.act('interact')
  assert(events.some((v) => v.type === 'pickup'))
  assert(!events.some((v) => v.type === 'equip'))
  assert.equal(g.equipped('hand'), sword)
  assert.equal(g.belt[0], 'sword')
  const saber = g.s.pack.find((o) => o.kind === 'saber')
  assert(saber.curse && !saber.on)
  g.act('use', saber)
  assert.equal(g.weapon, 'saber')
  g.act('use', sword)
  assert.equal(g.weapon, 'saber')
  g.add({ kind: 'ward' })
  g.act('use', g.s.pack.at(-1))
  g.act('drop', g.equipped('hand'))
  assert.equal(g.weapon, 'fist')
  assert.equal(g.nearby(0).kind, 'saber')
})
test('Save, restore, and replay preserve random state and mutations', () => {
  const a = new Game(89),
    b = new Game()
  a.act('step', 0)
  b.s = JSON.parse(JSON.stringify(a.s))
  for (const t of ['swing', 'wait', 'swing', 'search']) {
    a.act(t)
    b.act(t)
  }
  assert.deepEqual(JSON.parse(JSON.stringify(a.s)), b.s)
})
test('Food, poison, hunger, effects, speed and death use turns', () => {
  const g = new Game(43),
    s = g.s
  g.add({ kind: 'vial' })
  g.act('use', s.pack.at(-1))
  assert.equal(s.identified, 'Haste')
  assert.equal(g.f.mobs[0].energy, 6)
  s.hunger = 1
  g.act(
    'use',
    s.pack.find((o) => o.kind === 'food')
  )
  assert.equal(s.hunger, 150)
  s.hp = 1
  s.effects.poison = 2
  g.act('wait')
  assert.equal(s.end, 'dead')
  const t = s.turn
  g.act('step', 0)
  assert.equal(s.turn, t)
})
test('A full descent, boss fight and return can be completed with normal turns', () => {
  // The navigator knows the map but uses only normal game actions.
  function campaign(seed, role) {
    const g = new Game(seed, role),
      s = g.s
    const isUpgrade = (o) => {
      if (o.on || o.curse) return false
      const item = items[o.kind]
      if (item?.[1] === 'body') return item[2] + (o.bonus || 0) > g.armor
      return (
        item?.[1] === 'hand' &&
        !!bowRange[o.kind] === (role === 'Ranger') &&
        item[2] + (o.bonus || 0) > g.stat('hand')
      )
    }
    let returning = false
    for (let i = 0; i < 1400 && !s.end; i++) {
      const aim = g.boss?.aim
      if (aim?.rite === 'tide') {
        g.act('jump')
        continue
      }
      if (aim?.rite === 'fall') {
        const side = dirs.find(
          ([x, z]) => g.walk(s.x + x, s.z + z) && !g.mob(s.x + x, s.z + z) && g.clear(s.x, s.z, x, z)
        )
        if (side) {
          g.act('step', Math.atan2(side[0], -side[1]))
          continue
        }
      }
      const target = returning ? 'up' : s.depth === 8 ? 'crown' : 'down'
      let goal = g.f.objects.find((o) => o.kind === target) || g.f.mobs.find((o) => o.kind === 'king')
      // Surviving the return leg requires supplies and gear from the route.
      const candidates = g.f.objects.filter(
        (o) => g.sight(s, o) && Math.max(Math.abs(s.x - o.x), Math.abs(s.z - o.z)) <= 4
      )
      const loot = candidates.find(
        (o) =>
          (o.kind === 'altar' && s.hp < s.max * 0.7) ||
          o.kind === 'heal' ||
          o.kind === 'ether' ||
          (isUpgrade(o) && g.load + items[o.kind][3] <= g.capacity)
      )
      if (loot) goal = loot
      const upgrade = s.pack.find(isUpgrade)
      if (upgrade) {
        g.act('use', upgrade)
        continue
      }
      const ether = s.pack.find((o) => o.kind === 'ether')
      if (ether && s.mp <= 2) {
        g.act('use', ether)
        continue
      }
      const path = route(g, goal)
      const heal = s.pack.find((o) => o.kind === 'heal'),
        food = s.pack.find((o) => ['food', 'meat'].includes(o.kind))
      if (s.hp <= s.max - 14 && heal) {
        g.act('use', heal)
        continue
      }
      if (s.hunger < 100 && food) {
        g.act('use', food)
        continue
      }
      const ranged = g.f.mobs.find(
        (m) => Math.max(Math.abs(m.x - s.x), Math.abs(m.z - s.z)) <= 6 && g.canFight(m) && g.sight(s, m)
      )
      if (role === 'Ranger' && ranged) {
        const yaw = Math.atan2(ranged.x - s.x, s.z - ranged.z)
        const target = g.target(yaw, g.weaponRange)
        if (target && (Math.max(Math.abs(target.x - s.x), Math.abs(target.z - s.z)) >= 2 || s.mp < 4)) {
          g.act('swing', null, yaw)
          continue
        }
      }
      if (s.mp >= 4 && ranged) {
        const heading = Math.atan2(ranged.x - s.x, s.z - ranged.z)
        g.act('cast', 'bolt', heading)
        continue
      }
      const enemies = g.f.mobs.filter(
        (m) => g.canFight(m) && Math.max(Math.abs(m.x - s.x), Math.abs(m.z - s.z)) <= 1 && g.sight(s, m)
      )
      if (enemies.length) {
        const m = enemies[0]
        g.act('swing', null, Math.atan2(m.x - s.x, s.z - m.z))
        continue
      }
      const standing = g.nearby(0)
      if (
        standing &&
        standing.x === s.x &&
        standing.z === s.z &&
        ['heal', 'food', 'gold', 'meat'].includes(standing.kind)
      ) {
        g.act('interact')
        continue
      }
      if (path.length) {
        g.act('step', path[0])
        continue
      }
      g.act('interact')
      if (s.pack.some((o) => o.kind === 'crown')) returning = true
    }
    return s
  }
  const wins = {}
  for (let seed = 1; seed <= 40; seed++)
    for (const r of Object.keys(roles)) {
      const s = campaign(seed, r)
      assert(s.end, 'Simulation should finish on seed ' + seed + ' as ' + r)
      if (s.end === 'won') {
        assert(s.kills > 0)
        assert.equal(Object.keys(s.levels).length, 8)
        assert.equal(s.depth, 1)
        wins[r] ??= []
        wins[r].push(seed)
      }
    }
  console.log('Winning seeds', wins)
  assert.equal(Object.keys(wins).length, Object.keys(roles).length)
})

test('A clear hallway draws monsters from twelve tiles without extending their attack reach', () => {
  const g = new Game(6)
  const m = { kind: 'oracle', x: 14, z: 10, energy: 0, hp: 17 }
  g.f.mobs = [m]
  g.f.tiles = {}
  for (let z = 10; z <= 23; z++) g.f.tiles[key(14, z)] = '.'
  g.act('wait')
  assert(!m.alert, 'thirteen tiles away')
  g.act('step', 0)
  assert.equal(g.s.z, 22)
  assert(m.alert)
  assert.equal(m.z, 11)
  assert(!m.aim)
  g.act('wait')
  assert.equal(m.z, 12)
  assert.equal(g.s.hp, g.s.max)

  // Break sight by stepping into a side passage. Even an alerted monster
  // should stop tracking at this distance, despite having a walkable route.
  g.f.tiles[key(15, 22)] = '.'
  g.act('step', Math.PI / 2)
  assert.equal(g.s.x, 15)
  assert.equal(m.z, 12)
  g.act('step', -Math.PI / 2)
  assert.equal(m.z, 13)
})

test('Walls and closed doors block long-range detection until the way opens', () => {
  const g = new Game(6)
  const m = { kind: 'oracle', x: 14, z: 13, energy: 0, hp: 17 }
  g.f.mobs = [m]
  for (let z = 13; z <= 23; z++) g.f.tiles[key(14, z)] = '.'
  delete g.f.tiles[key(14, 22)]
  g.act('wait')
  assert(!m.alert)
  g.f.tiles[key(14, 22)] = '+'
  g.act('wait')
  assert(!m.alert)
  g.act('interact')
  assert(m.alert)
  assert.equal(m.z, 14)
})

test('Only a missed melee swing reaching stone makes a wall impact', () => {
  const g = new Game(6)
  const { x, z } = g.s
  g.f.mobs = []
  const swing = () => g.act('swing', null, Math.PI / 2)[0]
  const near = key(x + 1, z)
  delete g.f.tiles[near]
  assert.equal(swing().wall, true)
  assert.equal(g.s.turn, 1)
  g.f.tiles[near] = '.'
  delete g.f.tiles[key(x + 2, z)]
  assert.equal(swing().wall, false)
  g.equipped('hand').kind = 'pike'
  assert.equal(swing().wall, true)
  g.f.tiles[near] = '+'
  assert.equal(swing().wall, false)
  delete g.f.tiles[near]
  g.equipped('hand').kind = 'yew'
  assert.equal(swing().type, 'shot')
  const occupied = new Game(6)
  Object.assign(occupied.f.mobs[0], { x, z: z - 1 })
  const hit = occupied.act('swing', null, 0)
  assert.ok(hit.some((e) => e.type === 'hit'))
  assert.equal(hit[0].wall, false)
})

test('Melee, spellcasting and visibility respect a blocked corner', () => {
  const g = new Game(6)
  const m = g.f.mobs[0]
  g.s.x = 13
  g.s.z = 22
  delete g.f.tiles[key(14, 22)]
  assert.equal(g.sight(g.s, m), false)
  assert.equal(g.target(Math.PI / 4, 6), undefined)
  assert.equal(g.target(Math.PI / 4), undefined)
  const hp = m.hp
  assert.equal(g.act('swing', null, Math.PI / 4)[0].wall, true)
  assert.equal(hp, m.hp)
})
test('A hound eats a ration, fights, and follows on the next floor', () => {
  const g = new Game(16),
    s = g.s
  g.enter(3)
  const o = g.f.objects.find((v) => v.kind === 'hound')
  s.x = o.x
  s.z = o.z + 1
  g.act('interact')
  assert(s.pet)
  g.act('hound', 'aggressive')
  assert.equal(s.pack.find((v) => v.kind === 'food').n, 2)
  const m = g.f.mobs[0]
  Object.assign(m, { x: o.x + 1, z: o.z })
  g.act('wait')
  assert(m.hp < m.max)
  g.enter(4)
  assert.equal(Math.max(Math.abs(s.pet.x - s.x), Math.abs(s.pet.z - s.z)), 1)
})
test('Trap searches reveal hazards, blessing cleanses curses, stairs persist', () => {
  const g = new Game(73)
  g.f.mobs = []
  const trap = { kind: 'trap', x: 14, z: 22, hidden: true }
  g.f.objects.push(trap)
  g.act('search')
  assert(!trap.hidden)
  g.act('step', 0)
  assert.equal(g.s.hp, 27)
  const w = g.equipped('hand')
  w.curse = true
  const shrine = g.f.objects.find((o) => o.kind === 'altar')
  g.s.x = shrine.x
  g.s.z = shrine.z
  g.act('interact')
  assert(!w.curse)
  assert.equal(w.bonus, 1)
  const stairs = g.f.objects.find((o) => o.kind === 'down')
  g.s.x = stairs.x
  g.s.z = stairs.z
  g.act('interact')
  assert.equal(g.s.depth, 2)
  g.act('interact', null, Math.PI)
  assert.equal(g.s.depth, 1)
  assert(!g.f.objects.includes(shrine))
  assert(!g.f.objects.includes(trap))
})
