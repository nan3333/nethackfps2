import * as T from 'three'
import { Batch } from './art.js'

// Both ends of a passage use the upper floor's number.
export const ropeAt = (depth, up) => [2, 4, 7, 9, 11].includes(depth - Number(up))
const brass = 0xdda351,
  ash = 0x985129,
  black = 0x342d2a,
  steel = 0x64626a
const rungStep = 0.43
export function lantern(x, z, up) {
  return [x + 0.81, up ? 2.17 : 0.94, z + (up ? 0.42 : -0.42)]
}
export function buildShaft(b, x, z, up, rope, r) {
  const rim = up ? 5.48 : 0
  const sign = up ? 1 : -1
  const face = z + sign * 0.59
  // Eight capstones, a recessed iron band and progressively darker masonry inside.
  for (let side = 0; side < 4; side++) {
    const dx = [0, 1, 0, -1][side],
      dz = [1, 0, -1, 0][side]
    function slab(offset, y, radius, width, height, thick, c, texture = 0) {
      b.box(
        x + dx * radius + dz * offset,
        y,
        z + dz * radius - dx * offset,
        dx ? thick : width,
        height,
        dx ? width : thick,
        c,
        texture
      )
    }
    for (const s of [-1, 1]) {
      slab(s * (dx ? 0.39 : 0.6), rim, 0.99, dx ? 0.78 : 1.2, 0.37, 0.42, 0x958879, 1)
      slab(s * (dx ? 0.39 : 0.6), rim - sign * 0.19, 0.913, dx ? 0.77 : 1.19, 0.104, 0.284, 0xc2ab8d)
      slab(s * 0.41, rim - sign * 0.245, 0.95, 0.079, 0.022, 0.087, brass, 2)
    }
    slab(0, rim - sign * 0.12, 0.78, 1.57, 0.108, 0.055, black, 2)
    for (let i = 0; i < 7; i++) {
      const shade = Math.max(10, 149 - i * 23)
      for (const k of [-1, 1])
        slab(0.413 * k, rim + sign * (0.394 + i * 0.47), 0.917, 0.822, 0.466, 0.225, shade * 0x010101, 0)
    }
    for (const y of [0.68, 2.14]) slab(0, rim + sign * y, 0.808, 1.64, 0.1, 0.04, steel, 2)
  }
  b.box(x, rim + sign * 3.44, z, 1.83, 0.08, 1.83, 0x080708, 5)
  const lo = up ? 0.045 : -3.29,
    hi = up ? 8.8 : 1.18
  for (const s of [-1, 1]) {
    const a = x + s * 0.408
    if (rope) {
      b.rod([a, lo, face], [a, hi, face], 0.05, 0.05, 0x97572f, 3)
      // Raised plies around the main cord.
      for (let y = lo; y < hi; y += 0.116) {
        for (const v of [-1, 1]) {
          b.rod([a + v * 0.053, y, face], [a, y + 0.058, face + v * 0.053], 0.019, 0.019, 0xeeb76c, 4, 5)
          b.rod(
            [a, y + 0.058, face + v * 0.053],
            [a - v * 0.053, y + 0.116, face],
            0.019,
            0.019,
            0xeeb76c,
            4,
            5
          )
        }
      }
    } else {
      b.box(a, (hi + lo) / 2, face, 0.132, hi - lo, 0.132, ash, 3)
      b.box(a + s * 0.059, (hi + lo) / 2, face - sign * 0.056, 0.014, hi - lo, 0.02, 0xe0a661, 3)
    }
    // Reinforced ends hook into the lip of the opening.
    for (const y of up ? [0.14, 1.73, 3.45, 5.21, 6.9] : [-2.1, -0.28, 0.22, 1.08]) {
      b.box(a, y, face, 0.17, 0.148, 0.165, steel, 2)
      b.ball(a, y, face - sign * 0.09, 0.068, 0.07, 0.042, brass, 2)
    }
    const anchor = up ? 5.18 : 0.21
    b.box(a, anchor, face + sign * 0.198, 0.12, 0.123, 0.44, black, 2)
    if (!up) {
      b.box(a, 0.51, z - 0.957, 0.19, 0.83, 0.226, ash, 3)
      b.rod([a, hi, face], [a, 0.876, z - 0.955], 0.086, 0.086, rope ? 0xb57d42 : steel)
      b.ball(a, hi, face, 0.208, 0.21, 0.21, brass, 2)
    }
  }
  for (let i = -8; i < 21; i++) {
    const y = 0.235 + i * rungStep
    if (y < lo || y > hi || (!up && y > 0.34)) continue
    b.box(
      x,
      y,
      face,
      0.974,
      0.094,
      0.132,
      i % 2 ? 0xc48b4d : 0xb7793c,
      3,
      0,
      0,
      rope ? (r() - 0.5) * 0.044 : 0
    )
    b.box(x, y + 0.046, face, 0.711, 0.009, 0.103, 0xe6b66e, 4)
    for (const s of [-1, 1]) {
      const a = x + s * 0.41
      if (rope) {
        for (let j = -1; j <= 1; j++)
          b.rod([a + j * 0.041, y, face - 0.078], [a + j * 0.041, y, face + 0.078], 0.073, 0.073, 0xaa7137, 4)
      } else b.ball(a, y, face - sign * 0.071, 0.042, 0.041, 0.021, brass, 2)
    }
  }
  // A small caged light marks the crossing, including from across a dark room.
  const [ax, ay, lz] = lantern(x, z, up),
    az = lz + sign * 0.19
  b.box(ax, ay * 0.5, az, 0.1, ay, 0.1, ash, 3)
  b.box(ax, ay + 0.24, az, 0.116, 0.095, 0.49, black, 2)
  b.rod([ax, ay - 0.18, lz], [ax, ay + 0.166, lz], 0.093, 0.102, [1.95, 0.81, 0.19], 5, 6)
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    b.box(ax + 0.107 * Math.sin(a), ay, lz + 0.107 * Math.cos(a), 0.017, 0.39, 0.019, black, 2)
  }
  for (const dy of [-0.175, 0.167])
    b.rod([ax, ay + dy - 0.034, lz], [ax, ay + dy + 0.03, lz], 0.163, 0.128, brass, 2, 6)
}

