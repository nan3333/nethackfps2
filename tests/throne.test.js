import assert from 'node:assert/strict'
import test from 'node:test'
import { Game, difficulties, key } from '../src/game.js'
import { inside } from '../src/throne.js'

function hall(seed = 1, difficulty = 'Normal') {
  const game = new Game(seed, 'Warden', 'Aldric', difficulty)
  game.enter(game.s.crownDepth)
  const { x, z } = game.f.arena
  Object.assign(game.s, { x, z: z + 1 })
  return game
}

test('The throne hall stays clear of guards, traps and arriving patrols at every difficulty', () => {
  for (const [difficulty, mode] of Object.entries(difficulties)) {
    for (let seed = 1; seed <= 40; seed++) {
      const game = hall(seed, difficulty)
      const { f, boss } = game
      assert.equal(boss.kind, 'king')
      assert.equal(f.arena.w, 5)
      assert.equal(f.arena.h, 5)
      for (let x = -5; x <= 5; x++)
        for (let z = -5; z <= 5; z++)
          assert.equal(game.walk(boss.x + x, boss.z + z), Math.abs(x) !== 3 || Math.abs(z) !== 3)
      const inHall = (o) => inside(f.arena, o)
      assert.equal(f.objects.filter((o) => inHall(o) && ['trap', 'hound'].includes(o.kind)).length, 0)
      for (let i = 1; i <= mode.limit; i++) {
        f.ticks = i * mode.interval - 1
        game.act('wait')
      }
      assert.deepEqual(f.mobs.filter(inHall), [boss])
      assert(f.mobs.every((m) => game.canFight(m) === (m === boss)))
    }
  }
})

test('Every royal spell allows a full turn to respond, including after reload', () => {
  for (const rite of ['fall', 'tide', 'bind']) {
    for (const counter of [true, false]) {
      const g = hall()
      const boss = g.boss
      if (rite === 'bind') boss.hp = Math.floor(boss.max / 2)
      else boss.nextRite = rite
      const events = g.act('wait')
      assert.equal(
        events.some((e) => e.type === 'enrage'),
        rite === 'bind'
      )
      assert.equal(boss.aim.rite, rite)
      assert.equal(g.s.hp, g.s.max)
      const resumed = new Game()
      resumed.restore(JSON.parse(JSON.stringify(g.s)))
      const action = counter ? { fall: 'step', tide: 'jump', bind: 'swing' }[rite] : 'wait'
      const attack = resumed.act(action, Math.PI / 2).find((e) => e.type === 'attack')
      assert.equal(attack.escaped, counter)
      const { hp, max, mp, mana } = resumed.s
      assert.equal(hp, counter ? max : max - { fall: 9, tide: 8, bind: 9 }[rite])
      assert.equal(mp, rite === 'bind' && !counter ? mana - 3 : mana)
      assert(!resumed.boss.aim)
      assert.equal(resumed.boss.recovery, rite === 'fall' ? 2 : rite === 'tide' ? 1 : counter ? 2 : 0)
    }
  }
})

test('Ignoring Cinderfall at range lets the King close on a stationary Nightmare Hexblade', () => {
  const g = Game.bossPractice(45, 'Hexblade', 'Test', 'Nightmare')
  const king = g.boss
  const bolt = () => g.act('cast', 'bolt').find((e) => e.type === 'hit').n
  assert.equal(bolt(), 19)
  assert.equal(king.aim.rite, 'fall')
  assert.equal(bolt(), 10)
  assert.equal(king.recovery, 0)
  bolt()
  assert.equal(king.aim.rite, 'charge')
  assert.equal(g.s.z - king.z, 4)
  bolt()
  assert.equal(g.s.z - king.z, 1)
  assert.equal(g.s.hp, 15)
  for (let i = 0; i < 6 && !g.s.end; i++) bolt()
  assert.equal(g.s.end, 'dead')
  assert.ok(king.hp > 0)
})

test('The crown remembers consecutive spells across a reload, but movement and other spells reset it', () => {
  const g = Game.bossPractice(2, 'Hexblade', 'Test', 'Nightmare')
  g.act('cast', 'bolt')
  const copy = new Game()
  copy.restore(JSON.parse(JSON.stringify(g.s)))
  const cast = (k) => copy.act('cast', k).find((e) => e.type === 'hit').n
  copy.act('cast', 'bolt', Math.PI)
  assert.equal(copy.s.turn, 1)
  assert.equal(cast('bolt'), 10)
  assert.equal(cast('lance'), 18)
  assert.equal(cast('bolt'), 19)
  copy.act('step', Math.PI)
  assert.equal(cast('bolt'), 19)
})

