import { Batch } from './art.js'
import { treasures } from './loot.js'
import { fabrics } from './treasureModels.js'

const ink = 0x211c29,
  leather = 0x472a24,
  brass = 0xd6984c,
  bone = 0xffe5b3
const sides = [-1, 1]

export function armorStyle(kind, cloth, trim) {
  const [base, edge] = fabrics[kind] ?? [cloth, trim]
  const accent = treasures[kind] ? treasures[kind][6] : brass
  const heavy = ['plate', 'boiler', 'basalt'].includes(kind)
  const robe = ['salt', 'veil', 'ermine'].includes(kind)
  const soft = robe || ['hide', 'scout', 'tunic'].includes(kind)
  return { kind, base, edge, accent, heavy, robe, soft, tex: soft ? 4 : 2 }
}

// Build the guards along the actual elbow-to-wrist axis. The same profiles
// fit the bent casting arm, the weapon arm and the larger first-person glove.
export function bracer(b, style, elbow, wrist) {
  const { kind, base, edge, accent, heavy, soft, tex } = style
  const at = (t) => elbow.map((n, i) => n + (wrist[i] - n) * t)
  const band = (start, end, r, t, color, texture = 2) => b.rod(at(start), at(end), r, t, color, texture, 9)
  const width = heavy ? 0.148 : soft ? 0.109 : 0.129
  band(0, 1, width, 0.078, soft ? leather : ink, tex)
  if (kind === 'tunic') return
  const count = kind === 'salt' ? 6 : kind === 'hide' ? 2 : heavy ? 3 : 4
  for (let i = 0; i < count; i++) {
    const t = i / count,
      start = 0.09 + 0.73 * t
    const r = width + 0.013 - (width - 0.085) * t
    const color = (kind === 'mail' || kind === 'reef') && i % 2 ? edge : base
    band(start, start + 0.74 / count, r, r - 0.012, color, tex)
    if (kind === 'boiler' || kind === 'basalt' || kind === 'eclipse')
      band(start, start + 0.036, r + 0.002, r, accent)
  }
  band(0.055, 0.145, width + 0.018, width + 0.015, edge, tex)
  band(0.79, 0.9, 0.106, 0.098, edge, tex)
  if (kind === 'ermine' || kind === 'veil') band(0.68, 0.8, 0.111, 0.127, edge, tex)
  if (kind === 'plate' || kind === 'scout' || kind === 'hide')
    band(0.48, 0.56, width + 0.005, width, kind === 'plate' ? brass : leather, tex)
}

