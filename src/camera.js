import { tile } from './dungeon.js'
// A right tap still uses the bound slot. A hold or drag only moves the camera.
// Offsets never enter the player heading used for movement, targeting or saves.
const holdMs = 190
export class Orbit {
  constructor() {
    this.reset()
  }
  reset() {
    this.press = this.returning = null
    this.angle = this.tilt = this.blend = 0
  }
  start(time) {
    this.returning = null
    this.press = { time, dx: 0, dy: 0, moved: false }
  }
  move(dx, dy, scale) {
    const p = this.press
    if (!p) return
    p.dx += dx
    p.dy += dy
    if (!p.moved && Math.hypot(p.dx, p.dy) < 4) return
    p.moved = true
    this.angle += p.dx * scale * 1.55
    this.tilt = Math.max(-1.14, Math.min(0.56, this.tilt - p.dy * scale))
    p.dx = p.dy = 0
  }
  release(time) {
    const p = this.press
    if (!p) return false
    this.press = null
    // Return by the shorter arc even after several complete rotations.
    this.angle = Math.atan2(Math.sin(this.angle), Math.cos(this.angle))
    this.returning = { time, angle: this.angle, tilt: this.tilt, blend: this.blend }
    return !p.moved && time - p.time < holdMs
  }
  update(time, delta) {
    const p = this.press
    if (p && (p.moved || time - p.time >= holdMs)) {
      this.blend = Math.min(1, this.blend + delta * 7)
    } else if (this.returning) {
      const r = this.returning
      const t = Math.max(0, (time - r.time) / 380)
      if (t >= 1) return this.reset()
      const weight = 1 - t * t * (3 - 2 * t)
      this.angle = r.angle * weight
      this.tilt = r.tilt * weight
      this.blend = r.blend * weight
    }
  }
}

// Sweep a padded camera along the shoulder line. Contract immediately on impact,
// then ease out after clearing a corner. The eye used for aiming stays on the player.
export function cameraClearance(game, x, z, dx, dz) {
  const ladder = game.f.objects.find((o) => o.kind === 'up')
  const steps = Math.ceil(Math.hypot(dx, dz) / 0.09)
  const margin = 0.28
  for (let i = 1; i <= steps; i++) {
    const px = x + (dx * i) / steps,
      pz = z + (dz * i) / steps
    const x0 = Math.round((px - margin) / tile),
      x1 = Math.round((px + margin) / tile)
    const z0 = Math.round((pz - margin) / tile),
      z1 = Math.round((pz + margin) / tile)
    if (
      !game.walk(x0, z0) ||
      (x0 !== x1 && !game.walk(x1, z0)) ||
      (z0 !== z1 && !game.walk(x0, z1)) ||
      (x0 !== x1 && z0 !== z1 && !game.walk(x1, z1)) ||
      (ladder && Math.abs(px - ladder.x * tile) < 1.1 && Math.abs(pz - ladder.z * tile - 0.59) < 0.42)
    )
      return (i - 1) / steps
  }
  return 1
}

export function followHero(view, game, delta) {
  const { camera: eye, chase, yaw, pitch } = view
  const { x, y, z } = eye.position
  const orbit = view.orbit
  const focus = orbit?.blend ?? 0
  const heading = yaw + (orbit?.angle ?? 0)
  const sin = Math.sin(heading),
    cos = Math.cos(heading)
  const tilt = pitch * 0.78 * (1 - focus) + (orbit?.tilt ?? 0)
  const zoom = view.zoom ?? 1
  const extra = Math.max(0, zoom - 1)
  const pull = Math.min(1, zoom)
  const range = 3.75 + extra * 0.96
  const back = range * Math.cos(tilt)
  const side = Math.min(1.13, eye.aspect * 1.08) * (1 - focus)
  const dx = side * cos - back * sin,
    dz = side * sin + back * cos
  const limit = cameraClearance(game, x, z, dx, dz)
  const last = view.boom ?? limit
  view.boom = Math.min(limit, 1 - (1 - last) * Math.exp(-delta * 6))
  const ratio = view.boom * pull
  // Widen the lens a little so zooming out still works against a wall.
  const lens = 1 - 0.074 * extra
  if (chase.zoom !== lens) {
    chase.zoom = lens
    chase.updateProjectionMatrix()
  }
  const lift = 1.51 + extra * 0.43 - 0.76 * focus - 2.43 * Math.sin(tilt)
  chase.position.set(x + dx * ratio, Math.min(4.55, y + lift * ratio + 1.04 * (pull - ratio)), z + dz * ratio)
  // Converge at melee range and keep the reticle near small targets.
  const distance = 3.6 * Math.cos(tilt) * (1 - focus)
  const height = y - 0.69 + 0.26 * focus + 3.6 * (Math.sin(tilt) - view.lowAim) * (1 - focus)
  chase.lookAt(x + distance * sin, height, z - distance * cos)
  return (ratio * range) / 3.75
}
