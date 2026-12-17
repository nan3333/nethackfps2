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
    }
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
