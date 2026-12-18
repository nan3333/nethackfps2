import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, key, volleys } from '../src/game.js'

function ambush(kind = 'bones', role = 'Warden') {
  const g = new Game(12, role)
  g.enter(2)
  g.f.mobs = [{ x: 14, z: 21, kind, energy: 0, hp: 30, max: 30 }]
  return g
}

test('A ranged attack always gives a full action to move, even when burdened', () => {
  for (const kind in volleys) {
    const g = ambush(kind)
    g.s.pack.push({ kind: 'food', n: 42 })
    const hp = g.s.hp
    const windup = g.act('wait')
    assert(windup.some((e) => e.type === 'aim'))
    assert.equal(g.s.hp, hp)
    const replay = new Game(9)
    replay.restore(JSON.parse(JSON.stringify(g.s)))
    const hit = replay.act('wait')
    assert(hit.some((e) => e.type === 'attack' && e.aim))
    assert(replay.s.hp < hp)
    const dodge = g.act('step', Math.PI / 2)
    assert(dodge.some((e) => e.aim && e.aim.x === 14))
    assert.equal(g.s.hp, hp)
    assert(!g.f.mobs[0].aim)
    assert(!g.act('wait').some((e) => e.type === 'aim'))
  }
})
test('A forward roll in a one-tile hall ducks every volley, even when passing the caster', () => {
  for (const kind in volleys) {
    for (const role of ['Warden', 'Ranger']) {
      const g = ambush(kind, role)
      const caster = g.f.mobs[0]
      for (let z = 20; z <= 23; z++) {
        delete g.f.tiles[key(13, z)]
        delete g.f.tiles[key(15, z)]
      }
      g.act('wait')
      assert.deepEqual(caster.aim, { x: 14, z: 23 })
      const events = g.act('dodge', role === 'Ranger' ? Math.PI / 6 : 0)
      assert(events.some((e) => e.type === 'attack' && e.rolling && e.aim.z === 23))
      assert.equal(g.s.x, 14)
      assert.equal(g.s.z, role === 'Ranger' ? 20 : 22)
      assert.equal(caster.z, 21)
      assert.equal(caster.aim, undefined)
      assert.equal(g.s.hp, g.s.max)
      assert.equal(g.s.mp, g.s.mana)
      assert.equal(g.s.effects.poison, undefined)
      assert.equal(g.dodgeWait, 4)
    }
  }
})
test('A roll crosses an adjacent enemy only with a clear landing and still triggers landing traps', () => {
  const g = ambush()
  const guard = g.f.mobs[0]
  guard.z = 22
  guard.frozen = 2
  g.f.tiles[key(14, 21)] = '+'
  g.act('dodge', 0)
  assert.equal(g.s.turn, 0)
  assert.equal(g.s.z, 23)
  assert.equal(g.dodgeWait, 0)
  g.f.tiles[key(14, 21)] = '.'
  g.f.objects.push({ kind: 'trap', x: 14, z: 21, hidden: true })
  g.act('dodge', 0)
  assert.equal(g.s.z, 21)
  assert.equal(g.s.hp, g.s.max - 6)
  assert.equal(guard.z, 22)
  assert.equal(guard.hp, guard.max)
  assert.equal(g.s.turn, 1)
  assert.equal(g.dodgeWait, 4)
})
test('Freezing, killing or leaving a floor cancels a marked tile', () => {
  const g = ambush('furnace')
  g.s.ice = true
  g.act('wait')
  assert(g.f.mobs[0].aim)
  g.act('cast', 'ice')
  assert(!g.f.mobs[0].aim)
  assert.equal(g.s.hp, g.s.max)
  const fled = ambush()
  fled.act('wait')
  fled.enter(3)
  assert(!fled.s.levels[2].mobs[0].aim)
  const killed = ambush()
  killed.act('wait')
  killed.f.mobs[0].hp = 1
  killed.act('cast', 'bolt')
  assert.equal(killed.s.hp, killed.s.max)
  assert.equal(killed.f.mobs.length, 0)
})
test('Ranged enemies cannot prepare through a closed door', () => {
  const g = ambush()
  g.f.tiles['14,22'] = '+'
  g.act('wait')
  assert(!g.f.mobs[0].aim)
})
test('Level gains restore a portion of resources and preserve the benefit of a flask', () => {
  const g = ambush()
  g.s.hp = 5
  g.s.xp = 13
  g.s.mp = 4
  g.f.mobs[0].hp = 1
  g.act('cast', 'bolt')
  assert.equal(g.s.level, 2)
  assert.equal(g.s.hp, 15)
  assert.equal(g.s.mp, 6)
})
