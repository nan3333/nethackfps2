// Each score has a four-bar bass line and a short phrase. Pitches are
// semitones above the tonic, times are measured in beats.
const scores = [
  // Menu, Undercroft, Salt Catacombs, Forge, Chapel, Abbey, Pits, Court, Throne, Gardens, Vault, Hive, Sea, victory
  [41, 55, 'bell', [0, 0, 1, -2], [12, 13, 7, 6, 13, 12, 8, 7]],
  [40, 51, 'lute', [0, -2, 1, 0], [12, 7, 8, 6, 13, 7, 6, 12]],
  [41, 47, 'reed', [0, -7, -2, 1], [12, 13, 7, 8, 5, 7, 13, 12]],
  [38, 82, 'iron', [0, 0, 3, -2], [12, 7, 10, 12, 15, 19, 17, 10]],
  [43, 49, 'glass', [0, -5, 1, -2], [19, 13, 12, 15, 13, 7, 6, 12]],
  [43, 49, 'tide', [0, -5, 3, -2], [12, 15, 19, 17, 22, 19, 14, 10]],
  [36, 76, 'drum', [0, 1, 0, -5], [7, 12, 13, 7, 10, 6, 5, 7]],
  [42, 54, 'harp', [0, 1, -5, -2], [15, 13, 19, 18, 13, 7, 12, 11]],
  [38, 50, 'bell', [0, -5, 1, -2], [12, 19, 13, 12, 10, 7, 6, 12]],
  [46, 54, 'reed', [0, 5, -2, 3], [15, 19, 22, 17, 13, 12, 10, 7]],
  [47, 90, 'iron', [0, 7, 3, -2], [12, 19, 22, 26, 18, 15, 14, 11]],
  [40, 72, 'drum', [0, 0, 1, 5], [7, 13, 10, 7, 12, 10, 6, 5]],
  [42, 43, 'tide', [0, 3, -5, 2], [19, 14, 22, 10, 12, 7, 14, 17]],
  [50, 88, 'dawn', [0, 5, 7, 0], [12, 16, 19, 24, 21, 19, 14, 16]],
]
const hz = (n) => 440 * 2 ** ((n - 69) / 12)

// The attack and release belong to each partial. Soft overlapping sine
// pairs supply the strings, shorter inharmonic partials give bells their edge.
function note(ctx, output, time, pitch, span, volume, pan, voice) {
  const stereo = ctx.createStereoPanner()
  stereo.pan.value = pan
  stereo.connect(output)
  const strike = voice === 'bell' || voice === 'glass' || voice === 'iron' || voice === 'dawn'
  const pad = voice === 'strings' || voice === 'reed' || voice === 'tide'
  const parts = pad
    ? [
        [1, 1],
        [1.004, 0.54],
        [voice === 'reed' ? 3 : 2, 0.18],
      ]
    : strike
      ? [
          [1, 1],
          [2.005, 0.39],
          [voice === 'iron' ? 3.71 : 2.987, 0.18],
          [4.19, 0.061],
        ]
      : [
          [1, 1],
          [2, 0.36],
          [3, 0.13],
        ]
  for (const [r, level] of parts) {
    const o = ctx.createOscillator(),
      g = ctx.createGain()
    const length = span / (1 + (r - 1) * (pad ? 0.08 : 0.38))
    const attack = pad ? length * 0.29 : 0.009
    o.frequency.value = hz(pitch) * r
    if (voice === 'drum') {
      o.frequency.setValueAtTime(hz(pitch) * r * 1.85, time)
      o.frequency.exponentialRampToValueAtTime(hz(pitch) * r, time + 0.085)
    }
    g.gain.setValueAtTime(0, time)
    g.gain.linearRampToValueAtTime(volume * level, time + attack)
    if (pad) g.gain.linearRampToValueAtTime(volume * level * 0.72, time + length * 0.62)
    else g.gain.exponentialRampToValueAtTime(volume * level * 0.18, time + length * 0.37)
    g.gain.linearRampToValueAtTime(0, time + length)
    o.connect(g)
    g.connect(stereo)
    o.start(time)
    o.stop(time + length + 0.01)
  }
}

