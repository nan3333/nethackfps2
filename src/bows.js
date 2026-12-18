import * as T from 'three'
import { Batch } from './art.js'
import { arrowRelease } from './combatTiming.js'

const gold = 0xf4b64a,
  horn = 0xffdda1,
  iron = 0x617580
const styles = {
  briar: { wood: 0x874423, edge: 0x579341, gem: [0.37, 1.35, 0.22], height: 0.55, curve: 0.183 },
  yew: { wood: 0x512919, edge: 0xe9b669, gem: [0.27, 1.04, 1.5], height: 0.685, curve: 0.237 },
  emberbow: { wood: 0x392630, edge: 0xb4491d, gem: [1.8, 0.28, 0.03], height: 0.5, curve: 0.163 },
}
const up = new T.Vector3(0, 1, 0)
const { smoothstep: ease } = T.MathUtils

// The nock is the origin. Local -Z points along the shaft.
function arrow(mat, kind) {
  const b = new Batch()
  const { gem, edge } = styles[kind]
  b.rod([0, 0, 0], [0, 0, -0.59], 0.009, 0.009, 0xe2a354, 3)
  for (const s of [-1, 1]) {
    b.box(0, s * 0.013, -0.075, 0.008, 0.024, 0.101, edge, 4, s * 0.14)
    b.rod([0, s * 0.03, -0.023], [0, 0, -0.136], 0.007, 0.002, gem)
    b.rod([s * 0.045, 0, -0.565], [0, 0, -0.677], 0.015, 0.001, 0xe1f4ff)
  }
  b.rod([0, 0, -0.548], [0, 0, -0.58], 0.016, 0.019, gold)
  b.rod([0, 0, -0.575], [0, 0, -0.68], 0.034, 0.001, iron, 2, 4)
  b.rod([0, 0.018, -0.578], [0, 0, -0.68], 0.009, 0.001, gem)
  return b.mesh(mat)
}

