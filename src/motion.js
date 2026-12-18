import { Euler, MathUtils, ShaderMaterial, Vector3, Quaternion } from 'three'
import { solveLimb, floorGap } from './heroMotion.js'
const { smoothstep: ease, lerp, clamp } = MathUtils
const { sin, cos, PI } = Math
const sides = [-1, 1]
const pulse = (t, a, b, c, d) => ease(t, a, b) - ease(t, c, d)
const angle = (a) => Math.atan2(sin(a), cos(a))

export function rig(body, seed) {
  const parts = {},
    legs = {}
  body.traverse((p) => {
    if (p.name) parts[p.name] = p
    if (p.name.startsWith('foot')) {
      const id = p.name.slice(4)
      const shin = p.parent,
        thigh = shin.parent
      const end = thigh.position.clone().add(shin.position).add(p.position)
      // Splayed legs bend toward their original knee, humanoids bend forward.
      const pole = id.includes(':') ? shin.position : new Vector3(Number(id) * 0.25, 0, 1)
      legs[id] = solveLimb(thigh, shin, p, end, pole)
    }
  })
  return { parts, legs, phase: seed % 6.28, strike: -5, hits: [], attacks: [], chargePose: 0 }
}

// Each moving tile drives a complete gait cycle. Turning and gait are
// independent of frame rate, and each step finishes at the logical cell.
export function track(actor, x, z, now) {
  const { position: p } = actor.g
  if (actor.move?.x === x && actor.move.z === z) return
  const dx = x - p.x,
    dz = z - p.z
  if (Math.hypot(dx, dz) < 0.001) return
  actor.move = {
    from: p.clone(),
    x,
    z,
    t: Math.max(now, ...actor.hits.map((h) => h.at)),
    heading: Math.atan2(dx, dz),
  }
}

export function houndFacing(actor, pet, target, t) {
  const watch = target ?? actor.watch
  if (watch) {
    actor.heading = Math.atan2(watch.x - pet.x, watch.z - pet.z)
    return actor.heading
  }
  if (actor.move) actor.heading = actor.move.heading
  actor.heading ??= actor.phase
  return actor.heading + 0.29 * sin(t * 1.2 + actor.phase)
}

export function advance(actor, t, delta, facing, frozen, aiming) {
  const { g, move } = actor
  let walk = 0
  if (move) {
    const u = clamp((t - move.t) / (move.duration ?? 0.216), 0, 1)
    const travel = lerp(u, ease(u, 0, 1), 0.46)
    g.position.x = lerp(move.from.x, move.x, travel)
    g.position.z = lerp(move.from.z, move.z, travel)
    walk = pulse(u, 0, 0.21, 0.76, 1)
    actor.gait = travel * 2 * PI * (move.rush ? Math.max(1, Math.round(move.duration * 6)) : 1)
    facing += angle(move.heading - facing) * walk
    if (u === 1) actor.move = null
  }
  if (!actor.oriented) {
    g.rotation.y = facing
    actor.oriented = true
  }
  const turn = angle(facing - g.rotation.y)
  const pivot = actor.kind === 'hound' && !actor.attacks.length && t - actor.strike > 0.39 ? 9 : 23
  g.rotation.y += turn * (1 - Math.exp(-delta * pivot))
  actor.bank = clamp(turn, -1, 1)
  actor.chargePose = MathUtils.damp(actor.chargePose, aiming ? 1 : 0, 18, delta)
  // Resume the same point in the idle motion when the ice breaks.
  if (!frozen && actor.freezeTime != null) actor.phase -= t - actor.freezeTime
  actor.freezeTime = frozen ? (actor.freezeTime ?? t) : null
  pose(actor, t, walk)
}