// Double the melody from the far side of the room. A softer instrument
// follows the same notes a fraction of a beat later, leaving the drums alone.
function melody(ctx, output, time, pitch, span, volume, pan, voice, beat, urgent) {
  note(ctx, output, time, pitch, span, volume * 0.96, pan, voice)
  const soft = ['tide', 'reed', 'strings'].includes(voice)
  const delay = beat * (urgent ? 0.25 : 0.375)
  const color = soft ? 'lute' : 'strings'
  const detune = pan < 0 ? 0.045 : -0.045
  const echo = pitch + detune + (voice === 'drum' ? 12 : 0)
  note(
    ctx,
    output,
    time + delay,
    echo,
    beat * (soft ? 1.9 : 2.65),
    volume * (urgent ? 0.29 : 0.43),
    -pan * 2,
    color
  )
}

export function scoreTempo(track, mood, run) {
  if (mood === 'rage') return 128
  if (mood === 'king') return 100
  if (mood !== 'escape') return scores[track][1]
  // The throne is track 8 even on longer routes. Follow actual floors climbed.
  const progress = (run.crownDepth - run.depth) / (run.crownDepth - 1)
  return 128 + Math.round(44 * progress)
}

function bar(ctx, output, depth, index, time, mood, bpm) {
  const [root, , voice, bass, phrase] = scores[depth]
  const chase = mood === 'escape'
  const duel = mood === 'king' || mood === 'rage'
  const beat = 60 / bpm
  const i = index % 4,
    variation = Math.floor(index / 4) % 4
  const base = root + bass[i],
    bright = voice === 'dawn'
  const sound = (when, key, beats, vol, pan, instrument = voice) =>
    note(ctx, output, time + when * beat, key, beats * beat, vol, pan, instrument)
  sound(0, base, 5.6, 0.033, -0.18, 'strings')
  // Keep a low pedal tone under the shifting harmony. Let a minor second
  // or tritone hang in the last bars, then clear it for the town bells.
  if (!bright) sound(0, root - 5, 6.25, 0.016, 0.08, 'strings')
  const interval = bright || i === 0 ? 7 : i === 2 ? 13 : 6
  sound(0.35, base + interval, 4.85, bright ? 0.019 : 0.014, 0.32, 'strings')
  const a = root + phrase[i * 2],
    b = root + phrase[i * 2 + 1]
  const lead = bright ? 0.065 : 0.033
  melody(ctx, output, time, a, beat * (voice === 'drum' ? 0.6 : 3.4), lead, -0.33, voice, beat, chase || duel)
  if (variation !== 2 || i % 2)
    melody(
      ctx,
      output,
      time + beat * (voice === 'tide' ? 1.5 : 2),
      b,
      beat * 2.8,
      lead * 0.72,
      0.37,
      voice,
      beat,
      chase || duel
    )
  if (variation === 1 || bright)
    sound(3, b + (bright ? 12 : -12), 1.8, lead * 0.36, 0.06, bright ? 'glass' : 'reed')
  if (voice === 'harp' || voice === 'tide' || bright) {
    for (let j = 0; j < 4; j++)
      sound(
        0.5 + j,
        base + (bright ? [12, 19, 24, 19] : [7, 12, 13, 6])[j],
        1.45,
        0.016,
        0.21 - j * 0.13,
        'lute'
      )
  }
  if (voice === 'iron' || voice === 'drum' || voice === 'bell') {
    for (const t of voice === 'bell' ? [0] : [0, 1.5, 3]) sound(t, base, 0.86, t ? 0.025 : 0.044, 0, 'drum')
  }
  if (voice === 'glass' || voice === 'reed') sound(1, base + 19, 4, 0.013, 0.51, 'strings')
  if (chase || duel) {
    // Keep the floor melody and set the escape rhythm against its bass.
    const line = duel ? [0, 7, 1, 7, 0, 12, 1, 7] : [0, 7, 12, 7, 3, 7, 12, 14]
    for (const [j, pitch] of line.entries()) {
      sound(j / 2, base + pitch, 0.62, j % 2 ? 0.017 : 0.027, j % 2 ? 0.32 : -0.32, duel ? 'iron' : 'lute')
    }
    for (const t of duel ? [0, 0.75, 2, 2.75, 3.5] : [0, 1.5, 2, 3.5])
      sound(t, root - 7, 0.86, 0.046, 0, 'drum')
    if (chase && bpm >= 158) {
      // A short pickup leads into each downbeat on the final stretch.
      sound(3.75, root, 0.34, 0.028, 0.12, 'drum')
    }
    if (duel || i === 3) sound(0, root + 12, 3.8, 0.034, 0.24, 'bell')
    if (mood === 'rage') for (const t of [1, 1.25, 3, 3.25]) sound(t, root, 0.38, 0.025, 0.15, 'drum')
  }
  return 4 * beat
}