function pauldron(b, style, s) {
  const { kind, base, edge, accent, heavy, tex } = style
  if (kind === 'tunic') return
  // Outward distances are mirrored. Keep the neck clear when the arm swings.
  const p = (x, y, z = 0) => [s * x, y, z]
  const layer = (x, y, r, h, c, n = 8) => b.rod(p(x, y), p(x + 0.031, y - h), r * 0.8, r, c, tex, n)
  if (kind === 'hide' || kind === 'scout') {
    const guard = s === 1
    layer(0.344, 1.426, guard ? 0.185 : 0.148, 0.134, base)
    if (guard) layer(0.395, 1.349, 0.181, 0.093, edge)
    for (const f of sides) {
      if (kind === 'scout') {
        for (let i = 0; i < 3; i++)
          b.rod(
            p(0.311 + i * 0.062, 1.402, 0.107 * f),
            p(0.361 + i * 0.086, 1.145 + 0.034 * i, 0.162 * f),
            0.069,
            0.002,
            i === 1 ? accent : base,
            4,
            5
          )
      } else {
        for (let i = 0; i < 4; i++) {
          const x = 0.307 + 0.042 * i
          b.rod(
            p(x, 1.366 - i * 0.013, f * (guard ? 0.157 : 0.121)),
            p(x + 0.021, 1.34 - i * 0.013, f * (guard ? 0.166 : 0.133)),
            0.009,
            0.009,
            bone,
            4,
            4
          )
        }
      }
    }
  } else if (kind === 'mail' || kind === 'reef') {
    layer(0.345, 1.446, 0.196, 0.168, base)
    // Overlapping iron scales or a high fan of fluted shell.
    const pearl = kind === 'reef'
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.54,
        x = Math.cos(a),
        z = Math.sin(a)
      if (pearl) {
        const tip = p(0.394 + 0.248 * x, 1.549 - 0.018 * i * i, z * 0.245)
        b.rod(p(0.392 + 0.111 * x, 1.251, z * 0.148), tip, 0.079, 0.021, i % 2 ? base : edge, 2, 5)
        b.ball(...tip, 0.051, 0.06, 0.051, bone, 2)
      } else {
        for (let j = 0; j < 2; j++)
          b.ball(
            ...p(0.365 + 0.043 * j + 0.175 * x, 1.348 - 0.088 * j, 0.177 * z),
            0.109,
            0.196,
            0.153,
            (i + j) % 2 ? base : 0x8d9bae,
            2,
            0,
            -s * a,
            -s * 0.28
          )
      }
    }
    layer(0.341, 1.463, 0.186, 0.071, edge)
  } else if (heavy) {
    layer(0.407, 1.327, 0.206, 0.143, base, 6)
    layer(0.38, 1.445, 0.247, 0.136, base, 8)
    layer(0.402, 1.338, 0.251, 0.036, edge)
    layer(0.367, 1.491, 0.201, 0.061, kind === 'plate' ? edge : base)
    if (kind === 'plate') {
      layer(0.365, 1.508, 0.184, 0.048, base)
      for (const f of sides) {
        b.box(...p(0.427, 1.342, f * 0.239), 0.116, 0.116, 0.035, edge, 2, 0, 0, 0.785)
        b.box(...p(0.427, 1.342, f * 0.261), 0.066, 0.066, 0.019, ink, 2, 0, 0, 0.785)
      }
    } else if (kind === 'boiler') {
      b.rod(p(0.421, 1.418, -0.061), p(0.469, 1.68, -0.118), 0.092, 0.079, edge)
      b.rod(p(0.462, 1.632, -0.11), p(0.473, 1.69, -0.12), 0.098, 0.099, ink)
      b.rod(p(0.473, 1.684, -0.12), p(0.474, 1.696, -0.121), 0.063, 0.063, accent)
      for (const f of sides)
        for (let i = -1; i <= 1; i++)
          b.box(...p(0.401 + 0.054 * i, 1.387, f * (0.23 - 0.017 * Math.abs(i))), 0.024, 0.076, 0.019, accent)
    } else {
      for (let i = 0; i < 3; i++) {
        const x = 0.374 + i * 0.082
        b.rod(
          p(x, 1.37),
          p(x + 0.093 + i * 0.027, 1.718 - i * 0.084, -0.04),
          0.124,
          0.001,
          i === 1 ? base : ink,
          2,
          4
        )
        for (const f of sides)
          b.rod(p(x, 1.303, 0.237 * f), p(x + 0.038, 1.47 - i * 0.029, 0.176 * f), 0.019, 0.001, accent, 2, 4)
      }
    }
  } else if (kind === 'eclipse') {
    layer(0.372, 1.423, 0.208, 0.178, base)
    // A crescent with an open centre, visible from both sides of the player.
    for (const f of sides) {
      const arc = (a) => p(0.47 + 0.145 * Math.cos(a), 1.48 + 0.165 * Math.sin(a), f * 0.139)
      for (let i = 0; i < 6; i++) {
        const a = -3.3 + 0.66 * i
        b.rod(arc(a), arc(a + 0.66), i ? 0.046 : 0.002, i === 5 ? 0.001 : 0.046, edge, 2, 5)
      }
      b.box(...p(0.473, 1.481, f * 0.139), 0.074, 0.074, 0.052, accent, 2, 0, 0, 0.785)
    }
  } else {
    layer(0.356, 1.44, 0.192, 0.154, base)
    if (kind === 'salt') {
      for (let i = 0; i < 4; i++)
        layer(0.348 + 0.027 * i, 1.467 - 0.062 * i, 0.186 - 0.006 * i, 0.082, i === 2 ? edge : bone)
    } else {
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.57,
          x = 0.37 + 0.155 * Math.cos(a),
          z = 0.186 * Math.sin(a)
        if (kind === 'ermine') {
          b.ball(...p(x, 1.389, z), 0.197, 0.23, 0.192, edge)
          if (i % 2) b.rod(p(x, 1.393, z * 1.4), p(x + 0.059, 1.243, z * 1.28), 0.031, 0.002, ink, 4)
        } else {
          b.rod(
            p(x, 1.442, z),
            p(x + 0.099, i % 2 ? 1.21 : 1.113, z * 1.23),
            0.085,
            0.001,
            i % 2 ? 0x589ac9 : edge,
            2,
            4
          )
        }
      }
    }
  }
}