// Share textures and scene lighting, but keep a wounded actor's glow and
// eventual dissolve off every other instance of the same model.
function personalMaterial(actor) {
  if (actor.material) return actor.material
  const src = actor.body.material
  actor.material = new ShaderMaterial({
    vertexShader: src.vertexShader,
    fragmentShader: src.fragmentShader,
    side: src.side,
    defines: src.defines,
    uniforms: { ...src.uniforms, decay: { value: 0 }, contact: { value: new Vector3() } },
  })
  actor.body.traverse((p) => {
    if (p.isMesh) p.material = actor.material
  })
  return actor.material
}
export function react(actor, e, now, player) {
  const source = e.source ?? player
  const heavy = ['maul', 'axe', 'cleaver', 'rime'].includes(e.effect)
  const solid = ['king', 'knight', 'furnace'].includes(actor.kind)
  const force = clamp(0.56 + e.n / (e.m.max || 15) + (heavy ? 0.26 : 0), 0.62, 1.36) * (solid ? 0.81 : 1)
  const heading = Math.atan2(source.x - e.x, source.z - e.z) - actor.g.rotation.y
  const color =
    e.spell === 'fireball' || e.spell === 'boiler' || e.spell === 'wand'
      ? [1, 0.28, 0.05]
      : e.spell === 'fang'
        ? [0.39, 1, 0.17]
        : e.spell
          ? [0.23, 0.78, 1]
          : solid
            ? [1, 0.73, 0.34]
            : [1, 0.32, 0.17]
  actor.side = -(actor.side || 1)
  actor.hits.push({ at: now + e.delay, force, side: actor.side, dx: sin(heading), dz: cos(heading), color })
  personalMaterial(actor)
}
export function strikeAt(actor, e, now) {
  if (actor.kind === 'king') actor.restAt = now + e.contact
  actor.attacks.push({ at: now + e.delay, pace: e.pace, ranged: !!e.aim, target: e.target ?? e.aim })
}

function contact(actor, t) {
  const flash = actor.material?.uniforms.contact.value
  flash?.setScalar(0)
  let kick = 0,
    twist = 0,
    dx = 0,
    dz = 0
  for (const h of actor.hits) {
    const age = t - h.at
    if (age < 0 || age >= 0.242) continue
    const weight = h.force * pulse(age, 0, 0.043, 0.065, 0.207)
    const settle = h.force * pulse(age, 0.116, 0.186, 0.186, 0.242)
    kick += weight - 0.1 * settle
    twist += h.side * (weight - 0.24 * settle)
    dx += h.dx * weight
    dz += h.dz * weight
    if (age < 0.115) flash.fromArray(h.color).multiplyScalar((1 - ease(age, 0.017, 0.115)) * h.force)
  }
  if (actor.hits.length && t - actor.hits[0].at >= 0.242)
    actor.hits = actor.hits.filter((h) => t - h.at < 0.242)
  return { kick, twist, dx, dz }
}

const goal = new Vector3(),
  inverse = new Quaternion()

// The head leads a glance, the shoulders follow, then the weight settles
// over one leg. Unequal pauses keep the two sides from moving in lockstep.
const idleRates = {
  goblin: 1.35,
  bones: 1.08,
  knight: 0.91,
  furnace: 0.74,
  king: 0.8,
  newt: 1.26,
  spider: 1.52,
  scorpion: 1.04,
}
function groundIdle(actor, m) {
  const { body, parts: p, kind: k } = actor
  const pace = idleRates[k]
  const time = m.clock * pace
  const cycle = time % 7
  const look = pulse(cycle, 0.25, 0.59, 1.34, 1.83) - pulse(cycle, 3.28, 3.55, 4.02, 4.58)
  const shift = pulse(cycle, 0.45, 1.16, 2.06, 2.96) - pulse(cycle, 3.57, 4.12, 5.37, 6.38)
  const weight = m.idle
  const low = !!p['leg1:0']
  const load = weight * (shift + 0.16 * sin(time * 2.33))
  const check = weight * Math.max(0, sin(time * 1.63 + 0.5)) ** 6
  m.load = load
  m.check = check
  m.cycle = cycle
  body.position.x += (low ? 0.055 : 0.105) * load
  body.position.z += (low ? 0.078 : 0.055) * (check - 0.5 * load)
  body.position.y -= low ? 0.025 * check : 0.045 * weight + 0.028 * Math.abs(load) + 0.021 * check
  body.rotation.y += (low ? 0.065 : 0.105) * load
  body.rotation.z -= (low ? 0.044 : 0.036) * load
  body.rotation.x += (low ? 0.049 : 0.061) * check
  p.head.rotation.y += (low ? 0.27 : 0.36 * pace) * look * weight
  p.head.rotation.x += (k === 'newt' ? -0.17 : 0.098) * check - 0.052 * Math.abs(load)
  p.head.rotation.z += 0.09 * load
  if (k === 'goblin') p.head.rotation.y += 0.24 * weight * pulse(cycle, 4.64, 4.85, 5.02, 5.26)
  if (k === 'bones') p.head.rotation.z -= 0.19 * weight * pulse(cycle, 1.04, 1.21, 1.57, 1.84)
}

