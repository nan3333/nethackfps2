import { gate, landmark } from './landmarks.js'
import { themes } from './themes.js'
import { buildShaft, ropeAt } from './shaft.js'
import { Batch } from './art.js'
import { rng, key } from './game.js'
export const tile = 2.4
const steel = 0x554b44,
  gold = 0xeead52,
  dark = 0x302327
const gray = (r) => {
  const n = Math.floor(150 + r() * 75)
  return n * 0x10101 + 0x010004
}
function pillar(b, x, z, r) {
  b.box(x, 2.75, z, 0.78, 5.5, 0.78, 0x453c3b)
  for (let i = 0; i < 9; i++) b.box(x, 0.32 + i * 0.634, z, 0.84, 0.62, 0.84, gray(r))
  for (const [y, w, h] of [
    [0.16, 1.16, 0.32],
    [0.4, 1, 0.15],
    [0.53, 0.94, 0.1],
    [3.15, 0.94, 0.12],
    [3.33, 1, 0.22],
    [3.54, 1.18, 0.18],
    [5.2, 1.24, 0.38],
  ])
    b.box(x, y, z, w, h, w, 0xb9aca0)
}
function banner(b, x, z) {
  b.rod([x - 0.86, 4.72, z], [x + 0.86, 4.72, z], 0.05, 0.05, gold)
  for (const dx of [-0.89, 0.89]) b.ball(x + dx, 4.72, z, 0.2, 0.2, 0.2, gold)
  b.box(x, 3.02, z + 0.05, 1.39, 3.32, 0.055, 0xffffff, 6)
}
function arch(b, x, z, r) {
  for (const s of [-1, 1]) {
    pillar(b, x + s * 1.62, z, r)
    banner(b, x + s * 2.87, z + 0.32)
  }
  const pt = (a, r, d) => [x + Math.cos(a) * r, 3.06 + Math.sin(a) * r, z + d]
  for (let i = 0; i < 15; i++) {
    const a = (i * Math.PI) / 15 + 0.005,
      t = ((i + 1) * Math.PI) / 15 - 0.005
    const keystone = i === 7,
      inner = keystone ? 1.06 : 1.215,
      outer = keystone ? 2.24 : 2.01
    const col = keystone ? 0xe1c295 : gray(r),
      d = keystone ? 0.61 : 0.5 + r() * 0.06
    const A = pt(a, inner, d),
      B = pt(a, outer, d),
      C = pt(t, outer, d),
      D = pt(t, inner, d)
    b.quad(A, B, C, D, col, 0)
    b.quad(D, pt(t, inner, -0.45), pt(a, inner, -0.45), A, 0xa1948a, 0)
    b.quad(B, pt(a, outer, -0.45), pt(t, outer, -0.45), C, col, 0)
    b.quad(pt(t, inner, -0.45), pt(t, outer, -0.45), pt(a, outer, -0.45), pt(a, inner, -0.45), col, 0)
    b.quad(
      pt(a, outer, d + 0.01),
      pt(a, outer + 0.12, d + 0.01),
      pt(t, outer + 0.12, d + 0.01),
      pt(t, outer, d + 0.01),
      0x968679
    )
  }
  b.box(x, 4.69, z + 0.63, 0.39, 0.39, 0.085, 0x544335, 2, 0, 0, 0.785)
  b.box(x, 4.69, z + 0.69, 0.25, 0.25, 0.085, gold, 2, 0, 0, 0.785)
  b.box(x, 4.84, z - 0.4, 2.48, 1.34, 0.32, 0x716662)
  for (let i = -3; i <= 3; i++) {
    const h = 3.72 - 0.082 * i * i
    b.rod([x + 0.33 * i, h, z - 0.14], [x + 0.33 * i, 4.53, z - 0.14], 0.059, 0.064, steel)
    b.rod([x + 0.33 * i, h, z - 0.14], [x + 0.33 * i, h - 0.32, z - 0.14], 0.107, 0, steel)
  }
  b.box(x, 3.81, z - 0.1, 2.5, 0.125, 0.14, steel, 2)
}
function torch(b, lamps, x, z, dx, dz) {
  const a = x + dx * 0.29,
    c = z + dz * 0.29
  b.box(x, 2, z, dx ? 0.15 : 0.32, 0.78, dx ? 0.32 : 0.15, dark, 2)
  b.rod([x, 1.74, z], [a, 2.12, c], 0.075, 0.09, steel)
  b.rod([a, 1.99, c], [a, 2.44, c], 0.087, 0.2, 0x88471e, 3)
  for (const y of [2.11, 2.35]) b.rod([a, y, c], [a, y + 0.09, c], 0.216, 0.228, steel)
  for (let i = 0; i < 6; i++) {
    const u = Math.cos(i * 1.047),
      v = Math.sin(i * 1.047)
    b.rod([a + u * 0.136, 2.1, c + v * 0.136], [a + u * 0.238, 2.61, c + v * 0.238], 0.035, 0.013, steel)
  }
  lamps.push([a, 2.65, c])
}
function chandelierChain(b, x, z, len) {
  for (let i = 0; i < len; i++) {
    const y = 5.5 - i * 0.175
    const dx = i % 2 ? 0.061 : 0,
      dz = i % 2 ? 0 : 0.061
    for (const s of [-1, 1]) {
      b.rod([x + s * dx, y - 0.08, z + s * dz], [x + s * dx, y + 0.08, z + s * dz], 0.022, 0.022, steel, 2, 4)
      b.rod([x - dx, y + s * 0.08, z - dz], [x + dx, y + s * 0.08, z + dz], 0.022, 0.022, steel, 2, 4)
    }
  }
}
export function section(f, X, Z, seed, lamps, mat, depth, level = depth) {
  const b = new Batch(),
    r = rng((X * 823 + Z * 391 + seed) >>> 0)
  const rows = themes[depth - 1].rows,
    course = 5.53 / rows
  const has = (x, z) => f.tiles[key(x, z)]
  for (let i = X; i < X + 4; i++)
    for (let j = Z; j < Z + 4; j++) {
      if (!has(i, j)) continue
      const x = i * tile,
        z = j * tile
      const shaft = f.objects.find((o) => o.x === i && o.z === j && (o.kind === 'up' || o.kind === 'down'))
      if (shaft) {
        const up = shaft.kind === 'up'
        buildShaft(b, x, z, up, ropeAt(level, up), r)
      }
      if (shaft?.kind !== 'down')
        for (const a of [-0.6, 0.6])
          for (const c of [-0.6, 0.6]) {
            const darkSquare = depth === 7 && a * c < 0
            b.box(x + a, -0.112 + r() * 0.009, z + c, 1.2, 0.22, 1.2, darkSquare ? 0x3c3048 : gray(r), 1)
          }
      if (shaft?.kind !== 'up') b.box(x, 5.6, z, 2.41, 0.24, 2.41, 0x847572)
      if (shaft?.kind !== 'up' && i % 2 === 0) b.box(x, 5.39, z, 0.41, 0.38, 2.42, 0x645752)
      if (depth === 1 && shaft?.kind !== 'down' && i === 14 && j >= 19 && j <= 25) {
        b.box(x, 0.009, z, 1.82, 0.012, 2.406, 0xf8e6db, 7)
        for (let a = 0; a < 25; a++)
          b.box(
            x + (r() - 0.5) * 1.79,
            0.017,
            z + (r() - 0.5) * 2.4,
            0.025 + r() * 0.12,
            0.004,
            r() * 0.21,
            0x623736,
            4
          )
      }
      for (const [u, v] of [
        [0, -1],
        [0, 1],
        [-1, 0],
        [1, 0],
      ]) {
        if (has(i + u, j + v)) continue
        const wx = x + u * 1.2,
          wz = z + v * 1.2
        function block(a, y, w, h, d, col, off = 0) {
          b.box(
            wx + v * a + u * (d * 0.5 - off),
            y,
            wz + u * a + v * (d * 0.5 - off),
            u ? d : w,
            h,
            u ? w : d,
            col
          )
        }
        block(0, 2.75, 2.44, 5.52, 0.15, 0x473f40, -0.08)
        for (let layer = 0; layer < rows; layer++) {
          const split =
            depth === 3 || depth === 7 ? [-1.2, 1.2] : layer % 2 ? [-1.2, -0.57, 0.65, 1.2] : [-1.2, 0, 1.2]
          for (let l = 1; l < split.length; l++) {
            const a = split[l - 1],
              c = split[l]
            block(
              (a + c) / 2,
              (layer + 0.5) * course,
              c - a - 0.012,
              course - 0.017,
              0.18,
              gray(r),
              0.014 + r() * 0.066
            )
          }
        }
        block(0, 0.22, 2.4, 0.43, 0.33, 0x8d847e, 0.19)
        block(0, 0.46, 2.4, 0.1, 0.3, 0xb7afa0, 0.23)
        block(0, 4.92, 2.4, 0.16, 0.4, 0xb0a595, 0.23)
        block(0, 5.28, 2.4, 0.51, 0.42, 0x877a70, 0.3)
        const special = j === 21 && v === -1 && Math.abs(i - 14) <= 2
        const pier = f.arena && Math.abs(i + u - f.arena.x) === 3 && Math.abs(j + v - f.arena.z) === 3
        if (pier) {
          for (const y of [0.7, 3.9, 4.3]) block(0, y, 2.43, 0.09, 0.22, gold, 0.15)
          block(0, 4.1, 2.42, 0.18, 0.22, [1.6, 0.13, 0.023], 0.12)
        }
        const fixture = pier ? v === Math.sign(j + v - f.arena.z) : !special && j < 20 && r() < 0.18
        if (fixture) torch(b, lamps, wx - u * 0.14, wz - v * 0.14, -u, -v)
        else if (
          !special &&
          !shaft &&
          ((i * 7 + j * 5 + u + v + depth) % 3 === 0 || (j === 23 && Math.abs(i - 14) === 2))
        )
          landmark(b, wx, wz, u, v, depth, r, (i + j * 3 + u * 2 + v + seed) % 4 !== 0)
        else if (depth === 1 && !special && v !== 0 && r() < 0.14) banner(b, wx - u * 0.17, wz - v * 0.17)
        for (let k = 0; k < 11; k++) {
          const a = (r() - 0.5) * 2.4,
            t = 0.22 + r() ** 2 * 0.71,
            h = 0.04 + r() * 0.19
          b.ball(
            wx + v * a - u * t,
            h * 0.22,
            wz + u * a - v * t,
            h * 2,
            h,
            h * 1.6,
            gray(r),
            1,
            r(),
            r(),
            r()
          )
        }
      }
      if (!shaft && depth === 3 && (i + j) % 3 === 0) {
        for (const s of [-1, 1])
          b.rod([x + s * 0.772, 5.064, z - 1.201], [x + s * 0.772, 5.064, z + 1.201], 0.173, 0.173, 0xa26642)
      }
      if (!shaft && depth === 4)
        for (let l = 0; l < 4; l++) {
          const a = x + (r() - 0.5) * 2,
            c = z + (r() - 0.5) * 2
          b.rod([a, 5.5, c], [a, 4.99 - r() * 0.917, c], 0.163, 0, 0xaadaff, 2, 5)
        }
      if (!shaft && (depth === 3 || depth === 8) && i === 14 && j >= 17) {
        for (const s of [-1, 1]) {
          b.box(x + s * 0.89, 0.008, z, 0.14, 0.021, 2.4, 0x352223, 2)
          b.box(
            x + s * 0.89,
            0.023,
            z,
            0.038,
            0.011,
            2.4,
            depth === 8 ? [1.59, 0.046, 0.091] : [1.5, 0.29, 0.013],
            5
          )
        }
      }
      // Alcoves and mineral outcrops distinguish the lower chambers.
      const room = f.rooms.find((q) => q.x === i && q.z === j)
      if (room && j !== 23) {
        const { w, h } = room
        if (f.arena?.x === i && f.arena.z === j) {
          // Brass compass rose set into the stone, split by four obsidian paths.
          for (let n = 0; n < 32; n++) {
            const a = (n * Math.PI) / 16
            for (const r of [3.76, 4.3, 6.82]) {
              const point = (angle) => [x + r * Math.cos(angle), 0.028, z + r * Math.sin(angle)]
              b.rod(point(a), point(a + Math.PI / 16), 0.033, 0.033, n % 4 ? gold : [1.66, 0.19, 0.03], 2, 4)
            }
            if (n % 2 === 0)
              b.box(
                x + 4.02 * Math.cos(a),
                0.03,
                z + 4.02 * Math.sin(a),
                0.27,
                0.036,
                0.27,
                [1.7, 0.26, 0.03],
                2,
                0,
                Math.PI / 4 - a,
                0
              )
          }
        }
        for (const s of [-1, 1]) {
          const px = x + s * (w * tile + 0.56),
            pz = z - (h - 0.5) * tile
          pillar(b, px, pz, r)
          if (w >= 2) torch(b, lamps, px - s * 0.43, pz, -s, 0)
          if (depth % 2 === 0 && depth !== 8) {
            for (let a = 0; a < 7; a++) {
              const l = r(),
                v = (r() - 0.5) * 1.28
              b.rod(
                [px - s * 0.54, 0, pz + v],
                [px - s * (0.5 + l * 0.7), 0.31 + l * 1.28, pz + v * 1.31],
                0.2,
                0,
                depth === 6 ? 0xfa6628 : 0x8ddaff,
                2,
                5
              )
            }
          }
          if (depth === 8 || depth === 3) chandelierChain(b, x + s * 1.56, z + 0.8, 11)
        }
      }
      if (i === 14 && j === 21) {
        if (depth === 1) arch(b, x, z - 1.02, r)
        else {
          gate(b, x, z - 1.02, depth, r)
          for (const s of [-1, 1]) landmark(b, x + s * 2.753, z - 0.831, 0, -1, depth, r)
        }
        for (const s of [-1, 1]) {
          const a = x + s * 3.45,
            c = z - 0.23
          pillar(b, a, c, r)
          torch(b, lamps, a, c + 0.45, 0, 1)
          if ([1, 3, 6, 8].includes(depth)) chandelierChain(b, x + s * 3.35, z + 1.45, s === 1 ? 10 : 14)
          for (let l = 0; l < 25; l++) {
            const h = r() * 0.31 + 0.05
            b.ball(a + r() * 2 - 1, h * 0.17, c + r() * 1.65, h * 1.7, h, h * 1.5, gray(r), 1, r(), r(), r())
          }
        }
      }
      if (i === 14 && j === 18) torch(b, lamps, x - 1.04, z, 1, 0)
      if (!shaft && r() < 0.08 && j < 19) chandelierChain(b, x + 0.83, z + 0.74, 7 + Math.floor(r() * 9))
    }
  return b.mesh(mat)
}
export function scenery(k, b, across = false) {
  if (k === 'door') {
    const board = (x, y, z, w, h, d, c, t) =>
      b.box(across ? z : x, y, across ? x : z, across ? d : w, h, across ? w : d, c, t)
    for (let i = 0; i < 8; i++) board((i - 3.5) * 0.3, 2.68, 0, 0.296, 5.36, 0.2, 0x995739, 3)
    for (const y of [0.42, 1.25, 2.95, 3.62, 4.8]) {
      board(0, y, 0, 2.39, 0.18, 0.26, steel, 2)
      for (const x of [-1, -0.6, 0.6, 1]) board(x, y, 0, 0.075, 0.075, 0.32, gold, 2)
    }
    board(0, 1.55, 0, 0.26, 0.42, 0.37, gold, 2)
  } else if (k === 'throne') {
    for (let i = 0; i < 3; i++)
      b.box(0, 0.12 + 0.235 * i, 0, 3.36 - i * 0.43, 0.24, 2.36 - i * 0.42, steel, 3)
    b.box(0, 1.04, 0, 1.86, 0.81, 1.32, 0x731421, 3)
    b.box(0, 2.51, -0.54, 1.86, 2.6, 0.44, 0x4c1226, 3)
    for (let i = -4; i <= 4; i++) {
      const h = 4.85 - Math.abs(i) * 0.31
      b.rod([i * 0.28, 0.64, -0.63], [i * 0.34, h, -0.65], 0.22, 0.04, gold, 2, 5)
    }
    for (const s of [-1, 1]) {
      b.box(s * 0.98, 1.27, 0, 0.38, 1.25, 1.62, dark)
      b.box(s * 0.98, 1.93, 0, 0.46, 0.12, 1.68, gold)
      b.ball(s * 0.98, 2.16, 0.53, 0.48, 0.55, 0.48, [1.9, 0.14, 0.02], 2)
      b.rod([s * 0.89, 1.57, -0.28], [s * 0.89, 3.88, -0.28], 0.085, 0.085, gold)
    }
    for (const [z, size, col] of [
      [-0.24, 0.79, gold],
      [-0.15, 0.55, dark],
      [-0.06, 0.3, [2, 0.16, 0.017]],
    ])
      b.box(0, 2.87, z, size, size, 0.14, col, 2, 0, 0, 0.785)
  } else if (k === 'altar') {
    for (const [w, h, y] of [
      [1.6, 0.23, 0.12],
      [1, 0.8, 0.6],
      [1.45, 0.2, 1.1],
    ])
      b.box(0, y, 0, w, h, w, 0xb4a49c)
    b.ball(0, 1.67, 0, 0.49, 0.87, 0.49, [1.1, 0.62, 0.12], 2)
  } else if (k === 'trap') {
    for (let i = -2; i < 3; i++) b.rod([i * 0.24, 0, 0], [i * 0.24, 0.35, 0], 0.1, 0, 0xe2c4aa)
  }
}