export function bowModel(mat, kind) {
  const b = new Batch()
  const { wood, edge, gem, height, curve } = styles[kind]
  b.rod([0, -0.125, 0], [0, 0.125, 0], 0.032, 0.032, kind === 'briar' ? horn : wood, 3)
  for (let i = -5; i <= 5; i++) b.rod([0, i * 0.018, 0], [0, i * 0.018 + 0.009, 0], 0.035, 0.035, 0x37211b, 3)
  const bow = b.mesh(mat)
  for (const s of [-1, 1]) {
    const limb = new Batch()
    const ember = kind === 'emberbow'
    let last = [0, s * 0.09, 0]
    for (let j = 1; j <= 10; j++) {
      const f = j / 10
      const depth =
        curve * (f * f - (ember ? 0.48 : kind === 'yew' ? 0.035 : 0.19) * Math.sin(2 * Math.PI * f))
      const p = [0, s * (0.09 + (height - 0.09) * f), depth]
      const r = (ember ? 0.052 : 0.041) - (ember ? 0.034 : 0.025) * f
      limb.rod(last, p, r + 0.004, r, j === 1 || j === 4 || j === 10 ? gold : wood, 3)
      for (const side of [-1, 1]) {
        const a = [...last],
          c = [...p]
        a[0] = side * (r + 0.002)
        c[0] = side * (r - 0.002)
        limb.rod(a, c, 0.009, 0.008, edge)
      }
      if (j === 3 || j === 7) {
        limb.ball(0, p[1], p[2], r * 2.5, r * 3.7, r * 2.8, gold)
        limb.ball(0, p[1], depth + r, 0.049, 0.069, 0.04, gem)
        for (const side of [-1, 1]) {
          const root = [side * r, p[1], depth]
          if (kind === 'briar') {
            for (let i = 0; i < 3; i++) {
              const tip = [
                side * (0.054 + 0.016 * i),
                p[1] + s * (0.092 - i * 0.044),
                depth - 0.042 - 0.023 * i,
              ]
              limb.rod(root, tip, 0.029, 0.001, i === 1 ? edge : 0x305836, 4, 4)
              limb.rod([side * (r + 0.019), p[1], depth], tip, 0.006, 0.001, horn)
            }
          } else if (ember) {
            const barb = [side * 0.058, p[1] + s * 0.051, depth - 0.093]
            limb.rod(root, barb, 0.043, 0.019, 0x392431, 2, 5)
            limb.rod(barb, [side * 0.046, p[1] + s * 0.101, depth - 0.119], 0.021, 0.001, edge, 2, 4)
            limb.rod([side * (r + 0.019), p[1], depth], barb, 0.012, 0.002, gem)
          } else {
            // Slender swept brass ears, with space between the limb and tip.
            const knee = [side * 0.042, p[1] + s * 0.054, depth - 0.07]
            const tip = [side * 0.024, p[1] + s * 0.146, depth - 0.046]
            limb.rod(root, knee, 0.022, 0.014, gold)
            limb.rod(knee, tip, 0.015, 0.001, horn)
            limb.rod(root, tip, 0.009, 0.003, iron)
            limb.ball(...knee, 0.029, 0.036, 0.031, gem)
          }
        }
      }
      last = p
    }
    limb.rod(
      last,
      [0, s * (height + 0.073), curve - (ember ? 0.078 : 0.028)],
      0.026,
      0.002,
      ember ? edge : horn
    )
    limb.rod([0, s * (height - 0.011), curve], [0, s * (height + 0.014), curve], 0.023, 0.021, gold)
    const part = limb.mesh(mat)
    part.name = 'limb' + s
    bow.add(part)
    const string = new Batch()
    string.rod([0, 0, 0], [0, 1, 0], 0.004, 0.004, 0xffe8ac, 4, 4)
    const thread = string.mesh(mat)
    thread.name = 'string' + s
    bow.add(thread)
  }
  const shaft = arrow(mat, kind)
  shaft.name = 'nocked'
  bow.add(shaft)
  poseBow(bow, kind, 1, false)
  return bow
}

export function drawAmount(t) {
  return ease(t, 0, arrowRelease - 0.022) - ease(t, arrowRelease - 0.022, arrowRelease + 0.012)
}

// Rotate each limb under tension and join both tips to the same moving nock.
export function poseBow(bow, kind, t, armed = true) {
  const { height, curve } = styles[kind]
  const pull = drawAmount(t)
  const rebound =
    t > arrowRelease ? 0.022 * Math.sin((t - arrowRelease) * 100) * (1 - ease(t, arrowRelease, 0.29)) : 0
  const shaft = bow.getObjectByName('nocked')
  shaft.visible = armed && (t < arrowRelease || t > 0.33)
  shaft.position.set(-0.033, 0.06, curve + 0.26 * pull + rebound)
  shaft.scale.setScalar(t > 0.33 ? ease(t, 0.33, 0.44) : 1)
  for (const s of [-1, 1]) {
    const part = bow.getObjectByName('limb' + s)
    part.rotation.x = s * (0.115 * pull + rebound * 0.6)
    const thread = bow.getObjectByName('string' + s)
    thread.position.copy(shaft.position)
    if (!armed) thread.position.x = 0
    const toTip = new T.Vector3(0, s * height, curve).applyQuaternion(part.quaternion).sub(thread.position)
    thread.scale.y = toTip.length()
    thread.quaternion.setFromUnitVectors(up, toTip.normalize())
  }
  return shaft.position
}

export function drawingHand(mat) {
  const b = new Batch()
  b.rod([-0.038, -0.031, 0], [-0.53, -0.55, 0.152], 0.056, 0.097, 0x523121, 3)
  b.rod([-0.09, -0.074, 0.018], [-0.17, -0.14, 0.045], 0.076, 0.083, 0x33604a, 4)
  b.rod([-0.09, -0.074, 0.018], [-0.105, -0.086, 0.023], 0.079, 0.079, gold)
  for (let i = -1; i <= 1; i++)
    b.rod([-0.065, i * 0.027, 0], [0.012, i * 0.027, 0], 0.021, 0.016, 0x7c492a, 3)
  return b.mesh(mat)
}