// All pieces are authored in the standing pose, then fitted to the existing
// joint pivots. Nothing about the skeleton or the weapon grip changes.
export function limbParts(style, { s, leg, arm }) {
  const { kind, base, edge, accent, tex, heavy, soft } = style
  const [hip, knee, ankle] = leg,
    [shoulder, elbow, end] = arm
  const [x, , z] = knee
  const thigh = new Batch(),
    shin = new Batch(),
    boot = new Batch()
  const upper = new Batch(),
    sleeve = new Batch(),
    fist = new Batch()
  upper.rod(shoulder, elbow, 0.131, 0.097, base, tex)
  upper.ball(...elbow, 0.23, 0.23, 0.23, ink)
  pauldron(upper, style, s)
  bracer(sleeve, style, elbow, end)
  fist.ball(...end, 0.214, 0.191, 0.179, leather, 3)
  for (let i = -1; i <= 1; i++)
    fist.box(end[0] + i * 0.048, end[1], end[2] + 0.069, 0.043, 0.116, 0.058, i === 0 ? edge : base, tex)
  thigh.rod(knee, hip, 0.123, 0.147, 0x39252a, 4)
  thigh.ball(...knee, 0.254, 0.228, 0.248, ink, 4)
  const band = (y, h, r, t, c, k = tex) => shin.rod([x, y, z], [x, y + h, z], r, t, c, k, 8)
  band(ankle[1] - 0.012, 0.365, 0.113, 0.137, leather, 3)
  boot.box(x, 0.093, 0.062 + z, 0.235, 0.164, 0.375, 0x3c2725, 3, 0, 0.18 * s)
  boot.box(x, 0.035, 0.063 + z, 0.253, 0.063, 0.385, ink, 4, 0, 0.18 * s)
  if (kind !== 'tunic') {
    const r = heavy ? 0.17 : soft ? 0.135 : 0.151
    // Thigh guards overlap the belt, but follow the leg on a high step.
    if (kind === 'scout') {
      thigh.box(s * 0.311, 0.649, z, 0.151, 0.202, 0.241, edge, 3, 0, 0, s * 0.16)
      thigh.box(s * 0.334, 0.692, z, 0.156, 0.101, 0.252, leather, 3)
      thigh.ball(s * 0.415, 0.666, z, 0.039, 0.054, 0.054, brass)
    } else if (!soft) {
      for (let i = 0; i < (heavy ? 3 : 2); i++) {
        const y = 0.717 - 0.074 * i
        thigh.rod(
          [s * (0.21 + i * 0.019), y, z * 0.54],
          [s * (0.237 + i * 0.019), y - 0.098, z * 0.71],
          0.153,
          0.172,
          i === 1 ? edge : base,
          2,
          heavy ? 6 : 9
        )
      }
    }
    band(0.16, 0.262, 0.121, r, base)
    band(0.153, 0.043, 0.129, 0.133, edge)
    band(0.367, 0.06, r + 0.012, r + 0.023, edge)
    if (!soft) {
      shin.ball(x, 0.463, z + 0.093, r * 1.89, r * 1.92, 0.198, base, 2)
      shin.box(x, 0.456, z + 0.179, 0.094, 0.094, 0.034, accent, 2, 0, 0, 0.785)
      boot.box(x + 0.024 * s, 0.111, 0.178 + z, 0.255, 0.122, 0.192, base, 2, 0.16, s * 0.18)
      boot.box(x + 0.018 * s, 0.168, 0.124 + z, 0.258, 0.037, 0.044, edge, 2, 0.16, s * 0.18)
    }
    if (kind === 'salt' || kind === 'hide' || kind === 'scout') {
      for (const f of sides)
        shin.rod(
          [x + f * 0.081, 0.201, z + 0.101],
          [x - f * 0.084, 0.367, z + 0.122],
          0.023,
          0.023,
          kind === 'salt' ? bone : edge,
          4,
          5
        )
    } else if (kind === 'ermine') {
      for (let i = 0; i < 8; i++)
        shin.ball(
          x + 0.129 * Math.cos(i * 0.785),
          0.408,
          z + 0.129 * Math.sin(i * 0.785),
          0.111,
          0.141,
          0.111,
          edge
        )
    } else if (kind === 'mail' || kind === 'reef') {
      for (let i = 0; i < 3; i++)
        band(0.191 + i * 0.059, 0.063, 0.149 + i * 0.008, 0.13 + i * 0.008, i === 1 ? edge : base)
    } else if (kind === 'boiler') {
      for (const y of [0.233, 0.303]) band(y, 0.024, 0.165, 0.165, accent)
    } else {
      for (const f of sides)
        shin.rod(
          [x + 0.066 * f, 0.441, z + 0.113],
          [x + 0.029 * f, 0.189, z + 0.128],
          0.056,
          0.002,
          kind === 'basalt' ? accent : edge,
          2,
          4
        )
    }
  }
  return { leg: [thigh, shin, boot], arm: [upper, sleeve, fist] }
}

