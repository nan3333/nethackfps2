import * as T from 'three'
import { bowRange } from './loot.js'
import { poseBow, drawAmount } from './bows.js'
import { joint } from './creatures.js'

const { smoothstep: ease, clamp, lerp } = T.MathUtils
const v = (...args) => new T.Vector3(...args)

// The two rigid links keep their original lengths. Solve the knee or elbow
// in the plane through the goal and the preferred direction of the bend.
export function makeLimb(parent, batches, points, names, side, height = 0) {
  const [base, bend, end] = points.map((p) => v(...p))
  const upper = joint(parent, batches[0], names[0] + side, ...points[0])
  const lower = joint(upper, batches[1], names[1] + side, ...points[1])
  const tip = joint(lower, batches[2], names[2] + side, ...points[2])
  lower.position.sub(base)
  tip.position.sub(bend)
  upper.position.y -= height
  end.y -= height
  return solveLimb(upper, lower, tip, end, height ? v(side * 0.42, -1, -0.51) : v(side * 0.19, 0, 1))
}

// Monster rigs are cloned from the model cache. Bind the solver after cloning.
export function solveLimb(upper, lower, tip, end, pole) {
  const a = lower.position.length(),
    b = tip.position.length()
  const axisA = lower.position.clone().normalize(),
    axisB = tip.position.clone().normalize()
  const target = v(),
    plane = v(),
    first = v(),
    second = v()
  const orientation = new T.Quaternion(),
    rotation = new T.Euler()
  return {
    tip,
    end,
    point(x, y, z, rx = 0, ry = 0, rz = 0) {
      target.set(x, y, z).sub(upper.position)
      const length = clamp(target.length(), Math.abs(a - b) + 0.0001, a + b - 0.0001)
      target.normalize()
      const along = (a * a - b * b + length * length) / (2 * length)
      plane.copy(pole).addScaledVector(target, -pole.dot(target)).normalize()
      first
        .copy(target)
        .multiplyScalar(along)
        .addScaledVector(plane, Math.sqrt(Math.max(0, a * a - along * along)))
      second.copy(target).multiplyScalar(length).sub(first)
      upper.quaternion.setFromUnitVectors(axisA, first.normalize())
      orientation.setFromUnitVectors(axisB, second.normalize())
      lower.quaternion.copy(upper.quaternion).invert().multiply(orientation)
      // Undo the accumulated rotations so the sole and grip have independent angles.
      tip.quaternion
        .copy(orientation)
        .invert()
        .multiply(orientation.setFromEuler(rotation.set(rx, ry, rz)))
    },
  }
}

const spells = {
  lance: 0xffce49,
  siphon: 0xff3261,
  aegis: 0x4cffe2,
  fireball: 0xff7221,
  healing: 0x7affb6,
  teleport: 0xcd86ff,
  ice: 0x8bffff,
  shard: 0x91feff,
}
const heavy = new Set(['axe', 'maul', 'cleaver', 'rime', 'crozier'])
const thrust = new Set(['needle', 'fang', 'rapier', 'trident', 'fist', 'pike'])
const pulse = (t, a, b, c, d) => ease(t, a, b) - ease(t, c, d)

