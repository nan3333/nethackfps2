import { facets } from './relics.js'
import { treasures } from './loot.js'
const gold = 0xffc05b,
  brass = 0xbd753a,
  steel = 0xb6cddd,
  ivory = 0xffedc7,
  ink = 0x292134,
  silver = 0xf5feff
const sides = [-1, 1]
const glow = (b, k) => b.color(treasures[k][6]).map((c) => c * 1.32)
function loop(b, x, y, z, rx, ry, width, c, n = 12) {
  const p = (i) => [x + rx * Math.cos((i * 2 * Math.PI) / n), y + ry * Math.sin((i * 2 * Math.PI) / n), z]
  for (let i = 0; i < n; i++) b.rod(p(i), p(i + 1), width, width, c, 2, 5)
}
// A raised spine and bevels follow the profile through each change of direction.
function edge(b, path, metal, shine) {
  facets(
    b,
    path.map(([x, y, w]) => [y, x, w, Math.min(0.023, w * 0.65)]),
    [
      [-1, 0],
      [-0.75, 0.42, shine],
      [-0.23, 0.94, metal],
      [0, 1, steel],
      [0.16, 0.92, metal],
      [0.77, 0.44, ink],
      [1, 0, shine],
    ]
  )
}
export function specialWeapon(b, k) {
  const gem = glow(b, k),
    frost = k === 'rime',
    pale = frost || k === 'trident' || k === 'rapier'
  const trim = pale ? steel : gold
  const shaft = (top) => {
    b.rod([0, 0.09, 0], [0, top, 0], 0.034, 0.028, frost ? 0x28517d : 0x573737, 3, 8)
    for (const y of [0.163, top - 0.104]) {
      b.rod([0, y, 0], [0, y + 0.039, 0], 0.045, 0.036, ink, 2, 8)
      b.rod([0, y, 0], [0, y + 0.009, 0], 0.047, 0.047, trim, 2, 8)
    }
    for (const y of [0.11, 0.15, top - 0.06, top - 0.03])
      b.rod([0, y, 0], [0, y + 0.012, 0], 0.035, 0.035, trim)
    for (const s of sides) b.rod([0, 0.182, s * 0.032], [0, top - 0.067, s * 0.029], 0.006, 0.004, gem)
  }
  if (k === 'pike') {
    shaft(0.55)
    for (const s of sides) {
      b.rod([0, 0.48, 0], [s * 0.089, 0.61, 0], 0.021, 0, gold)
      for (let j = 0; j < 3; j++) {
        const x = s * (0.073 + 0.026 * j)
        b.rod(
          [0, 0.452 + 0.03 * j, 0],
          [x, 0.391 + 0.04 * j, 0],
          0.026,
          0.014,
          j === 1 ? trim : 0x158778,
          2,
          5
        )
        b.rod(
          [x, 0.391 + 0.04 * j, 0],
          [x * 1.23, 0.316 + 0.058 * j, 0],
          0.016,
          0.001,
          j === 1 ? steel : gem,
          2,
          5
        )
      }
    }
    edge(
      b,
      [
        [0, 0.51, 0.02],
        [0, 0.6, 0.066],
        [0, 0.69, 0.042],
        [0, 0.91, 0],
      ],
      steel,
      silver
    )
    for (const s of sides) b.rod([0, 0.54, 0.021 * s], [0, 0.79, 0.011 * s], 0.014, 0, gem)
    b.ball(0, 0.5, 0, 0.081, 0.072, 0.081, gem)
    return
  }
  if (k === 'crozier') {
    shaft(0.43)
    loop(b, 0, 0.559, 0, 0.144, 0.144, 0.023, gold)
    loop(b, 0, 0.559, 0, 0.107, 0.107, 0.009, ivory)
    for (let i = 0; i < 12; i++) {
      const p = (r) => [Math.sin((i * Math.PI) / 6) * r, 0.559 + Math.cos((i * Math.PI) / 6) * r, 0]
      b.rod(p(0.132), p(i % 2 ? 0.19 : 0.223), 0.029, 0, brass)
      if (i % 3 === 0) b.rod(p(0.13), p(0.055), 0.018, 0.008, silver)
      b.ball(...p(0.146), 0.038, 0.038, 0.065, i % 2 ? ink : gem, 2)
    }
    b.ball(0, 0.559, 0, 0.154, 0.154, 0.124, ink, 2)
    for (const f of sides) {
      b.ball(0, 0.559, f * 0.044, 0.121, 0.079, 0.065, gem, 2)
      b.ball(0, 0.559, f * 0.073, 0.03, 0.074, 0.021, ink, 2)
    }
    return
  }
  if (k === 'khopesh') {
    edge(
      b,
      [
        [0, 0.11, 0.036],
        [0, 0.32, 0.027],
        [-0.095, 0.416, 0.062],
        [-0.129, 0.55, 0.071],
        [-0.087, 0.676, 0.05],
        [0.039, 0.76, 0],
      ],
      0x74559c,
      silver
    )
    for (const s of sides) {
      b.rod([0, 0.107, 0], [s * 0.14, 0.178, 0], 0.033, 0.008, gold)
      b.rod([s * 0.131, 0.173, 0], [s * 0.139, 0.245, 0], 0.018, 0.001, steel)
      b.rod([s * 0.119, 0.165, 0], [s * 0.071, 0.206, 0], 0.016, 0.001, brass)
      b.rod([0, 0.154, s * 0.022], [0, 0.318, s * 0.02], 0.01, 0.004, gold)
      loop(b, -0.13, 0.537, s * 0.025, 0.046, 0.048, 0.006, brass, 8)
      for (let i = 0; i < 5; i++)
        b.box(
          -0.13 + 0.011 * (i - 2) ** 2,
          0.536 + i * 0.049 - 0.098,
          s * 0.023,
          0.028,
          0.028,
          0.009,
          gem,
          2,
          0,
          0,
          0.785
        )
    }
    b.ball(0, 0.13, 0, 0.08, 0.1, 0.08, gem)
    return
  }
  if (k === 'maul') {
    shaft(0.5)
    b.box(0, 0.51, 0, 0.31, 0.159, 0.141, 0x463845, 2)
    for (const s of sides) {
      for (const [x, w, h, c] of [
        [0.097, 0.03, 0.175, brass],
        [0.146, 0.025, 0.165, gem],
        [0.174, 0.04, 0.203, steel],
        [0.203, 0.025, 0.186, ink],
      ])
        b.box(s * x, 0.51, 0, w, h, h * 0.94, c, 2)
      for (const y of [0.45, 0.57]) b.ball(s * 0.097, y, 0.085, 0.021, 0.021, 0.023, gold)
      b.rod([s * 0.136, 0.427, 0], [0, 0.339, 0], 0.022, 0.013, brass)
      for (const y of [0.456, 0.51, 0.564])
        for (const z of [-0.051, 0, 0.051])
          b.rod([s * 0.209, y, z], [s * 0.239, y, z], 0.035, 0.018, steel, 2, 4)
      b.box(0.098 * s, 0.594, 0, 0.051, 0.06, 0.137, ink, 2)
      b.box(0.098 * s, 0.623, 0, 0.027, 0.012, 0.093, gem, 2)
    }
    b.box(0, 0.51, 0, 0.145, 0.145, 0.17, brass, 2, 0, 0, 0.785)
    b.box(0, 0.51, 0, 0.104, 0.104, 0.181, ink, 2, 0, 0, 0.785)
    for (const x of [-1, 0, 1]) b.box(x * 0.025, 0.51, 0.094, 0.012, x ? 0.044 : 0.082, 0.009, gem)
    b.rod([0, 0.595, 0], [0, 0.686, 0], 0.044, 0, steel)
    return
  }
  if (frost) {
    shaft(0.52)
    b.ball(0, 0.51, 0, 0.23, 0.23, 0.23, 0x4175b9, 2, 0, 0, 0, 1)
    for (let j = 0; j < 12; j++) {
      const a = (j * 2 * Math.PI) / 12
      const point = (r) => [r * Math.sin(a), 0.51 + r * Math.cos(a), (j % 2 ? 0.34 : -0.34) * r]
      b.rod(point(0.084), point(0.113), 0.044, 0.038, trim)
      b.rod(point(0.112), point(j % 2 ? 0.159 : 0.226), 0.041, 0, j % 2 ? gem : 0x76bdef, 2, 5)
      b.rod(point(0.109), [...point(0.185).slice(0, 2), j % 2 ? -0.103 : 0.103], 0.024, 0.001, silver, 2, 4)
    }
    for (const s of sides) {
      b.rod([0, 0.51, 0.066 * s], [0, 0.51, 0.189 * s], 0.079, 0, gem, 2, 5)
      b.box(0, 0.51, 0.122 * s, 0.089, 0.089, 0.034, ink, 2, 0, 0, 0.785)
    }
    loop(b, 0, 0.51, 0.081, 0.087, 0.087, 0.011, silver, 8)
    return
  }
  if (k === 'trident') {
    shaft(0.41)
    for (const s of sides) {
      b.rod([0, 0.338, 0], [s * 0.121, 0.433, 0], 0.028, 0.021, gold)
      b.rod([s * 0.121, 0.433, 0], [s * 0.122, 0.573, 0], 0.021, 0.013, steel)
      edge(
        b,
        [
          [s * 0.12, 0.527, 0.013],
          [s * 0.127, 0.56, 0.039],
          [s * 0.118, 0.675, 0],
        ],
        0x38aab6,
        gem
      )
      b.rod([s * 0.121, 0.553, 0], [s * 0.069, 0.506, 0], 0.02, 0, trim)
      b.rod([s * 0.117, 0.457, 0], [s * 0.186, 0.516, 0], 0.023, 0.001, gem, 2, 4)
      for (let j = 0; j < 3; j++)
        b.rod(
          [s * 0.027, 0.379, 0.026],
          [s * (0.06 + 0.031 * j), 0.331 - 0.035 * j, 0],
          0.025,
          0.001,
          j % 2 ? 0x237b92 : steel,
          2,
          5
        )
    }
    edge(
      b,
      [
        [0, 0.384, 0.02],
        [0, 0.548, 0.022],
        [0, 0.598, 0.048],
        [0, 0.759, 0],
      ],
      0x46c9cd,
      silver
    )
    b.rod([0, 0.42, 0.015], [0, 0.685, 0.012], 0.007, 0, gem)
  } else if (k === 'reaper') {
    shaft(0.53)
    // Sweep the sickle across the haft. Its cutting edge follows the inside arc.
    const crescent = [
      [0.062, 0.502, 0.039],
      [-0.058, 0.562, 0.079],
      [-0.169, 0.584, 0.072],
      [-0.267, 0.552, 0.055],
      [-0.342, 0.473, 0.039],
      [-0.381, 0.332, 0],
    ]
    for (const f of sides) {
      for (let i = 1; i < crescent.length; i++) {
        const point = (j, t) => {
          const [x, y, r] = crescent[j]
          return [x + r * t * j * 0.21, y - r * t * (1 - j * 0.13), f * Math.min(r, 0.026) * (1 - t * t)]
        }
        for (const [a, c, col] of [
          [-1, -0.71, steel],
          [-0.71, 0, 0x482d60],
          [0, 0.68, 0x9361b5],
          [0.68, 1, gem],
        ]) {
          const face = [point(i - 1, a), point(i, a), point(i, c), point(i - 1, c)]
          b.quad(...(f === 1 ? face : face.reverse()), col)
        }
      }
    }
    for (const s of sides) b.rod([0, 0.51, 0], [s * 0.093, 0.682, 0], 0.044, 0, ivory)
    b.ball(0, 0.51, 0.04, 0.133, 0.154, 0.1, ivory)
    for (const s of sides) {
      b.ball(s * 0.028, 0.517, 0.082, 0.062, 0.057, 0.028, ink)
      b.ball(s * 0.028, 0.514, 0.096, 0.026, 0.024, 0.014, gem)
      b.rod([s * 0.053, 0.544, 0.089], [0, 0.526, 0.097], 0.016, 0.01, ivory)
    }
    for (let i = -1; i <= 1; i++) b.box(i * 0.021, 0.45, 0.073, 0.013, 0.052, 0.014, ivory)
    return
  } else {
    if (k === 'fang') {
      const path = [[0, 0.12, 0.041]]
      for (let i = 0; i < 9; i++)
        path.push([0.033 * Math.sin(i * 1.36), 0.186 + i * 0.05, 0.062 - i * 0.0044])
      path.push([0, 0.682, 0])
      edge(b, path, 0x51844f, gem)
      for (const s of sides) {
        b.rod([s * 0.014, 0.158, 0], [s * 0.121, 0.225, 0], 0.063, 0.034, 0x376139, 2, 5)
        b.rod([s * 0.118, 0.222, 0], [s * 0.093, 0.298, 0], 0.022, 0, ivory)
        b.ball(s * 0.069, 0.196, 0.045, 0.046, 0.029, 0.027, gem, 2, 0, 0, 0.42 * s)
        b.rod([s * 0.11, 0.125, 0], [s * 0.089, 0.047, 0], 0.019, 0.001, ivory)
      }
    }
    if (k === 'needle') {
      edge(
        b,
        [
          [0, 0.12, 0.036],
          [0, 0.225, 0.062],
          [0, 0.408, 0.034],
          [-0.048, 0.552, 0],
        ],
        steel,
        silver
      )
      for (let i = 0; i < 4; i++)
        b.rod([0.014, 0.219 + i * 0.033, 0.019], [-0.017, 0.239 + i * 0.033, 0.018], 0.006, 0.003, brass)
      for (const s of sides) {
        b.rod([s * 0.08, 0.129, 0], [s * 0.131, 0.201, 0], 0.031, 0.014, ink, 2, 5)
        b.rod([s * 0.13, 0.2, 0], [s * 0.103, 0.245, 0], 0.016, 0.001, steel)
        b.rod([s * 0.075, 0.132, 0], [s * 0.099, 0.084, 0], 0.016, 0.001, brass)
      }
      b.rod([0, 0.197, 0.025], [-0.019, 0.419, 0.022], 0.009, 0.002, ink)
    }
    if (k === 'rapier') {
      edge(
        b,
        [
          [0, 0.13, 0.035],
          [0, 0.24, 0.024],
          [0, 0.782, 0],
        ],
        steel,
        silver
      )
      b.rod([0, 0.14, 0], [0, 0.182, 0], 0.122, 0.03, gold, 2, 10)
      loop(b, 0.078, 0, 0, 0.087, 0.14, 0.013, gold)
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5
        b.rod(
          [0.117 * Math.cos(a), 0.136, 0.117 * Math.sin(a)],
          [0.038 * Math.cos(a + 0.8), 0.206, 0.038 * Math.sin(a + 0.8)],
          0.012,
          0.005,
          i % 2 ? ink : steel
        )
      }
      for (const s of sides) {
        loop(b, s * 0.047, 0.098, s * 0.075, 0.078, 0.083, 0.009, brass, 10)
        loop(b, s * 0.07, 0.128, 0.04, 0.064, 0.048, 0.009, steel, 8)
        b.ball(s * 0.119, 0.147, 0.025, 0.032, 0.042, 0.04, gem)
      }
    }
    if (k === 'cleaver') {
      edge(
        b,
        [
          [0, 0.12, 0.044],
          [0, 0.225, 0.078],
          [-0.02, 0.49, 0.091],
          [-0.04, 0.6, 0.134],
          [-0.026, 0.645, 0.109],
          [0.09, 0.719, 0],
        ],
        0x80332e,
        gem
      )
      for (let i = 0; i < 5; i++) {
        const y = 0.265 + i * 0.066
        b.rod([0.058, y, 0], [0.109, y + 0.084, 0], 0.03, 0, ink, 2, 4)
        for (const f of sides) {
          b.rod([0.052, y, 0.017 * f], [-0.031, y + 0.036, 0.024 * f], 0.009, 0.002, gem)
          b.rod([0.017, y + 0.015, 0.022 * f], [-0.016, y - 0.021, 0.025 * f], 0.007, 0.001, brass)
        }
      }
      for (const s of sides) {
        b.rod([s * 0.09, 0.134, 0], [s * 0.164, 0.208, 0], 0.039, 0.001, ink, 2, 4)
        b.rod([s * 0.077, 0.141, 0.031], [s * 0.15, 0.192, 0.011], 0.012, 0.001, gem)
      }
    }
    for (const s of sides) b.rod([0, 0.139, 0], [s * 0.135, 0.115, 0], 0.033, 0.014, trim)
  }
  const y = k === 'trident' ? 0.383 : 0.146
  b.box(0, y, 0, 0.089, 0.089, 0.077, trim, 2, 0, 0, 0.785)
  b.ball(0, y, 0.042, 0.067, 0.081, 0.053, gem, 2)
}