// Roll about the arrow shaft so the string follows a high or low draw.
export function bowCant(variant) {
  return variant === 1 ? 0.51 : variant === 2 ? -0.39 : 0
}

export function firstPersonBow(arm, kind, t, narrow, lower, bob, variant = 0) {
  const lift = ease(t, 0, 0.13) - ease(t, 0.21, 0.445)
  const kick = ease(t, arrowRelease, 0.21) - ease(t, 0.21, 0.32)
  const cant = bowCant(variant)
  arm.position.set(
    (0.34 - (0.17 - 0.076 * cant) * lift) * (1 - 0.55 * narrow),
    -0.2 + (0.055 + 0.16 * cant) * lift - 0.42 * lower + bob - 0.064 * cant * kick,
    -0.83 - 0.107 * lift + 0.055 * kick
  )
  arm.rotation.set(
    -0.12 + 0.12 * lift + 0.11 * kick,
    0.39 - 0.34 * lift,
    0.41 - 0.33 * lift - 0.27 * lower + cant * (lift + 0.24 * kick)
  )
  const nock = poseBow(arm.getObjectByName('bow'), kind, t)
  const hand = arm.getObjectByName('draw')
  const grip = ease(t, 0, 0.072) - ease(t, arrowRelease, 0.31)
  hand.visible = grip > 0
  hand.position.copy(nock)
  hand.position.y -= 0.57 * (1 - grip)
  hand.position.x -= 0.32 * (1 - grip)
  hand.rotation.z = -0.1
}

export function looseArrow(view, shot, time, target) {
  const g = arrow(view.mat.actor, shot.kind)
  const trail = new Batch()
  trail.rod([0, 0, 0], [0, 0, 1.28], 0.018, 0.001, styles[shot.kind].gem)
  g.add(trail.mesh(view.mat.actor))
  if (shot.burning) view.sprite(g, 0xff510c, 1.2, 1.2, 1).position.z = -0.6
  view.scene.add(g)
  const origin = new T.Vector3(0.15, -0.09, -0.58)
    .applyQuaternion(view.camera.quaternion)
    .add(view.camera.position)
  const dest =
    target ??
    new T.Vector3(0, 0, -shot.range * 2.4).applyQuaternion(view.camera.quaternion).add(view.camera.position)
  const axis = new T.Vector3(0, 0, -1)
  const dir = new T.Vector3()
  let launched = false
  view.effects.push({
    g,
    t: time,
    duration: shot.contact,
    material: {
      dispose() {
        g.traverse((o) => {
          if (o.isSprite) o.material.dispose()
          else o.geometry.dispose()
        })
      },
    },
    animate(now) {
      const flight = (now - time - arrowRelease) / (shot.contact - arrowRelease)
      g.visible = flight >= 0
      if (!launched) {
        if (view.hero?.root.visible) view.hero.root.getObjectByName('nocked')?.getWorldPosition(origin)
        else {
          const nock = view.arm.getObjectByName('nocked')
          if (nock)
            nock.getWorldPosition(origin).applyQuaternion(view.camera.quaternion).add(view.camera.position)
        }
      }
      if (!g.visible) return
      launched = true
      const arc = 0.075 * shot.range
      g.position.lerpVectors(origin, dest, flight)
      g.position.y += arc * flight * (1 - flight)
      dir.subVectors(dest, origin)
      dir.y += arc * (1 - 2 * flight)
      g.quaternion.setFromUnitVectors(axis, dir.normalize())
      g.position.addScaledVector(dir, -0.68 * flight)
    },
  })
}
