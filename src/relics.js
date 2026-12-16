const silver = 0xb8d5ed,
  cobalt = 0x253650,
  ice = [0.17, 1.15, 1.56],
  frost = 0xe9ffff
const gold = 0xffba45,
  bronze = 0xac5c25,
  sun = [1.55, 0.61, 0.09],
  obsidian = 0x332a39

// Build continuous facets along an asymmetric blade cross section.
// Rows store height, center offset, half width and thickness.
function facets(b, rows, profile) {
  for (let i = 1; i < rows.length; i++) {
    function at(j, k) {
      const [y, x, w, h] = rows[j],
        [u, v] = profile[k]
      return [x + w * u, y, h * v]
    }
    for (let j = 1; j < profile.length; j++) {
      const color = profile[j][2]
      b.quad(at(i - 1, j - 1), at(i - 1, j), at(i, j), at(i, j - 1), color, Array.isArray(color) ? 5 : 2)
    }
  }
}
function trim(b, path, color, start, end) {
  for (let j = 1; j < path.length; j++) {
    const rad = (i) => start + ((end - start) * i) / (path.length - 1)
    b.rod(path[j - 1], path[j], rad(j - 1), rad(j), color, 2, 6)
    if (j < path.length - 1) b.ball(...path[j], rad(j) * 2.1, rad(j) * 2.1, rad(j) * 2.1, color, 2)
  }
}
export function glassSaber(b) {
  const rows = [
    [0.122, 0, 0.042, 0.017],
    [0.187, 0, 0.059, 0.02],
    [0.239, 0.001, 0.038, 0.015],
    [0.322, 0.002, 0.036, 0.014],
    [0.431, 0.009, 0.034, 0.014],
    [0.531, 0.026, 0.036, 0.014],
    [0.597, 0.048, 0.04, 0.013],
    [0.667, 0.083, 0.036, 0.011],
    [0.723, 0.135, 0.019, 0.009],
    [0.771, 0.197, 0, 0],
  ]
  facets(b, rows, [
    [-1, 0],
    [-0.82, 0.47, frost],
    [-0.21, 0.98, 0x54d9ff],
    [0.05, 1, 0x1063a3],
    [0.21, 0.9, ice],
    [0.62, 0.61, 0x1e93cb],
    [1, 0, 0xa9faff],
  ])
  for (let i = 2; i < rows.length - 2; i++) {
    const [y, x, w, h] = rows[i]
    b.rod([x - w * 0.67, y, h * 0.83], [x - w * 0.15, y + 0.025, h + 0.001], 0.0027, 0, ice, 5)
  }
  // Knuckle bow and three swept fins frame a faceted, luminous teardrop.
  trim(
    b,
    [
      [0, 0.119, 0],
      [-0.117, 0.136, 0],
      [-0.159, 0.081, 0.003],
      [-0.164, -0.036, 0.013],
      [-0.084, -0.134, 0],
      [0, -0.149, 0],
    ],
    silver,
    0.022,
    0.012
  )
  trim(
    b,
    [
      [0, 0.123, 0.009],
      [-0.092, 0.164, 0.01],
      [-0.142, 0.157, 0.01],
      [-0.184, 0.129, 0],
    ],
    cobalt,
    0.043,
    0.002
  )
  for (let j = 0; j < 3; j++) {
    const a = 0.199 - 0.05 * j
    trim(
      b,
      [
        [0.008, 0.124, 0.013],
        [a * 0.52, 0.153 + j * 0.018, 0],
        [a * 0.83, 0.19 + j * 0.02, 0],
        [a, 0.252 + j * 0.012, 0],
      ],
      j === 1 ? 0x4188a3 : silver,
      0.028,
      0.001
    )
  }
  b.ball(0, 0.138, 0.027, 0.155, 0.167, 0.065, cobalt, 2)
  b.ball(0, 0.142, 0.052, 0.096, 0.141, 0.057, silver, 2)
  b.ball(0, 0.143, 0.071, 0.066, 0.113, 0.042, ice, 2)
  b.ball(-0.01, 0.163, 0.089, 0.021, 0.039, 0.017, frost, 5)
  b.ball(0, -0.159, 0, 0.124, 0.104, 0.11, cobalt)
}
export function sunsteel(b) {
  // Split prongs around a floating sliver of sunlight.
  for (const side of [-1, 1]) {
    const rows = [
      [0.149, 0.043, 0.045],
      [0.23, 0.051, 0.054],
      [0.256, 0.047, 0.036],
      [0.46, 0.04, 0.03],
      [0.53, 0.055, 0.049],
      [0.596, 0.06, 0.022],
      [0.698, 0.054, 0.025],
      [0.82, 0.013, 0],
    ].map(([y, x, w]) => [y, x * side, w, 0.019])
    facets(b, rows, [
      [-1, 0],
      [-0.72, 0.45, gold],
      [0, 1, side < 0 ? 0xb16f36 : 0x432333],
      [0.63, 0.6, side < 0 ? obsidian : bronze],
      [1, 0, gold],
    ])
    for (let i = 0; i < 4; i++) {
      const y = 0.27 + i * 0.049
      trim(
        b,
        [
          [0.055 * side, y + 0.026, 0.02],
          [0.032 * side, y + 0.013, 0.021],
          [0.054 * side, y, 0.02],
        ],
        sun,
        0.003,
        0.002
      )
    }
    trim(
      b,
      [
        [0, 0.139, 0],
        [side * 0.153, 0.106, 0],
        [side * 0.225, 0.189, 0],
      ],
      bronze,
      0.051,
      0.001
    )
    trim(
      b,
      [
        [0, 0.169, 0.033],
        [side * 0.152, 0.126, 0.021],
        [side * 0.218, 0.189, 0],
      ],
      gold,
      0.014,
      0.002
    )
    trim(
      b,
      [
        [side * 0.044, 0.15, 0.008],
        [side * 0.128, 0.19, 0.005],
        [side * 0.158, 0.246, 0],
      ],
      gold,
      0.027,
      0.002
    )
    b.rod([side * 0.153, 0.112, 0.01], [side * 0.174, 0.043, 0.014], 0.026, 0.001, bronze)
  }
  b.rod([0, 0.206, 0], [0, 0.53, 0], 0.007, 0.002, sun, 5)
  b.ball(0, 0.638, 0, 0.058, 0.222, 0.034, sun, 5)
  b.rod([0, 0.153, -0.04], [0, 0.153, 0.05], 0.109, 0.083, obsidian, 2, 8)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    b.rod(
      [0.059 * Math.cos(a), 0.153 + 0.059 * Math.sin(a), 0.049],
      [0.12 * Math.cos(a), 0.153 + 0.12 * Math.sin(a), 0.031],
      0.014,
      0.002,
      gold
    )
  }
  b.ball(0, 0.153, 0.052, 0.127, 0.127, 0.063, gold, 2)
  b.ball(0, 0.153, 0.073, 0.09, 0.09, 0.046, sun, 5)
}
export function ashAxe(b) {
  b.rod([0, 0.07, 0], [0, 0.681, 0], 0.036, 0.028, 0x99572c, 3)
  for (let j = 0; j < 9; j++)
    b.rod([0, 0.118 + 0.032 * j, 0], [0, 0.143 + 0.032 * j, 0], 0.038, 0.038, j % 4 ? 0x492322 : bronze)
  for (const side of [-1, 1]) {
    const profile = [
      [0.346, 0.171, 0.0001],
      [0.452, 0.143, 0.081],
      [0.494, 0.116, 0.12],
      [0.58, 0.12, 0.124],
      [0.651, 0.132, 0.084],
      [0.721, 0.168, 0.0001],
    ]
    facets(
      b,
      profile.map(([y, x, w]) => [y, x * side, w, 0.037]),
      [
        [-1, 0],
        [-0.79, 0.42, silver],
        [0, 1, 0x636880],
        [0.79, 0.42, 0x333646],
        [1, 0, 0xe9eafe],
      ]
    )
    for (let j = 0; j < 3; j++) b.ball(side * (0.06 + j * 0.046), 0.545, 0.044, 0.024, 0.024, 0.014, gold)
  }
  for (const y of [0.419, 0.617]) b.rod([0, y, 0], [0, y + 0.053, 0], 0.066, 0.062, bronze, 2)
  b.rod([0, 0.67, 0], [0, 0.785, 0], 0.042, 0, silver)
  b.box(0, 0.551, 0.031, 0.112, 0.112, 0.036, bronze, 2, 0, 0, 0.785)
  b.box(0, 0.551, 0.052, 0.074, 0.074, 0.036, obsidian, 2, 0, 0, 0.785)
}
export function flask(b, k, held = false) {
  const liquid = k === 'heal' ? [1.3, 0.072, 0.114] : k === 'ether' ? [0.089, 0.52, 1.38] : [0.47, 1.13, 0.21]
  const form = [
    [0.01, 0.12],
    [0.052, 0.167],
    [0.23, 0.213],
    [0.32, 0.166],
    [0.39, 0.076],
    [0.498, 0.076],
  ]
  for (let j = 1; j < form.length; j++)
    b.rod(
      [0, form[j - 1][0], 0],
      [0, form[j][0], 0],
      form[j - 1][1],
      form[j][1],
      j === 5 ? 0x9eacb2 : liquid,
      2,
      10
    )
  for (const y of [0.017, 0.296, 0.446]) {
    const w = y < 0.05 ? 0.163 : y > 0.4 ? 0.101 : 0.187
    b.rod([0, y, 0], [0, y + 0.035, 0], w, w, gold, 2, 10)
  }
  b.ball(0, 0.211, 0.217, 0.122, 0.14, 0.048, bronze, 2)
  b.box(0, 0.215, 0.239, 0.066, 0.066, 0.014, frost, 5, 0, 0, 0.785)
  b.rod([-0.103, 0.258, 0.191], [-0.087, 0.335, 0.126], 0.018, 0.012, frost, 5)
  if (!held) b.rod([0, 0.465, 0], [0, 0.573, 0], 0.055, 0.067, 0xb97944, 3)
  else {
    b.rod([0, 0.498, 0], [0, 0.502, 0], 0.061, 0.061, 0x120e19, 5, 10)
    b.ball(-0.016, 0.504, 0.021, 0.063, 0.003, 0.019, liquid, 5)
  }
}
export function trinket(b, k) {
  if (k === 'pearl') {
    b.ball(0, 0.215, 0, 0.43, 0.43, 0.43, 0xf0dbf9, 2, 0, 0, 0, 1)
    return
  }
  const size = k === 'ring' ? 0.194 : 0.298
  for (let i = 0; i < 16; i++) {
    const p = (j) => [size * Math.sin((j * Math.PI) / 8), size * (1 + Math.cos((j * Math.PI) / 8)) + 0.024, 0]
    b.rod(p(i), p(i + 1), 0.033, 0.033, gold)
  }
  const y = k === 'ring' ? size * 2 : 0.089
  b.ball(0, y, 0.04, 0.253, 0.227, 0.156, bronze, 2)
  b.ball(0, y, 0.12, 0.182, 0.155, 0.088, k === 'ring' ? [1.23, 0.046, 0.084] : ice, 2)
}
