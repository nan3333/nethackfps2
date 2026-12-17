import * as T from 'three'
import { Batch } from './art.js'
import { grip } from './shaft.js'
import { codices } from './loot.js'

const smooth = T.MathUtils.smoothstep
const gold = 0xffbe4d,
  ink = 0x632716
const tau = 2 * Math.PI
// Both the illuminated initial and its floating counterpart follow the same strokes.
function seal(b, spell, c) {
  function stroke(...points) {
    for (let i = 1; i < points.length; i++)
      b.rod([...points[i - 1], 0], [...points[i], 0], 0.005, 0.005, c, 5, 5)
  }
  const polar = (i, r) => [r * Math.sin((i * tau) / 6), r * Math.cos((i * tau) / 6)]
  if (spell === 'aegis') {
    stroke(
      [0, 0.064],
      [0.052, 0.038],
      [0.04, -0.024],
      [0, -0.065],
      [-0.04, -0.024],
      [-0.052, 0.038],
      [0, 0.064],
      [0, -0.065]
    )
  } else if (spell === 'lance') {
    stroke([0, -0.066], [0, 0.066], [-0.035, 0.015], [0.035, 0.015], [0, 0.066])
    stroke([-0.036, -0.024], [0.036, -0.024])
  } else if (spell === 'siphon') {
    stroke(
      [0, 0.068],
      [0.044, -0.018],
      [0.033, -0.047],
      [0, -0.063],
      [-0.033, -0.047],
      [-0.044, -0.018],
      [0, 0.068]
    )
    stroke([0, 0.006], [0, -0.032])
  } else if (spell === 'ice') {
    for (let i = 0; i < 6; i++) {
      stroke([0, 0], polar(i, 0.066))
      stroke(polar(i - 0.42, 0.054), polar(i, 0.032), polar(i + 0.42, 0.054))
    }
  } else if (spell === 'fireball') {
    stroke(
      [0, -0.061],
      [-0.04, -0.038],
      [-0.048, 0.009],
      [-0.026, -0.006],
      [-0.031, 0.029],
      [-0.006, 0.068],
      [0.005, 0.024],
      [0.02, 0.002],
      [0.04, 0.027],
      [0.048, -0.028],
      [0.027, -0.051],
      [0, -0.061],
      [0.014, -0.033],
      [0, -0.005],
      [-0.013, -0.031],
      [0, -0.061]
    )
  } else if (spell === 'healing') {
    stroke([0, -0.059], [0, 0.061])
    stroke([-0.045, 0.016], [0.045, 0.016])
    for (const d of [-1, 1])
      stroke([0, -0.058], [d * 0.041, -0.043], [d * 0.052, -0.015], [d * 0.02, -0.026], [0, -0.058])
  } else {
    for (const d of [-1, 1])
      stroke([0, d * 0.066], [d * 0.051, 0], [0, d * -0.066], [d * -0.023, 0], [0, d * 0.022])
  }
}
export const studyDuration = 2.18
export function openCodex(view, kind, start) {
  const { spell, cover, color } = codices[kind]
  const mat = view.mat.hand,
    root = new T.Group(),
    book = new T.Group()
  const glow = new T.Vector3().fromArray(new Batch().color(color))
  const bright = new Batch().color(color).map((v) => v * 1.85)
  root.add(book)
  view.overlay.add(root)
  const halves = []
  for (const side of [-1, 1]) {
    const b = new Batch()
    const x = side * 0.116
    b.box(x, 0, -0.023, 0.235, 0.317, 0.017, cover, 4)
    b.box(x, 0, -0.006, 0.217, 0.294, 0.022, 0xe6ae62, 4)
    b.box(x, 0, 0.006, 0.211, 0.288, 0.006, 0xffe3a4, 4)
    for (const sign of [-1, 1]) {
      b.box(side * 0.213, sign * 0.137, -0.021, 0.046, 0.046, 0.021, gold, 2)
      b.box(x, sign * 0.129, 0.01, 0.18, 0.003, 0.002, ink, 3)
      b.box(x + sign * 0.089, 0, 0.01, 0.002, 0.26, 0.002, ink, 3)
      b.box(x + sign * 0.072, 0.116, 0.011, 0.013, 0.013, 0.003, cover, 4, 0, 0, 0.785)
    }
    for (let row = 0; row < 15; row++) {
      if (side > 0 && row > 0 && row < 13) continue
      for (let j = 0; j < 4; j++) {
        const w = 0.022 + 0.015 * Math.abs(Math.sin(row * 74 + j * 12))
        b.box(x - 0.057 + 0.039 * j, 0.112 - row * 0.016, 0.011, w, 0.0035, 0.003, row === 0 ? cover : ink, 3)
      }
    }
    if (side > 0) {
      const stamp = new Batch()
      seal(stamp, spell, cover)
      const glyph = stamp.mesh(mat)
      glyph.position.set(x, 0, 0.014)
      book.add(glyph)
      for (let j = 0; j < 16; j++) {
        const a = (j * tau) / 16
        b.box(x + 0.074 * Math.sin(a), 0.074 * Math.cos(a), 0.012, 0.028, 0.003, 0.002, ink, 2, 0, 0, -a)
      }
    }
    const leaf = b.mesh(mat)
    const glove = grip(mat)
    const sleeve = new Batch()
    sleeve.rod([0.285, -0.416, 0.528], [0.68, -1.15, 1.11], 0.14, 0.232, 0x572b24, 3)
    sleeve.rod([0.31, -0.441, 0.559], [0.331, -0.476, 0.601], 0.156, 0.158, gold, 2)
    glove.add(sleeve.mesh(mat))
    glove.scale.set(side * 0.52, 0.52, 0.52)
    glove.position.set(side * 0.224, -0.095, -0.027)
    glove.rotation.z = side * 0.49
    leaf.add(glove)
    book.add(leaf)
    halves.push(leaf)
  }
  const sheets = Array.from({ length: 3 }, () => {
    const b = new Batch()
    b.box(0.11, 0, 0, 0.215, 0.286, 0.003, 0xf7d597, 4)
    for (let i = -5; i <= 5; i++) b.box(0.107, i * 0.018, 0.002, 0.137, 0.004, 0.002, ink, 4)
    const sheet = b.mesh(mat)
    sheet.position.z = 0.02
    book.add(sheet)
    return sheet
  })
  const strokes = new Batch()
  seal(strokes, spell, bright)
  const rune = strokes.mesh(mat)
  root.add(rune)
  const halo = view.sprite(root, color, 0.68, 0.68, 1)
  const pulse = view.sprite(root, color, 1.55, 1.55, 0)
  const sparks = Array.from({ length: 42 }, (_, i) =>
    view.sprite(root, i % 3 ? color : 0xfff9cf, 0.04, 0.045, 1)
  )
  return {
    start,
    root,
    animate(t) {
      const u = t - start
      const rise = smooth(u, 0, 0.44) - smooth(u, 1.53, 2.09)
      const lift = smooth(u, 0.63, 1.14),
        pull = smooth(u, 1.12, 1.63)
      const charge = smooth(u, 0.61, 0.87) - smooth(u, 1.42, 1.65)
      const burst = Math.exp(-((u - 1.58) ** 2) / 0.022)
      root.position.z = -0.73
      root.scale.setScalar(Math.min(1, view.eye.aspect * 1.4))
      book.position.set(0, -0.93 + 0.796 * rise, 0.016 * Math.sin(u * 4))
      book.rotation.set(-0.49 + 0.08 * Math.sin(u * 4), -0.08 * rise, 0.12 - 0.18 * rise)
      halves.forEach((half, i) => (half.rotation.y = (2 * i - 1) * (-0.08 - 1.04 * (1 - rise))))
      sheets.forEach((sheet, i) => {
        const a = smooth(u, 0.28 + i * 0.077, 0.67 + i * 0.077)
        sheet.visible = a > 0 && a < 1
        sheet.rotation.y = -a * Math.PI
      })
      rune.position.set(
        0.116 * (1 - lift),
        -0.141 + 0.277 * lift - 0.21 * pull,
        0.04 + 0.148 * lift + 0.372 * pull
      )
      rune.rotation.set(-0.46 * (1 - lift), Math.sin(lift * Math.PI) * 0.64, pull * 2)
      rune.scale.setScalar(charge * (1 + 0.31 * lift))
      halo.position.copy(rune.position)
      halo.material.opacity = charge
      pulse.position.set(0, -0.05, 0.4)
      pulse.material.opacity = 0.97 * burst
      sparks.forEach((sp, i) => {
        const a = i * 2.4 + u * 4
        const p = smooth(u, 0.58 + 0.011 * i, 1.42 + 0.01 * i)
        const r = (0.05 + 0.01 * (i % 9)) * Math.sin(p * Math.PI)
        sp.position.set(
          0.12 * (1 - p) + r * Math.cos(a),
          -0.13 + 0.234 * Math.sin(p * Math.PI) + r * Math.sin(a),
          0.053 + 0.587 * p * p
        )
        sp.material.opacity = Math.sin(p * Math.PI)
      })
      view.mat.uniforms.flash.value.copy(view.camera.position)
      view.mat.uniforms.flare.value.addScaledVector(glow, charge * 0.63 + burst * 1.42)
    },
    dispose() {
      root.removeFromParent()
      root.traverse((o) => {
        if (o.isSprite) o.material.dispose()
        else o.geometry?.dispose()
      })
    },
  }
}
