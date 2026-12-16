import { Batch } from './art.js'
import { joint } from './creatures.js'
import { rng } from './game.js'

const brass = 0xf6ae40,
  edge = 0xffdf85,
  iron = 0x3b2a24
const oak = [0x9c4720, 0xb65320, 0x8c3621, 0xaf4421]
export function coffer(mat) {
  const base = new Batch(),
    lid = new Batch(),
    clasp = new Batch()
  // Mortised planks, a hollow velvet-lined well, feet and two swinging iron handles.
  base.box(0, 0.265, 0, 1.48, 0.43, 0.88, 0x411321, 4)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      base.box(0, 0.153 + j * 0.13, s * 0.45, 1.5, 0.124, 0.08, oak[j], 3)
      base.box(s * 0.73, 0.153 + j * 0.13, 0, 0.085, 0.124, 0.88, oak[3 - j], 3)
    }
    for (const y of [0.1, 0.58]) {
      base.box(0, y, s * 0.49, 1.59, 0.077, 0.05, brass, 2)
      base.box(s * 0.77, y, 0, 0.04, 0.077, 1, brass, 2)
    }
    for (const d of [-1, 1]) {
      base.box(s * 0.646, 0.063, d * 0.39, 0.215, 0.12, 0.195, iron, 2)
      base.box(s * 0.575, 0.34, d * 0.498, 0.146, 0.562, 0.046, iron, 2)
      base.box(s * 0.575, 0.34, d * 0.523, 0.095, 0.561, 0.018, brass, 2)
      for (const h of [0.136, 0.33, 0.529]) base.ball(s * 0.575, h, d * 0.54, 0.055, 0.055, 0.042, edge, 2)
      base.box(s * 0.8, 0.404, d * 0.128, 0.052, 0.104, 0.083, brass, 2)
      base.rod([s * 0.804, 0.41, d * 0.128], [s * 0.85, 0.282, d * 0.091], 0.022, 0.023, iron)
    }
    base.rod([s * 0.85, 0.282, 0.091], [s * 0.85, 0.282, -0.091], 0.024, 0.024, brass)
    base.rod([s * 0.55, 0.62, -0.5], [s * 0.7, 0.62, -0.5], 0.046, 0.046, brass)
  }
  const rand = rng(273)
  for (let i = 0; i < 92; i++) {
    const x = (rand() - 0.5) * 1.24,
      z = (rand() - 0.5) * 0.71,
      y = 0.499 + rand() * 0.065
    base.rod([x, y - 0.033, z], [x + 0.004, y, z], 0.065, 0.066, i % 3 ? [1.45, 0.87, 0.16] : edge, 2, 9)
  }
  // Faceted barrel vault. All bands follow the same arc as the oak staves.
  const n = 10
  for (let j = 0; j < n; j++) {
    const t = Math.PI * ((j + 0.5) / n - 0.5)
    const slat = (x, r, w, h, c, k) =>
      lid.box(x, 0.612 + Math.cos(t) * r, Math.sin(t) * r, w, h, r * 0.313, c, k, t)
    slat(0, 0.458, 1.5, 0.069, oak[j % 4], 3)
    for (const side of [-1, 1]) {
      slat(side * 0.576, 0.5, 0.152, 0.046, iron, 2)
      slat(side * 0.576, 0.527, 0.094, 0.018, brass, 2)
      slat(side * 0.735, 0.481, 0.057, 0.063, brass, 2)
      if (j % 2 === 0)
        lid.ball(side * 0.576, 0.612 + Math.cos(t) * 0.544, Math.sin(t) * 0.544, 0.052, 0.049, 0.05, edge, 2)
      const h = 0.459 * Math.cos(t)
      lid.box(side * 0.731, 0.612 + h / 2, Math.sin(t) * 0.459, 0.048, h, 0.148 * Math.cos(t), oak[j % 4], 3)
    }
  }
  lid.box(0, 0.644, 0.48, 1.55, 0.062, 0.057, brass, 2)
  lid.box(0, 0.644, -0.48, 1.55, 0.062, 0.057, brass, 2)
  clasp.box(0, 0.56, 0.535, 0.185, 0.38, 0.065, iron, 2)
  clasp.box(0, 0.51, 0.571, 0.252, 0.252, 0.06, brass, 2, 0, 0, Math.PI / 4)
  clasp.box(0, 0.51, 0.61, 0.174, 0.174, 0.024, edge, 2, 0, 0, Math.PI / 4)
  clasp.ball(0, 0.55, 0.633, 0.09, 0.092, 0.05, 0x160e17)
  clasp.box(0, 0.491, 0.634, 0.035, 0.092, 0.02, 0x160e17)
  clasp.rod([-0.117, 0.726, 0.531], [0.117, 0.726, 0.531], 0.036, 0.036, edge)
  const mesh = base.mesh(mat)
  const top = joint(mesh, lid, 'lid', 0, 0.612, -0.475)
  joint(top, clasp, 'clasp', 0, 0.726, 0.531).position.set(0, 0.114, 1.006)
  return mesh
}
