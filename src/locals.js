import { Batch } from './art.js'
import { joint, segment } from './creatures.js'

const dark = 0x1e1723,
  steel = 0x535361,
  gold = 0xd69945,
  bone = 0xf4deba,
  rust = 0x995028
const frost = [0.39, 1.27, 1.86],
  fire = [1.62, 0.271, 0.024],
  venom = [0.56, 1.6, 0.223],
  red = [1.71, 0.044, 0.136]
const sides = [-1, 1]
function lens(b, x, y, z, r, color) {
  b.ball(x, y, z, r * 1.19, r * 1.17, r * 0.59, dark, 4, 0, 0, 0, 1)
  b.ball(x, y, z + r * 0.127, r, r * 0.947, r * 0.627, color, 5, 0, 0, 0, 1)
  b.ball(x, y, z + r * 0.393, r * 0.264, r * 0.736, r * 0.161, dark, 2)
  b.ball(x - r * 0.194, y + r * 0.191, z + r * 0.41, r * 0.181, r * 0.18, r * 0.074, 0xffffff, 5)
}
function ring(b, x, y, z, r, w, col, n = 12) {
  const p = (i) => [x + Math.cos((2 * Math.PI * i) / n) * r, y + Math.sin((2 * Math.PI * i) / n) * r, z]
  for (let i = 0; i < n; i++) b.rod(p(i), p(i + 1), w, w, col)
}
function flier(mat, k) {
  const moth = k === 'moth',
    hide = moth ? 0x779ddf : 0x63354a,
    glow = moth ? frost : fire
  const b = new Batch(),
    head = new Batch()
  b.ball(0, -0.119, 0, 0.523, 0.771, 0.458, hide, 4, 0, 0, 0, 1)
  b.rod([0, -0.113, 0], [0, -0.636, -0.205], 0.222, 0.044, moth ? 0x315887 : dark)
  for (let i = 0; i < 3; i++)
    b.ball(0, -0.236 - i * 0.091, 0.153 - i * 0.071, 0.333 - 0.041 * i, 0.068, 0.061, moth ? frost : 0x91585c)
  head.ball(0, 0.082, 0.115, 0.681, 0.568, 0.532, hide, 4, 0, 0, 0, 1)
  head.ball(0, -0.056, 0.337, 0.384, 0.201, 0.154, dark)
  if (!moth) head.ball(0, 0.01, 0.403, 0.146, 0.091, 0.076, 0xbc534c)
  const root = b.mesh(mat)
  for (const s of sides) {
    lens(head, s * 0.145, 0.13, 0.32, 0.169, glow)
    if (moth) {
      head.rod([s * 0.126, 0.29, 0.137], [s * 0.416, 0.661, 0.144], 0.031, 0.019, bone)
      for (let i = 0; i < 6; i++)
        head.rod(
          [s * (0.18 + i * 0.04), 0.36 + i * 0.05, 0.139],
          [s * (0.277 + i * 0.04), 0.391 + i * 0.053, 0.149],
          0.022,
          0.001,
          glow
        )
      for (let i = 0; i < 4; i++)
        head.rod(
          [s * 0.061, 0.009, 0.202],
          [s * (0.195 + i * 0.052), -0.253 + i * 0.069, 0.204],
          0.089,
          0.004,
          0xc1e4fc,
          4
        )
    } else {
      head.rod([s * 0.201, 0.18, 0.023], [s * 0.393, 0.692, -0.041], 0.176, 0.002, hide, 4)
      head.rod([s * 0.241, 0.229, 0.11], [s * 0.354, 0.579, 0.015], 0.088, 0.002, 0xc8696f, 4)
      head.rod([s * 0.104, -0.004, 0.389], [s * 0.088, -0.221, 0.443], 0.048, 0.001, bone)
      head.rod([s * 0.058, 0.192, 0.354], [s * 0.285, 0.254, 0.245], 0.035, 0.043, dark)
    }
    const w = new Batch()
    const outline = moth
      ? [
          [0.16, 0.126],
          [0.72, 0.58],
          [1.147, 0.584],
          [1.022, 0.114],
          [0.735, -0.085],
          [0.981, -0.311],
          [0.678, -0.589],
          [0.222, -0.221],
        ]
      : [
          [0.18, 0.129],
          [0.653, 0.501],
          [1.146, 0.201],
          [1.068, -0.267],
          [0.847, -0.113],
          [0.68, -0.417],
          [0.487, -0.219],
          [0.257, -0.414],
        ]
    const hinge = [s * 0.139, 0.018, -0.078]
    const points = outline.map(([x, y]) => [s * x, y, -x * 0.194])
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        c = points[i]
      w.quad(hinge, a, c, c, moth ? (i % 2 ? 0x5797cd : 0xbadff7) : i % 2 ? 0x913b49 : 0x662c41, 4)
      w.rod(a, c, 0.028, 0.023, moth ? 0xeaf6fc : dark)
      w.rod(hinge, c, 0.034, 0.013, moth ? 0x344f92 : dark)
    }
    if (moth) {
      for (const [x, y, r] of [
        [0.733, 0.254, 0.282],
        [0.626, -0.266, 0.187],
      ]) {
        w.ball(s * x, y, -0.084, r * 1.27, r, 0.06, 0x143858, 2, 0, 0, s * 0.44, 1)
        w.ball(s * x, y, -0.056, r * 0.776, r * 0.623, 0.032, frost)
      }
    } else w.rod(points[1], [s * 0.712, 0.641, -0.12], 0.041, 0.001, bone)
    joint(root, w, 'wing' + s, ...hinge)
  }
  joint(root, head, 'head', 0, 0.013, 0.074)
  return root
}
function walker(mat, k) {
  const iron = k === 'furnace',
    b = new Batch(),
    head = new Batch()
  const skin = iron ? steel : bone,
    trim = iron ? rust : 0x82ada0
  b.rod([0, 0.652, 0], [0, 1.488, 0], iron ? 0.325 : 0.079, iron ? 0.48 : 0.094, iron ? 0x343037 : bone, 2, 8)
  if (iron) {
    b.box(0, 1.091, 0.343, 0.664, 0.692, 0.239, dark)
    b.box(0, 1.091, 0.467, 0.527, 0.531, 0.049, fire, 5)
    for (let i = -2; i <= 2; i++) b.box(i * 0.112, 1.091, 0.499, 0.051, 0.573, 0.066, steel)
    for (const y of [0.757, 1.424]) b.box(0, y, 0.391, 0.819, 0.102, 0.319, rust)
    head.box(0, 1.669, 0.112, 0.634, 0.544, 0.599, steel)
    head.box(0, 1.669, 0.428, 0.549, 0.163, 0.038, dark)
    head.box(0, 1.669, 0.453, 0.424, 0.061, 0.022, fire, 5)
    head.box(0, 1.841, 0.133, 0.758, 0.097, 0.752, rust)
    for (const s of sides) {
      b.rod([s * 0.368, 1.361, -0.172], [s * 0.483, 2.065, -0.172], 0.116, 0.129, rust)
      b.rod([s * 0.473, 1.99, -0.172], [s * 0.492, 2.119, -0.172], 0.163, 0.162, steel)
      b.ball(s * 0.492, 2.114, -0.172, 0.23, 0.086, 0.23, fire)
    }
  } else {
    b.ball(0, 0.742, 0, 0.46, 0.271, 0.341, bone)
    b.rod([-0.409, 1.277, 0], [0.409, 1.277, 0], 0.083, 0.072, bone)
    head.ball(0, 1.598, 0.07, 0.686, 0.677, 0.594, bone, 4, 0, 0, 0, 1)
    head.box(0, 1.389, 0.19, 0.403, 0.222, 0.273, bone)
    head.ball(0, 1.48, 0.35, 0.077, 0.137, 0.064, dark)
    for (let j = -3; j <= 3; j++) head.box(j * 0.048, 1.354, 0.332, 0.018, 0.106, 0.014, dark)
    for (const s of sides) {
      lens(head, s * 0.136, 1.614, 0.318, 0.207, venom)
      head.rod([s * 0.199, 1.806, 0.133], [s * 0.321, 2.042, 0.105], 0.092, 0.001, trim)
      for (let i = 0; i < 4; i++) {
        const y = 1.238 - i * 0.092,
          x = 0.344 - i * 0.031
        b.rod([0, y - 0.084, 0.228], [s * x, y, 0.059], 0.033, 0.047, bone)
        b.rod([s * x, y, 0.059], [s * 0.039, y, -0.079], 0.043, 0.036, bone)
      }
    }
  }
  const root = b.mesh(mat)
  joint(root, head, 'head', 0, 1.413, 0)
  for (const s of sides) {
    const leg = new Batch(),
      arm = new Batch(),
      hip = [s * 0.169, 0.734, 0],
      knee = [s * 0.261, 0.377, 0.078],
      foot = [s * 0.25, 0.091, 0]
    leg.rod(hip, knee, iron ? 0.167 : 0.065, iron ? 0.117 : 0.046, skin)
    leg.ball(...knee, iron ? 0.334 : 0.169, iron ? 0.313 : 0.178, 0.232, trim, 2)
    const shin = new Batch(),
      boot = new Batch(),
      forearm = new Batch()
    shin.rod(knee, foot, iron ? 0.134 : 0.041, iron ? 0.151 : 0.056, skin)
    boot.box(s * 0.25, 0.097, 0.094, iron ? 0.366 : 0.181, 0.176, 0.443, skin)
    const shoulder = [s * (iron ? 0.439 : 0.34), 1.29, 0],
      elbow = [s * 0.581, 0.873, 0.087]
    arm.ball(
      ...shoulder,
      iron ? 0.624 : 0.263,
      iron ? 0.553 : 0.277,
      iron ? 0.61 : 0.316,
      trim,
      2,
      0,
      0,
      0,
      1
    )
    arm.rod(shoulder, elbow, iron ? 0.173 : 0.064, iron ? 0.125 : 0.049, skin)
    arm.ball(...elbow, 0.211, 0.202, 0.212, trim)
    forearm.rod(elbow, [s * 0.596, 0.815, 0.469], iron ? 0.187 : 0.067, iron ? 0.217 : 0.052, skin)
    if (iron) {
      forearm.box(s * 0.602, 0.813, 0.52, 0.48, 0.442, 0.411, rust)
      for (let i = -1; i <= 1; i++)
        forearm.box(s * 0.602 + i * 0.124, 0.811, 0.745, 0.092, 0.36, 0.102, steel)
    } else
      for (let i = -1; i <= 1; i++) {
        forearm.rod([s * 0.596, 0.815, 0.463], [s * 0.604 + i * 0.079, 0.871, 0.649], 0.041, 0.028, bone)
        forearm.rod(
          [s * 0.604 + i * 0.079, 0.871, 0.649],
          [s * 0.609 + i * 0.086, 0.758, 0.723],
          0.029,
          0.006,
          trim
        )
      }
    const thigh = joint(root, leg, 'leg' + s, ...hip)
    const lower = segment(thigh, shin, 'knee' + s, knee)
    segment(lower, boot, 'foot' + s, foot)
    const upper = joint(root, arm, 'arm' + s, ...shoulder)
    segment(upper, forearm, 'elbow' + s, elbow)
  }
  return root
}
function angler(mat) {
  const b = new Batch(),
    head = new Batch()
  b.ball(0, 0, -0.16, 1.16, 0.91, 1.51, 0x1d635d, 4, 0, 0, 0, 1)
  const root = b.mesh(mat)
  head.ball(0, 0, 0.178, 1.264, 1.086, 0.88, 0x36816c, 4, 0, 0, 0, 1)
  head.ball(0, -0.101, 0.446, 1.068, 0.751, 0.516, dark, 4, 0, 0, 0, 1)
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 9
    const x = Math.cos(a) * 0.494,
      y = Math.sin(a) * 0.326
    head.rod([x, y - 0.092, 0.621], [x * 0.847, y * 0.421 - 0.094, 0.746], 0.049, 0.002, bone)
  }
  head.rod([0, 0.419, 0.144], [0, 0.835, 0.498], 0.059, 0.038, 0x256656)
  head.rod([0, 0.835, 0.498], [0, 0.692, 0.836], 0.038, 0.027, 0x256656)
  head.ball(0, 0.624, 0.843, 0.216, 0.213, 0.205, venom, 5, 0, 0, 0, 1)
  for (const s of sides) {
    lens(head, s * 0.323, 0.278, 0.451, 0.241, venom)
    const fin = new Batch()
    for (let i = 0; i < 5; i++)
      fin.rod(
        [s * 0.414, 0, 0],
        [s * (0.828 + 0.176 * Math.sin(i * 0.82)), 0.384 - i * 0.165, -0.199],
        0.115,
        0.008,
        i % 2 ? 0x409d98 : 0x66c79b,
        4,
        4
      )
    joint(root, fin, 'wing' + s, s * 0.424, 0, 0)
  }
  joint(root, head, 'head', 0, 0, 0)
  return root
}
function scorpion(mat) {
  const b = new Batch(),
    head = new Batch()
  for (let i = 0; i < 5; i++) {
    b.ball(
      0,
      0.442,
      0.238 - i * 0.178,
      1.012 - i * 0.086,
      0.573,
      0.488,
      i % 2 ? 0x8f3321 : 0x442130,
      2,
      0,
      0,
      0,
      1
    )
    b.ball(0, 0.681, 0.251 - i * 0.178, 0.222, 0.124, 0.214, fire)
  }
  const root = b.mesh(mat)
  head.ball(0, 0.461, 0.433, 0.735, 0.484, 0.561, 0x982c16, 2, 0, 0, 0, 1)
  for (const s of sides) {
    lens(head, s * 0.155, 0.537, 0.656, 0.203, fire)
    head.rod([s * 0.154, 0.393, 0.626], [s * 0.094, 0.25, 0.873], 0.079, 0.008, bone)
    for (let i = 0; i < 4; i++) {
      const leg = new Batch(),
        z = 0.314 - i * 0.215,
        knee = [s * (0.724 + 0.092 * Math.sin(i)), 0.498, z * 1.626]
      leg.rod([s * 0.287, 0.427, z], knee, 0.092, 0.063, rust)
      const shin = new Batch()
      shin.rod(knee, [s * 0.983, 0.015, z * 1.773], 0.076, 0.004, 0x592230)
      const thigh = joint(root, leg, 'leg' + s + ':' + i, s * 0.287, 0.427, z)
      segment(thigh, shin, 'knee' + s + ':' + i, knee)
    }
    const claw = new Batch()
    claw.rod([s * 0.287, 0.512, 0.181], [s * 0.684, 0.57, 0.627], 0.106, 0.154, 0x682d27)
    claw.ball(s * 0.707, 0.598, 0.701, 0.501, 0.418, 0.547, 0xc8421b, 2, 0, 0, 0, 1)
    for (const side of sides) {
      const a = [s * (0.72 + side * 0.181), 0.653, 0.98]
      claw.rod([s * 0.687, 0.593, 0.743], a, 0.159, 0.104, 0x8e2219)
      claw.rod(a, [s * (0.699 + side * 0.069), 0.705, 1.184], 0.105, 0.006, 0xf59139)
    }
    joint(root, claw, 'fang' + s, s * 0.287, 0.512, 0.181)
  }
  const tail = new Batch()
  const spine = [
    [0, 0.39, -0.42],
    [0, 0.694, -0.761],
    [0, 1.142, -0.831],
    [0, 1.531, -0.491],
    [0, 1.554, 0.003],
    [0, 1.43, 0.331],
  ]
  for (let i = 1; i < spine.length; i++) {
    tail.rod(spine[i - 1], spine[i], 0.166, 0.115, 0x762327)
    tail.ball(...spine[i], 0.245, 0.235, 0.248, fire)
  }
  tail.rod(spine.at(-1), [0, 1.046, 0.479], 0.103, 0.003, fire, 5)
  joint(root, tail, 'sting', 0, 0.394, -0.421)
  joint(root, head, 'head', 0, 0.4, 0.264)
  return root
}
function spirit(mat, k) {
  const oracle = k === 'oracle',
    b = new Batch(),
    head = new Batch()
  if (oracle) {
    b.ball(0, 0, 0, 1.37, 1.37, 1.296, 0x412137, 4, 0, 0, 0, 1)
    ring(b, 0, 0, 0.252, 0.795, 0.039, gold, 16)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        p = (d) => [d * Math.sin(a), d * Math.cos(a), 0.248]
      b.rod(p(0.585), p(i % 2 ? 0.937 : 1.093), 0.113, 0.008, i % 2 ? 0x892039 : gold)
      b.ball(...p(0.792), 0.131, 0.129, 0.147, red)
    }
    lens(head, 0, 0, 0.565, 1.058, red)
    ring(head, 0, 0, 0.641, 0.511, 0.057, gold, 16)
  } else {
    b.rod([0, -0.971, 0], [0, 0.014, 0], 0.056, 0.373, 0x642969, 4, 9)
    for (let i = -2; i <= 2; i++)
      b.rod(
        [i * 0.116, 0.032, 0.145],
        [i * 0.176, -0.921 + 0.207 * Math.abs(i), 0.024],
        0.087,
        0.019,
        i % 2 ? 0x9e5c86 : 0x3f294b,
        4
      )
    for (let i = 0; i < 3; i++)
      b.rod(
        [0, -0.18 + i * 0.067, 0],
        [0, -0.128 + i * 0.067, 0],
        0.512 - i * 0.058,
        0.424 - i * 0.058,
        i === 0 ? gold : bone,
        4,
        10
      )
    head.ball(0, 0.403, 0, 0.819, 1.009, 0.672, 0xf1deba, 2, 0, 0, 0, 1)
    head.rod([0, 0.453, 0.326], [0, 0.266, 0.438], 0.062, 0.084, bone, 2, 5)
    head.ball(0, 0.169, 0.303, 0.191, 0.058, 0.032, 0x971a42)
    for (const s of sides) {
      head.ball(s * 0.181, 0.451, 0.279, 0.276, 0.14, 0.076, dark, 4, 0, 0, s * 0.292)
      head.ball(s * 0.181, 0.451, 0.315, 0.099, 0.068, 0.032, [1.48, 0.43, 1.32])
      head.rod([s * 0.181, 0.396, 0.307], [s * 0.201, 0.23, 0.282], 0.027, 0.002, gold)
      head.rod([s * 0.179, 0.701, 0.113], [s * 0.514, 0.971, 0], 0.222, 0.039, 0x6f2a71, 4)
      head.ball(s * 0.51, 0.969, 0, 0.145, 0.142, 0.152, gold)
    }
    head.box(0, 0.729, 0.239, 0.218, 0.218, 0.054, gold, 2, 0, 0, 0.785)
  }
  const root = b.mesh(mat)
  joint(root, head, 'head', 0, oracle ? 0 : 0.143, 0)
  for (const s of sides) {
    const part = new Batch()
    if (oracle) {
      for (let i = 0; i < 4; i++) {
        const x = s * (0.118 + i * 0.158)
        part.rod([x, -0.408, 0], [x + s * 0.121, -0.781, 0], 0.076, 0.047, rust)
        part.rod([x + s * 0.121, -0.781, 0], [x, -1.133 + i * 0.078, 0.15], 0.051, 0.002, red)
      }
    } else {
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.227
        const p = (a) => [s * (0.676 + 0.797 * Math.sin(a)), 0.647 * Math.cos(a) - 0.243, 0.42]
        const base = [s * 0.676, -0.274, 0.413]
        part.quad(base, p(a - 0.114), p(a + 0.114), base, i % 2 ? 0x9b428b : 0xf0a4bf, 4)
        part.rod(base, p(a), 0.026, 0.016, gold)
        part.rod(p(a - 0.117), p(a + 0.117), 0.022, 0.022, gold)
      }
      part.ball(s * 0.676, -0.26, 0.427, 0.21, 0.196, 0.179, bone)
    }
    joint(root, part, 'wing' + s, s * 0.473, -0.272, 0)
  }
  return root
}
// The late chambers share a floating rig. Each side pivots from a different
// socket for the bloater's tendrils, the owl's vanes, the hornet and the ray.
function deepFlier(mat, k) {
  const b = new Batch(),
    head = new Batch()
  const spore = k === 'puff',
    owl = k === 'sentinel',
    insect = k === 'wasp'
  const light = spore ? venom : owl ? [1.8, 0.8, 0.1] : insect ? fire : [0.45, 0.67, 1.93]
  const indigo = 0x353575,
    amber = 0xf8880f
  if (spore) {
    b.ball(0, -0.16, 0, 0.83, 1.02, 0.78, 0x726942, 4, 0, 0, 0, 1)
    head.rod([0, 0.03, 0], [0, 0.44, 0], 0.72, 0.22, 0xad374b, 4, 12)
    head.ball(0, 0.412, 0, 0.535, 0.211, 0.51, 0xd05241)
    head.rod([0, -0.042, 0], [0, 0.047, 0], 0.656, 0.718, light, 5, 12)
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4,
        r = 0.29 + (i % 3) * 0.151
      head.ball(r * Math.sin(a), 0.65 - r * 0.81, r * Math.cos(a), 0.158, 0.121, 0.145, 0xffddab)
    }
    lens(head, 0, -0.22, 0.39, 0.32, light)
  } else if (owl) {
    b.ball(0, -0.21, 0, 0.89, 1.04, 0.82, rust, 2, 0, 0, 0, 1)
    head.ball(0, 0.19, 0, 1.07, 0.872, 0.819, steel, 2, 0, 0, 0, 1)
    head.rod([0, 0.183, 0.44], [0, -0.139, 0.611], 0.127, 0.012, gold, 2, 4)
    ring(b, 0, -0.368, 0.397, 0.159, 0.039, gold)
    b.box(0, -0.368, 0.416, 0.15, 0.15, 0.082, light, 5, 0, 0, 0.785)
    for (const d of sides) {
      ring(head, d * 0.214, 0.22, 0.374, 0.189, 0.045, gold)
      lens(head, d * 0.214, 0.221, 0.397, 0.286, light)
      head.rod([d * 0.046, 0.362, 0.47], [d * 0.623, 0.68, 0.235], 0.094, 0.002, gold)
      for (let j = 0; j < 3; j++)
        b.rod(
          [d * (0.133 + j * 0.069), -0.56, 0.19],
          [d * (0.123 + j * 0.078), -0.842, 0.357],
          0.054,
          0.006,
          gold
        )
    }
  } else if (insect) {
    b.ball(0, -0.04, 0, 0.57, 0.644, 0.85, 0x5d321c, 4)
    for (let i = 0; i < 6; i++) {
      const r = 0.338 - Math.abs(2 - i) * 0.049
      b.rod(
        [0, -0.08 - i * 0.102, -0.27 - i * 0.103],
        [0, -0.2 - i * 0.102, -0.388 - i * 0.103],
        r,
        r - 0.026,
        i % 2 ? dark : amber,
        2,
        9
      )
    }
    b.rod([0, -0.62, -0.843], [0, -1.02, -0.89], 0.107, 0.002, bone)
    head.ball(0, 0.024, 0.422, 0.7, 0.616, 0.553, amber)
    for (const d of sides) {
      lens(head, d * 0.16, 0.056, 0.622, 0.263, light)
      head.rod([d * 0.14, 0.206, 0.42], [d * 0.311, 0.567, 0.48], 0.033, 0.018, dark)
      head.rod([d * 0.197, -0.133, 0.599], [d * 0.079, -0.431, 0.791], 0.095, 0.004, bone)
      for (let i = 0; i < 3; i++) {
        const p = [d * (0.37 + i * 0.083), -0.253, 0.422 - i * 0.282]
        b.rod([0, 0, 0], p, 0.053, 0.039, amber)
        b.rod(p, [p[0] * 0.89, -0.61, p[2] + 0.085], 0.042, 0.004, dark)
      }
    }
  } else {
    b.ball(0, 0, 0, 1.07, 0.47, 1.763, indigo, 4, 0, 0, 0, 1)
    for (let i = 0; i < 8; i++)
      b.rod(
        [0, -i * 0.085, -0.62 - i * 0.147],
        [0, -(i + 1) * 0.085, -0.62 - (i + 1) * 0.147],
        0.099 - i * 0.011,
        0.087 - i * 0.011,
        i % 2 ? light : indigo
      )
    head.ball(0, -0.018, 0.58, 0.959, 0.48, 0.646, indigo, 4, 0, 0, 0, 1)
    for (const d of sides) {
      for (let j = 0; j < 3; j++)
        lens(head, d * (0.118 + j * 0.114), 0.016, 0.887 - j * j * 0.027, 0.12, light)
      head.rod([d * 0.34, 0, 0.62], [d * 0.57, 0.233, 1.17], 0.1, 0.006, 0x779edf)
    }
  }
  const root = b.mesh(mat)
  joint(root, head, 'head', 0, 0, insect || (!spore && !owl) ? 0.42 : 0)
  for (const d of sides) {
    const wing = new Batch()
    if (spore) {
      for (let i = 0; i < 4; i++) {
        const x = d * (0.102 + i * 0.116)
        const tip = [x * 1.19, -0.971 + 0.114 * Math.sin(i * 5), 0.15]
        wing.rod([x, -0.057, 0], [x * 1.48, -0.623, 0], 0.068, 0.033, 0xd9bc81)
        wing.rod([x * 1.48, -0.623, 0], tip, 0.032, 0.011, 0xffcb55)
        wing.ball(...tip, 0.109, 0.149, 0.109, light, 5)
      }
    } else if (owl) {
      for (let i = 0; i < 6; i++) {
        const x = d * (0.48 + i * 0.126)
        wing.rod([d * 0.382, 0.071, 0], [x, 0.26 + i * 0.041, 0], 0.102, 0.066, gold)
        wing.rod(
          [x, 0.26 + i * 0.041, 0],
          [x + d * 0.163, -0.756 + i * 0.161, 0],
          0.122,
          0.006,
          i % 2 ? steel : gold,
          2,
          4
        )
      }
    } else {
      const base = [d * 0.14, 0, 0]
      const edge = insect
        ? [
            [0.23, 0.13],
            [0.59, 0.44],
            [1.08, 0.55],
            [1.29, 0.379],
            [0.94, 0.11],
            [0.59, 0.032],
            [1.11, -0.102],
            [0.77, -0.279],
            [0.28, -0.11],
          ]
        : [
            [0.22, 0.109],
            [0.63, 0.19],
            [1.34, 0.38],
            [1.16, 0.09],
            [0.881, -0.141],
            [0.51, -0.37],
            [0.12, -0.08],
          ]
      for (let i = 1; i < edge.length; i++) {
        const point = (j) => [d * edge[j][0], edge[j][1], insect ? -0.16 : edge[j][1] * 1.57]
        const a = point(i - 1),
          c = point(i)
        wing.quad(base, a, c, base, insect ? 0xffce72 : i % 2 ? indigo : 0x5855b1, 4)
        wing.rod(a, c, 0.026, 0.014, insect ? rust : light)
        wing.rod(base, a, 0.022, 0.014, insect ? rust : 0x6d98ff)
      }
    }
    joint(root, wing, 'wing' + d, d * (owl ? 0.388 : 0.186), 0, 0)
  }
  return root
}
export const localModels = {
  puff: deepFlier,
  sentinel: deepFlier,
  wasp: deepFlier,
  ray: deepFlier,
  bat: flier,
  moth: flier,
  angler,
  bones: walker,
  furnace: walker,
  scorpion,
  mask: spirit,
  oracle: spirit,
}