export function createScore(ctx, bus) {
  let current,
    next = 0,
    index = 0
  function line() {
    const g = ctx.createGain()
    g.connect(bus.dry)
    g.connect(bus.wet)
    return g
  }
  return {
    play(depth, quiet = false, mood, run, clip) {
      const now = ctx.currentTime
      const bpm = depth == null ? null : scoreTempo(depth, mood, run)
      // Carry the chase across floors without restarting its intro.
      if (clip && mood === 'escape' && current?.clip === clip && current.bpm !== bpm) {
        current.source.playbackRate.setTargetAtTime(bpm / 148, now, 0.45)
        current.depth = depth
        current.bpm = bpm
      }
      if (
        current?.depth !== depth ||
        current?.mood !== mood ||
        current?.bpm !== bpm ||
        current?.clip !== clip
      ) {
        if (current) {
          current.output.gain.cancelScheduledValues(now)
          current.output.gain.setTargetAtTime(0, now, mood ? 0.12 : 0.24)
          current.source?.stop(now + 2)
        }
        current = null
        if (depth == null) return
        const output = clip ? ctx.createGain() : line()
        // Recorded music already has a room sound. Keep it out of dungeon reverb.
        if (clip) output.connect(bus.dry)
        output.gain.value = depth === scores.length - 1 ? 0.8 : 0
        current = { depth, output, mood, bpm, clip }
        next = now + 0.04
        index = 0
        if (clip) {
          const source = ctx.createBufferSource()
          source.buffer = clip
          source.loop = true
          const level = ctx.createGain()
          if (mood === 'escape') source.playbackRate.value = bpm / 148
          level.gain.value = depth === 0 || depth === 13 ? 0.43 : mood ? 0.31 : 0.235
          source.connect(level).connect(output)
          source.start(next)
          current.source = source
        }
      }
      if (!current) return
      if (current.quiet !== quiet) {
        current.quiet = quiet
        current.output.gain.cancelScheduledValues(now)
        current.output.gain.setTargetAtTime(quiet ? 0.42 : 1, now, mood === 'escape' ? 0.14 : 0.31)
      }
      if (current.source) return
      // Restart a late bar after a suspended tab instead of queuing missed notes.
      if (next < now) next = now + 0.02
      if (next < now + 0.38) next += bar(ctx, current.output, depth, index++, next, mood, bpm)
    },
    preview(depth) {
      if (current?.source) {
        // Audition the active track in place so its rhythm never doubles.
        const gain = current.output.gain,
          now = ctx.currentTime
        gain.cancelScheduledValues(now)
        gain.setTargetAtTime(1.35, now, 0.04)
        gain.setTargetAtTime(current.quiet ? 0.42 : 1, now + 1.65, 0.22)
        return
      }
      const output = line()
      const [root, , voice, , phrase] = scores[depth]
      for (const [i, key] of phrase.slice(0, 3).entries())
        melody(
          ctx,
          output,
          ctx.currentTime + i * 0.21,
          root + key,
          1.05,
          0.055,
          i % 2 ? 0.3 : -0.3,
          voice,
          0.5,
          false
        )
    },
  }
}