test('Evading both warnings earns full damage during the stun even across the phase change', () => {
  const g = Game.bossPractice(7, 'Hexblade', 'Test', 'Nightmare')
  const king = g.boss
  king.hp = 140
  const bolt = (yaw) => g.act('cast', 'bolt', yaw).find((e) => e.type === 'hit').n
  bolt(0)
  g.act('step', Math.PI / 2)
  assert.equal(king.recovery, 2)
  g.act('step', -Math.PI / 2)
  assert.equal(bolt(0), 19)
  assert.equal(bolt(0), 10)
  assert.ok(king.enraged)
  assert.equal(king.aim.rite, 'charge')
  g.act('step', Math.PI / 2)
  assert.equal(king.recovery, 2)
  assert.equal(bolt(-Math.PI * 0.75), 19)
  assert.equal(bolt(-Math.PI * 0.75), 19)
  assert.equal(g.s.hp, g.s.max)
})

test('Royal Charge locks its lane through a reload, stops at the wall and gives two free actions', () => {
  const g = hall()
  const { x, z } = g.boss
  g.boss.nextRite = 'charge'
  g.act('wait')
  const lane = g.boss.aim.lane
  assert.deepEqual(
    lane,
    Array.from({ length: 5 }, (_, i) => ({ x, z: z + i + 1 }))
  )
  const resumed = new Game()
  resumed.restore(JSON.parse(JSON.stringify(g.s)))
  const boss = resumed.boss
  const attack = resumed.act('step', Math.PI / 2).find((e) => e.type === 'attack')
  assert(attack.escaped)
  assert.equal(resumed.s.hp, resumed.s.max)
  assert(boss.stunned)
  assert.equal(boss.recovery, 2)
  for (let i = 1; i >= 0; i--) {
    resumed.act('wait')
    assert.equal(boss.recovery, i)
    assert.equal(boss.energy, 0)
    assert.equal(boss.z, z + 5)
    assert(!boss.aim)
  }
  resumed.act('wait')
  assert.equal(boss.z, z + 4)
  // Backpedaling along the marked path still gets hit.
  g.act('dodge', Math.PI)
  assert(g.s.hp < g.s.max)
  assert.equal(g.boss.z, g.s.z - 1)
  assert(!g.boss.stunned)
})

test('A pillar stops a diagonal charge and the King cannot follow a sidestep', () => {
  const g = hall()
  const { x, z } = g.boss
  g.s.x++
  g.boss.nextRite = 'charge'
  g.act('wait')
  assert.deepEqual(g.boss.aim.lane, [
    { x: x + 1, z: z + 1 },
    { x: x + 2, z: z + 2 },
  ])
  g.act('step', -Math.PI / 2)
  assert(g.boss.stunned)
  assert.equal(g.boss.x, x + 2)
  assert.equal(g.boss.z, z + 2)
})

test('Directional dodges gain bow range in one turn and need four more turns to recharge', () => {
  for (const role of ['Warden', 'Reaver', 'Ranger', 'Hexblade']) {
    const g = Game.bossPractice(42, role, 'Test', 'Normal')
    const king = g.boss
    king.ready = 100
    g.s.z = king.z + 1
    const events = g.act('dodge', Math.PI)
    assert.equal(g.s.turn, 1)
    assert(events.some((e) => e.type === 'step' && e.dodge))
    assert.equal(g.s.z - king.z, role === 'Ranger' ? 3 : 2)
    assert.equal(g.dodgeWait, 4)
    g.act('dodge', Math.PI / 2)
    assert.equal(g.s.turn, 1)
    const resumed = new Game()
    resumed.restore(JSON.parse(JSON.stringify(g.s)))
    resumed.boss.frozen = 1
    for (let i = 3; i >= 0; i--) {
      resumed.act('wait')
      assert.equal(resumed.dodgeWait, i)
    }
    resumed.act('dodge', Math.PI / 2)
    assert.equal(resumed.s.turn, 6)
  }
})

test('Dodging respects doors, diagonal corners, traps and the arena boundary', () => {
  const g = hall()
  const { x, z } = g.s
  g.f.tiles[key(x, z - 2)] = '+'
  g.act('dodge', 0)
  assert.equal(g.s.turn, 0)
  assert.equal(g.boss.hp, g.boss.max)
  g.f.tiles[key(x + 1, z)] = '+'
  g.act('dodge', Math.PI / 2)
  g.act('dodge', Math.PI / 4)
  assert.equal(g.s.turn, 0)
  assert.equal(g.dodgeWait, 0)
  assert.equal(g.tile(x + 1, z), '+')
  g.f.objects.push({ kind: 'trap', x: x - 1, z, hidden: true })
  g.act('dodge', -Math.PI / 2)
  assert.equal(g.s.x, x - 1)
  assert(g.s.hp < g.s.max)
  const practice = Game.bossPractice(19, 'Ranger', 'Arden', 'Veteran')
  practice.act('dodge', Math.PI)
  assert.equal(practice.s.z, practice.f.arena.z + 5)
  assert.equal(practice.dodgeWait, 4)
})