export function tabard(style, cloth) {
  const { kind, base, edge, accent, robe, heavy } = style
  const b = new Batch()
  const length = robe ? 0.57 : heavy ? 0.337 : 0.431
  const width = robe ? 0.236 : 0.183
  const bottom = 0.887 - length
  b.box(0, 0.887 - length / 2, 0.292, width, length, 0.042, cloth, 4, -0.106)
  const z = (y) => 0.316 + (0.887 - length / 2 - y) * 0.106
  for (const s of sides)
    b.box(s * (width / 2 - 0.011), 0.887 - length / 2, 0.315, 0.023, length, 0.014, edge, 4, -0.106)
  b.box(0, bottom + 0.031, z(bottom + 0.031), width, 0.052, 0.014, base, 4, -0.106)
  const y = bottom + length * 0.47
  if (kind === 'tunic' || kind === 'mail' || kind === 'plate') {
    b.box(0, y, z(y), 0.026, 0.227, 0.018, edge, 2, -0.106)
    b.box(0, y + 0.049, z(y), 0.128, 0.026, 0.018, edge, 2, -0.106)
  } else if (kind === 'boiler' || kind === 'salt' || kind === 'basalt') {
    for (let i = -1; i <= 1; i++)
      b.rod(
        [i * 0.042, y + 0.082, z(y + 0.082)],
        [i * 0.042, y - 0.13 + Math.abs(i) * 0.077, z(y - 0.13)],
        0.021,
        0.004,
        kind === 'salt' ? edge : accent,
        2,
        4
      )
  } else if (kind === 'eclipse') {
    b.ball(0, y, z(y), 0.134, 0.146, 0.04, accent, 2)
    b.ball(0.025, y + 0.028, z(y) + 0.015, 0.118, 0.135, 0.034, ink, 2)
  } else {
    for (const s of sides)
      b.rod([s * 0.061, y + 0.061, z(y + 0.061)], [0, y - 0.084, z(y - 0.084)], 0.016, 0.011, edge, 2, 4)
    b.ball(0, y + 0.045, z(y + 0.045), 0.05, 0.082, 0.029, accent, 2)
  }
  return b
}

// Split hems hang from the existing cloth pivots, clear of the boots.
export function hem(style, s) {
  const { kind, base, edge, accent, robe, heavy, tex } = style
  const b = new Batch()
  const length = robe ? 0.701 : heavy ? 0.329 : kind === 'eclipse' ? 0.604 : kind === 'tunic' ? 0.29 : 0.439
  const w = robe ? 0.156 : 0.111
  const point = (u, t, lift = 0) => [
    s * (0.109 + 0.041 * t + u * w * (0.8 + 0.2 * t)),
    0.934 - length * t + (kind === 'veil' || kind === 'eclipse' ? Math.abs(u) * 0.162 * t : 0),
    -0.28 - (robe ? 0.15 : 0.094) * t - lift + Math.abs(u) * 0.038,
  ]
  const stripe = (a, h, t, v, col, lift) => {
    if ((h - a) * s < 0) [a, h] = [h, a]
    b.quad(point(a, t, lift), point(h, t, lift), point(h, v, lift), point(a, v, lift), col, tex)
  }
  // Split each fold at the ridge so both halves catch the light.
  for (const f of sides) {
    stripe(0, f, 0, 1, base, 0)
    stripe(f * 0.85, f, 0, 1, edge, 0.005)
    stripe(0, f, 0.875, 0.946, edge, 0.006)
    if (robe || kind === 'scout' || kind === 'reef' || kind === 'eclipse')
      b.rod(point(f * 0.58, 0.39, 0.011), point(0, 0.7, 0.012), 0.013, 0.006, accent, 2, 4)
    if (heavy || kind === 'mail')
      b.box(...point(0.54 * f, 0.72, 0.01), 0.031, 0.031, 0.02, accent, 2, 0, 0, 0.785)
  }
  if (kind === 'ermine' || kind === 'salt') {
    for (let i = -2; i <= 2; i++)
      b.rod(point(i * 0.37, 0.93, 0.004), point(i * 0.37, 1.085, 0.004), 0.032, 0.005, edge, 4, 5)
  }
  return b
}
