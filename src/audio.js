import { createScore } from './music.js'
import { createBank, strides, swings, themes } from './recordings.js'
let score, bank, draft
// Indexed by biome. The extra floors precede the throne, even though its ID
// is 8. The paired fundamentals beat faster and the fifth narrows on descent.
const rooms = [
  { gain: 0.115, rate: 1, wind: 235, root: 44, beat: 0.29, upper: 1.498 }, // title
  { gain: 0.145, rate: 0.97, wind: 270, root: 49, beat: 0.16, upper: 1.5 }, // undercroft
  { gain: 0.14, rate: 0.82, wind: 168, root: 41.2, beat: 0.21, upper: 1.498 }, // salt
  { gain: 0.19, rate: 0.93, wind: 418, root: 36.7, beat: 0.29, upper: 1.49 }, // forge
  { gain: 0.152, rate: 0.86, wind: 576, root: 55, beat: 0.32, upper: 1.486 }, // frost
  { gain: 0.195, rate: 0.78, wind: 310, root: 43.65, beat: 0.4, upper: 1.48 }, // abbey
  { gain: 0.18, rate: 0.93, wind: 468, root: 32.7, beat: 0.53, upper: 1.47 }, // pits
  { gain: 0.19, rate: 0.81, wind: 205, root: 51.91, beat: 0.62, upper: 1.46 }, // court
  { gain: 0.19, rate: 0.81, wind: 145, root: 36.7, beat: 1.42, upper: 1.414 }, // throne
  { gain: 0.17, rate: 0.8, wind: 232, root: 46.25, beat: 0.71, upper: 1.45 }, // garden
  { gain: 0.105, rate: 0.74, wind: 408, root: 41.2, beat: 0.85, upper: 1.44 }, // vault
  { gain: 0.163, rate: 0.83, wind: 339, root: 41.2, beat: 1.02, upper: 1.43 }, // hive
  { gain: 0.18, rate: 0.73, wind: 162, root: 34.65, beat: 1.21, upper: 1.42 }, // sea
]
const roomName = (depth) => (depth === 0 ? 'shaft' : depth > 0 && depth <= 12 ? 'room' + depth : undefined)
export function prepareScene(depth, mood) {
  if (depth != null) return bank?.prepare(mood ?? themes[depth], roomName(depth))
}
export function music(depth, quiet, mood, run) {
  if (!ctx) return
  if (muted) depth = null
  prepareScene(depth, mood)
  const room = depth == null ? null : bank?.get(roomName(depth))
  if (draft && room !== draft.source.buffer) {
    draft.level.gain.setTargetAtTime(0, ctx.currentTime, 0.12)
    draft.source.stop(ctx.currentTime + 0.75)
    draft = null
  }
  if (room && !draft) {
    const profile = rooms[depth]
    const source = ctx.createBufferSource()
    source.buffer = room
    source.playbackRate.value = profile.rate
    source.loop = true
    const level = ctx.createGain()
    level.gain.value = 0
    level.gain.setTargetAtTime(profile.gain, ctx.currentTime, 0.45)
    source.connect(level).connect(buses.ambience.dry)
    source.start()
    draft = { source, level }
  }
  const track = levels.music && levels.master && !bank?.loading(mood ?? themes[depth]) ? depth : null
  score.play(track, quiet, mood, run, track == null ? undefined : bank?.get(mood ?? themes[depth]))
}
let ctx,
  out,
  master,
  bus,
  muted = false,
  noise,
  breeze,
  roomTone,
  lastListener,
  lastDepth,
  step = 0
export const volumeLabels = {
  master: 'Master',
  music: 'Music',
  ambience: 'Ambience',
  calls: 'Creature calls',
  movement: 'Creature steps',
  steps: 'Your steps',
  combat: 'Combat',
  spells: 'Spells',
  items: 'Items & doors',
  menus: 'Menus',
}
const buses = {}
const pads = []
const voices = new Map()
const wingbeats = new WeakMap()
const limits = { calls: 4, movement: 4, steps: 2, combat: 5, spells: 2, items: 2, menus: 2, ambience: 3 }
let category
const levels = {}
export function volumes() {
  return { ...levels }
}
function volumeGain(key) {
  if (key === 'master' && muted) return 0
  // +8 dB for the score, before ducking. Keep saved slider positions intact.
  return (levels[key] / 100) * (key === 'music' ? 2.5 : 1)
}
export function setVolumes(values = {}) {
  for (const key of Object.keys(volumeLabels)) {
    const v = values?.[key]
    levels[key] = Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : 100
    if (!ctx) continue
    const outputs = key === 'master' ? [master] : Object.values(buses[key])
    for (const output of outputs) output.gain.setTargetAtTime(volumeGain(key), ctx.currentTime, 0.009)
  }
}
setVolumes()

const categories = {
  music: [],
  ambience: ['ambience', 'crackle', 'peal'],
  calls: ['idle', 'greet', 'attack', 'slain', 'growl'],
  movement: ['move'],
  steps: ['step', 'jump', 'travel'],
  combat: ['swing', 'shot', 'hit', 'hurt', 'aim', 'enrage'],
  spells: ['cast', 'study', 'blessing'],
  items: ['equip', 'pickup', 'open', 'use'],
  menus: ['paper', 'start', 'crowned', 'level'],
}
const channel = Object.fromEntries(
  Object.entries(categories).flatMap(([key, list]) => list.map((type) => [type, key]))
)

const jitter = (base, amount = 0.08) => base * (1 + amount * (Math.random() * 2 - 1))
function environment() {
  // A short stereo impulse with distinct reflections from the vault and side walls.
  const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 1.65), ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch)
    let damp = 0
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate
      damp = damp * 0.68 + (Math.random() - 0.5) * 0.32
      if (t > 0.026) data[i] = damp * Math.exp(-4.8 * t)
    }
    for (const ms of [31, 56, 77, 122, 161])
      data[Math.floor(((ms + ch * 5) * ctx.sampleRate) / 1000)] = (0.24 * 60) / ms
  }
  const reverb = ctx.createConvolver()
  reverb.buffer = impulse
  const room = ctx.createGain()
  room.gain.value = 0.48
  room.connect(reverb)
  reverb.connect(out)
  // Adjust the direct signal and the room send together. Keep a single
  // convolution for the entire dungeon, even when several creatures attack.
  let roomDirect
  for (const key of Object.keys(categories)) {
    const dry = ctx.createGain(),
      wet = ctx.createGain()
    dry.gain.value = wet.gain.value = volumeGain(key)
    if (key === 'music' || key === 'ambience') {
      const pad = ctx.createGain()
      dry.connect(pad).connect(out)
      pads.push(pad.gain)
      if (key === 'ambience') {
        // Reflections and the reverb send must also give way to a warning.
        roomDirect = pad
        const send = ctx.createGain()
        wet.connect(send).connect(room)
        pads.push(send.gain)
      }
    } else dry.connect(out)
    if (key !== 'ambience') wet.connect(room)
    buses[key] = { dry, wet }
  }
  // Two dark, offset reflections of the environment only. Keep bass, combat
  // and positional footfalls out of these taps. No feedback or extra clocks.
  const high = ctx.createBiquadFilter()
  high.type = 'highpass'
  high.frequency.value = 115
  roomDirect.connect(high)
  for (const [lag, pan, cutoff, level] of [
    [0.089, -0.78, 2600, 0.22],
    [0.157, 0.76, 1750, 0.18],
  ]) {
    const delay = ctx.createDelay()
    delay.delayTime.value = lag
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = cutoff
    const spread = ctx.createStereoPanner()
    spread.pan.value = pan
    const reflection = ctx.createGain()
    reflection.gain.value = level
    high.connect(delay).connect(filter).connect(spread).connect(reflection)
    reflection.connect(out)
    reflection.connect(room)
  }
  // Subtle distant wind, slowly changing in color.
  const air = ctx.createBufferSource(),
    low = ctx.createBiquadFilter(),
    gain = ctx.createGain()
  air.buffer = noise
  air.loop = true
  low.type = 'lowpass'
  breeze = low.frequency
  low.frequency.value = 235
  low.Q.value = 2
  const lfo = ctx.createOscillator(),
    amount = ctx.createGain()
  lfo.frequency.value = 0.089
  amount.gain.value = 93
  lfo.connect(amount)
  amount.connect(low.frequency)
  lfo.start()
  gain.gain.value = 0.036
  air.connect(low)
  low.connect(gain)
  gain.connect(buses.ambience.dry)
  air.start()
  roomTone = []
  for (const f of [44, 44.29, 65.81]) {
    const src = ctx.createOscillator(),
      g = ctx.createGain()
    roomTone.push(src.frequency)
    src.frequency.value = f
    g.gain.value = 0.017
    src.connect(g)
    g.connect(buses.ambience.dry)
    src.start()
  }
}
export function enable(silent = false, files = {}) {
  const changed = muted !== silent
  muted = silent
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -12
    limiter.knee.value = 8
    limiter.ratio.value = 6
    limiter.attack.value = 0.003
    limiter.release.value = 0.15
    out = ctx.createGain()
    out.gain.value = 0.73
    out.connect(limiter)
    master = ctx.createGain()
    master.gain.value = volumeGain('master')
    limiter.connect(master)
    master.connect(ctx.destination)
    noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    environment()
    score = createScore(ctx, buses.music)
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  if (changed) master.gain.setTargetAtTime(volumeGain('master'), ctx.currentTime, 0.009)
  if (!silent && !bank) bank = createBank(ctx, files)
  return bank?.ready
}
// Coordinates use dungeon tiles. Face negative Z at yaw zero, as in Three.js.
// Updating the listener also turns sustained calls and echoes as you look around.
function orient({ x, z, yaw }) {
  const ear = ctx.listener
  if (!lastListener || x !== lastListener.x || z !== lastListener.z) {
    // Firefox exposes positions on AudioListener through methods, while
    // other engines also support scheduled changes on individual axes.
    if (!ear.positionX || !ear.positionZ) ear.setPosition(x, 0, z)
    else {
      const instant = !lastListener || Math.hypot(lastListener.x - x, lastListener.z - z) > 2
      for (const [param, value] of [
        [ear.positionX, x],
        [ear.positionZ, z],
      ]) {
        if (instant) {
          param.cancelScheduledValues(ctx.currentTime)
          param.setValueAtTime(value, ctx.currentTime)
        } else param.setTargetAtTime(value, ctx.currentTime, 0.044)
      }
    }
  }
  if (yaw !== lastListener?.yaw) {
    const dx = Math.sin(yaw),
      dz = -Math.cos(yaw)
    if (!ear.forwardX || !ear.forwardZ) ear.setOrientation(dx, 0, dz, 0, 1, 0)
    else {
      ear.forwardX.value = dx
      ear.forwardZ.value = dz
    }
  }
  lastListener = { x, z, yaw }
}