function biped(actor, motion) {
  const { body, parts: p, kind: k, legs, chargePose: charge } = actor
  const { walk, phase, breath, wind, strike, follow, kick, recoil, fall, death } = motion
  const guard = k === 'knight' || k === 'king',
    iron = k === 'furnace',
    claw = k === 'bones' || iron
  const heavy = guard || iron
  const stride = sin(phase) * walk,
    sway = cos(phase) * walk
  const tilt = k === 'knight' || k === 'goblin' ? 1 : -1
  const buckle = ease(death, 0.102, 0.34)
  const kneel = buckle - fall
  const heavyDrop = k === 'king' ? 0.54 : iron ? 0.37 : 0.25
  const slump = k === 'goblin' ? 0.68 : k === 'bones' ? -0.51 : 0.18
  p.head.rotation.x += 0.49 * kneel - 0.29 * recoil
  p.head.rotation.z += slump * fall
  body.rotation.x += tilt * (1.53 * fall + 0.25 * kneel) - 0.24 * recoil + walk * (heavy ? 0.064 : 0.13)
  body.rotation.z += slump * fall + 0.064 * stride - 0.068 * wind + 0.073 * follow
  body.rotation.y += 0.158 * sway + 0.23 * strike - 0.28 * wind + 0.16 * follow
  body.position.y +=
    0.38 * fall -
    heavyDrop * kneel +
    0.067 * sin(PI * fall) -
    0.053 * wind -
    0.074 * strike -
    0.049 * kick +
    walk * (0.071 * stride ** 2 - 0.061)
  body.position.z -= tilt * 0.58 * fall
  body.position.x -= 0.061 * stride
  p.head.rotation.y -= 0.118 * sway + 0.18 * (strike - wind)
  p.head.rotation.x += 0.079 * wind - 0.084 * strike
  // Lower the shoulder for the rush, then buckle onto a planted leg.
  // Apply the weight shift before solving the feet so the soles stay put.
  const rest = (actor.rest ?? 0) * (1 - fall)
  const brace = (actor.braced ?? 0) * (1 - fall)
  if (k === 'king') {
    body.position.y -= 0.42 * rest + 0.16 * brace
    body.rotation.x += 0.25 * rest + 0.21 * brace
    body.rotation.z -= 0.13 * rest
    p.head.rotation.x += 0.34 * rest - 0.12 * brace
    p.head.rotation.z += 0.13 * rest * sin(motion.clock * 4)
  }
  inverse.copy(body.quaternion).invert()
  for (const s of sides) {
    const arm = p['arm' + s],
      forearm = p['elbow' + s]
    const blade = s < 0,
      swing = s * sway,
      drive = claw ? strike * (blade ? 1 : 0.38) : 0
    const raise = wind + 0.73 * charge
    // Draw the weapon beside the shoulder, sweep across, let the elbow
    // trail the hand on recovery. The offhand stays in front as a guard.
    arm.rotation.set(
      0.056 * breath -
        0.43 * swing +
        0.37 * buckle +
        (claw
          ? 0.32 * raise - 1.14 * drive
          : blade
            ? -0.58 * wind - 0.69 * strike + 0.19 * follow
            : -0.31 * wind + 0.21 * strike),
      blade ? 0.12 * strike - 0.37 * raise + 0.31 * follow : -0.18 * wind + 0.11 * strike,
      s * (0.32 * kick + 0.086 * breath + 0.67 * recoil + 0.46 * fall + 0.19 * walk + 0.28 * raise)
    )
    forearm.rotation.set(
      -0.18 * walk -
        0.144 * kick +
        (claw
          ? -0.88 * raise + 0.95 * drive - 0.24 * follow
          : blade
            ? -0.19 * wind + 1.22 * strike + 0.69 * follow
            : -0.19 * wind + 0.12 * strike),
      s * (0.19 * raise - 0.27 * strike),
      blade && !claw ? 0.61 * wind - 0.23 * strike - 0.39 * follow : s * 0.19 * raise
    )
    arm.rotation.x += 0.115 * s * motion.load
    forearm.rotation.x -= (blade ? 0.18 : 0.09) * motion.check + 0.074 * s * motion.load
    if (guard && !blade) forearm.rotation.y -= 0.19 * motion.check
    if (iron) arm.rotation.z += s * 0.13 * motion.check
    if (k === 'king') {
      arm.rotation.x += rest * (blade ? 0.25 : -0.55) - 0.57 * brace
      forearm.rotation.x -= 0.44 * rest + 0.5 * brace
      arm.rotation.z += s * 0.25 * brace
      arm.rotation.x -= charge * (blade ? 1.19 : 0.34)
      forearm.rotation.z += charge * (blade ? 0.76 : -0.32)
    }
    // The weapon side gives way first. A shield pitches outward as its
    // bearer falls, while the revenant's fingers fly up above the rib cage.
    const loose = ease(death, blade ? 0.14 : 0.22, blade ? 0.47 : 0.57)
    arm.rotation.x += (iron ? 0.86 : k === 'bones' ? -1.44 : blade ? -0.93 : 0.52) * loose
    arm.rotation.z += s * (k === 'bones' ? 0.83 : guard ? 0.56 : 0.29) * loose
    forearm.rotation.y += s * (guard ? 1.33 : 0.77) * loose
    forearm.rotation.x += (blade ? 0.51 : -0.39) * loose
    const leg = legs[s],
      end = leg.end
    const lift = Math.max(0, s * stride)
    // Work back from each planted sole to its hip, cancelling chest sway
    // and keeping a braced rear foot when the torso recoils.
    goal.copy(end)
    goal.y += (heavy ? 0.146 : 0.195) * lift + 0.049 * strike
    goal.z += -(heavy ? 0.31 : 0.385) * swing + (s > 0 ? 0.54 : 0.05) * strike + 0.18 * s * (buckle - fall)
    goal.x += s * 0.047 * (strike + wind)
    // Lift the unloaded boot, set it wider, then draw it back before
    // transferring weight to that side.
    const adjust =
      s < 0 ? pulse(motion.cycle, 1.17, 1.53, 1.85, 2.21) : pulse(motion.cycle, 4.26, 4.63, 5.04, 5.43)
    goal.x += s * 0.054 * adjust * motion.idle
    goal.z += 0.093 * adjust * motion.idle
    goal.y += (heavy ? 0.047 : 0.073) * sin(PI * adjust) * motion.idle
    goal.addScaledVector(body.position, -(1 - fall) / body.scale.x).applyQuaternion(inverse)
    goal.lerp(end, fall)
    goal.z += fall * s * (iron ? 0.14 : 0.31)
    goal.y += fall * (s === 1 ? 0.114 : 0.042)
    leg.point(
      goal.x,
      goal.y,
      goal.z,
      0.35 * lift * swing - body.rotation.x * (1 - fall),
      -body.rotation.y * (1 - fall),
      -body.rotation.z * (1 - fall) + s * fall * 0.32
    )
  }
}

