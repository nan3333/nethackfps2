import { readFile, readdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

// Exercise the real Web Audio graph without using speakers or a microphone.
export async function checkSounds(browser) {
  const page = await browser.newPage()
  let src = await readFile('src/audio.js', 'utf8')
  for (const name of ['music', 'recordings']) {
    src = src.replace(
      './' + name + '.js',
      'data:text/javascript;base64,' + (await readFile('src/' + name + '.js')).toString('base64')
    )
  }
  const rate = 24000
  const sounds = [
    { type: 'paper', opening: true, kind: 'unroll' },
    { type: 'paper', opening: false, kind: 'roll' },
    { type: 'aim', kind: 'warning' },
    { type: 'swing', kind: 'sword' },
    { type: 'swing', kind: 'saber' },
    { type: 'swing', kind: 'axe' },
    { type: 'swing', kind: 'maul', wall: true },
    ...['briar', 'yew', 'emberbow'].map((kind) => ({
      type: 'shot',
      kind,
      contact: 0.3,
      burning: kind === 'emberbow',
    })),
    ...[
      'maul',
      'rapier',
      'reaper',
      'cleaver',
      'rime',
      'fang',
      'needle',
      'trident',
      'pike',
      'crozier',
      'khopesh',
    ].map((kind) => ({
      type: 'swing',
      kind,
    })),
    { type: 'step', kind: 'boot' },
    { type: 'open', kind: 'chest' },
    ...['shard', 'storm', 'bell', 'healing', 'fireball', 'teleport', 'lance', 'siphon', 'aegis'].map(
      (kind) => ({ type: 'cast', kind })
    ),
    { type: 'use', kind: 'heal', action: 'drink' },
    { type: 'cast', kind: 'bolt' },
    { type: 'blessing', kind: 'altar' },
    { type: 'enrage', kind: 'phase' },
    { type: 'travel', rope: true, ascending: true },
    { type: 'travel', rope: false, ascending: false },
  ]
  const bestiary = [
    'goblin',
    'newt',
    'spider',
    'hound',
    'knight',
    'wraith',
    'king',
    'bat',
    'bones',
    'furnace',
    'moth',
    'angler',
    'scorpion',
    'mask',
    'oracle',
    'puff',
    'wasp',
    'ray',
    'sentinel',
  ].map((kind) => ({
    type: 'attack',
    kind,
  }))
  const waves = []
  for (const event of [...sounds, ...bestiary]) {
    const frames = await page.evaluate(
      async ({ event, src, rate }) => {
        let audio
        const len = event.type === 'swing' ? 0.69 : event.type === 'travel' ? 2.75 : 1.32
        window.AudioContext = class extends OfflineAudioContext {
          constructor() {
            super(2, Math.round(len * rate), rate)
            audio = this
          }
        }
        const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))
        const { enable, sound } = await import(url)
        enable(false)
        sound(event)
        const result = await audio.startRendering()
        URL.revokeObjectURL(url)
        const left = result.getChannelData(0),
          right = result.getChannelData(1)
        return Array.from(left, (v, i) => (v + right[i]) * 0.5)
      },
      { event, src, rate }
    )
    const peak = frames.reduce((v, f) => Math.max(v, Math.abs(f)), 0)
    const rms = Math.sqrt(frames.reduce((v, f) => v + f * f, 0) / frames.length)
    console.log(event.kind || 'climb', peak.toFixed(3), rms.toFixed(3))
    assert(peak < 1 && rms > 0.008)
    if (event.type === 'paper') assert(peak < 0.25 && peak > 0.02)
    const pcm = Buffer.alloc(frames.length * 2)
    frames.forEach((v, j) => pcm.writeInt16LE(Math.round(v * 32767), j * 2))
    waves.push(pcm)
  }
  await save('sound-check', waves.slice(0, sounds.length))
  await save('creature-calls', waves.slice(sounds.length))
  await checkSpace(page, src, rate, save)
  await checkRecordings(page, src, rate, save)
  await page.close()
  async function save(name, data, channels = 1) {
    const bytes = Buffer.concat(data)
    const h = Buffer.alloc(44)
    h.write('RIFF')
    h.writeUInt32LE(36 + bytes.length, 4)
    h.write('WAVEfmt ', 8)
    h.writeUInt32LE(16, 16)
    h.writeUInt16LE(1, 20)
    h.writeUInt16LE(channels, 22)
    h.writeUInt32LE(rate, 24)
    h.writeUInt32LE(2 * rate * channels, 28)
    h.writeUInt16LE(2 * channels, 32)
    h.writeUInt16LE(16, 34)
    h.write('data', 36)
    h.writeUInt32LE(bytes.length, 40)
    await writeFile('test-output/' + name + '.wav', Buffer.concat([h, bytes]))
  }
}

