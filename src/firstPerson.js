import * as T from 'three'
import { Batch } from './art.js'
import { armorStyle, bracer } from './armor.js'

const { smoothstep: ease } = T.MathUtils

// The camera sees the back of the left glove. The fingers fan out around
// the spell focus and bend forward at their second knuckles.
export function castingGlove(kind) {
  const b = new Batch()
  const style = armorStyle(kind, 0x61311f, 0xc58a45)
  const leather = 0x502b22
  bracer(b, style, [-0.31, -0.476, 0.28], [-0.04, -0.069, 0.014])
  b.ball(0, 0, 0, 0.184, 0.224, 0.108, leather, 3, 0, 0, -0.33, 1)
  b.box(-0.008, -0.019, 0.049, 0.094, 0.093, 0.024, style.base, style.tex, 0, 0, 0.47)
  b.box(-0.008, -0.019, 0.064, 0.061, 0.061, 0.014, style.edge, 2, 0, 0, 0.47)
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 0.037,
      y = [0.116, 0.153, 0.178, 0.164][j]
    const knuckle = [x, 0.058 + x * 0.29, 0.017]
    const bend = [x * 1.63, y, -0.016]
    b.rod(knuckle, bend, 0.023, 0.019, leather, 3)
    b.rod(bend, [x * 1.83, y + 0.026, -0.074], 0.019, 0.013, 0x8a5235, 3)
    b.ball(...knuckle, 0.044, 0.054, 0.054, style.base, style.tex)
  }
  b.rod([0.054, -0.039, 0], [0.123, 0.017, -0.025], 0.038, 0.028, leather, 3)
  b.rod([0.123, 0.017, -0.025], [0.146, 0.047, -0.074], 0.028, 0.021, 0x8a5235, 3)
  return b.geometry()
}

export function castPose(hand, time, variant, narrow) {
  const lift = ease(time, 0, 0.102) - ease(time, 0.226, 0.41)
  const reach = ease(time, 0.064, 0.136) - ease(time, 0.173, 0.355)
  const sweep = variant === 1 ? lift : 0
  const high = variant === 2 ? lift : 0
  const scale = 1 - 0.45 * narrow
  hand.scale.setScalar(scale)
  hand.position.set(
    (-0.416 + 0.098 * reach + sweep * (0.237 * reach - 0.107) + 0.051 * high) * scale,
    -0.731 + 0.533 * lift + 0.146 * high - 0.048 * sweep,
    -0.548 - 0.208 * reach
  )
  hand.rotation.set(
    -0.28 * reach + 0.29 * high,
    0.37 * lift - 0.74 * sweep,
    -0.29 * lift + 0.79 * sweep - 0.53 * high
  )
}

// Same contact and recovery times for a diagonal cut, backhand and high strike.
// Offsets are added after the weapon-specific grip, before the idle pose returns.
export function swingPose(arm, time, variant, narrow) {
  if (!variant || time >= 0.36) return
  const wind = ease(time, 0, 0.073) - ease(time, 0.073, 0.146)
  const hit = ease(time, 0.067, 0.147) - ease(time, 0.159, 0.282)
  const follow = ease(time, 0.151, 0.212) - ease(time, 0.212, 0.36)
  const width = 1 - narrow * 0.56
  if (variant === 1) {
    arm.position.x += width * (-0.44 * wind + 0.191 * hit + 0.48 * follow)
    arm.position.y += 0.127 * wind + 0.052 * hit
    arm.rotation.z += 1.01 * wind - 1.18 * hit - 1.81 * follow
    arm.rotation.y -= 0.56 * wind - 0.35 * follow
    arm.rotation.x += 0.38 * wind
  } else {
    arm.position.x += width * (-0.061 * wind + 0.154 * hit + 0.186 * follow)
    arm.position.y += 0.208 * wind + 0.116 * hit - 0.063 * follow
    arm.rotation.z -= 0.43 * wind + 0.63 * hit + 0.78 * follow
    arm.rotation.x += 0.62 * wind - 0.32 * follow
    arm.rotation.y -= 0.18 * hit
  }
}