const crawlerOffset = -0.344
const movingLeg = new Quaternion(),
  movingKnee = new Quaternion(),
  identity = new Quaternion()
function plantClaw(leg, body, idle, tap) {
  // Cancel the torso shift in the foot target. Blend back to the normal
  // gait and attack poses as soon as the creature starts moving.
  movingLeg.copy(leg.upper.quaternion)
  movingKnee.copy(leg.lower.quaternion)
  goal.copy(leg.end).multiplyScalar(body.scale.x).sub(body.position)
  goal.z += 0.055 * tap + crawlerOffset
  goal.y += 0.088 * tap
  goal.applyQuaternion(inverse).divide(body.scale)
  leg.point(goal.x, goal.y, goal.z, -body.rotation.x, -body.rotation.y, -body.rotation.z)
  leg.upper.quaternion.slerp(movingLeg, 1 - idle)
  leg.lower.quaternion.slerp(movingKnee, 1 - idle)
  leg.tip.quaternion.slerp(identity, 1 - idle)
}

function skitter(actor, m) {
  const { body, parts: p, kind: k } = actor
  const { clock, phase, walk, breath, wind, strike, follow, kick, twist, fall, twitch } = m
  const curl = ease(m.death, 0.26, 0.73)
  const spider = k === 'spider' || k === 'scorpion',
    dog = k === 'hound'
  if (p.sting) {
    p.sting.rotation.set(
      0.148 * breath - 0.52 * wind + 0.88 * strike + 0.21 * follow - 0.46 * kick - 0.91 * fall,
      0.14 * walk * sin(phase) + 0.19 * m.load,
      0.29 * twist - 0.12 * curl + 0.17 * m.load
    )
  }
  if (!dog) body.position.z += crawlerOffset
  body.rotation.x += 0.105 * wind - 0.29 * strike + 0.13 * follow
  body.rotation.y += sin(phase) * walk * (spider ? 0.071 : dog ? 0.066 : 0.203)
  body.position.y +=
    (spider ? 0.31 : 0.28) * strike - 0.066 * wind + walk * (dog ? 0.13 : 0.065) * sin(phase) ** 2
  body.position.x += 0.07 * walk * cos(phase)
  if (spider) {
    body.rotation.z += (p.sting ? -1.67 : PI) * fall
    body.position.y += (p.sting ? 0.33 : 1.051) * fall + 0.19 * sin(PI * fall)
    for (const s of sides)
      p['fang' + s].rotation.set(
        -0.23 * wind + 0.16 * strike + (p.sting ? 0.78 : -0.41) * curl - 0.13 * s * m.load,
        s *
          (0.079 * breath +
            0.64 * wind -
            0.38 * strike +
            0.28 * kick +
            0.1 * twitch -
            0.51 * curl +
            0.13 * m.check),
        s * (0.11 * walk + 0.14 * wind)
      )
  } else {
    body.rotation.z += 0.97 * fall
    body.rotation.y += 0.38 * curl
    p.head.rotation.y -= 0.47 * curl
    p.head.rotation.z += 0.34 * m.recoil
    body.position.y += 0.11 * fall + 0.082 * sin(fall * PI)
    const pant = dog ? 0.053 + 0.043 * sin(clock * 7) : 0.056 + 0.065 * breath
    p.jaw.rotation.x = pant + 0.69 * wind + 0.41 * strike - 0.13 * follow + 0.28 * kick + 0.43 * fall
    p.jaw.rotation.x += 0.14 * m.check
    p.head.rotation.x -= 0.11 * breath + 0.16 * wind + 0.33 * strike
    p.head.rotation.y -= walk * sin(phase) * 0.104
    if (dog) {
      // Look toward the next subject before the paws have finished turning.
      p.head.rotation.y += 0.47 * (actor.bank ?? 0)
      if (!actor.watch) {
        const sniff = (1 - walk) * (1 - strike) * Math.max(0, sin(clock * 1.71)) ** 4
        p.head.rotation.x += sniff * (0.36 + 0.05 * sin(clock * 19))
        p.head.rotation.y += 0.32 * sin(clock * 1.2)
      }
    }
    for (let i = 0; i < 5; i++) {
      const tail = p['tail' + i]
      tail.rotation.y =
        (dog ? (actor.watch ? 0.048 : 0.142) : 0.229) * sin(clock * (dog ? 4.7 : 4) - i * 0.71) * (1 - fall) +
        0.09 * twitch +
        0.33 * sin(m.death * 16 - i * 0.71) * m.recoil +
        0.215 * curl +
        0.21 * sin(phase - i * 0.6) * walk -
        0.17 * twist
      tail.rotation.x = 0.093 * wind + 0.1 * kick - 0.085 * strike
    }
  }
  if (!dog) inverse.copy(body.quaternion).invert()
  for (const s of sides)
    for (let i = 0; i < (spider ? 4 : 2); i++) {
      const leg = p['leg' + s + ':' + i],
        knee = p['knee' + s + ':' + i]
      // Diagonal trot for paws, alternating groups of four for carapaces.
      const cycle = phase + i * PI + (spider ? i * 0.27 : 0)
      const swing = -cos(cycle) * s * walk,
        lift = Math.max(0, sin(cycle) * s) * walk
      const probe = spider && i === 0 ? Math.max(0, sin(clock * 2.8 + s)) ** 8 * (1 - walk) : 0
      const reach = i === 0 ? 1 : spider && i === 1 ? 0.4 : -0.36
      leg.rotation.set(
        (spider ? -0.12 : dog ? -0.63 : -0.36) * swing - 0.49 * reach * strike + 0.19 * wind,
        -s * (dog ? 0.064 : 0.46) * swing + probe * 0.17 + s * (i - 1.5) * 0.12 * fall,
        s *
          (0.26 * lift +
            probe * 0.205 +
            reach * 0.56 * strike +
            0.17 * kick +
            (spider ? -1.01 : -0.32) * ease(m.death, 0.18 + i * 0.046, 0.52 + i * 0.048) +
            0.12 * twitch)
      )
      knee.rotation.set(
        (i === 0 ? 1 : -1) * (dog ? 0.67 : 0.39) * lift + 0.29 * reach * wind - 0.32 * reach * strike,
        -s * 0.18 * swing,
        s * (0.23 * lift - (spider ? 0.89 : 0.34) * curl + 0.21 * kick)
      )
      if (!dog) {
        const foot = actor.legs[s + ':' + i]
        const tap = i === 0 ? (spider ? probe : Math.max(0, -s * m.load) ** 2 * m.check * 0.7) : 0
        if (m.idle) plantClaw(foot, body, m.idle, tap)
        else foot.tip.quaternion.identity()
      }
    }
}

