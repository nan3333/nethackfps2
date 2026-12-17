import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { availableKeys, defaultKeys, rebind, restoreKeys } from '../src/controls.js'

test('The hotbar excludes game commands, swaps duplicates and rejects corrupt preferences', () => {
  for (const key of 'wasdicmjph?vefr. ') {
    assert(!availableKeys.includes(key))
    assert.equal(rebind(defaultKeys, 9, key), defaultKeys)
  }
  const keys = rebind(defaultKeys, 9, 'q')
  assert.equal(restoreKeys(keys), '123456789q')
  assert.equal(rebind(keys, 0, 'q'), 'q234567891')
  for (const invalid of [undefined, '12345', '1234567891', '123456789w', '123456789<'])
    assert.equal(restoreKeys(invalid), defaultKeys)
})

test('All five new slots persist, empty slots are free and using the last item clears its bindings', () => {
  const game = new Game(19)
  game.f.mobs = []
  game.act('quick', 9)
  assert.equal(game.s.turn, 0)
  assert(!game.assign(10, 'bolt'))
  for (let i = 5; i < 10; i++) assert(game.assign(i, 'map'))
  const copy = new Game(5)
  copy.restore(JSON.parse(JSON.stringify(game.s)))
  assert.deepEqual(copy.belt.slice(5), Array(5).fill('map'))
  copy.act('quick', 9)
  assert.equal(copy.s.turn, 1)
  assert.deepEqual(copy.belt.slice(5), Array(5).fill(null))
})