export function listen(listener, active) {
  if (!ctx) return
  orient(listener)
  const depth = active ? listener.depth : 0
  if (depth === lastDepth) return
  lastDepth = depth
  const { wind, root, beat, upper } = rooms[depth] ?? rooms[0]
  breeze.setTargetAtTime(wind, ctx.currentTime, 0.76)
  roomTone.forEach((f, i) => f.setTargetAtTime([root, root + beat, root * upper][i], ctx.currentTime, 0.81))
}

// All layers in one call or footfall share one positional source. The
// browser's binaural filter supplies ear delays and front/back cues.
function sourceAt(e, listener, height = 0, roomGain = 1) {
  const { m, from } = e
  const dx = m.x - listener.x,
    dz = m.z - listener.z
  const range = Math.max(1, Math.hypot(dx, dz))
  const rear = Math.max(0, (dz * Math.cos(listener.yaw) - dx * Math.sin(listener.yaw)) / range)
  const blocked = e.blocked ?? listener.blocked
  const corner = blocked && e.corner
  const source = ctx.createGain(),
    filter = ctx.createBiquadFilter(),
    p = ctx.createPanner()
  filter.type = 'lowpass'
  filter.frequency.value = corner
    ? 3400
    : blocked
      ? 1050
      : Math.min(ctx.sampleRate / 2, Math.max(3900, 14200 - 750 * range - 6600 * rear))
  filter.Q.value = 0.45
  p.panningModel = 'HRTF'
  p.rolloffFactor = 0 // apply distance once, below, in tiles
  if (!p.positionX || !p.positionY || !p.positionZ) p.setPosition(m.x, height, m.z)
  else {
    p.positionY.value = height
    for (const [param, axis] of [
      [p.positionX, 'x'],
      [p.positionZ, 'z'],
    ]) {
      if (from) {
        const at = ctx.currentTime + (e.delay ?? 0)
        param.setValueAtTime(from[axis], at)
        param.linearRampToValueAtTime(m[axis], at + 0.205)
      } else param.value = m[axis]
    }
  }
  source.gain.value = ((corner ? 0.77 : blocked ? 0.46 : 1) * (1 + rear * 0.12)) / (1 + 0.29 * (range - 1))
  source.connect(filter)
  filter.connect(p)
  // Boots carry most of their energy below the frequencies where HRTF
  // gives strong separation. Reinforce the near ear on these short cues.
  if (e.type === 'move') {
    const balance = ctx.createStereoPanner()
    balance.pan.value = (0.38 * (dx * Math.cos(listener.yaw) + dz * Math.sin(listener.yaw))) / range
    p.connect(balance)
    balance.connect(bus.dry)
  } else p.connect(bus.dry)
  const send = ctx.createGain()
  send.gain.value = (blocked ? 1 : 0.56 + rear * 0.23) * roomGain
  p.connect(send)
  send.connect(bus.wet)
  return source
}

// Local effects use simple stereo pans. Creature voices instead feed
// the shared mono input of their spatial source.
function route(node, pan, at, span, roomGain = 1) {
  if (typeof pan === 'object' && !Array.isArray(pan)) {
    node.connect(pan)
    return
  }
  const [l, r] = Array.isArray(pan) ? pan : [pan, pan]
  const p = ctx.createStereoPanner()
  p.pan.setValueAtTime(l, at)
  p.pan.linearRampToValueAtTime(r, at + span)
  node.connect(p)
  p.connect(bus.dry)
  if (roomGain === 1) p.connect(bus.wet)
  else {
    const send = ctx.createGain()
    send.gain.value = roomGain
    p.connect(send).connect(bus.wet)
  }
}

// Keep the original transient. Tuck a darker, lower copy just behind it,
// fading it out before it can repeat a second swing or a creature's call.
const sweep = { depth: 0.54, span: 0.27, room: 1.45 }
const strike = { depth: 0.68, span: 0.24, room: 1.95, punch: 0.44, pitch: 143 }
const pierce = { depth: 0.52, span: 0.19, room: 1.65, punch: 0.32, pitch: 184 }
const crush = { depth: 0.76, span: 0.32, room: 2.15, punch: 0.54, pitch: 121 }
const burst = { depth: 0.55, span: 0.38, room: 2, punch: 0.26, pitch: 164 }
const blast = { depth: 0.48, span: 0.46, room: 2.25, punch: 0.38, pitch: 110 }
const crack = { depth: 0.36, span: 0.16, room: 1.85, cutoff: 3800, rate: 0.83 }
const spellMix = {
  bolt: crack,
  wand: crack,
  storm: blast,
  fireball: blast,
  ice: burst,
  shard: burst,
  lance: burst,
  bell: burst,
  siphon: burst,
}

// The impact follows the windup or the falling body. Offsets for deaths
// are relative to the call, which starts 85 ms after the killing blow.
const creatureWeight = {
  king: { fall: 1.08, pitch: 84, punch: 0.57, metal: 0.48 },
  knight: { fall: 0.57, pitch: 128, punch: 0.38, metal: 0.8 },
  furnace: { fall: 0.55, pitch: 115, punch: 0.42, metal: 0.57 },
  sentinel: { fall: 0.49, pitch: 108, punch: 0.45, metal: 0.65 },
  puff: { fall: 0.25, pitch: 102, punch: 0.23 },
  angler: { fall: 0.41, pitch: 119, punch: 0.25 },
  scorpion: { fall: 0.36, pitch: 167, punch: 0.21 },
}
const spectral = { wraith: 485, oracle: 775, mask: 1130, bones: 910, ray: 275, moth: 1370, king: 325 }
function creatureMix(kind, e) {
  if (kind === 'hound') return
  const dying = e.type === 'slain'
  const ghost = spectral[kind]
  const large = creatureWeight[kind]
  const quiet = e.type === 'idle' || e.type === 'greet'
  if (quiet) {
    const volume =
      { newt: 0.69, mask: 0.77, sentinel: 0.83, moth: 0.38, ray: 0.42, bat: 0.49, oracle: 0.76, king: 0.74 }[
        kind
      ] ?? 0.6
    return {
      volume: volume * (e.type === 'idle' ? 0.9 : 1),
      depth: large ? 0.76 : 0.43,
      rate: large ? 0.68 : 0.82,
      cutoff: large ? 1300 : 2750,
      span: large || ghost ? 1.18 : 0.68,
      room: ghost ? 2.2 : 1.55,
      ghost: ghost && kind !== 'moth' ? ghost * 0.82 : 0,
      glide: 0.69,
      breath: large && kind,
    }
  }
  if (e.type !== 'attack' && !dying) return
  const mix = {
    volume: dying ? 0.67 : 0.61,
    depth: large ? 0.78 : ghost ? 0.65 : 0.47,
    span: dying ? 0.67 : 0.36,
    rate: large ? 0.65 : 0.78,
    cutoff: large ? 1050 : 2700,
    room: large ? 1.85 : 1.4,
  }
  if (['king', 'mask', 'bat'].includes(kind) || (dying && kind === 'newt')) mix.volume *= 1.23
  if (large) {
    mix.contact = dying ? large.fall : e.contact == null ? 0.166 : e.contact - (e.delay ?? 0)
    mix.pitch = large.pitch
    mix.punch = large.punch
    mix.metal = large.metal
    mix.span = mix.contact + (large.metal ? 0.78 : 0.45)
  }
  if (ghost) {
    mix.ghost = ghost
    mix.span = Math.max(mix.span, dying ? 1.48 : 0.81)
    mix.room = 3.2
    mix.glide = dying ? 0.47 : 1.21
  }
  return mix
}

