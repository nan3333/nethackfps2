import { listen, sound } from './audio.js'
import { tile } from './dungeon.js'
import { key } from './game.js'
import { earlyModel } from './earlyCreatures.js'

// Trace only short sound paths. An open bend carries much more of a footfall
// than a closed door or a neighboring room separated by solid stone.
function openPassages(game) {
  const { x, z } = game.s
  const steps = new Map([[key(x, z), 0]])
  const queue = [[x, z, 0]]
  for (const [a, b, n] of queue) {
    if (n >= 10) break
    for (const [u, v] of [
      [a - 1, b],
      [a + 1, b],
      [a, b - 1],
      [a, b + 1],
    ]) {
      const id = key(u, v)
      if (steps.has(id) || !game.walk(u, v)) continue
      steps.set(id, n + 1)
      queue.push([u, v, n + 1])
    }
  }
  return steps
}

export function idleCue(game, previous) {
  const s = game.s
  let paths, best
  for (const m of game.f.mobs) {
    const range = Math.hypot(m.x - s.x, m.z - s.z)
    if (m.frozen || m.hp <= 0 || m.aim || range > 7 || !game.canFight(m)) continue
    const blocked = !game.sight(s, m)
    if (blocked) paths ??= openPassages(game)
    const around = blocked && paths.get(key(m.x, m.z))
    const corner = !!around
    const distance = corner ? around : range
    const rank = distance + (blocked ? (corner ? -3 : 3) : 0) + (m === previous ? 4 : 0)
    if (!best || rank < best.rank) best = { type: 'idle', m, blocked, corner, rank }
  }
  return best
}

// Remember positions by identity. Spawning, changing floors and letting the
// hound out of the pack should never sound like approaching footsteps.
export function positions(game) {
  const before = new Map()
  for (const m of game.f.mobs) before.set(m, { x: m.x, z: m.z })
  const pet = game.s.pet
  if (pet) before.set(pet, { x: pet.x, z: pet.z })
  return before
}

export function movementCues(game, before, events, yaw) {
  const s = game.s
  const moving = []
  let paths
  for (const m of [...game.f.mobs, s.pet]) {
    const from = before.get(m)
    if (!from || m.hp <= 0 || m.frozen) continue
    if (m.x === from.x && m.z === from.z) continue
    const dx = m.x - s.x,
      dz = m.z - s.z
    const distance = Math.hypot(dx, dz)
    if (!distance || distance > 7.5) continue
    const behind = (dz * Math.cos(yaw) - dx * Math.sin(yaw)) / distance
    const approach = Math.hypot(from.x - s.x, from.z - s.z) - distance
    const blocked = !game.sight(s, m)
    if (blocked) paths ??= openPassages(game)
    const corner = blocked && paths.has(key(m.x, m.z))
    const rank =
      distance -
      Math.max(0, behind) * 1.65 -
      approach * 0.6 +
      (blocked && !corner ? 2 : 0) +
      (m === s.pet ? 6 : 0)
    // A spell can make the model recoil before starting its stride.
    const delay = events.reduce((d, e) => (e.type === 'hit' && e.m === m ? Math.max(d, e.delay ?? 0) : d), 0)
    moving.push({ type: 'move', m, from, delay, blocked, corner, rank })
  }
  // Keep individual steps readable when a large pack advances together.
  return moving.sort((a, b) => a.rank - b.rank).slice(0, 4)
}

export function hearing(game, view, m, blocked = m && !game.sight(game.s, m)) {
  const { x, z } = game.s
  return {
    x,
    z,
    yaw: view.yaw + view.orbit.angle,
    depth: game.biome,
    blocked,
    early: !!(m && earlyModel(game, m.kind)),
  }
}

export function playMovement(game, view, before, events) {
  const listener = hearing(game, view)
  const cues = movementCues(game, before, events, listener.yaw)
  for (const [i, e] of cues.entries()) {
    e.delay += 0.013 * i
    e.volume = 1 / (1 + 0.22 * i)
    sound(e, hearing(game, view, e.m, e.blocked))
  }
}

function nearbyFire(game, lights) {
  const { x, z } = game.s
  let nearest,
    range = 2.8
  for (const [a, , b] of lights) {
    const d = Math.hypot(a / tile - x, b / tile - z)
    if (d >= range) continue
    const source = { x: a / tile, z: b / tile }
    if (!game.sight(game.s, { x: Math.round(source.x), z: Math.round(source.z) })) continue
    nearest = source
    range = d
  }
  return nearest
}

// Warn once per encounter. Changing targets in a crowd or pausing the game
// shouldn't start another growl. A short gap prevents overlapping warnings.
export function houndWarning() {
  let floor,
    pet,
    turn,
    warned = false,
    next = 0
  return (game, time) => {
    if (floor !== game.f || pet !== game.s.pet) {
      floor = game.f
      pet = game.s.pet
      turn = undefined
      warned = false
      next = 0
    }
    if (!pet || turn === game.s.turn) return
    const nearby = game.houndTargets(pet).watch
    if (nearby && !warned && time < next) return
    turn = game.s.turn
    if (!nearby) warned = false
    else if (!warned) {
      warned = true
      next = time + 3500
      return { type: 'growl', m: pet }
    }
  }
}

// Use wall time for the room, game turns for creatures. No simulation
// random numbers, timers or saved state are involved in the ambience.
export function soundscape() {
  const warning = houndWarning()
  let floor,
    alternate = false,
    nextDetail = 0,
    nextFire = 0
  return (game, view, time, active) => {
    const listener = hearing(game, view)
    listen(listener, active)
    if (!active) return
    const cue = warning(game, time)
    if (cue) sound(cue, hearing(game, view, cue.m))
    if (floor !== game.f) {
      floor = game.f
      alternate = false
      nextDetail = time + 1100
      nextFire = time + 450
    }
    if (time >= nextDetail) {
      nextDetail = time + 4400 + Math.random() * 4800
      sound({ type: 'ambience', depth: listener.depth, alternate }, listener)
      alternate = !alternate
    }
    if (time >= nextFire) {
      nextFire = time + 750 + Math.random() * 1800
      const m = nearbyFire(game, view.lights)
      if (m) sound({ type: 'crackle', m }, listener)
    }
  }
}