// Radians per second, sideways reach, depth, lift and bank. Offsets are local
// to the model so turning, pathfinding and targeting keep the same tile origin.
const flightPaths = {
  bat: [2.52, 0.34, 0.18, 0.13, 0.23],
  wasp: [3.18, 0.29, 0.15, 0.09, 0.19],
  moth: [1.78, 0.28, 0.14, 0.14, 0.15],
  sentinel: [1.14, 0.17, 0.1, 0.06, 0.07],
  angler: [1.23, 0.23, 0.21, 0.08, 0.11],
  ray: [1.47, 0.31, 0.22, 0.11, 0.16],
  puff: [0.85, 0.18, 0.12, 0.09, 0.06],
  mask: [1.36, 0.24, 0.13, 0.08, 0.12],
  oracle: [1.02, 0.21, 0.14, 0.1, 0.06],
  wraith: [0.94, 0.17, 0.12, 0.04, 0.06],
}
function hover(actor, clock, weight) {
  const { body, parts, kind } = actor
  const [rate, width, depth, lift, bank] = flightPaths[kind]
  const cycle = clock * rate
  // Hornets pause at either end of a dart. The other fliers drift through
  // uneven loops, banking into the turn while keeping their gaze steady.
  const sweep = cycle + (kind === 'wasp' ? 0.42 * sin(2 * cycle) : 0.38 * sin(0.73 * cycle))
  const side = sin(sweep) * weight
  const forward = sin(1.37 * cycle + 0.7) * weight
  const yaw = bank * cos(sweep) * weight
  body.position.x += width * side
  body.position.z += depth * forward
  body.position.y += lift * cos(2 * sweep + 0.45 * sin(cycle)) * weight
  body.rotation.z += bank * side
  body.rotation.y += yaw
  body.rotation.x += 0.07 * forward
  parts.head.rotation.y -= 0.8 * yaw
  parts.head.rotation.z -= 0.65 * bank * side
}