function reinforce(source, gain, start, mix) {
  const delay = start - ctx.currentTime
  const body = ctx.createBufferSource()
  body.buffer = source.buffer
  body.playbackRate.value = source.playbackRate.value * (mix.rate ?? 0.71)
  if (mix.breath) {
    const f = creatureWeight[mix.breath].pitch * source.playbackRate.value
    if (mix.breath === 'sentinel' || mix.breath === 'furnace') {
      // Pressure release and the metallic vibration left in the housing.
      air(f * 4, f * 2, 0.69, 1.12, delay, 0.23, gain, 2, f * 12)
      ring(f * 3.1, 0.094, delay + 0.16, gain, 0.79)
    } else if (mix.breath === 'scorpion') {
      for (const t of [0.06, 0.19, 0.245]) air(3800, 920, 0.64, 0.12, delay + t, 0.014, gain)
    } else {
      air(f * 4, f * 2, 0.65, 1.12, delay, 0.27, gain, 2, f * 7)
      throat(f * 0.8, f, f * 0.63, f * 4.8, 0.98, delay + 0.12, mix.breath === 'king' ? 0.42 : 0.27, gain)
    }
  }
  // Let the second voice peel away in pitch. A narrow breath swells through
  // the gap, then falls with the death cry or climbs with an attack.
  if (mix.ghost) {
    body.playbackRate.setValueAtTime(body.playbackRate.value, start)
    body.playbackRate.exponentialRampToValueAtTime(mix.glide, start + mix.span * 0.68)
    const f = mix.ghost * source.playbackRate.value
    air(f * 0.6, f * mix.glide, 0.93, mix.span, delay, mix.span * 0.3, gain, 9, f)
    air(f * 1.8, f * 0.74, 0.61, mix.span, delay, mix.span * 0.39, gain, 13, f * 1.05)
    // Two close pitches beat against one another, then drift out of tune.
    tone(f * 0.48, f * mix.glide * 0.46, 0.052, mix.span, delay, mix.span * 0.22, gain, 1, f * 0.52)
    tone(f * 0.53, f * mix.glide * 0.57, 0.044, mix.span, delay, mix.span * 0.25, gain, 1, f * 0.51)
  }
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = mix.cutoff ?? 1600
  const level = ctx.createGain()
  level.gain.setValueAtTime(mix.depth, start)
  level.gain.setTargetAtTime(0, start + mix.span * 0.35, mix.span * 0.11)
  body.connect(filter).connect(level).connect(gain)
  body.start(start + (mix.ghost ? 0.067 : 0.009))
  body.stop(start + mix.span)
  // Short resonant knock under contact. No bass hit on a miss or basic bolt.
  if (mix.punch) {
    const at = delay + (mix.contact ?? 0)
    const pitch = mix.pitch * source.playbackRate.value
    tone(pitch, 32, mix.punch, mix.contact == null ? mix.span : 0.43, at, 0.006, gain)
    if (mix.contact != null) thump(pitch * 9, 76, mix.punch * 1.85, 0.39, at, 0.005, gain)
    const armor = mix.metal && bank.get('block')
    if (armor) {
      // A muffled plate rattle at contact, sharing distance and voice limits.
      const plate = ctx.createBufferSource()
      plate.buffer = armor
      plate.playbackRate.value = mix.metal * source.playbackRate.value
      const rattle = ctx.createGain()
      rattle.gain.value = 0.38
      plate.connect(rattle).connect(gain)
      plate.start(start + mix.contact + 0.016)
    }
  }
}

// Never queue a late impact while decoding. Missing clips fall through to synthesis.
function sample(id, volume, delay = 0, pan = 0, rate = 1, mix) {
  const buffer = bank?.take(id)
  if (!buffer) return false
  if (!levels[category] || !levels.master) return true
  const now = ctx.currentTime
  const at = now + delay
  const live = (voices.get(category) ?? []).filter((v) => v.end > now)
  // Fade the oldest tail before a fast repeat. Never truncate the new attack.
  if (live.length >= limits[category]) {
    const old = live.shift()
    old.gain.setTargetAtTime(0, now, 0.009)
    old.source.stop(now + 0.055)
  }
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.playbackRate.value = rate
  const gain = ctx.createGain()
  const overlap = live.filter((v) => v.end > at && Math.abs(v.at - at) < 0.12).length
  // Movement cues are already ranked by distance and threat. Give the first
  // source space and stagger simultaneous deaths rather than stacking peaks.
  const crowd = category === 'calls' || category === 'movement'
  gain.gain.value = volume / (crowd ? 1 + overlap * 0.62 : Math.sqrt(1 + overlap))
  if (crowd && id.endsWith('-death')) delay += overlap * 0.044
  const start = now + delay
  const duration = Math.max(buffer.duration / rate, mix?.span ?? 0)
  live.push({ source, gain: gain.gain, at: start, end: start + duration })
  voices.set(category, live)
  source.connect(gain)
  if (mix) reinforce(source, gain, start, mix)
  route(gain, pan, start, Math.min(0.32, duration), mix?.room)
  source.start(start)
  return true
}

// Duck the score and room tone separately from the user's persistent mixer gains.
let warningUntil = 0
function makeSpace(warning, idle = false) {
  const now = ctx.currentTime
  if (!warning && now < warningUntil) return
  if (warning) warningUntil = now + 0.46
  for (const gain of pads) {
    gain.cancelScheduledValues(now)
    gain.setTargetAtTime(warning ? 0.33 : idle ? 0.74 : 0.67, now, idle ? 0.085 : 0.028)
    gain.setTargetAtTime(1, now + (warning ? 0.46 : idle ? 0.71 : 0.23), 0.24)
  }
}

