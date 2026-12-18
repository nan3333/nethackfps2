import test from 'node:test'
import assert from 'node:assert/strict'
import { readdir } from 'node:fs/promises'
import { createBank, themes, strides, swings } from '../src/recordings.js'
import { foes, items, floors } from '../src/game.js'
import { bowRange } from '../src/loot.js'
import { createScore } from '../src/music.js'

const files = Object.fromEntries(
  (await readdir('src/samples'))
    .filter((name) => name.endsWith('.mp3'))
    .map((name) => [name, 'data:text/plain,' + name])
)
const decoder = { decodeAudioData: async (bytes) => new TextDecoder().decode(bytes) }

test('Every biome, creature, weapon and spell has a recording', async () => {
  const bank = createBank(decoder, files)
  await bank.ready
  assert.equal(themes.length, floors.length + 2)
  for (const id of [...themes, 'king', 'escape', 'rage', 'shaft', ...floors.map((_, i) => 'room' + (i + 1))])
    assert.ok(files[id + '.mp3'], id)
  for (const id of Object.keys(foes)) {
    assert.ok(bank.take(strides[id]), id)
    assert.ok(bank.take(id + '-death'), id)
    assert.ok(bank.take(id === 'moth' ? id : id + '-idle'), id)
    assert.ok(bank.take(['newt', 'moth'].includes(id) ? id : id + '-attack'), id)
  }
  for (const [id, [, type]] of Object.entries(items)) {
    if (type === 'hand') assert.ok(bank.take(bowRange[id] ? 'bow' : swings[id]), id)
    if (type === 'cast' || type === 'zap') assert.ok(bank.take(id), id)
  }
})

test('Repeated actions do not pick the same take twice, and room changes release old buffers', async () => {
  const bank = createBank(decoder, files)
  await bank.ready
  for (const group of [
    'boot',
    'bolt',
    'blade',
    'dodge',
    'chop',
    'bow',
    'hurt',
    'steel',
    'flesh',
    'page',
    'gold',
    'door',
    'hound',
  ]) {
    let previous
    for (let i = 0; i < 50; i++) {
      const take = bank.take(group)
      assert.ok(take, group)
      assert.notEqual(previous, take, group)
      previous = take
    }
  }
  await bank.prepare('king', 'room8')
  assert.ok(bank.get('king'))
  await bank.prepare('rage', 'room8')
  assert.ok(bank.get('room8'))
  assert.equal(bank.get('king'), undefined)
  await Promise.all([bank.prepare('salt', 'room2'), bank.prepare('forge', 'room3')])
  assert.equal(bank.get('salt'), undefined)
  assert.equal(bank.get('room2'), undefined)
  assert.ok(bank.get('forge'))
})

test('The escape speeds up to the entrance without restarting the recorded chase', () => {
  let starts = 0,
    rate
  const param = { cancelScheduledValues() {}, setTargetAtTime() {} }
  const ctx = {
    currentTime: 0,
    createGain: () => ({
      gain: param,
      connect() {
        return this
      },
    }),
    createBufferSource: () => ({
      playbackRate: {
        setTargetAtTime(value) {
          rate = value
        },
      },
      connect() {
        return this
      },
      start() {
        starts++
      },
    }),
  }
  const score = createScore(ctx, {}),
    clip = {}
  for (const depth of [8, 7, 4, 1]) score.play(depth, false, 'escape', { depth, crownDepth: 8 }, clip)
  assert.equal(starts, 1)
  assert.equal(rate, 172 / 148)
})