const tumbleAngles = { oracle: 3.8, ray: 2.93, angler: -1.39, mask: 0.56, puff: 0.19, moth: -0.82 }
function fly(actor, m) {
  const { body, parts: p, kind: k, chargePose: charge } = actor
  const { clock, phase, walk, breath, wind, strike, follow, kick, twist, fall, death, gaze } = m
  const moth = k === 'moth',
    bat = k === 'bat' || k === 'wasp',
    fish = k === 'angler' || k === 'ray',
    orb = k === 'oracle',
    flight = bat || moth || k === 'sentinel'
  const flutter = 1 - ease(death, 0.07, 0.52)
  const flap = sin(clock * (bat ? 18 : moth ? 8 : fish ? 5 : 2.5)) * flutter
  const burst = pulse(death, 0.05, 0.268, 0.276, 0.48)
  const fold = ease(death, 0.162, 0.638)
  if (k === 'puff') {
    body.scale.x = body.scale.z =
      1 + 0.071 * breath + 0.23 * charge - 0.16 * strike + 0.35 * burst - 0.29 * fold
    body.scale.y *= 1 - 0.49 * fold
  }
  const height = fish ? 1.082 : orb ? 1.471 : k === 'mask' ? 1.225 : 1.572
  const bank = walk * sin(phase) * 0.19 + (actor.bank ?? 0) * 0.23
  body.position.y =
    height +
    0.103 * breath +
    0.06 * flap +
    (fish ? -0.19 : 0.24) * wind +
    (fish ? 0.24 : -0.277) * strike +
    0.14 * kick +
    0.186 * walk * sin(phase) -
    (height - (orb ? 0.69 : 0.35)) * fall
  body.position.x += 0.21 * walk * sin(phase) + 0.17 * twist
  const tumble = tumbleAngles[k] ?? 1.14
  body.rotation.z += (orb ? clock * 0.44 : flap * 0.054 - bank * flutter) + tumble * fall
  body.rotation.x +=
    (k === 'bat' ? 1.84 : k === 'wasp' ? -1.39 : k === 'sentinel' ? 1.06 : k === 'mask' ? 1.41 : 0.21) * fall
  body.rotation.y += (moth ? 3.64 : orb ? -1.15 : 0.37) * fold
  body.position.y += (moth ? 0.245 : 0.139) * m.recoil
  body.position.x += (fish ? 0.31 : moth ? -0.56 : 0.13) * fall
  p.head.rotation.x += 0.44 * fold
  if (orb) p.head.rotation.z = -body.rotation.z + gaze * 0.19 + 0.37 * twist
  body.rotation.x += (fish ? -0.34 : 0.15) * strike - 0.21 * wind + 0.14 * walk - 0.154 * follow
  if (fish) body.rotation.y += 0.133 * flap + walk * 0.22 * sin(phase)
  for (const s of sides) {
    const beat = flap + 0.41 * walk * sin(phase + s * 0.15)
    p['wing' + s].rotation.set(
      (flight ? 0.27 : fish ? 0.1 : -0.61) * strike - 0.36 * kick + 0.13 * follow,
      -s *
        ((flight ? 0.616 : fish ? 0.47 : 0.17) * beat +
          0.74 * strike +
          (moth ? 0.49 : flight ? 1.34 : fish ? 0.76 : 0.28) * fold -
          0.41 * wind +
          0.37 * kick),
      s *
        ((flight ? 0.31 : fish ? 0.267 : orb ? 0.213 : 0.419) * beat +
          0.43 * wind +
          0.34 * charge +
          0.27 * kick) +
        bank * flutter +
        s *
          ((flight ? 0.64 : 0.22) * burst + (k === 'mask' ? 1.86 : orb ? 1.15 : fish ? -0.59 : -0.88) * fold)
    )
  }
  // Land on the broad surface of the wings, mask or carapace. The last
  // part of the spin carries into a short skid instead of balancing on a tip.
  if (death > 0) {
    const settle = ease(fall, 0.32, 1)
    const pitch = orb || moth || k === 'mask' ? -PI / 2 : bat ? PI / 2 : fish ? 0.09 : 0.27
    // Retain the oracle's accumulated spin, which can span many revolutions.
    const roll = orb
      ? body.rotation.z
      : k === 'ray'
        ? PI
        : k === 'angler'
          ? -0.81
          : k === 'sentinel'
            ? 0.38
            : 0.045
    const facing = moth ? -2.24 : orb ? 0.49 : fish ? -0.64 : bat ? 0.78 : 0.24
    const landing = new Quaternion().setFromEuler(new Euler(pitch, facing, roll, 'YXZ'))
    body.quaternion.slerp(landing, settle)
    body.position.z -= 0.21 * ease(death, 0.47, 0.713)
    for (const s of sides) {
      const wing = p['wing' + s]
      wing.rotation.y = lerp(wing.rotation.y, s * (k === 'sentinel' ? -1.14 : 0.075), settle)
      wing.rotation.x *= 1 - settle
      if (fish) wing.rotation.z *= 1 - settle
    }
    if (orb) p.head.rotation.z += 0.46 * settle
  }
}