// A voice uses either a swept oscillator or a moving filter over fresh noise.
// Both frequency and volume follow independently timed attack/decay curves.
function voice(type, f, to, vol, len, delay = 0, attack = 0.006, pan = 0, q = 1, peak = null) {
  const at = ctx.currentTime + delay
  const g = ctx.createGain()
  let node, param
  const filtered = ['bandpass', 'lowpass', 'highpass'].includes(type)
  if (filtered) {
    node = ctx.createBufferSource()
    node.buffer = noise
    const filter = ctx.createBiquadFilter()
    filter.type = type
    filter.Q.value = q
    param = filter.frequency
    node.connect(filter)
    filter.connect(g)
  } else {
    node = ctx.createOscillator()
    node.type = type
    param = node.frequency
    node.connect(g)
  }
  param.setValueAtTime(f, at)
  if (peak) param.exponentialRampToValueAtTime(peak, at + attack)
  param.exponentialRampToValueAtTime(to, at + len)
  g.gain.setValueAtTime(0.00001, at)
  g.gain.linearRampToValueAtTime(vol, at + attack)
  // Give distant room sounds time to recede. Fast exponential decays turn
  // slow changes of pressure into short weapon-like swishes.
  const distant = category === 'ambience' && len > 1.35
  if (distant) g.gain.exponentialRampToValueAtTime(vol * 0.15, at + len * 0.79)
  g.gain.exponentialRampToValueAtTime(0.00001, at + len)
  route(g, pan, at, distant ? len : Math.min(len, attack + 0.08))
  if (filtered) node.start(at, Math.random() * (3.9 - len))
  else node.start(at)
  node.stop(at + len + 0.01)
}
const tone = (...args) => voice('sine', ...args)
const air = (...args) => voice('bandpass', ...args)
const thump = (...args) => voice('lowpass', ...args)
function ring(freq, volume, delay, pan = 0, decay = 0.52) {
  for (const [ratio, level, length] of [
    [1, 1, 1],
    [1.496, 0.34, 0.69],
    [2.71, 0.19, 0.55],
    [3.87, 0.095, 0.41],
  ]) {
    const f = jitter(freq * ratio, 0.004)
    tone(f, f * 0.998, volume * level, decay * length, delay, 0.003, pan)
  }
}
// A sliding sheet, a handful of dry creases, then a muted wood stop.
function parchment(opening) {
  const span = opening ? 0.146 : 0.095
  air(opening ? 980 : 2400, opening ? 2700 : 800, 0.13, span, 0, span * 0.42, [-0.14, 0.12], 0.67)
  for (let j = 0; j < 7; j++) {
    const t = (span * (j + Math.random() * 0.6)) / 8
    air(jitter(3700, 0.4), 1170, 0.042, 0.022, t, 0.002, Math.random() * 0.24 - 0.12, 1.7)
  }
  thump(680, 150, 0.117, 0.064, span * 0.87, 0.003)
}
function swing(kind) {
  const weight =
    {
      axe: 0.66,
      saber: 1.42,
      fist: 0.54,
      rune: 0.86,
      maul: 0.48,
      needle: 1.64,
      rapier: 1.51,
      fang: 1.26,
      cleaver: 0.65,
      rime: 0.76,
      trident: 1.09,
      pike: 1.32,
      crozier: 0.61,
      khopesh: 1.18,
      reaper: 0.81,
    }[kind] ?? 1
  const rate = jitter(weight)
  const side = [0.56, -0.59],
    peak = weight < 0.8 ? 0.136 : 0.105
  air(290, 145, 0.89, 0.41, 0, peak, side, 0.8, 980 * rate)
  air(660, 380, 0.55, 0.345, 0.022, peak, side, 1.25, 3450 * rate)
  air(128, 84, 0.85, 0.43, 0.006, peak, side, 0.48, 372 * rate)
  if (kind !== 'fist') {
    air(1900, 750, 0.24, 0.292, 0.041, 0.081, side, 2.4, 7300 * rate)
    tone(345 * rate, 105 * rate, 0.066, 0.327, 0.036, 0.08, side, 1, 546 * rate)
    if (kind === 'maul') thump(900, 52, 0.42, 0.45, 0.14, 0.018)
    if (kind === 'reaper') tone(469, 61, 0.108, 0.44, 0.128)
    if (kind === 'trident') ring(1022, 0.062, 0.155)
    if (['saber', 'rime', 'rapier'].includes(kind)) ring(2236, 0.031, 0.138, -0.31, 0.75)
    if (kind === 'rune' || kind === 'cleaver') thump(2250, 133, 0.26, 0.54, 0.12, 0.034)
  }
}
function wallStrike(kind) {
  const at = 0.13
  const heavy = swings[kind] === 'chop'
  const fist = kind === 'fist'
  // A dry stone crack and a few loose chips. Only metal rings back.
  if (!sample('land', fist ? 0.41 : 0.68, at, 0, jitter(heavy ? 0.94 : 1.21), heavy ? crush : strike))
    thump(3100, 164, 0.65, 0.24, at, 0.002)
  if (!fist) {
    thump(5800, 720, 0.49, 0.14, at, 0.002)
    ring(jitter(heavy ? 705 : 1260), 0.132, at + 0.003, 0, 0.39)
  }
  for (const t of [0.045, 0.104, 0.19])
    air(jitter(3600, 0.35), 1460, 0.085, 0.06, at + t, 0.002, jitter(0.17) * (t > 0.1 ? 1 : -1))
}
function drink(k) {
  const pitch = k === 'ether' ? 1.22 : k === 'vial' ? 0.86 : 1
  ring(1420 * pitch, 0.055, 0.019, 0.38, 0.29)
  tone(319, 138, 0.27, 0.145, 0.12, 0.011, 0.27, 1, 792)
  air(920, 275, 0.19, 0.133, 0.123, 0.006, 0.32)
  for (let n = 0; n < 3; n++) {
    const d = [0.296, 0.436, 0.629][n],
      f = jitter((235 - n * 21) * pitch)
    tone(f * 0.67, f * 0.54, 0.22, 0.167, d, 0.041, 0.07, 1, f * 1.75)
    air(f * 2.6, 160, 0.42, 0.19, d, 0.04, 0.1, 3, f * 4)
    for (let j = 0; j < 4; j++) {
      const v = jitter((1.6 + j * 0.47) * f, 0.17)
      tone(v, v * 1.85, 0.099 / (1 + j * 0.55), 0.071, d + 0.033 + j * 0.021, 0.012, j % 2 ? -0.1 : 0.12)
    }
  }
  air(780, 1600, 0.11, 0.62, 0.262, 0.162, 0.08, 0.7, 2600)
  thump(290, 95, 0.32, 0.25, 0.682, 0.047)
  tone(153, 68, 0.097, 0.198, 0.68, 0.041)
  ring(1160 * pitch, 0.039, 0.825, 0.27, 0.5)
}
function electric() {
  air(660, 3100, 0.38, 0.153, 0, 0.066, -0.38, 2, 6700)
  voice('triangle', 320, 1510, 0.075, 0.124, 0, 0.05, -0.4, 1, 2080)
  for (const [t, v] of [
    [0.048, 0.64],
    [0.092, 0.38],
    [0.139, 0.48],
    [0.207, 0.27],
  ]) {
    voice('highpass', 1370, 6700, v, 0.122, t, 0.002, [-0.45, 0.38])
    thump(5700, 260, v * 0.82, 0.235, t, 0.002)
  }
  for (let j = 0; j < 23; j++) {
    const d = 0.069 + Math.random() ** 1.8 * 0.37
    air(jitter(5200, 0.47), jitter(1240, 0.55), 0.29, 0.035, d, 0.001, Math.random() * 1.3 - 0.65, 0.68)
  }
  tone(216, 38, 0.41, 0.55, 0.096, 0.007)
  voice('sawtooth', 168, 76, 0.074, 0.49, 0.127, 0.018, 0.18, 1, 348)
  for (let j = 0; j < 7; j++) {
    const t = 0.21 + j * 0.047
    air(5500, 1082, 0.196 - j * 0.019, 0.059, t, 0.002, 0.25, 0.77)
    tone(1850, 435, 0.049 - j * 0.005, 0.046, t, 0.002, -0.16)
  }
  thump(692, 68, 0.61, 1.21, 0.142, 0.036)
  air(4400, 450, 0.16, 0.89, 0.143, 0.011, -0.18)
}
function climb(e) {
  if (!levels.steps || !levels.master) return
  // Boots and rope tension sit behind the closer, alternating gloved hands.
  if (
    !e.final &&
    !sample(e.rope ? 'rope' : 'stairs', e.rope ? 0.15 : 0.24, 0.16, 0, e.ascending ? 1.02 : 0.94)
  )
    air(270, 920, 0.24, 2.36, 0, 0.77, 0, 0.5, 490)
  const grips = e.ascending ? [0.29, 0.64, 0.91, 1.16, 1.56, 1.88] : [0.32, 0.7, 0.97, 1.33, 1.59, 1.82]
  for (const [i, time] of grips.entries()) {
    if (e.final && time > 1) break
    const side = (i % 2 ? -0.26 : 0.26) * (e.ascending ? 1 : -1)
    const at = time + (Math.random() - 0.5) * 0.033
    const pressure = jitter([1, 0.79, 0.91, 0.68, 1, 0.78][i], 0.12)
    const pitch = jitter((e.ascending ? 0.94 + i * 0.024 : 1.06 - i * 0.025) * (e.rope ? 0.87 : 1), 0.055)
    // Sleeve brush, palm, curled fingers, then the wood taking the load.
    const leather = bank?.get(i % 2 ? 'leather-2' : 'leather')
    if (leather) {
      // Use only the first scuff, before the recorded second step.
      const grip = ctx.createBufferSource()
      grip.buffer = leather
      grip.playbackRate.value = 1.26 * pitch
      const g = ctx.createGain()
      const start = ctx.currentTime + at
      g.gain.setValueAtTime(0.39 * pressure, start)
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.13)
      grip.connect(g)
      route(g, side, start, 0.13)
      grip.start(start)
      grip.stop(start + 0.13)
    }
    air(770, 2300, 0.13 * pressure, 0.18, at - 0.095, 0.062, side, 1.2)
    thump(2850, 350, 0.28 * pressure, 0.16, at, 0.003, side)
    thump(1890, 360, 0.23 * pressure, 0.1, at + jitter(0.031, 0.28), 0.005, side)
    tone(305 * pitch, 238 * pitch, 0.165 * pressure, 0.18, at, 0.004, side)
    tone(724 * pitch, 635 * pitch, 0.095 * pressure, 0.14, at + 0.003, 0.002, side)
    air(1980, 430, 0.32 * pressure, 0.23, at + 0.021, 0.055, side, 2.5)
    if (i === 1 || i === 4) air(345, 184, 0.47, 0.31, at + 0.042, 0.068, side, 5, 457 * pitch)
  }
  if (e.final) return
  thump(900, 80, 0.48, 0.3, 2.14)
  tone(114, 37, e.ascending ? 0.16 : 0.24, 0.28, 2.14)
}
export function previewVolume(key, listener) {
  if (key === 'music') return score?.preview(listener.depth ?? 0)
  const nearby = { x: listener.x + Math.sin(listener.yaw), z: listener.z - Math.cos(listener.yaw) }
  const clips = {
    ambience:
      rooms[listener.depth] && listener.depth
        ? { type: 'ambience', depth: listener.depth }
        : { type: 'crackle', m: nearby },
    calls: { type: 'growl', m: { ...nearby, kind: 'hound' } },
    movement: { type: 'move', m: { ...nearby, kind: 'moth' } },
    steps: { type: 'step', preview: true },
    combat: { type: 'swing', kind: 'sword' },
    spells: { type: 'cast', kind: 'bolt' },
    items: { type: 'open', kind: 'chest' },
    menus: { type: 'paper', opening: true },
  }
  if (clips[key]) sound(clips[key], listener)
}
export function sound(e, listener) {
  if (!ctx || muted) return
  // Voices connect synchronously here, even when their start time is delayed.
  category = channel[e.type]
  bus = buses[category]
  if (!bus) return
  if (
    levels[category] &&
    levels.master &&
    (['idle', 'aim', 'growl', 'hurt', 'cast', 'shot', 'slain', 'enrage', 'crowned'].includes(e.type) ||
      (e.type === 'hit' && !e.spell && !e.source))
  )
    makeSpace(e.type === 'aim' || e.type === 'growl', e.type === 'idle')
  const k = e.kind || e.o?.kind
  if (listener) orient(listener)
  if (e.type === 'ambience') {
    if (levels.ambience && levels.master) ambience(e.depth, e.alternate)
    return
  }
  if (e.type === 'crackle') {
    const fire = sourceAt(e, listener, 0.37)
    if (!sample('torch', 0.15, 0, fire, jitter(1))) crackle(fire)
    return
  }
  if (e.type === 'move') return footfalls(e, listener)
  if (['idle', 'greet', 'attack', 'slain', 'growl'].includes(e.type)) {
    const kind = k || e.m?.kind || 'hound'
    const mix = e.aim?.rite ? undefined : creatureMix(kind, e)
    // Early and crowned forms share recordings. Keep the early voice higher
    // and let more of its original texture through the lower layer.
    if (mix && listener?.early) {
      mix.depth *= 0.7
      mix.room *= 0.83
      if (mix.punch) mix.punch *= 0.8
    }
    const location = listener && e.m ? sourceAt(e, listener, 0, mix?.room) : 0
    if (kind === 'hound' && e.type === 'greet' && sample('hound-attack', 0.31, e.delay, location, 1.12))
      return
    if (kind === 'moth' && e.m && e.type !== 'slain') wingbeats.set(e.m, ctx.currentTime)
    if (e.aim?.rite) {
      if (sample(e.aim.rite, e.escaped ? 0.52 : 0.87, e.contact, 0, 1, e.aim.rite === 'bind' ? burst : blast))
        return
      const pitch = { fall: 96, tide: 62, bind: 196, charge: 48 }[e.aim.rite]
      if (e.aim.rite === 'charge' && e.escaped) {
        thump(680, 42, 0.88, 0.54, e.contact)
        air(3800, 180, 0.44, 0.5, e.contact, 0.005)
      }
      air(1850, 110, 0.42, 0.6, 0, 0.12, [-0.4, 0.4])
      thump(1680, pitch, 0.64, 0.59, e.contact)
      tone(pitch * 3, pitch * 0.6, 0.17, 0.64, e.contact, 0.012)
    }
    if (e.type === 'growl' && sample('hound', 0.74, e.delay, location, jitter(1, 0.035))) return
    if (e.aim && !e.aim.rite) sample(kind === 'moth' ? 'frost' : 'missile', 0.45, e.delay, location, 1, crack)
    const dying = e.type === 'slain',
      attack = e.type === 'attack'
    const call = dying
      ? kind + '-death'
      : kind === 'moth'
        ? 'moth'
        : attack && kind === 'newt'
          ? 'newt'
          : kind + (attack ? '-attack' : '-idle')
    const level = mix?.volume ?? (attack || dying ? 0.49 : e.type === 'idle' ? 0.25 : 0.36)
    // Give the blow a little space before the death sound.
    if (
      sample(
        call,
        level,
        (e.delay ?? 0) + (dying ? 0.085 : 0),
        location,
        jitter(kind === 'goblin' ? 0.86 : mix?.breath ? 0.84 : mix?.contact != null ? 0.9 : 1) *
          (listener?.early ? 1.1 : 1),
        kind === 'hound' && attack ? crack : mix
      )
    )
      return
    creatureSound(kind, e.type, location, 1, e.delay)
    return
  }
  switch (e.type) {
    case 'peal':
      if (sample('peal', 0.38, 0, e.pan, e.pitch / 220)) break
      ring(e.pitch, 0.124, 0, e.pan, 2.95)
      ring(e.pitch * 0.5, 0.082, 0.04, e.pan, 2.45)
      break
    case 'study': {
      if (sample('study', 0.52)) break
      const root = {
        book: 392,
        emberBook: 220,
        lifeBook: 330,
        riftBook: 277,
        sunBook: 440,
        thornBook: 247,
        glassBook: 370,
      }[k]
      air(340, 3450, 0.41, 1.13, 0.48, 0.83, [-0.5, 0.5], 2)
      for (const [i, ratio] of [1, 1.5, 2, 3, 4].entries())
        ring(root * ratio, 0.058, 0.59 + i * 0.175, 0.42 - i * 0.2, 0.95)
      tone(root * 1.5, root, 0.175, 0.62, 1.35, 0.095)
      thump(720, 82, 0.54, 0.49, 1.44)
      break
    }
    case 'paper':
      if (sample('page', 0.29, 0, e.opening ? [-0.18, 0.18] : [0.18, -0.18], e.opening ? 1 : 1.23)) break
      return parchment(e.opening)
    case 'aim':
      if (sample(e.m?.aim?.rite ? 'royal' : 'aim', 0.72, 0, 0, jitter(1, 0.035))) {
        // A stable pitch identifies warnings even when the mechanical take changes.
        ring({ fall: 147, tide: 110, bind: 185, charge: 82 }[e.m?.aim?.rite] ?? 580, 0.076, 0.04, 0, 0.56)
        break
      }
      if (e.m?.aim?.rite)
        ring({ fall: 147, tide: 110, bind: 185, charge: 82 }[e.m.aim.rite], 0.126, 0, 0, 1.35)
      air(520, 2400, 0.24, 0.26, 0, 0.093)
      tone(260, 580, 0.075, 0.31, 0, 0.102)
      break
    case 'start':
      if (sample('start', 0.49)) break
      for (const [i, f] of [147, 220, 294, 349, 440].entries()) ring(f, 0.071, i * 0.085, 0, 1.72)
      break
    case 'step': {
      const side = (e.preview ? 0 : step++) % 2 ? -0.16 : 0.16
      const pace = jitter(1, 0.09)
      if (e.dodge) {
        if (sample('dodge', 0.76, 0.035, [-0.21, 0.21], jitter(1, 0.04))) {
          air(970, 140, 0.28, 0.34, 0, 0.065)
          tone(108, 44, 0.18, 0.24, 0.15, 0.008)
          break
        }
        air(1800, 120, 0.31, 0.3, 0, 0.03)
        thump(592, 94, 0.49, 0.175, 0.151, 0.009, 0)
        air(2160, 430, 0.18, 0.163, 0.212, 0.021)
      }
      if (sample('boot', 0.39, 0.04, side, pace)) {
        if (lastDepth === 5) sample('splash', 0.17, 0.085, side, pace)
        break
      }
      // Leather heel, the softer toe, and a few grains sliding under the sole.
      thump(850 * pace, 135, 0.51, 0.157, 0.052, 0.004, side)
      air(166 * pace, 101, 0.31, 0.218, 0.057, 0.018, side, 2.4)
      thump(1420 * pace, 279, 0.31, 0.145, 0.104, 0.009, side)
      air(3100 * pace, 770, 0.119, 0.144, 0.09, 0.032, side, 1.4)
      for (let i = 0; i < 4; i++)
        air(jitter(3950, 0.43), 1320, 0.064, 0.045, 0.115 + i * 0.012 + Math.random() * 0.009, 0.002, side)
      break
    }
    case 'jump':
      if (sample('land', 0.61, 0.48, 0, jitter(1))) {
        air(320, 1480, 0.16, 0.32, 0, 0.053)
        break
      }
      air(320, 1480, 0.28, 0.32, 0, 0.053)
      tone(133, 43, 0.31, 0.23, 0.48)
      thump(1680, 190, 0.51, 0.28, 0.48)
      break
    case 'shot': {
      const pitch = k === 'yew' ? 142 : k === 'emberbow' ? 244 : 193
      if (sample('bow', 0.78, 0.16, [0.21, -0.14], jitter(1 + (pitch - 193) / 420, 0.035), sweep)) {
        tone(pitch * 1.7, pitch, 0.16, 0.25, 0.16, 0.003)
        if (e.burning) air(750, 165, 0.56, 0.45, e.contact, 0.013)
        break
      }
      air(580, 1670, 0.22, 0.145, 0, 0.055)
      tone(pitch * 0.51, pitch, 0.11, 0.15, 0, 0.08)
      thump(3200, 312, 0.51, 0.098, 0.16)
      tone(pitch * 2.7, pitch, 0.25, 0.22, 0.16, 0.003)
      air(5300, 750, 0.34, 0.214, 0.166, 0.012, [0.28, -0.2])
      if (e.burning) air(750, 165, 0.56, 0.45, e.contact, 0.013)
      break
    }
    case 'swing': {
      const weapon = swings[k]
      const speed =
        { maul: 0.77, axe: 0.87, reaper: 0.9, rune: 0.88, needle: 1.2, saber: 1.13, rapier: 1.14 }[k] ?? 1
      if (!sample(weapon, 0.62, 0, [0.4, -0.38], jitter(speed), sweep)) swing(k)
      if (e.wall) wallStrike(k)
      break
    }
    case 'hit': {
      if (e.spell) break
      const at = e.delay ?? 0.13,
        kind = e.m.kind
      const metal = ['knight', 'king', 'furnace', 'sentinel'].includes(kind)
      const shell = ['bones', 'spider', 'scorpion'].includes(kind)
      const weight = e.source ? 0.57 : Math.min(1.14, 0.71 + (e.n ?? 5) * 0.042)
      const impact = e.source
        ? 'bite'
        : metal
          ? 'steel'
          : ['yew', 'emberbow', 'briar'].includes(e.effect)
            ? 'arrowhit'
            : shell
              ? 'shell'
              : 'flesh'
      const weapon = swings[e.effect]
      const mix = weapon === 'chop' ? crush : weapon === 'thrust' || impact === 'arrowhit' ? pierce : strike
      if (sample(impact, 0.79 * weight, at, 0, jitter(1), mix)) break
      tone(jitter(metal ? 149 : 178), 44, 0.39 * weight, 0.182, at)
      thump(3850, 160, 0.58 * weight, 0.29, at, 0.003)
      if (metal) {
        ring(jitter(905), 0.144 * weight, at)
        air(5100, 1670, 0.22 * weight, 0.092, at, 0.002)
      } else if (shell) {
        for (let i = 0; i < 3; i++) thump(jitter(3000), 712, 0.32 * weight, 0.069, at + i * 0.019, 0.002)
      } else if (['wraith', 'mask', 'oracle'].includes(kind)) {
        air(1760, 235, 0.44, 0.23, at, 0.006, 0, 4)
      } else thump(1310, 218, 0.29 * weight, 0.106, at + 0.026, 0.003)
      break
    }
    case 'hurt':
      if (sample('hurt', 0.54, e.delay ?? 0.16, 0, jitter(1), strike)) break
      tone(106, 29, 0.37, 0.4, e.delay ?? 0.16)
      air(380, 154, 0.56, 0.37, e.delay ?? 0.158, 0.007, 0, 2)
      break
    case 'equip':
      if (sample('equip', 0.43, 0, 0, jitter(1))) break
      air(1350, 4900, 0.19, 0.35, 0.05, 0.13, [0.36, -0.21], 2, 3300)
      ring(k === 'saber' ? 1548 : k === 'axe' ? 566 : 947, 0.094, 0.22, 0.18, 0.88)
      break
    case 'pickup':
      if (k === 'crown') break
      if (
        sample(
          !k || k === 'gold' ? 'gold' : ['heal', 'ether', 'vial'].includes(k) ? 'glass' : 'pickup',
          0.39,
          0,
          0,
          jitter(1)
        )
      )
        break
      if (['sword', 'axe', 'saber', 'rune'].includes(k)) break
      if (k === 'gold' || !k)
        for (let i = 0; i < 4; i++) ring(jitter(1860, 0.28), 0.057, i * 0.052, Math.sin(i) * 0.34, 0.35)
      else if (['heal', 'ether', 'vial'].includes(k)) ring(1310, 0.076, 0.04)
      else air(1710, 690, 0.24, 0.32, 0.02, 0.058)
      break
    case 'use':
      if (
        sample(
          e.action === 'eat' ? 'eat' : e.action === 'drink' ? 'drink' : k === 'wind' ? 'wind' : 'scroll',
          0.5,
          0,
          0,
          jitter(1, 0.04)
        )
      )
        break
      if (k === 'mirror') for (const [i, f] of [587, 880, 1174].entries()) ring(f, 0.064, i * 0.09)
      if (k === 'wind') air(240, 4200, 0.52, 0.78, 0, 0.24)
      if (e.action === 'drink') return drink(k)
      if (e.action === 'eat') {
        for (let i = 0; i < 13; i++) thump(jitter(3150, 0.72), 260, 0.19, 0.083, 0.043 + i * 0.029, 0.003)
      } else {
        for (let i = 0; i < 4; i++) air(3100, 730, 0.19, 0.33, 0.051 * i, 0.052, [-0.3, 0.31])
        ring(1180, 0.053, 0.28)
      }
      break
    case 'cast': {
      const power = {
        bolt: 0.53,
        storm: 0.89,
        fireball: 0.84,
        ice: 0.74,
        shard: 0.65,
        lance: 0.73,
        siphon: 0.6,
        aegis: 0.5,
        healing: 0.52,
        teleport: 0.58,
        bell: 0.62,
        wand: 0.55,
      }
      if (
        power[k] &&
        sample(k, power[k], k === 'bolt' || k === 'storm' ? 0.12 : 0, 0, jitter(1, 0.052), spellMix[k])
      )
        break
      if (k === 'aegis' || k === 'lance' || k === 'siphon') {
        const root = { aegis: 740, lance: 494, siphon: 196 }[k]
        const end = k === 'siphon' ? 74 : root * 2
        tone(root, end, 0.1, 0.36, 0, 0.016)
        air(root * 2, end * 3, 0.22, 0.41, 0, 0.038, [-0.4, 0.4])
        for (let i = 0; i < 4; i++) ring(root * (1 + i / 2), 0.044, 0.086 * i, i * 0.25 - 0.4, 0.64)
      } else if (k === 'bolt' || k === 'storm') electric()
      else if (k === 'fireball') {
        // Ignition, rushing fire, then the low concussion and falling sparks.
        air(360, 1850, 0.56, 0.38, 0, 0.105, [-0.34, 0], 1.3, 3570)
        tone(211, 44, 0.24, 0.29, 0, 0.045)
        thump(2300, 75, 0.78, 0.82, 0.228, 0.008)
        tone(102, 27, 0.46, 0.62, 0.23, 0.012)
        for (let i = 0; i < 15; i++)
          thump(5940, 560, 0.17, 0.067, 0.238 + Math.random() * 0.39, 0.002, Math.random() - 0.5)
      } else if (k === 'healing') {
        air(610, 3520, 0.14, 0.78, 0, 0.25, [-0.3, 0.3])
        for (const [i, f] of [392, 494, 587, 784].entries()) {
          const delay = i * 0.087
          tone(f * 0.98, f, 0.084, 0.88, delay, 0.067, i * 0.25 - 0.4)
          ring(f * 2, 0.049, delay, i * 0.25 - 0.4, 0.83)
        }
      } else if (k === 'teleport') {
        air(3450, 166, 0.45, 0.32, 0, 0.12, [-0.76, 0.75], 1.3)
        air(180, 3750, 0.33, 0.54, 0.137, 0.065, [0.78, -0.73])
        for (const side of [-1, 1]) {
          tone(760, 84, 0.108, 0.24, 0, 0.12, side * 0.55)
          tone(102, 1230 + side * 89, 0.094, 0.49, 0.168, 0.028, -side * 0.57)
        }
        thump(1480, 113, 0.5, 0.31, 0.153)
      } else if (k === 'bell') {
        for (const f of [244, 490, 713, 1104]) ring(f, 0.086, 0.014, 0, 1.65)
      } else if (k === 'ice' || k === 'shard') {
        air(860, 6200, 0.34, 0.67, 0, 0.112)
        for (let i = 0; i < 10; i++)
          ring(jitter(2370, 0.53), 0.055, Math.random() * 0.28, Math.random() - 0.5, 0.85)
      } else {
        air(3400, 149, 0.67, 0.72, 0, 0.09)
        thump(940, 81, 0.65, 0.89, 0.12)
      }
      break
    }
    case 'open':
      if (k === 'door' && sample('door', 0.57, 0, 0, jitter(1))) break
      if (k === 'chest' && sample('chest', 0.85)) {
        ring(588, 0.048, 0.56)
        ring(882, 0.04, 0.7)
        break
      }
      if (k === 'chest') {
        thump(2900, 373, 0.47, 0.16)
        ring(1430, 0.087, 0.018)
        ring(784, 0.079, 0.094)
        // Shudder of the hinge and a hard stop as the lid rocks back.
        for (let i = 0; i < 9; i++)
          air(360 + i * 22, 188 + i * 17, 0.16, 0.17, 0.14 + i * 0.038, 0.014, 0, 13)
        tone(156, 92, 0.138, 0.45, 0.139, 0.057, 0, 1, 244)
        thump(1100, 156, 0.53, 0.32, 0.51)
        for (const [i, f] of [588, 882, 1176].entries())
          ring(f, 0.071, 0.55 + i * 0.074, 0.25 - i * 0.22, 0.79)
        break
      }
      thump(2310, 255, 0.6, 0.238)
      ring(386, 0.085, 0.016)
      air(136, 74, 0.7, k === 'door' ? 0.86 : 0.48, 0.048, 0.118, 0, 6, 445)
      tone(173, 55, 0.23, 0.29, 0.205)
      break
    case 'travel':
      climb(e)
      break
    case 'crowned':
      if (sample('crowned', 0.77)) break
      for (const [i, f] of [147, 220, 294, 349, 440, 587].entries()) ring(f, 0.116, i * 0.121, 0, 2.1)
      break
    case 'enrage':
      if (sample('brass', 0.73)) break
      thump(820, 54, 0.68, 1.15)
      for (const f of [98, 147, 202]) ring(f, 0.075, 0.06, 0, 1.8)
      break
    case 'blessing':
      if (sample('blessing', 0.57)) break
      air(430, 3700, 0.23, 1.54, 0, 0.72, [-0.5, 0.5])
      for (const [i, f] of [220, 330, 440, 554, 659, 880, 1109, 1318].entries())
        ring(f, 0.092, i * 0.139, 0.38 * Math.sin(i * 2), 1.65)
      break
    case 'level':
      if (sample('level', 0.52, 0.25)) break
      for (const [i, f] of [294, 440, 587, 740].entries()) ring(f, 0.126, i * 0.095, 0, 1.12)
  }
}
// A rough voiced source passing through moving vowel resonances. Small
// fluctuations of the fundamental and a second detuned voice give it grit.
function throat(pitch, peak, end, vowel, length, delay, vol, pan) {
  const at = ctx.currentTime + delay
  const level = ctx.createGain()
  route(level, pan, at, 0)
  const amp = level.gain
  amp.setValueAtTime(0.0001, at)
  amp.linearRampToValueAtTime(vol, at + length * 0.16)
  amp.linearRampToValueAtTime(vol * 0.68, at + length * 0.46)
  amp.exponentialRampToValueAtTime(0.0001, at + length)
  const voice = ctx.createOscillator(),
    rough = ctx.createOscillator()
  voice.type = 'sawtooth'
  rough.type = 'triangle'
  for (const [node, ratio] of [
    [voice, 1],
    [rough, 0.489],
  ]) {
    const f = node.frequency
    f.setValueAtTime(pitch * ratio, at)
    for (let j = 1; j <= 28; j++) {
      const u = j / 28
      const hz = u < 0.26 ? pitch + (peak - pitch) * (u / 0.26) : peak + ((end - peak) * (u - 0.26)) / 0.74
      f.linearRampToValueAtTime(jitter(hz, 0.079) * ratio, at + u * length)
    }
    node.start(at)
    node.stop(at + length + 0.01)
  }
  for (const [freq, gain] of [
    [vowel, 0.8],
    [vowel * 2.36, 0.46],
    [vowel * 3.38, 0.28],
  ]) {
    const bp = ctx.createBiquadFilter(),
      mix = ctx.createGain()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(freq * 0.77, at)
    bp.frequency.linearRampToValueAtTime(freq, at + length * 0.22)
    bp.frequency.exponentialRampToValueAtTime(freq * 0.55, at + length)
    bp.Q.value = 3.5
    mix.gain.value = gain
    voice.connect(bp)
    rough.connect(bp)
    bp.connect(mix)
    mix.connect(level)
  }
}
function creatureSound(kind, event, pan, gain, delay) {
  const dying = event === 'slain',
    idle = event === 'idle',
    attack = event === 'attack'
  const d = (delay ?? (dying ? 0.136 : 0)) + (dying ? 0 : 0.021),
    rate = jitter(dying ? 0.85 : idle ? 0.8 : 1, 0.112)
  const amp = gain * (idle ? 0.42 : attack ? 0.78 : 1)
  const hiss = (a, b, v, l, t = 0, q = 1.3) => air(a * rate, b * rate, amp * v, l, d + t, 0.009, pan, q)
  const chirp = (a, b, v, l, t = 0, peak = null) =>
    tone(a * rate, b * rate, v * amp, l, d + t, l * 0.16, pan, 1, peak ? peak * rate : null)
  const growl = (base, formant, v, l, t = 0) =>
    throat(
      base * rate,
      base * rate * (dying ? 1.66 : attack ? 1.41 : 1.18),
      base * rate * (dying ? 0.31 : 0.68),
      formant * rate,
      l,
      d + t,
      v * amp,
      pan
    )
  switch (kind) {
    case 'puff':
      growl(103, 392, 0.48, 0.47)
      for (const t of [0.013, 0.092, 0.21, 0.256]) hiss(jitter(937, 0.45), 193, 0.37, 0.101, t, 3.5)
      hiss(1400, 210, 0.31, 0.49)
      break
    case 'sentinel':
      for (const i of [0, 1]) {
        ring(493 * rate, 0.092 * amp, d + i * 0.241, pan, 0.38)
        chirp(290, dying ? 70 : 248, 0.151, 0.226, i * 0.241, 477)
      }
      break
    case 'wasp':
      for (const f of [172, 182, 344, 516]) chirp(f, f * (dying ? 0.31 : 1.16), 0.072, 0.54, 0, f * 1.71)
      hiss(3180, 1660, 0.226, 0.219, 0.121)
      break
    case 'ray':
      for (const f of [91, 137, 184]) chirp(f, f * 0.5, 0.104, 0.96, 0, f * (dying ? 1.16 : 2.18))
      hiss(438, 1207, 0.17, 0.69)
      break
    case 'bat':
      for (let i = 0; i < 3; i++) {
        hiss(1430, 257, 0.36, 0.164, i * 0.095)
        chirp(1740, dying ? 424 : 1975, 0.069, 0.091, 0.07 + i * 0.081, 2731)
      }
      break
    case 'bones':
      for (let i = 0; i < 6; i++) {
        const t = i * (dying ? 0.089 : 0.043)
        hiss(3480, 610, 0.43, 0.107, t)
        ring(jitter(714, 0.32), 0.074 * amp, d + t, pan, 0.12)
      }
      growl(147, 539, 0.379, 0.47)
      break
    case 'furnace':
      hiss(1180, 3760, 0.47, dying ? 1.21 : 0.55, 0.058)
      for (const f of [135, 311, 471]) {
        ring(f, 0.101 * amp, d + 0.112, pan, 0.76)
      }
      chirp(124, 47, 0.229, 0.561, 0.085, 199)
      break
    case 'moth':
      for (let i = 0; i < 4; i++) {
        ring([1127, 1144, 562, 1581][i] * rate, 0.039 * amp, d + i * 0.023, pan, 0.618)
        hiss(jitter(3570, 0.25), 670, 0.29, 0.175, i * 0.073)
      }
      break
    case 'angler':
      growl(122, 642, 0.473, dying ? 0.848 : 0.413)
      for (let i = 0; i < 6; i++) {
        const f = jitter(365, 0.47)
        chirp(f * 0.57, f * 1.86, 0.144, 0.083, i * 0.064)
        hiss(787, 159, 0.33, 0.157, i * 0.042)
      }
      break
    case 'scorpion':
      for (let i = 0; i < 8; i++) hiss(5710, 1410, 0.41, 0.064, i * 0.028)
      growl(171, 411, 0.36, 0.392)
      chirp(812, 162, 0.127, 0.219, 0.119)
      break
    case 'mask':
      for (const [i, f] of [521, 619, 494].entries()) {
        ring(f * rate, 0.066 * amp, d + i * 0.121, pan, 0.762)
        growl(f * 0.57, 1221, 0.281, 0.182, i * 0.121)
      }
      break
    case 'oracle':
      for (const f of [85, 88, 171, 349, 407])
        chirp(f, dying ? 40 : f * 0.68, 0.09, dying ? 1.281 : 0.795, 0.031, f * 1.36)
      hiss(481, 1593, 0.319, 0.535)
      break
    case 'spider':
      hiss(6700, dying ? 430 : 2300, 0.246, dying ? 0.91 : 0.449)
      for (let i = 0; i < (idle ? 3 : 7); i++) {
        const t = i * (dying ? 0.062 : 0.036)
        chirp(1560 - i * 113, 309, 0.122, 0.046, t)
        hiss(5100, 1240, 0.384, 0.061, t, 2.6)
      }
      break
    case 'newt':
      for (let i = 0; i < (dying ? 4 : 2); i++) {
        const hz = jitter(dying ? 492 - i * 83 : 364 - i * 79, 0.092)
        chirp(hz, hz * 0.45, 0.059, 0.19, i * 0.104, hz * 1.18)
        hiss(hz * 2.4, hz * 0.6, 0.25, 0.174, i * 0.104, 4)
      }
      growl(137, 694, 0.51, dying ? 0.54 : 0.329)
      hiss(3650, 920, 0.31, 0.393, 0.067)
      break
    case 'hound':
      growl(184, 636, 0.71, attack ? 0.275 : 0.398)
      hiss(691, 190, 0.43, 0.29)
      if (!attack) growl(176, 577, 0.39, 0.261, 0.218)
      break
    case 'wraith':
      for (const f of [274, 279, 403, 548]) {
        chirp(f, dying ? 78 : f * 0.83, 0.072, dying ? 1.73 : 0.894, 0.037, f * (attack ? 1.68 : 1.19))
      }
      hiss(3600, 340, 0.249, 1.18, 0, 1.7)
      hiss(860, 2400, 0.24, 0.72, 0.096, 3)
      break
    case 'knight':
      growl(97, 431, 0.58, dying ? 0.77 : 0.46)
      for (const [i, f] of [515, 739, 1376].entries()) {
        const t = d + i * (dying ? 0.19 : 0.048)
        ring(f * rate, 0.067 * amp, t, pan, 0.52)
        thump(2580, 167, 0.321 * amp, 0.184, t, 0.004, pan)
      }
      break
    case 'king':
      growl(77, 319, 0.83, dying ? 1.389 : 0.71)
      growl(51, 248, 0.61, dying ? 1.21 : 0.66, 0.071)
      chirp(94, 35, 0.222, 0.774)
      hiss(641, 92, 0.61, 1.27)
      ring(182, 0.119 * amp, d + 0.103, pan, 1.64)
      break
    default:
      growl(221, 878, 0.59, dying ? 0.672 : 0.303)
      hiss(1950, 521, 0.27, 0.301)
      if (!attack && !dying) growl(182, 747, 0.41, 0.257, 0.205)
  }
  if (dying && kind !== 'wraith') {
    const heavy = kind === 'king' || kind === 'knight'
    const t = d + (kind === 'king' ? 0.854 : 0.51)
    thump(heavy ? 1450 : 730, 67, (heavy ? 0.631 : 0.45) * amp, 0.348, t, 0.008, pan)
    tone(heavy ? 98 : 161, 36, 0.179 * amp, 0.282, t, 0.007, pan)
  }
  if (attack && ['king', 'knight', 'goblin'].includes(kind))
    air(765, 147, 0.456 * amp, 0.269, d + 0.027, 0.082, pan, 0.72, 2120)
}
// One gait cycle per tile. Keep the principal foot plants between the
// player's heel and the next step. Wings and drifting cloth use longer swells.
function footfalls(e, listener) {
  if (!levels.movement || !levels.master) return
  const k = e.m.kind
  if (k === 'moth' && ctx.currentTime - wingbeats.get(e.m) < 0.18) return
  const flying = [
    'bat',
    'moth',
    'wraith',
    'mask',
    'oracle',
    'angler',
    'puff',
    'sentinel',
    'wasp',
    'ray',
  ].includes(k)
  const armor = creatureWeight[k]?.metal
  const drifting = k === 'wraith' || k === 'oracle' || k === 'mask'
  const bus = sourceAt(e, listener, flying ? 0 : -0.5, armor || drifting ? 1.62 : 1.2)
  const offset = e.delay ?? 0,
    pitch = jitter(listener.early ? 1.1 : 1, 0.105)
  let weight = e.volume ?? 1
  const level =
    { hound: 0.19, moth: 0.39, ray: 0.46, wasp: 0.39, king: 0.69, spider: 0.78, scorpion: 0.75 }[k] ?? 0.56
  const rate =
    {
      king: 0.7,
      knight: 0.88,
      furnace: 0.83,
      sentinel: 0.92,
      scorpion: 0.78,
      puff: 0.85,
      angler: 0.91,
      wraith: 0.77,
      oracle: 0.89,
    }[k] ?? 1.1
  const recorded = sample(strides[k], level * weight, offset, bus, pitch * rate)
  if (recorded && k === 'hound') return
  // A close recording supplies the texture. Keep some of each gait's
  // midrange rhythm audible after the corridor has filtered out the highs.
  if (recorded) weight *= strides[k] === 'skitter' ? 1.22 : drifting ? 0.96 : armor ? 0.72 : 0.42
  const tap = (freq, vol, t, len = 0.12) =>
    thump(freq * pitch, 185, vol * weight, len, offset + t, 0.003, bus)
  const swish = (freq, to, vol, t, len, rise = 0.007, q = 1.5) =>
    air(freq * pitch, to, vol * weight, len, offset + t, rise, bus, q)
  const note = (freq, to, vol, t, len, rise = 0.004) =>
    tone(freq * pitch, to * pitch, vol * weight, len, offset + t, rise, bus)
  if (armor) {
    const f = creatureWeight[k].pitch
    const plant = k === 'sentinel' ? 0.13 : 0.085
    note(f, f * 0.48, k === 'king' ? 0.33 : listener.early ? 0.17 : 0.24, plant, 0.39, 0.012)
    swish(f * 5, f * 1.6, 0.68, plant, 0.36, 0.012, 1.3)
  }
  switch (k) {
    case 'puff':
      swish(514, 1842, 0.278, 0.05, 0.29, 0.066)
      note(371, 181, 0.092, 0.041, 0.16)
      break
    case 'sentinel':
      for (const t of [0.052, 0.154]) {
        tap(2810, 0.38, t)
        note(954, 889, 0.049, t, 0.204)
        swish(531, 1901, 0.19, t, 0.176)
      }
      break
    case 'wasp':
      for (const f of [189, 193, 378]) note(f, f * 1.34, 0.043, 0.01, 0.347, 0.061)
      swish(1534, 702, 0.158, 0.037, 0.239)
      break
    case 'ray':
      swish(460, 219, 0.33, 0.003, 0.425, 0.1)
      note(217, 103, 0.086, 0.043, 0.342, 0.078)
      break
    case 'goblin':
      tap(1920, 0.36, 0.081)
      swish(3270, 760, 0.215, 0.094, 0.119)
      tap(1300, 0.44, 0.19, 0.17)
      swish(3920, 1090, 0.15, 0.206, 0.088)
      break
    case 'knight':
    case 'king':
    case 'furnace': {
      const iron = k === 'furnace',
        mass = k === 'king' ? 0.68 : iron ? 0.81 : 1
      if (iron) {
        swish(1470, 4720, 0.34, 0.019, 0.47, 0.116, 1.3)
        swish(2750, 572, 0.24, 0.152, 0.299, 0.059, 2)
      }
      for (const t of [0.097, 0.198]) {
        tap(1810, 0.45, t, 0.204)
        note(146 * mass, 49 * mass, k === 'king' ? 0.22 : 0.145, t, 0.24)
        swish(4160, 1280, 0.275, t + 0.009, 0.11)
        note(921 * mass, 869 * mass, 0.081, t + 0.013, 0.16)
        note(1442 * mass, 1421 * mass, 0.047, t + 0.023, 0.174)
        if (!iron) note(2113 * mass, 2082 * mass, 0.056, t + 0.007, 0.279)
      }
      break
    }
    case 'bones':
      for (const t of [0.062, 0.09, 0.17, 0.196]) {
        tap(3700, 0.26, t, 0.058)
        note(jitter(1190, 0.36), 490, 0.093, t, 0.074)
      }
      swish(5510, 2110, 0.184, 0.1, 0.15)
      break
    case 'spider':
    case 'scorpion':
      for (const t of [0.023, 0.052, 0.084, 0.135, 0.153, 0.19]) {
        const at = t + Math.random() * 0.009
        swish(jitter(5640, 0.27), 1280, 0.356, at, 0.064, 0.002)
        note(k === 'spider' ? 1350 : 720, 281, 0.075, at, 0.05)
      }
      if (k === 'scorpion') swish(2590, 620, 0.26, 0.14, 0.184, 0.035, 3)
      break
    case 'newt':
    case 'hound':
      for (const t of [0.049, 0.089, 0.158, 0.192]) {
        if (k === 'hound') {
          tap(732, 0.211, t)
          swish(2930, 870, 0.096, t + 0.008, 0.065, 0.002)
        } else {
          tap(2290, 0.233, t, 0.078)
          swish(jitter(1940, 0.38), 380, 0.17, t + 0.005, 0.064, 0.003, 2.8)
        }
      }
      break
    case 'bat':
    case 'moth':
      for (const t of k === 'bat' ? [0.013, 0.091, 0.162] : [0.012, 0.134]) {
        swish(k === 'bat' ? 1650 : 3970, 495, 0.337, t, 0.166, 0.039)
        swish(480, 1860, 0.165, t + 0.032, 0.11, 0.019)
      }
      if (k === 'moth') note(2130, 1990, 0.042, 0.09, 0.262, 0.034)
      break
    case 'angler':
      swish(1240, 213, 0.32, 0.02, 0.34, 0.062)
      for (const t of [0.056, 0.121, 0.155]) note(jitter(246, 0.3), 710, 0.089, t, 0.096, 0.013)
      break
    case 'wraith':
      swish(670, 3690, 0.283, 0, 0.38, 0.109, 3)
      swish(2360, 218, 0.33, 0.092, 0.32, 0.044)
      note(242, 177, 0.079, 0, 0.41, 0.087)
      break
    case 'mask':
      swish(3510, 790, 0.247, 0.014, 0.29, 0.057)
      note(1280, 1190, 0.058, 0.057, 0.24)
      note(1919, 1847, 0.044, 0.103, 0.21)
      break
    case 'oracle':
      for (const f of [124, 129, 373]) note(f * 0.69, f, 0.063, 0, 0.383, 0.092)
      swish(243, 1220, 0.26, 0.04, 0.298, 0.091)
      break
  }
  if (listener.depth === 5 && !flying) swish(3140, 720, 0.16, 0.178, 0.233, 0.014)
}