// Gloved climbing hands are placed in world space so the grip stays on a rung.
export function grip(mat) {
  const b = new Batch()
  b.rod([0.035, -0.05, 0.07], [0.32, -0.46, 0.58], 0.097, 0.143, 0x4c2519, 3)
  for (let i = 0; i < 4; i++) {
    const x = 0.04 + i * 0.038,
      y = -0.06 - i * 0.055,
      z = 0.087 + i * 0.07
    b.rod(
      [x, y, z],
      [x + 0.037, y - 0.054, z + 0.068],
      0.112 + i * 0.008,
      0.122 + i * 0.008,
      i === 0 ? brass : steel
    )
    b.rod([x, y, z], [x + 0.007, y - 0.011, z + 0.014], 0.121 + i * 0.008, 0.122 + i * 0.008, black)
  }
  b.ball(0, 0, 0.09, 0.219, 0.206, 0.174, 0x6e4027, 3, 0, 0, 0, 1)
  for (let i = 0; i < 4; i++) {
    const x = i * 0.048 - 0.073
    b.rod([x, 0.011, 0.104], [x, 0.101, 0.023], 0.029, 0.026, 0x764328, 3)
    b.rod([x, 0.101, 0.023], [x, 0.063, -0.058], 0.027, 0.024, 0x51301e, 3)
    b.rod([x, 0.063, -0.058], [x, -0.026, -0.078], 0.024, 0.021, 0x382021, 3)
    b.ball(x, 0.069, 0.092, 0.056, 0.072, 0.063, 0x959bab, 2)
  }
  b.rod([-0.081, -0.066, 0.118], [-0.133, 0.002, 0.054], 0.046, 0.034, 0x7f4928, 3)
  return b.mesh(mat)
}

const smooth = (a, b, t) => T.MathUtils.smoothstep(t, a, b)
const mix = T.MathUtils.lerp
export const climbDuration = 2.45
export function climbPose(view, trip, p) {
  const { ascending: up, origin, exit, from, yaw, pitch } = trip
  const arriving = p >= 0.5,
    endYaw = up ? Math.PI : 0
  const hole = arriving ? exit : origin
  const approach = smooth(0, 0.19, p),
    leave = smooth(0.8, 1, p)
  const active = approach * (1 - leave)
  const cam = view.camera
  const distance = up ? 1 : -1
  const u = arriving ? (p - 0.5) / 0.32 : (p - 0.16) / 0.34
  const linear = T.MathUtils.clamp(u, 0, 1)
  const climb = linear - Math.sin(linear * 8 * Math.PI) * 0.011
  const height = arriving ? mix(up ? -1.68 : 7.26, 1.58, climb) : mix(1.58, up ? 7.26 : -1.68, climb)
  const z = hole.z + (arriving ? -0.1 : 0.1) * distance
  const yawDelta = Math.atan2(Math.sin(endYaw - yaw), Math.cos(endYaw - yaw))
  cam.position.set(
    mix(from.x, hole.x, approach) + 0.039 * Math.sin(climb * 4 * Math.PI) * active,
    height,
    mix(mix(from.z, z, approach), trip.finish.z, leave)
  )
  const gaze = arriving ? (up ? 0.53 : -0.82) : up ? 0.93 : -1.11
  cam.rotation.set(
    mix(mix(pitch, gaze, approach), -0.025, leave),
    -yaw - yawDelta * approach,
    0.026 * Math.sin(climb * 4 * Math.PI) * active
  )
  // Alternate grips, with the free hand peeling off before reaching for the next rung.
  for (let i = 0; i < 2; i++) {
    const h = view.hands[i],
      s = i === 0 ? -1 : 1
    h.visible = !arriving && p > 0.09 && p < 0.49
    if (!h.visible) continue
    const count = (height - 0.235) / rungStep + (up ? 1.18 : -1.19)
    const base = Math.floor((count - i) / 2) * 2 + i
    const reach = smooth(0.39, 0.97, (count - base) / 2)
    const lift = Math.sin(reach * Math.PI)
    const y = 0.235 + (base + reach * 2) * rungStep
    h.position.set(
      hole.x - s * distance * (0.253 + 0.078 * lift),
      y - (1 - approach) * 0.84,
      hole.z + distance * (0.59 - lift * 0.15)
    )
    h.rotation.set(0.13 * lift, endYaw, 0, 'YXZ')
    h.scale.x = s
  }
  view.arm.visible = p < 0.115 || p > 0.895
  view.arm.position.y -= 0.72 * (smooth(0, 0.115, p) - smooth(0.895, 1, p))
  const black = smooth(0.405, 0.487, p) - smooth(0.514, 0.601, p)
  view.renderer.domElement.style.opacity = String(1 - black)
}