// Exercise the embedded MP3 path separately from the synthetic fallback above.
async function checkRecordings(page, src, rate, save) {
  const failures = []
  page.on('console', (message) => {
    if (message.text().startsWith('Using synthesized audio for ')) failures.push(message.text())
  })
  const files = {}
  for (const name of await readdir('src/samples')) {
    if (!name.endsWith('.mp3')) continue
    files['./samples/' + name] =
      'data:audio/mpeg;base64,' + (await readFile('src/samples/' + name)).toString('base64')
  }
  const result = await page.evaluate(
    async ({ src, rate, files }) => {
      let audio
      let noiseStarts = 0
      const used = new Set()
      const loops = []
      window.AudioContext = class extends OfflineAudioContext {
        constructor() {
          super(2, rate * 29, rate)
          audio = this
        }
        createBufferSource() {
          const source = super.createBufferSource()
          const start = source.start.bind(source)
          source.start = (...args) => {
            // Synthesized noise uses a shared four-second buffer.
            if (source.buffer.duration !== 4) {
              used.add(source.buffer)
              if (source.loop) loops.push(source)
            } else noiseStarts++
            return start(...args)
          }
          return source
        }
      }
      const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))
      const { enable, sound, music, listen, prepareScene } = await import(url)
      await enable(false, files)
      for (let depth = 0; depth <= 13; depth++) await prepareScene(depth)
      for (const mood of ['king', 'rage', 'escape']) await prepareScene(8, mood)
      await prepareScene(1)
      const ears = { x: 0, z: 0, depth: 1, yaw: 0 }
      const actor = (kind, x) => ({ kind, x, z: -1 })
      const cue = (type, kind) => sound({ type, kind }, ears)
      listen(ears, true)
      music(1)
      // A decoded room loop used to suppress all of its intermittent details.
      const wind = noiseStarts
      sound({ type: 'ambience', depth: 1 }, ears)
      if (noiseStarts === wind) throw Error('Missing detail over recorded room')
      const events = [
        [0.5, () => cue('step')],
        [1.2, () => cue('step')],
        [1.9, () => sound({ type: 'move', m: actor('newt', 2) }, ears)],
        [2.4, () => sound({ type: 'growl', m: actor('hound', -1) }, ears)],
        [4.5, () => cue('open', 'door')],
        [5.4, () => sound({ type: 'attack', m: actor('newt', 1) }, ears)],
        [6, () => sound({ type: 'step', dodge: true }, ears)],
        [6.9, () => sound({ type: 'swing', kind: 'sword', wall: true }, ears)],
        [7.8, () => sound({ type: 'move', m: actor('moth', -1) }, ears)],
        [8.8, () => cue('shot', 'yew')],
        [9.5, () => cue('cast', 'aegis')],
        [11, () => cue('cast', 'bolt')],
        [11.6, () => sound({ type: 'attack', m: actor('wraith', -1), contact: 0.16 }, ears)],
        [
          12.1,
          () => {
            const m = actor('wraith', -1)
            sound({ type: 'hit', m }, ears)
            sound({ type: 'slain', m, delay: 0.13 }, ears)
          },
        ],
        [13.2, () => cue('open', 'chest')],
        [14.9, () => cue('paper')],
        [
          15.6,
          async () => {
            await prepareScene(8, 'king')
            music(8, false, 'king')
          },
        ],
        [16.1, () => sound({ type: 'attack', m: actor('knight', 1), contact: 0.16 }, ears)],
        [16.8, () => sound({ type: 'slain', m: actor('knight', 1) }, ears)],
        [
          17.7,
          async () => {
            cue('enrage')
            await prepareScene(8, 'rage')
            music(8, false, 'rage')
          },
        ],
        [19, () => music(null)],
        [20, () => sound({ type: 'idle', m: actor('knight', 2), blocked: true, corner: true }, ears)],
        [21.4, () => sound({ type: 'move', m: actor('knight', 1), blocked: true, corner: true }, ears)],
        [23, () => sound({ type: 'travel', ascending: false })],
        [26, () => sound({ type: 'travel', ascending: true, rope: true })],
      ]
      const stops = events.map(([time, play]) =>
        audio.suspend(time).then(async () => {
          await play()
          return audio.resume()
        })
      )
      const [output] = await Promise.all([audio.startRendering(), ...stops])
      URL.revokeObjectURL(url)
      const ch = output.getChannelData(0),
        right = output.getChannelData(1)
      const pcm = new Int16Array(ch.length * 2)
      let peak = 0
      for (let i = 0; i < ch.length; i++) {
        peak = Math.max(peak, Math.abs(ch[i]), Math.abs(right[i]))
        pcm[2 * i] = ch[i] * 32767
        pcm[2 * i + 1] = right[i] * 32767
      }
      const bytes = new Uint8Array(pcm.buffer)
      let data = ''
      for (let i = 0; i < bytes.length; i += 16384)
        data += String.fromCharCode(...bytes.subarray(i, i + 16384))
      return { count: used.size, loops: loops.length, peak, data: btoa(data) }
    },
    { src, rate, files }
  )
  assert.deepEqual(failures, [])
  assert.equal(result.count, 33)
  assert.equal(result.loops, 5)
  assert.ok(result.peak > 0.1 && result.peak < 1)
  await save('sample-encounter', [Buffer.from(result.data, 'base64')], 2)
}
// Subtract a matched room-only render. Otherwise the low ambient drone
// makes even a disconnected or silent positional source pass an RMS test.
async function checkSpace(page, src, rate, save) {
  const { foes } = await import('../src/game.js')
  const kinds = [...Object.keys(foes), 'hound']
  const result = await page.evaluate(
    async ({ src, rate, kinds }) => {
      const random = Math.random
      const listener = { x: 10, z: 10, yaw: 0, depth: 1 }
      const render = async (event, yaw = 0, seconds = 0.6, depth = 1, mix = {}, methodsOnly = false) => {
        let audio,
          seed = 315
        Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
        window.AudioContext = class extends OfflineAudioContext {
          constructor() {
            super(2, rate * seconds, rate)
            audio = this
          }
        }
        const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))
        const { enable, sound, listen, setVolumes, music } = await import(url)
        setVolumes(mix)
        enable(false)
        // Exercise the AudioListener interface used by Firefox. A throw here
        // used to stop the animation loop on the very first frame with audio.
        if (methodsOnly) {
          for (const key of ['positionX', 'positionZ', 'forwardX', 'forwardZ'])
            Object.defineProperty(audio.listener, key, { value: undefined })
        }
        const ears = { ...listener, yaw }
        ears.depth = depth
        listen(ears, true)
        for (const cue of event)
          if (cue.type === 'score') music(cue.depth, false, cue.mood, cue.run)
          else sound(cue, ears)
        const buffer = await audio.startRendering()
        URL.revokeObjectURL(url)
        Math.random = random
        return [buffer.getChannelData(0), buffer.getChannelData(1)]
      }
      const background = await render([])
      const measure = (wave) =>
        wave.map((ch, n) =>
          Math.sqrt(ch.reduce((sum, v, i) => sum + (v - background[n][i]) ** 2, 0) / ch.length)
        )
      const move = (kind, x, z, delay = 0) => ({
        type: 'move',
        m: { kind, x: 10 + x, z: 10 + z },
        from: { x: 10 + x + Math.sign(x), z: 10 + z + Math.sign(z) },
        delay,
      })
      const levels = {}
      const right = move('knight', 1, 0)
      levels.right = measure(await render([right]))
      levels.turn = measure(await render([right], Math.PI))
      levels.firefox = measure(await render([right], Math.PI, 0.6, 1, {}, true))
      levels.wall = measure(await render([{ ...right, blocked: true }]))
      levels.corner = measure(await render([{ ...right, blocked: true, corner: true }]))
      const clips = {
        music: { type: 'score', depth: 1 },
        movement: right,
        calls: { type: 'attack', m: { ...right.m, kind: 'goblin' } },
        steps: { type: 'step' },
        combat: { type: 'swing', kind: 'sword' },
        spells: { type: 'cast', kind: 'bolt' },
        items: { type: 'pickup', kind: 'gold' },
        menus: { type: 'paper', opening: true },
        ambience: { type: 'crackle', m: right.m },
      }
      const energy = (wave) =>
        Math.max(...wave.map((ch) => Math.sqrt(ch.reduce((s, v) => s + v * v, 0) / ch.length)))
      const sample = async (cues, mix) => energy(await render(cues, 0, 0.6, 1, mix))
      for (const [category, clip] of Object.entries(clips)) {
        const solo = { ambience: 0, [category]: 100 }
        const audible = await sample([clip], solo)
        const silent = await sample([clip], { ...solo, [category]: 0 })
        if (audible < 0.001 || silent > 0.000001) throw Error('Volume routing failed for ' + category)
      }
      for (let depth = 0; depth <= 13; depth++) {
        if ((await sample([{ type: 'score', depth }], { ambience: 0 })) < 0.001)
          throw Error('Missing music ' + depth)
      }
      for (let depth = 1; depth <= 12; depth++) {
        const regular = await sample([{ type: 'score', depth }], { ambience: 0 })
        for (const mood of depth === 8 ? ['escape', 'king', 'rage'] : ['escape']) {
          const run = { crownDepth: 12, depth: depth === 8 ? 12 : depth > 8 ? depth - 1 : depth }
          const alternate = await sample([{ type: 'score', depth, mood, run }], { ambience: 0 })
          assertScore(alternate, regular, mood, depth)
        }
      }
      function assertScore(sample, regular, mood, depth) {
        if (!(sample > 0.001 && Math.abs(sample - regular) > 0.000001))
          throw Error('Missing variation ' + mood + ' at ' + depth)
      }
      const all = Object.values(clips)
      if ((await sample(all, { master: 0 })) > 0.000001) throw Error('Master leaked audio')
      const ratio = (await sample(all, { master: 50 })) / (await sample(all, {}))
      if (Math.abs(ratio - 0.5) > 0.01) throw Error('Unexpected master gain ' + ratio)
      const front = await render([move('knight', 0, -1)])
      const rear = await render([move('knight', 0, 1)])
      const difference = Math.sqrt(
        front[0].reduce((sum, v, i) => sum + (v - rear[0][i]) ** 2, 0) / front[0].length
      )
      levels.far = measure(await render([move('knight', 6, 0)]))
      levels.flame = measure(await render([{ type: 'crackle', m: { x: 9, z: 10 } }]))
      for (const kind of kinds) levels[kind] = measure(await render([move(kind, 0, 1)]))
      for (let depth = 1; depth <= 12; depth++) {
        levels['floor' + depth] = measure(await render([{ type: 'ambience', depth }]))
        const details = [{ type: 'ambience', depth, alternate: true }]
        levels['alternate' + depth] = measure(await render(details))
        if (await sample(details, { ambience: 0 })) throw Error('Ambience mute failed on ' + depth)
      }
      const cues = []
      for (const [i, kind] of ['spider', 'knight', 'bat', 'furnace', 'wraith'].entries()) {
        const dx = [-1, 0, 1, 0, -1][i],
          dz = [0, 1, -1, -1, 1][i]
        for (let j = 0; j < 4; j++)
          cues.push(move(kind, dx * (4 - j), dz * (4 - j), 0.25 + 2.1 * i + j * 0.361))
      }
      const stereo = await render(cues, 0, 11)
      function encode(stereo) {
        const samples = new Int16Array(2 * stereo[0].length)
        stereo.forEach((ch, c) => ch.forEach((v, i) => (samples[2 * i + c] = Math.round(v * 32767))))
        let pcm = ''
        const bytes = new Uint8Array(samples.buffer)
        for (let i = 0; i < bytes.length; i += 16384)
          pcm += String.fromCharCode(...bytes.subarray(i, i + 16384))
        return btoa(pcm)
      }
      const rooms = []
      for (let depth = 1; depth <= 12; depth++) {
        const events = [{ type: 'ambience', depth }]
        if (depth === 1 || depth === 6) events.push({ type: 'crackle', m: { x: 9, z: 9 } })
        const room = await render(events, 0, 3, depth)
        room.forEach((ch) => ch.forEach((v, i) => (ch[i] = v * Math.min(1, (ch.length - i) / 4800))))
        rooms.push(encode(room))
      }
      return { levels, difference, pcm: encode(stereo), rooms }
    },
    { src, rate, kinds }
  )
  const { levels } = result
  for (const [key, v] of Object.entries(levels)) console.log(key, ...v.map((n) => n.toFixed(5)))
  await save('approach', [Buffer.from(result.pcm, 'base64')], 2)
  await save(
    'dungeon-rooms',
    result.rooms.map((b) => Buffer.from(b, 'base64')),
    2
  )
  assert.ok(result.difference > 0.002, 'front and back should sound distinct')
  assert.ok(levels.right[1] > 1.1 * levels.right[0])
  assert.ok(levels.turn[0] > 1.1 * levels.turn[1])
  assert.ok(levels.firefox[0] > 1.1 * levels.firefox[1])
  assert.ok(levels.wall[1] < levels.right[1] * 0.7)
  assert.ok(levels.corner[1] > levels.wall[1] && levels.corner[1] < levels.right[1])
  assert.ok(levels.far[1] < levels.right[1] * 0.7)
  for (const [key, channels] of Object.entries(levels))
    assert.ok(
      channels.every((v) => v > 0.0001 && v < 0.2),
      key
    )
}