function haunt(actor, m) {
  const { body, parts: p } = actor
  const { clock, breath, walk, phase, wind, strike, follow, kick, twist, death, recoil } = m
  body.position.y =
    0.343 +
    0.11 * breath +
    0.41 * recoil -
    0.38 * ease(death, 0.32, 0.93) +
    0.17 * wind +
    0.19 * walk * sin(phase)
  body.rotation.y += ease(death, 0.21, 0.89) * 4.96
  body.scale.x = body.scale.z = 1.04 * (1 - 0.86 * ease(death, 0.21, 0.96))
  body.scale.y += 0.23 * recoil - 0.77 * ease(death, 0.38, 0.92)
  p.head.rotation.x += 0.98 * ease(death, 0.31, 0.71) - 0.57 * recoil
  for (let i = 0; i < 9; i++)
    p['rag' + i].rotation.set(
      0.22 * sin(clock * 3 + i) + 0.46 * strike + walk * 0.52 - 0.36 * kick,
      sin(i * 2.4) * ease(death, 0.142, 0.68) * 1.9,
      0.18 * cos(clock * 4 + i) + sin(i * 5) * death + 0.24 * twist
    )
  for (const s of sides) {
    p['arm' + s].rotation.set(
      -0.19 + 0.154 * breath - 0.52 * strike - 0.98 * death + walk * 0.25,
      -s * 0.43 * strike,
      s * (0.13 * sin(clock * 2 + s) + 0.47 * wind + 0.67 * death + 0.25 * kick)
    )
    p['elbow' + s].rotation.set(
      -0.55 * wind + 0.45 * strike + 0.42 * follow,
      -s * (0.41 * strike + 0.31 * follow),
      0.32 * twist
    )
  }
  p.head.rotation.z += 0.18 * sin(clock * 1.28)
}