export const fabrics = {
  scout: [0x60804b, 0x915434],
  salt: [0xe6d3ab, 0x618c9f],
  boiler: [0x42393e, brass],
  veil: [0x334782, 0xaee7ff],
  reef: [0x235765, 0x4fd3be],
  basalt: [0x3a3445, 0x943831],
  ermine: [0x993459, ivory],
  eclipse: [0x402563, 0x9871b6],
  mail: [0x68768d, steel],
  plate: [0x737592, gold],
  hide: [0x713d28, 0xac7343],
}
export function cuirass(b, k, worn = false) {
  const [cloth, trim] = fabrics[k],
    jewel = treasures[k] ? glow(b, k) : gold
  const cloak = ['veil', 'ermine', 'salt'].includes(k)
  const tex = cloak || k === 'scout' || k === 'hide' ? 4 : 2
  b.rod([0, 0.082, 0], [0, 0.582, 0], 0.237, 0.33, cloth, tex, 8)
  b.rod([0, 0.54, 0], [0, 0.639, 0], 0.166, 0.197, trim, tex, 10)
  b.rod([0, 0.637, 0], [0, 0.642, 0], 0.158, 0.158, ink)
  b.rod([0, 0.087, 0], [0, 0.16, 0], 0.263, 0.276, ink)
  b.box(0, 0.122, 0.266, 0.137, 0.08, 0.025, gold, 2)
  b.box(0, 0.122, 0.282, 0.089, 0.044, 0.012, ink)
  if (cloak && !worn) {
    b.rod([0, 0.026, -0.162], [0, 0.565, -0.101], 0.384, 0.284, cloth, 4, 9)
    for (let i = -3; i <= 3; i++)
      b.rod([i * 0.123, 0.042, -0.106], [i * 0.096, 0.545, -0.145], 0.074, 0.039, trim, 4)
  }
  // The rear clasp sits over the cloak folds or directly on the backplate.
  const rear = cloak && !worn ? -0.486 : -0.307
  b.box(0, 0.36, rear, 0.147, 0.147, 0.043, ink, 2, 0, 0, Math.PI / 4)
  b.box(0, 0.36, rear - 0.023, 0.109, 0.109, 0.022, trim, 2, 0, 0, Math.PI / 4)
  b.ball(0, 0.36, rear - 0.044, 0.068, 0.098, 0.04, jewel)
  for (const s of sides) {
    const clasp = [0.047 * s, 0.389, rear]
    b.rod(clasp, [s * 0.183, 0.487, rear + 0.038], 0.026, 0.034, trim, tex)
    b.rod([s * 0.183, 0.487, rear + 0.038], [s * 0.316, 0.564, -0.155], 0.034, 0.035, trim, tex)
    b.rod([0, 0.16, rear + 0.033], [s * 0.117, 0.25, rear + 0.026], 0.014, 0.008, trim, tex)
    // The worn pauldrons pivot with the upper arms.
    if (!worn)
      for (let i = 0; i < 3; i++)
        b.ball(
          s * (0.32 + 0.018 * i),
          0.552 - i * 0.058,
          0,
          0.319 - i * 0.026,
          0.211,
          0.423,
          i === 1 ? trim : cloth,
          tex,
          0,
          0,
          -s * 0.3
        )
    b.rod([0, 0.326, 0.327], [s * 0.276, 0.562, 0.159], 0.021, 0.041, trim)
    if (k === 'scout' || k === 'hide') {
      b.box(s * 0.216, 0.13, 0.19, 0.169, 0.186, 0.124, trim, 3, 0, s * 0.5)
      b.box(s * 0.233, 0.178, 0.221, 0.18, 0.084, 0.096, 0xb56d3e, 3, 0, s * 0.5)
      b.ball(s * 0.264, 0.157, 0.265, 0.041, 0.041, 0.03, gold)
    }
    if (k === 'boiler') {
      if (!worn) {
        b.rod([s * 0.349, 0.57, 0], [s * 0.349, 0.797, 0], 0.082, 0.06, brass)
        b.rod([s * 0.349, 0.759, 0], [s * 0.349, 0.812, 0], 0.081, 0.081, ink)
      }
      for (let i = 0; i < 3; i++)
        b.box(s * (0.109 + i * 0.037), 0.249, 0.271 - i * 0.023, 0.019, 0.109, 0.027, jewel)
    }
    if (!worn && (k === 'basalt' || k === 'eclipse'))
      for (let i = 0; i < 3; i++) {
        const p = s * (0.264 + i * 0.066)
        b.rod(
          [p, 0.543, 0],
          [p * 1.32, 0.806 - i * 0.047, -0.03],
          0.075,
          0,
          k === 'basalt' ? ink : trim,
          2,
          4
        )
        b.ball(p, 0.558, 0.204, 0.04, 0.038, 0.033, jewel)
      }
    if (k === 'ermine' || k === 'veil')
      for (let i = 0; i < 5; i++) {
        const x = s * (0.1 + i * 0.074)
        if (k === 'ermine') b.ball(x, 0.509 + i * 0.022, 0.279 - i * 0.042, 0.16, 0.177, 0.158, ivory)
        else
          b.rod(
            [x, 0.56, 0.26 - i * 0.035],
            [x * 1.23, 0.324 + i * 0.029, 0.237 - i * 0.027],
            0.054,
            0,
            trim,
            2,
            4
          )
      }
    if (k === 'salt')
      for (let i = 0; i < 4; i++)
        b.rod(
          [0, 0.2 + i * 0.064, 0.304],
          [s * 0.243, 0.317 + i * 0.064, 0.184],
          0.031,
          0.046,
          i % 2 ? ivory : cloth,
          4
        )
  }
  if (k === 'reef' || k === 'mail')
    for (let j = 0; j < 3; j++)
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.29,
          r = 0.27 + j * 0.022
        b.ball(
          r * Math.sin(a),
          0.204 + j * 0.082,
          r * Math.cos(a),
          0.121,
          0.15,
          0.061,
          (i + j) % 2 ? trim : cloth,
          2,
          0,
          a
        )
      }
  if (k === 'plate' || k === 'basalt')
    for (let i = 0; i < 3; i++)
      b.rod([0, 0.166 + 0.065 * i, 0], [0, 0.227 + 0.065 * i, 0], 0.31 + i * 0.016, 0.295 + i * 0.015, cloth)
  loop(b, 0, 0.4, 0.334, 0.101, 0.105, 0.017, gold, k === 'eclipse' ? 8 : 4)
  b.ball(0, 0.406, 0.344, 0.127, 0.153, 0.078, jewel, 2)
  if (k === 'boiler') for (let i = -1; i <= 1; i++) b.box(i * 0.035, 0.409, 0.38, 0.014, 0.125, 0.01, ink)
  if (k === 'eclipse') b.ball(0.021, 0.42, 0.368, 0.119, 0.134, 0.082, ink)
}
function jewel(b, k, c) {
  const neck = treasures[k][1] === 'neck',
    trim = ['tide', 'lens', 'iris', 'star', 'anvil'].includes(k) ? steel : gold
  const y = neck ? 0.18 : 0.47
  if (neck) {
    for (const s of sides)
      for (let i = 0; i < 8; i++)
        loop(b, s * (0.041 + 0.034 * i), 0.24 + 0.066 * i, 0, 0.032, 0.046, 0.012, i % 2 ? trim : brass, 6)
  } else {
    loop(b, 0, 0.248, 0, 0.22, 0.21, k === 'anvil' ? 0.063 : 0.045, trim, k === 'anvil' ? 8 : 16)
    loop(b, 0, 0.248, 0.039, 0.22, 0.21, 0.012, k === 'seedling' ? 0x5c9635 : brass)
    for (const s of sides)
      for (let j = 0; j < 3; j++)
        b.ball(s * (0.139 + j * 0.037), 0.403 - j * 0.043, 0.048, 0.05, 0.048, 0.043, c)
  }
  if (k === 'iris') {
    b.ball(0, y, 0, 0.411, 0.217, 0.135, ivory, 2, 0, 0, 0, 1)
    b.ball(0, y, 0.067, 0.172, 0.179, 0.056, c)
    b.ball(0, y, 0.095, 0.049, 0.151, 0.03, ink)
  } else if (k === 'penny') {
    b.rod([0, y, -0.03], [0, y, 0.075], 0.147, 0.147, brass, 2, 10)
    loop(b, 0, y, 0.079, 0.128, 0.128, 0.019, gold, 10)
    b.box(0, y, 0.086, 0.093, 0.093, 0.025, c, 2, 0, 0, 0.785)
  } else if (k === 'anvil') {
    b.box(0, y, 0, 0.33, 0.16, 0.182, ink, 2)
    for (const i of [-1, 0, 1]) b.box(i * 0.108, y, 0.104, 0.071, 0.079, 0.031, i ? trim : c, 2, 0, 0, 0.785)
  } else if (k === 'magnet') {
    for (const s of sides) {
      b.rod([0, y - 0.104, 0], [s * 0.119, y + 0.064, 0], 0.047, 0.074, ink, 2, 4)
      b.box(s * 0.119, y + 0.088, 0, 0.132, 0.058, 0.122, trim, 2)
    }
    b.ball(0, y + 0.064, 0, 0.098, 0.154, 0.109, c)
  } else {
    const n = k === 'lens' ? 6 : k === 'star' ? 8 : 4
    loop(b, 0, y, 0, 0.137, 0.137, 0.023, trim, n)
    if (k === 'seedling' || k === 'tide')
      for (const s of sides)
        for (let j = 0; j < 3; j++)
          b.ball(
            s * (0.141 + 0.033 * j),
            y - 0.014 - j * 0.048,
            0,
            0.083,
            0.17,
            0.058,
            c,
            2,
            0,
            0,
            -s * (k === 'tide' ? 1.3 : 0.72)
          )
    if (k === 'crownfire' || k === 'coal')
      for (let i = -2; i <= 2; i++)
        b.rod(
          [i * 0.073, y - 0.073, 0],
          [i * 0.099, y + 0.217 - 0.06 * Math.abs(i), 0],
          0.054,
          0,
          i % 2 ? c : gold
        )
    if (k === 'star')
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        b.rod([0, y, 0], [0.233 * Math.cos(a), y + 0.179 * Math.sin(a), 0], 0.076, 0, trim, 2, 4)
      }
    b.ball(0, y, 0.029, 0.222, 0.264, 0.146, c, 2)
    if (k === 'lens' || k === 'star') b.ball(0, y, 0.088, 0.13, 0.15, 0.066, k === 'star' ? ink : silver, 2)
  }
  b.ball(-0.032, y + 0.04, 0.108, 0.039, 0.045, 0.029, silver)
}