function crackle(bus) {
  air(624, 260, 0.138, 0.85, 0, 0.171, bus)
  for (let i = 0; i < 5; i++) {
    const t = 0.07 + Math.random() ** 2 * 0.47
    thump(jitter(5100, 0.38), 530, jitter(0.101, 0.57), 0.028 + Math.random() * 0.076, t, 0.001, bus)
  }
}

// Intermittent room sounds are intentionally distinct from walking rhythms.
function ambience(depth, alternate = false) {
  const pan = (Math.random() < 0.5 ? -1 : 1) * (0.22 + Math.random() * 0.49)
  const drift = [pan, -pan * 0.44]
  // A distant resonance that blooms slowly, leaving the sharp attacks for
  // threats. The two sides drift apart in pitch as the sound dies away.
  const swell = (hz, end, volume, length = 3.4) => {
    const f = jitter(hz, 0.018)
    tone(f, end, volume, length, 0, length * 0.31, drift)
    tone(f * 1.006, end * 0.967, volume * 0.71, length, 0.11, length * 0.39, -pan)
    air(f * 2.5, end * 2, volume * 3.4, length, 0.04, length * 0.36, pan, 6, f * 3.1)
  }
  const drop = (at, f) => {
    tone(f, f * 2.24, 0.051, 0.16, at, 0.008, pan)
    air(2740, 760, 0.084, 0.19, at, 0.004, pan)
    tone(f * 1.63, f * 2.32, 0.011, 0.26, at + 0.127, 0.012, -pan)
  }
  switch (depth) {
    case 1: // Condensation under the stone arches.
      if (alternate) drop(0.35 + Math.random() * 0.47, jitter(557))
      air(276, 584, 0.084, 2.86, 0, 0.91, drift, 4, 425)
      air(890, 210, 0.059, 2.35, 0.32, 0.79, -pan, 2)
      break
    case 2: // A trickle of loose salt and grit.
      if (alternate) {
        swell(165, 145, 0.018)
        air(1180, 426, 0.061, 2.84, 0.24, 0.57, drift, 3)
        break
      }
      air(3170, 1170, 0.042, 1.42, 0, 0.31, drift)
      for (let i = 0; i < 14; i++)
        thump(jitter(4600, 0.41), 940, 0.055, 0.064, Math.random() ** 2 * 0.97, 0.002, pan)
      break
    case 3: // A cooling anvil, then steam from the pipes.
      if (alternate) swell(111, 86, 0.026, 2.9)
      else {
        ring(jitter(221), 0.054, 0, pan, 2.52)
        ring(jitter(219), 0.017, 0.23, -pan, 1.89)
        break
      }
      air(380, 3100, 0.083, 1.72, 0.18, 0.21, drift, 2)
      air(1710, 670, 0.056, 1.39, 0.19, 0.38, pan, 3)
      break
    case 4: // Tension travelling through a sheet of ice.
      swell(alternate ? 437 : 326, alternate ? 465 : 272, 0.018)
      if (!alternate) {
        air(5920, 1040, 0.127, 0.31, 0.81, 0.004, pan)
        ring(jitter(1270), 0.019, 0.823, -pan, 1.07)
      }
      break
    case 5: // The abbey bell heard through flooded stone.
      if (!alternate) {
        for (const f of [131, 132.1, 261, 353, 565]) tone(f, f * 0.967, 0.024, 3.72, 0.12, 0.14, pan)
      } else swell(174, 121, 0.023)
      air(970, 241, 0.065, 2.35, 0, 0.59, drift)
      break
    case 6: // A pocket of gas vents under the coals.
      if (alternate) {
        air(125, 372, 0.142, 3.21, 0, 0.74, drift, 1, 823)
        break
      }
      thump(410, 54, 0.35, 2.06, 0.21, 0.26, -pan)
      for (let i = 0; i < 12; i++)
        thump(jitter(3260, 0.59), 640, 0.064, 0.097, Math.random() ** 2 * 1.73, 0.004, pan)
      break
    case 7: // A court choir slowly slipping out of tune.
      swell(alternate ? 208 : 156, alternate ? 196 : 164, 0.024, 3.78)
      for (const f of [311, 415, 622])
        tone(f, jitter(f, 0.031), 0.014, 3.28, Math.random() * 0.4, 1.26, drift)
      air(2210, 618, 0.056, 1.67, 0.33, 0.52, -pan, 4)
      break
    case 9: // Wet spore sacs swell and vent in uneven waves.
      if (alternate) {
        for (let i = 0; i < 4; i++) drop(Math.random() ** 2 * 1.3, jitter(328, 0.36))
        air(2350, 560, 0.085, 1.68, 0.92, 0.13, -pan)
      } else {
        air(222, 278, 0.14, 2.74, 0, 0.88, drift, 2, 1070)
        throat(58, 73, 39, 284, 2.43, 0.16, 0.1, -pan)
      }
      break
    case 10: // A massive winding gear beneath the ticking escapement.
      swell(123, alternate ? 72 : 158, 0.028)
      if (alternate) break
      for (const t of [0, 0.09, 0.19, 0.32, 0.49, 0.73]) {
        thump(1430, 218, 0.159, 0.122, 0.62 + t, 0.006, pan)
        tone(329, 278, 0.035, 0.172, 0.62 + t, 0.008, pan)
      }
      break
    case 11: // The colony hums as one behind the amber walls.
      for (const f of [109, 111, 221, 332, 439, 443])
        tone(f, f * (alternate ? 0.93 : 1.09), 0.016, 3.7, Math.random() * 0.23, 1.39, drift)
      air(1480, 277, 0.061, 2.84, 0, 0.62, drift)
      break
    case 12: // A call from below the water, answered from farther away.
      swell(alternate ? 104 : 208, alternate ? 158 : 89, 0.032, 3.8)
      air(342, 1250, 0.052, 2.7, 0, 0.92, drift)
      tone(275, 124, 0.022, 2.49, 0.86, 0.96, -pan, 1, 347)
      break
    case 8: // The throne's cracked funeral bell and its dissonant aftertone.
      if (!alternate) {
        for (const f of [73.4, 74.9, 148, 207.65, 323, 495]) tone(f, f * 0.994, 0.026, 4.13, 0, 0.047, pan)
        ring(293.6, 0.042, 0.12, -pan, 3.67)
      } else swell(147, 103.82, 0.033, 3.76)
      air(354, 105, 0.078, 3.13, 0.19, 0.78, drift)
      break
  }
}