// Freeze ambient motion independently from the real-time impact clock.
export function pose(actor, t, walk = 0, death = 0) {
  const { body, parts: p, kind: k } = actor
  const clock = (actor.freezeTime ?? t) + actor.phase
  const alive = 1 - ease(death, 0.061, 0.406)
  const phase = actor.gait ?? clock * 18
  const king = k === 'king'
  const breath = alive * sin(clock * (king ? 1.8 : k === 'hound' ? 4.8 : 2.89))
  const gaze = alive * sin(clock * 1.51) * sin(clock * 0.77) ** 6
  while (actor.attacks.length && actor.attacks[0].at <= t) {
    const action = actor.attacks.shift()
    actor.strike = action.at
    actor.pace = action.pace
    actor.ranged = action.ranged
    actor.target = action.target
  }
  const age = (t - actor.strike) / (actor.pace ?? 1)
  const wind = pulse(age, 0, 0.094, 0.094, 0.165)
  const strike = pulse(age, 0.092, 0.174, 0.187, king ? 0.36 : 0.303)
  const follow = pulse(age, 0.158, 0.216, 0.216, king ? 0.47 : 0.353)
  const recoil = sin(PI * ease(death, 0, 0.31)),
    fall = king
      ? ease(death, 0.36, 0.69)
      : k === 'moth'
        ? ease(death, 0.17, 0.7)
        : p.wing1
          ? ease(death, 0.106, 0.56) ** 1.55
          : ease(death, 0.18, 0.604)
  const twitch = sin(death * 57) * pulse(death, 0.09, 0.21, 0.36, 0.728)
  const size = king ? 1.21 : k === 'knight' ? 1.11 : 1.04
  const { kick, twist, dx, dz } = contact(actor, t)
  const lunge = actor.ranged
    ? 0.09
    : p.wing1 || p.jaw || p.fang1 || k === 'wraith'
      ? 0.74
      : k === 'furnace' || k === 'bones'
        ? 0.72
        : king
          ? 0.47
          : 0.56
  body.scale.set(size, size * (1 + breath * 0.014), size)
  body.rotation.set(
    0.086 * strike - 0.071 * wind - 0.174 * dz - 0.14 * recoil,
    0.028 * breath + 0.21 * twist,
    0.018 * breath + 0.123 * twist + 0.13 * dx
  )
  body.position.set(
    -0.19 * dx - 0.063 * twist,
    0,
    lunge * strike - 0.109 * wind - 0.235 * dz - 0.309 * ease(death, 0.08, 0.42)
  )
  p.head.rotation.set(
    0.038 * breath - 0.231 * kick + 0.181 * strike + 0.25 * fall,
    0.192 * gaze + 0.26 * twist,
    alive * 0.069 * cos(clock * 1.74) + 0.28 * recoil + 0.17 * twist
  )
  if (p.eyes)
    p.eyes.scale.y =
      death > 0.22 || kick > 0.63 ? 0.04 : Math.max(0.04, 1 - Math.max(0, cos(clock * 1.92)) ** 200)
  const attack = pulse(age, 0, 0.085, 0.22, king ? 0.49 : 0.39)
  const hit =
    actor.freezeTime == null && actor.hits.length ? pulse(t - actor.hits[0].at, -0.12, 0, 0.06, 0.24) : 0
  const idle = alive * (1 - Math.max(walk, actor.chargePose, actor.rest ?? 0, actor.braced ?? 0, attack, hit))
  const motion = {
    idle,
    load: 0,
    check: 0,
    cycle: 0,
    clock,
    phase,
    walk,
    breath,
    gaze,
    wind,
    strike,
    follow,
    kick,
    twist,
    recoil,
    fall,
    twitch,
    death,
  }
  if (idleRates[k]) groundIdle(actor, motion)
  if (p.wing1) fly(actor, motion)
  else if (p.fang1 || p.jaw) skitter(actor, motion)
  else if (k === 'wraith') haunt(actor, motion)
  else biped(actor, motion)
  if (flightPaths[k]) hover(actor, clock, idle)
  const shadow = actor.g?.children[1]
  if (shadow && (flightPaths[k] || idleRates[k])) {
    shadow.position.x = body.position.x
    shadow.position.z = body.position.z
  }
  if (death > 0 && k !== 'wraith') {
    const gap = floorGap(body)
    const land = ease(fall, 0.31, 1)
    const bounce = sin(PI * ease(fall, 0.77, 1)) * (k === 'furnace' || king ? 0.025 : 0.077)
    body.position.y += bounce - gap * (gap < 0 ? 1 : land)
  }
}

const collapseSeconds = { king: 1.84, wraith: 1.36, moth: 1.21, oracle: 1.21, furnace: 1.14, knight: 1.14 }
export function defeat(actor, time) {
  const { g, kind } = actor
  const material = personalMaterial(actor)
  const decay = material.uniforms.decay
  if (actor.charge) actor.charge.visible = false
  const duration = collapseSeconds[kind] ?? 0.98
  return {
    g,
    t: time,
    duration,
    material,
    animate(t, u) {
      pose(actor, t, 0, u)
      decay.value = ease(u, kind === 'wraith' ? 0.28 : kind === 'puff' ? 0.46 : 0.71, 1)
      g.children[1].scale.setScalar(2.9 * (1 - decay.value))
    },
  }
}
