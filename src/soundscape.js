import { listen, sound } from './audio.js'
import { tile } from './dungeon.js'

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
    const rank =
      distance - Math.max(0, behind) * 1.65 - approach * 0.6 + (blocked ? 2 : 0) + (m === s.pet ? 6 : 0)
    // A spell can make the model recoil before starting its stride.
    const delay = events.reduce((d, e) => (e.type === 'hit' && e.m === m ? Math.max(d, e.delay ?? 0) : d), 0)
    moving.push({ type: 'move', m, from, delay, blocked, rank })
  }
  // Keep individual steps readable when a large pack advances together.
  return moving.sort((a, b) => a.rank - b.rank).slice(0, 4)
}

export function hearing(game, view, m) {
  const { x, z } = game.s
  return { x, z, yaw: view.yaw + view.orbit.angle, depth: game.s.depth, blocked: m && !game.sight(game.s, m) }
}

export function playMovement(game, view, before, events) {
  const listener = hearing(game, view)
  const cues = movementCues(game, before, events, listener.yaw)
  for (const [i, e] of cues.entries()) {
    e.delay += 0.013 * i
    e.volume = 1 / (1 + 0.22 * i)
    sound(e, listener)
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

// Use wall time for the room, game turns for creatures. No simulation
// random numbers, timers or saved state are involved in the ambience.
export function soundscape() {
  let floor,
    nextDetail = 0,
    nextFire = 0
  return (game, view, time, active) => {
    const listener = hearing(game, view)
    listen(listener, active)
    if (!active) return
    if (floor !== game.f) {
      floor = game.f
      nextDetail = time + 1100
      nextFire = time + 450
    }
    if (time >= nextDetail) {
      nextDetail = time + 3400 + Math.random() * 4800
      sound({ type: 'ambience', depth: listener.depth }, listener)
    }
    if (time >= nextFire) {
      nextFire = time + 750 + Math.random() * 1800
      const m = nearbyFire(game, view.lights)
      if (m) sound({ type: 'crackle', m }, listener)
    }
  }
}