export function animateHero(rig, blade, t, m = {}) {
  const { body, torso, helm, limbs, mage, orb } = rig
  const {
    angle,
    pitch = 0,
    stride = 0,
    strafe = 0,
    jump = 0,
    dodge = 0,
    landing = 0,
    reach = 0,
    phase = 0,
    kind,
    motion,
    elapsed = 0,
    drink = 0,
    useTime = 0,
  } = m
  const walk = Math.hypot(stride, strafe)
  const beat = Math.cos(phase),
    support = Math.sin(phase)
  const counter = Math.cos(phase - 0.23)
  const breath = Math.sin(t * 2.28)
  const weapon = blade?.name ?? 'fist'
  const smash = heavy.has(weapon),
    stab = thrust.has(weapon)
  const attack = motion === 'swing' ? elapsed : 1
  // Draw back, pass through the hit at 130 ms, follow through, then recover.
  const wind = pulse(attack, 0, 0.084, 0.084, 0.149)
  const hit = pulse(attack, 0.079, 0.149, 0.163, 0.293)
  const follow = pulse(attack, 0.141, 0.213, 0.213, 0.347)
  const cast = motion === 'cast' ? elapsed : 1
  const gather = pulse(cast, 0, 0.066, 0.066, 0.135)
  const release = pulse(cast, 0.045, 0.134, 0.19, 0.41)
  const inward = kind === 'healing' || kind === 'teleport' || kind === 'aegis'
  const eating = motion === 'eat'
  const swallow = drink * Math.sin(useTime * 31)
  const crouch = 0.064 * hit + 0.038 * wind + 0.057 * release + 0.093 * reach + 0.069 * landing
  const drop = walk * (0.079 + 0.033 * beat * beat) + crouch + 0.16 * dodge
  const sway = 0.042 * support * walk + 0.024 * strafe + 0.041 * wind - 0.05 * hit
  body.position.set(sway, -drop, 0.064 * hit - 0.036 * wind)
  body.rotation.y = angle ?? -0.16 + 0.305 * Math.sin(t * 0.81)
  torso.position.y = 0.94 + breath * 0.012
  torso.rotation.set(
    0.094 * stride + 0.45 * reach + 0.115 * jump + 0.23 * hit + 0.073 * follow - 0.072 * wind - 0.09 * drink,
    0.165 * beat * stride -
      0.38 * wind +
      (stab ? 0.225 : 0.46) * hit +
      (stab ? 0.14 : 0.41) * follow -
      0.4 * release +
      0.166 * gather +
      0.18 * drink,
    0.055 * support * walk - (0.085 + 0.28 * dodge) * strafe + 0.071 * wind - 0.1 * hit - 0.076 * drink
  )
  helm.rotation.set(
    0.017 * breath -
      0.47 * pitch -
      0.56 * torso.rotation.x -
      (eating ? 0.025 : 0.285) * drink +
      0.026 * swallow,
    0.105 * Math.cos(t * 0.81) - 0.7 * torso.rotation.y + 0.15 * drink,
    -0.62 * torso.rotation.z
  )
  // Let the split tabard lag behind each stride and clear the raised knee.
  if (rig.front) {
    rig.front.rotation.x = -0.29 * walk - 0.17 * Math.abs(support) * walk - crouch - 0.19 * jump
    rig.front.rotation.z = strafe * 0.26
    rig.clothPanels.forEach((panel, i) => {
      const side = i ? 1 : -1
      panel.rotation.x = 0.31 * walk + side * 0.18 * stride * counter + 0.16 * jump + 0.082 * follow
      panel.rotation.z = strafe * 0.38 + 0.047 * support * walk - 0.105 * hit
    })
  }
  for (const { s, leg } of limbs) {
    // The planted foot travels back while the other knee comes up. A side
    // step opens the stance first, then brings the trailing foot underneath.
    const swing = Math.max(0, -s * support)
    const track = s * beat * (1.72 - 0.72 * beat * beat)
    const side = -strafe * track
    const lift = swing * swing * walk
    const spread = s * side > 0 ? 0.225 : 0.092
    const toe = lift * (0.39 * beat * s - 0.24) + jump * 0.25
    leg.point(
      leg.end.x - sway + side * spread + s * (0.039 * hit + 0.047 * lift),
      leg.end.y + drop + lift * 0.216 + (s < 0 ? 0.19 : 0.076) * jump,
      leg.end.z * (1 - 0.82 * walk) +
        track * stride * 0.341 +
        s * Math.abs(strafe) * 0.109 -
        body.position.z +
        s * 0.135 * jump,
      toe,
      -strafe * 0.28,
      0
    )
  }
  const right = limbs[0].arm,
    left = limbs[1].arm
  const punch = hit * (1 - 0.58 * follow)
  right.point(
    right.end.x -
      0.145 * wind +
      (stab ? 0.069 : 0.151) * punch +
      (smash ? 0.055 : 0.25) * follow -
      0.061 * release,
    right.end.y +
      0.059 * walk * support +
      (smash ? 0.47 : stab ? 0.096 : 0.285) * wind +
      0.148 * punch -
      0.182 * follow -
      0.13 * release -
      0.13 * reach -
      0.084 * drink,
    right.end.z +
      0.137 * stride * counter +
      0.046 * strafe -
      0.279 * wind +
      0.29 * punch -
      0.108 * release -
      0.146 * drink,
    0.054 * walk * beat,
    0,
    0
  )
  if (blade) {
    const base = mage ? 0.52 : 0.286
    blade.rotation.set(
      0.065 +
        0.047 * Math.sin(t * 1.61) +
        0.18 * stride * beat +
        (stab ? 1.02 : -0.74) * wind +
        (stab ? 1.47 : 1.25) * punch +
        (stab ? 0.58 : 1.16) * follow +
        0.36 * release,
      (stab ? -0.3 : -0.12) * punch + 0.29 * follow,
      base +
        (smash ? 0.08 : 0.34) * wind -
        (stab ? 0.32 : 0.52) * punch -
        (stab ? 0.23 : smash ? 0.32 : 1.24) * follow +
        0.14 * drink
    )
  }

  // The free hand draws the spell to the chest before opening out toward its target.
  const spellX = inward ? 0.065 : 0.365
  const spellY = inward ? 0.386 : 0.46
  const spellZ = inward ? 0.416 : 0.69
  const held = (motion === 'drink' || eating) && useTime < 1
  const tilt = eating ? 0.26 * drink : 1.96 * pulse(useTime, 0.19, 0.445, 0.656, 0.84)
  const idleX = left.end.x + 0.064 * walk + 0.09 * jump + 0.14 * hit
  const idleY = left.end.y + 0.015 * breath + 0.124 * walk + 0.141 * wind + 0.092 * jump
  const idleZ = left.end.z - 0.211 * counter * stride - 0.168 * hit
  const x = lerp(lerp(idleX, 0.21, gather), spellX, release)
  const y = lerp(lerp(idleY, 0.423, gather), spellY, release)
  const z = lerp(lerp(idleZ, 0.338, gather), spellZ, release)
  left.point(
    lerp(x, 0.136, drink),
    lerp(y, 0.56 + 0.118 * tilt, drink) + 0.012 * swallow,
    lerp(z, 0.409, drink) + 0.113 * reach,
    -tilt + 0.045 * swallow,
    0,
    0.45 * drink
  )
  if (bowRange[weapon]) {
    const shot = motion === 'shot' ? elapsed : 1
    const aim = pulse(shot, 0, 0.129, 0.215, 0.44)
    const pull = drawAmount(shot)
    const recoil = pulse(shot, 0.151, 0.198, 0.208, 0.339)
    torso.rotation.y += 0.24 * aim
    helm.rotation.y -= 0.2 * aim
    right.point(
      -0.485 + 0.208 * aim,
      0.211 + 0.302 * aim - 0.112 * drink,
      0.405 + 0.225 * aim - 0.055 * recoil
    )
    blade.rotation.set(0.087 * (1 - aim), 2.25 + 0.66 * aim, -0.14 + 0.24 * aim, 'YXZ')
    const nock = poseBow(blade, weapon, shot, motion === 'shot' && shot <= 0.33)
    if (aim > 0) {
      // Solve the drawing wrist against the moving string in torso coordinates.
      const goal = nock.clone().multiply(blade.scale).applyQuaternion(blade.quaternion)
      goal.add(torso.worldToLocal(right.tip.getWorldPosition(v())))
      const grip = ease(shot, 0, 0.085) - ease(shot, 0.185, 0.42)
      left.point(
        lerp(x, goal.x + 0.04, grip) + 0.16 * recoil,
        lerp(y, goal.y, grip),
        lerp(z, goal.z, grip) - 0.147 * recoil,
        0,
        0,
        0.45 * pull
      )
    }
  }
  if (m.climb) {
    for (const [i, arm] of [right, left].entries()) {
      const side = i ? 1 : -1
      arm.point(
        lerp(arm.end.x, side * 0.27, m.climb),
        lerp(arm.end.y, 0.56 + side * beat * 0.27, m.climb),
        lerp(arm.end.z, 0.41, m.climb)
      )
    }
  }
  if (m.cinematic && !m.climb) {
    right.point(-0.473 + 0.039 * breath, -0.087 + 0.084 * walk, 0.125 + 0.265 * counter * stride)
  }
  if (m.salute) {
    left.point(lerp(x, 0.59, m.salute), lerp(y, 1.05, m.salute), lerp(z, 0.22, m.salute))
    helm.rotation.x -= 0.18 * m.salute
    helm.rotation.y += 0.21 * m.salute
  }
  rig.showProp(held ? kind : undefined, eating, pulse(useTime, 0, 0.09, 0.9, 1))
  const charge = pulse(cast, 0, 0.08, 0.14, 0.325)
  rig.focusSpell(spells[kind] ?? 0x8dcaff, charge)
  if (orb) {
    orb.visible = !held && !charge && !m.cinematic
    orb.position.set(0, 0.273 + breath * 0.037, 0.02)
    orb.rotation.z = t * 1.9
  }
}
