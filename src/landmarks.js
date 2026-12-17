// All reliefs are built facing local +Z and set into the actual masonry.
const sides = [-1, 1],
  gold = 0xe2ac52,
  iron = 0x362e31,
  rim = 0x92806a,
  green = 0x456752
const fire = [1.72, 0.312, 0.037],
  ice = [0.4, 1.31, 1.71],
  blood = [1.68, 0.06, 0.133],
  pale = [1.47, 0.832, 0.334]
function relief(b, x, z, u, v) {
  const point = ([a, y, d]) => [x - v * a - u * d, y, z + u * a - v * d]
  const turn = Math.atan2(-u, -v)
  const box = (a, y, d, w, h, t, col, k = 2, twist = 0) =>
    b.box(...point([a, y, d]), w, h, t, col, k, 0, turn, twist)
  const rod = (a, c, r, t, col, k = 2, n = 6) => b.rod(point(a), point(c), r, t, col, k, n)
  const ball = (a, y, d, w, h, t, col, k = 4) => b.ball(...point([a, y, d]), w, h, t, col, k, 0, turn, 0, 1)
  const circle = (y, d, r, w, col, n = 12) => {
    const p = (i) => [Math.cos((i * 6.283185) / n) * r, y + Math.sin((i * 6.283185) / n) * r, d]
    for (let i = 0; i < n; i++) rod(p(i), p(i + 1), w, w, col, 2, 5)
  }
  return { box, rod, ball, circle }
}
function skull({ box, ball }, a, y, d) {
  ball(a, y, d, 0.434, 0.413, 0.364, 0xeacda4)
  box(a, y - 0.132, d + 0.045, 0.248, 0.203, 0.206, 0xd0ba92)
  for (const s of sides) {
    ball(a + s * 0.093, y - 0.02, d + 0.153, 0.128, 0.133, 0.055, 0x231922)
    box(a + s * 0.025, y - 0.092, d + 0.153, 0.034, 0.062, 0.028, iron)
    box(a + s * 0.051, y - 0.198, d + 0.151, 0.021, 0.061, 0.038, iron)
  }
}
export function landmark(b, x, z, u, v, depth, r, cask = true) {
  const rel = relief(b, x, z, u, v),
    { box, rod, ball, circle } = rel
  if (depth === 1) {
    // Keep the shield even where the floor is clear.
    if (cask) {
      for (let i = 0; i < 2; i++)
        rod(
          [0, 0.05 + i * 0.55, 0.6],
          [0, 0.6 + i * 0.55, 0.6],
          i ? 0.466 : 0.393,
          i ? 0.393 : 0.466,
          0x956041,
          3,
          11
        )
      for (const y of [0.17, 0.461, 0.689, 1.03])
        rod(
          [0, y, 0.6],
          [0, y + 0.056, 0.6],
          y < 0.3 || y > 0.92 ? 0.43 : 0.479,
          y < 0.3 || y > 0.92 ? 0.43 : 0.479,
          iron,
          2,
          11
        )
    }
    circle(2.47, 0.235, 0.551, 0.049, rim)
    ball(0, 2.47, 0.19, 1.105, 1.105, 0.221, 0x903529)
    ball(0, 2.47, 0.313, 0.345, 0.345, 0.139, gold)
  } else if (depth === 2) {
    box(0, 2.22, 0.118, 1.87, 3.4, 0.112, 0x292422)
    for (let j = 0; j < 4; j++) {
      const y = 0.698 + j * 0.776
      box(0, y, 0.298, 1.932, 0.154, 0.529, 0xcfbaa3, 0)
      for (let i = -1; i <= 1; i++)
        if (i === 0 || r() < 0.67) skull(rel, i * 0.56, y + 0.342, 0.334)
        else
          for (let l = 0; l < 2; l++)
            rod(
              [i * 0.56 - 0.188, y + 0.163 + l * 0.183, 0.326],
              [i * 0.56 + 0.181, y + 0.216 + l * 0.136, 0.363],
              0.052,
              0.061,
              0xe0d5be
            )
    }
    for (const s of sides) box(s * 0.954, 2.19, 0.212, 0.144, 3.41, 0.419, 0xb7a483, 0)
    box(0, 3.92, 0.198, 2.13, 0.23, 0.51, 0xc1ad9c, 0)
  } else if (depth === 3) {
    box(0, 2.14, 0.184, 1.733, 2.86, 0.226, iron)
    box(0, 2.013, 0.31, 1.339, 1.88, 0.034, fire, 5)
    for (let i = -3; i <= 3; i++) box(i * 0.206, 2.062, 0.373, 0.105, 2.05, 0.113, 0x352328)
    for (const y of [1.02, 1.63, 2.75, 3.05]) box(0, y, 0.406, 1.604, 0.091, 0.13, rim)
    for (const s of sides) {
      rod([s * 0.972, 0.12, 0.33], [s * 0.972, 4.93, 0.33], 0.151, 0.151, 0x915535)
      for (const y of [0.684, 3.47, 4.35])
        rod([s * 0.972, y, 0.33], [s * 0.972, y + 0.169, 0.33], 0.192, 0.192, iron)
    }
    for (let i = -2; i <= 2; i++) ball(i * 0.327, 3.327, 0.315, 0.097, 0.097, 0.079, gold)
  } else if (depth === 4) {
    // Leaded lancet, with a diamond of luminous glass at its centre.
    for (let i = -4; i <= 4; i++) {
      const h = 3.427 - Math.abs(i) * 0.237
      box(i * 0.178, 1.024 + h / 2, 0.155, 0.153, h, 0.07, i % 2 ? 0x325ca3 : 0x2f8fb5)
    }
    for (const s of sides) {
      box(s * 0.879, 2.15, 0.219, 0.19, 2.725, 0.36, 0xcfe8f3, 0)
      rod([s * 0.89, 3.469, 0.239], [0, 4.612, 0.239], 0.141, 0.132, 0xf0f3ff)
      for (let i = 0; i < 3; i++) {
        rod([0, 1.148 + i * 0.979, 0.256], [s * 0.718, 1.661 + i * 0.979, 0.256], 0.033, 0.033, 0x9fb9cf)
        rod([s * 0.718, 1.661 + i * 0.979, 0.256], [0, 2.127 + i * 0.979, 0.256], 0.033, 0.033, 0x9fb9cf)
      }
    }
    box(0, 2.658, 0.31, 0.442, 0.442, 0.067, ice, 5, 0.785)
    box(0, 0.943, 0.247, 2.066, 0.239, 0.482, 0xc5dfef, 0)
  } else if (depth === 5) {
    box(0, 2.15, 0.19, 1.166, 2.318, 0.181, 0x294b47, 0)
    circle(2.586, 0.345, 0.461, 0.053, 0x84ae85)
    for (const s of sides) {
      rod([s * 0.617, 0.31, 0.3], [s * 0.617, 3.383, 0.3], 0.102, 0.09, 0x83a194)
      rod([s * 0.6, 3.34, 0.31], [0, 3.912, 0.31], 0.132, 0.136, 0x799989)
      rod([0, 1.621, 0.339], [s * 0.359, 2.073, 0.339], 0.042, 0.021, 0xbfd392)
      for (let i = 0; i < 4; i++) {
        const px = s * (0.68 + r() * 0.35),
          h = 2.64 * r() + 1.36
        rod([px, 4.97, 0.281], [px - s * 0.281, 4.97 - h, 0.417], 0.071, 0.023, green, 3)
        for (let j = 1; j <= 5; j++)
          ball(
            px - s * j * 0.051 + (j % 2 ? 0.084 : -0.084),
            4.98 - (h * j) / 5,
            0.473,
            0.269,
            0.32,
            0.093,
            j % 2 ? 0x569452 : green
          )
      }
    }
    ball(0, 2.594, 0.318, 0.333, 0.368, 0.222, [0.21, 1.53, 0.784])
    for (let i = 0; i < 6; i++)
      ball(r() * 1.66 - 0.83, 0.046, 0.611 + r() * 0.333, 0.334, 0.049, 0.32, 0x6a993d)
  } else if (depth === 6) {
    for (let i = -3; i <= 3; i++) {
      const h = 0.81 + r() * 2.022
      rod([i * 0.283, 0.126, 0.312], [i * 0.289, h, 0.306], 0.27, 0.205, 0x46383b, 0)
      rod([i * 0.289, h, 0.306], [i * 0.289, h + 0.077, 0.306], 0.211, 0.212, fire, 5)
      rod([i * 0.289, h + 0.077, 0.306], [i * 0.336, h + 0.531, 0.291], 0.221, 0.028, 0x281d29)
      rod([i * 0.283, 5.38, 0.312], [i * 0.316, 4.68 - r() * 0.811, 0.319], 0.252, 0.006, 0x332431, 0)
    }
  } else if (depth === 7) {
    // A gilded reliquary and six lit beeswax tapers.
    box(0, 2.382, 0.24, 1.55, 3.568, 0.178, 0x4b283e, 4)
    for (const s of sides) {
      box(s * 0.73, 2.369, 0.364, 0.081, 3.538, 0.093, gold)
      for (const y of [0.741, 3.993]) box(s * 0.72, y, 0.438, 0.219, 0.219, 0.09, gold, 2, 0.785)
      for (let i = 0; i < 3; i++) {
        const px = s * (0.351 + i * 0.222),
          y = 1.392 + i * 0.218
        rod([s * 0.402, 1.003, 0.404], [px, y, 0.584], 0.047, 0.041, gold)
        rod([px, y, 0.584], [px, y + 0.352, 0.584], 0.069, 0.066, 0xfff5d6)
        rod([px, y + 0.35, 0.584], [px - 0.013, y + 0.514, 0.584], 0.055, 0.006, pale, 5)
      }
    }
    circle(2.973, 0.414, 0.557, 0.056, gold)
    ball(0, 2.975, 0.346, 1.076, 1.076, 0.109, 0x905c9b)
    box(0, 2.973, 0.46, 0.444, 0.444, 0.068, 0xf2efee, 2, 0.785)
    box(0, 2.973, 0.515, 0.208, 0.208, 0.048, [1.52, 0.57, 1.38], 5, 0.785)
  } else if (depth === 9) {
    for (let j = 0; j < 7; j++) {
      const a = r() * 1.67 - 0.84,
        h = 0.6 + r() * 2.61,
        w = 0.19 + r() * 0.29
      rod([a * 0.86, 0.01, 0.25], [a, h, 0.437], 0.127, 0.065, 0xfac689, 4)
      rod([a, h, 0.437], [a, h + w * 0.78, 0.437], w, w * 0.31, j % 2 ? 0xc83943 : 0x784055, 4, 9)
      rod([a, h - 0.045, 0.437], [a, h, 0.437], w * 0.86, w, [0.86, 1.45, 0.23], 5)
    }
  } else if (depth === 10) {
    for (const [y, radius] of [
      [1.33, 0.46],
      [2.736, 0.716],
      [3.932, 0.374],
    ]) {
      circle(y, 0.36, radius, 0.086, gold)
      circle(y, 0.36, 0.131, 0.043, rim)
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8,
          dx = Math.cos(a),
          dy = Math.sin(a)
        box(dx * radius * 1.166, y + dy * radius * 1.166, 0.36, 0.18, 0.128, 0.187, gold, 2, a)
        if (i % 2 === 0) rod([0, y, 0.36], [dx * radius, y + dy * radius, 0.36], 0.048, 0.047, iron)
      }
      ball(0, y, 0.417, 0.172, 0.171, 0.094, pale, 5)
    }
  } else if (depth === 11) {
    for (let j = 0; j < 5; j++)
      for (let i = -1; i < 2; i++) {
        const px = i * 0.635 + ((j % 2) - 0.5) * 0.33,
          y = 0.91 + j * 0.575
        for (let n = 0; n < 6; n++) {
          const a = (n * Math.PI) / 3
          box(px + 0.306 * Math.cos(a), y + 0.306 * Math.sin(a), 0.36, 0.097, 0.397, 0.3, 0xec9421, 2, a)
        }
        if (r() < 0.56) ball(px, y, 0.4, 0.53, 0.584, 0.491, [1.54, 0.57, 0.033], 5)
        if (j === 0) rod([px, y, 0.364], [px, 0.066 + r() * 0.49, 0.366], 0.137, 0.012, 0xffb812)
      }
  } else if (depth === 12) {
    for (const radius of [0.487, 0.813]) circle(2.721, 0.34, radius, 0.023, ice, 16)
    ball(0, 2.721, 0.359, 0.715, 0.741, 0.63, 0x141535)
    for (let j = 0; j < 9; j++) {
      const a = j * 2.399
      ball(0.81 * Math.cos(a), 2.721 + 0.81 * Math.sin(a), 0.365, 0.177, 0.177, 0.163, j % 2 ? gold : ice, 5)
      const x = r() * 1.744 - 0.872
      rod([x, 0.021, 0.41], [x + r() * 0.31, 0.32 + r() * 0.99, 0.483], 0.115, 0.004, j % 2 ? 0x47529f : ice)
    }
  } else {
    box(0, 2.384, 0.192, 1.832, 3.984, 0.122, 0x211622)
    circle(2.642, 0.34, 0.735, 0.042, gold)
    for (let i = -2; i <= 2; i++) {
      const px = 0.282 * i
      rod(
        [px * 0.731, 2.345, 0.37],
        [px, 2.853 + (i % 2 ? 0 : 0.276), 0.37],
        0.134,
        0.002,
        i % 2 ? gold : blood
      )
    }
    box(0, 2.221, 0.351, 1.024, 0.116, 0.16, gold)
    for (const s of sides)
      for (let i = 0; i < 3; i++) {
        rod(
          [s * (0.621 + i * 0.168), 0.151, 0.387],
          [s * (0.756 + i * 0.163), 1.43 + i * 0.83, 0.34],
          0.142,
          0.014,
          iron
        )
        box(s * 0.831, 3.654 - i * 0.448, 0.296, 0.159, 0.159, 0.082, blood, 5, 0.785)
      }
  }
}
export function gate(b, x, z, depth, r) {
  const { box, rod, ball, circle } = relief(b, x, z, 0, -1)
  if (depth === 3) {
    box(0, 3.975, 0, 5.677, 1.326, 0.87, iron)
    for (const y of [3.341, 4.621]) {
      box(0, y, 0.416, 5.624, 0.157, 0.187, 0x9e5732)
      for (let i = -6; i <= 6; i++) ball(i * 0.423, y, 0.546, 0.096, 0.096, 0.103, rim)
    }
    for (const s of sides) {
      box(1.57 * s, 2.497, 0, 0.622, 5, 0.878, iron)
      for (let i = 0; i < 9; i++)
        box(1.57 * s, 0.361 + i * 0.403, 0.471, 0.507, 0.257, 0.089, 0xd98626, 2, s * 0.364)
      rod([2.18 * s, 0, 0.312], [2.18 * s, 5.32, 0.312], 0.22, 0.222, 0x954928)
      for (let i = 1; i < 5; i++) box(2.18 * s, i, 0.329, 0.565, 0.163, 0.529, iron)
    }
    circle(3.966, 0.571, 0.531, 0.097, gold)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      box(0.596 * Math.sin(a), 3.966 + 0.596 * Math.cos(a), 0.617, 0.141, 0.177, 0.179, rim, 2, -a)
    }
    box(0, 3.966, 0.59, 0.419, 0.419, 0.173, fire, 5, 0.785)
  } else if (depth === 6 || depth === 8) {
    for (const s of sides) {
      for (let j = 0; j < 4; j++) {
        const px = s * (1.497 + j * 0.339),
          h = 4.596 - j * 0.553
        rod([px, 0, 0], [px, h, 0], 0.327, 0.22, 0x3b2837, 0)
        rod([px, h, 0], [px * 0.87, h + 0.819, 0], 0.23, 0, 0x382436)
        for (let i = 0; i < 4; i++)
          box(px, 0.83 + i * 0.825, 0.27, 0.118, 0.118, 0.046, depth === 6 ? fire : blood, 5, 0.785)
      }
      rod([1.684 * s, 3.11, 0.392], [0, 4.744, 0.392], 0.19, 0.121, depth === 8 ? gold : iron)
    }
    box(0, 4.239, 0.642, 0.472, 0.472, 0.146, depth === 8 ? blood : fire, 5, 0.785)
  } else {
    const col = depth === 5 ? 0x71918d : 0xe7e0d5
    for (const s of sides) {
      for (const d of [0, 0.26]) {
        rod([s * (1.441 + d), 0, 0.217 - d], [s * (1.441 + d), 3.18, 0.217 - d], 0.195, 0.172, col, 0, 9)
        for (const y of [0.21, 0.487, 3.1])
          rod(
            [s * (1.441 + d), y, 0.217 - d],
            [s * (1.441 + d), y + 0.157, 0.217 - d],
            0.251,
            0.248,
            depth === 7 ? gold : col
          )
      }
      let last = [s * 1.571, 3.1, 0]
      for (let i = 1; i <= 7; i++) {
        const a = i / 7,
          p = [s * 1.571 * (1 - a * a), 3.1 + 2.1 * a, 0]
        rod(last, p, 0.228, 0.228, col, 0)
        rod([last[0], last[1], 0.218], [p[0], p[1], 0.218], 0.047, 0.047, depth === 7 ? gold : rim)
        last = p
      }
    }
    circle(4.293, 0.166, 0.39, 0.052, depth === 7 ? gold : col)
    box(
      0,
      4.293,
      0.24,
      0.242,
      0.242,
      0.071,
      depth === 4 ? ice : depth === 5 ? [0.17, 1.6, 0.71] : pale,
      5,
      0.785
    )
  }
  if (depth === 4 || depth === 5)
    for (let i = -7; i <= 7; i++) {
      const h = r() * 1.238 + 0.398
      rod(
        [i * 0.36, 5.433, 0.512],
        [i * 0.36 + 0.06, 5.433 - h, 0.521],
        depth === 4 ? 0.129 : 0.063,
        0.004,
        depth === 4 ? 0xb3e6ff : green
      )
    }
}