test('Boss practice is repeatable, isolated and ends when the player claims the crown', () => {
  for (const mode of Object.keys(difficulties)) {
    const g = Game.bossPractice(7, 'Ranger', 'Ren', mode)
    assert.deepEqual(g.s, Game.bossPractice(7, 'Ranger', 'Ren', mode).s)
    assert.equal(g.s.depth, difficulties[mode].crown)
    assert.equal(g.boss.z + 4, g.s.z)
    assert.equal(g.f.mobs.length, 1)
    assert(g.spells.includes('teleport'))
    assert(g.s.bossPractice)
    assert(!g.f.objects.some((o) => o.kind === 'up'))
    g.boss.hp = 1
    g.act('swing')
    assert(!g.boss)
    g.act('dodge', 0)
    g.act('interact')
    assert(g.crowned)
    assert.equal(g.s.end, 'won')
  }
})

test('The King thaws after a single action and drops one collectible crown when slain', () => {
  const g = hall()
  g.s.learned = ['ice']
  g.act('wait')
  g.act('cast', 'ice')
  assert(!g.boss.aim)
  assert.equal(g.boss.frozen, 0)
  g.boss.frozen = 3
  g.act('wait')
  assert(g.boss.aim)
  g.boss.hp = 1
  g.act('swing')
  assert(!g.boss)
  assert.equal(g.f.objects.filter((o) => o.kind === 'crown').length, 1)
  g.act('interact')
  assert(g.crowned)
})

function range(role = 'Hexblade') {
  const g = new Game(1, role)
  g.s.learned = ['lance', 'siphon', 'aegis']
  g.f.mobs = [22, 21, 20, 19].map((z) => ({
    kind: 'knight',
    x: 14,
    z,
    energy: 0,
    max: 100,
    hp: 100,
    frozen: 25,
  }))
  for (let z = 17; z <= 22; z++) g.f.tiles[key(14, z)] = '.'
  return g
}

test('Sun lance hits only the first three targets in line and stops at doors', () => {
  const g = range()
  g.f.tiles[key(14, 22)] = '+'
  g.act('cast', 'lance')
  assert.equal(g.s.turn, 0)
  assert.equal(g.s.mp, g.s.mana)
  g.f.tiles[key(14, 22)] = '.'
  g.act('cast', 'lance')
  assert.deepEqual(
    g.f.mobs.map((m) => m.hp),
    [88, 88, 88, 100]
  )
})

test('Siphon has a recovery cap and Glass aegis expires or shatters without stacking', () => {
  const g = range()
  g.s.hp = 4
  g.act('cast', 'siphon')
  assert.equal(g.s.hp, 9)
  g.act('cast', 'aegis')
  g.act('cast', 'aegis')
  assert.equal(g.s.turn, 2)
  assert.equal(g.s.barrier, 9)
  g.enemyHit(g.f.mobs[0], 11, 'Test')
  assert.equal(g.s.hp, 7)
  assert(!g.s.effects.aegis)
  g.act('cast', 'aegis')
  for (let i = 0; i < 3; i++) g.act('wait')
  assert(!g.s.effects.aegis && !g.s.barrier)
})

test('Weapons and class traits reward reach, sustained strikes, and weaving spells', () => {
  const g = range('Reaver')
  g.f.mobs.shift()
  g.s.pack[0].kind = 'pike'
  g.act('swing')
  assert(g.f.mobs[0].hp < 100)
  g.s.pack[0].kind = 'crozier'
  g.s.hp -= 6
  g.act('step', 0)
  const armor = g.armor
  for (let i = 0; i < 3; i++) g.act('swing')
  assert.equal(g.s.hp, g.s.max - 4)
  assert.equal(g.armor, armor + 3)
  g.act('wait')
  assert.equal(g.armor, armor)
  const w = range('Warden')
  w.s.pack[0].kind = 'khopesh'
  w.act('cast', 'bolt')
  const before = w.s.mp
  const plain = range('Warden')
  plain.s.pack[0].kind = 'khopesh'
  const strike = (game) => game.act('swing').find((e) => e.type === 'hit').n
  assert.equal(strike(w), strike(plain) + 4)
  assert.equal(w.s.mp, before + 3)
  assert.equal(strike(w), strike(plain))
})