export function charm(b, k) {
  const c = glow(b, k)
  if (['neck', 'ring'].includes(treasures[k][1])) return jewel(b, k, c)
  if (k === 'bell') {
    loop(b, 0, 0.618, 0, 0.071, 0.093, 0.022, gold)
    b.rod([0, 0.147, 0], [0, 0.496, 0], 0.285, 0.138, brass, 2, 10)
    b.ball(0, 0.48, 0, 0.282, 0.202, 0.282, gold, 2)
    for (const [y, r] of [
      [0.11, 0.321],
      [0.202, 0.275],
      [0.403, 0.19],
    ])
      b.rod([0, y, 0], [0, y + 0.032, 0], r, r, y === 0.11 ? gold : c)
    b.ball(0, 0.083, 0, 0.157, 0.165, 0.157, ink)
    b.box(0, 0.31, 0.232, 0.096, 0.096, 0.022, c, 2, 0, 0, 0.785)
  } else if (k === 'wind') {
    b.box(0, 0.321, 0, 0.42, 0.48, 0.074, ivory, 4)
    for (const s of sides) {
      b.rod([-0.29, 0.32 + s * 0.249, 0], [0.29, 0.32 + s * 0.249, 0], 0.072, 0.072, brass)
      for (let i = 0; i < 3; i++)
        b.rod(
          [s * 0.033, 0.295 - i * 0.032, 0.066],
          [s * (0.298 - i * 0.051), 0.471 - i * 0.091, 0.066],
          0.039,
          0,
          0x36ae98
        )
    }
    b.ball(0, 0.283, 0.07, 0.132, 0.174, 0.092, c, 2)
  } else if (k === 'mirror') {
    b.rod([0, 0.018, 0], [0, 0.351, 0], 0.04, 0.027, gold)
    loop(b, 0, 0.462, 0, 0.217, 0.272, 0.041, gold)
    b.ball(0, 0.462, 0, 0.432, 0.551, 0.1, c, 2, 0, 0, 0, 1)
    for (const x of [-0.048, 0.017])
      b.rod([x - 0.087, 0.364, 0.056], [x + 0.088, 0.591, 0.056], 0.014, 0.014, silver)
    b.ball(0, 0.192, 0.036, 0.114, 0.106, 0.062, c)
  } else {
    b.rod([0, 0.02, 0], [0, 0.409, 0], 0.052, 0.036, ink)
    for (let i = 0; i < 4; i++)
      b.rod([0, 0.061 + i * 0.075, 0], [0, 0.078 + i * 0.075, 0], 0.056, 0.056, brass)
    if (k === 'shard') {
      for (const s of [-1, 0, 1]) b.rod([0, 0.329, 0], [s * 0.198, s ? 0.606 : 0.831, 0], 0.101, 0, c, 2, 5)
      b.rod([0, 0.271, 0], [0, 0.397, 0], 0.056, 0.122, steel)
    } else {
      for (let i = 0; i < 3; i++)
        loop(b, 0, 0.421 + i * 0.086, 0, 0.112 + i * 0.046, 0.134, 0.018, i === 1 ? c : gold)
      b.rod([0.064, 0.762, 0.06], [-0.061, 0.492, 0.06], 0.019, 0.052, c, 2, 4)
      b.rod([0.064, 0.532, 0.06], [-0.053, 0.342, 0.06], 0.057, 0, c, 2, 4)
    }
  }
}
