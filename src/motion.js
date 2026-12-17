import { MathUtils, ShaderMaterial, Vector3, Quaternion } from 'three'
import { solveLimb } from './heroMotion.js'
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
  })
  if (parts.foot1)
    for (const s of sides) {
      const thigh = parts['leg' + s],
        shin = parts['knee' + s],
        foot = parts['foot' + s]
      const end = thigh.position.clone().add(shin.position).add(foot.position)
      legs[s] = solveLimb(thigh, shin, foot, end, new Vector3(s * 0.25, 0, 1))
    }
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
function biped(actor, motion) {
  const { body, parts: p, kind: k, legs, chargePose: charge } = actor
  const { walk, phase, breath, wind, strike, follow, kick, twist, recoil, fall, death } = motion
  const guard = k === 'knight' || k === 'king',
    iron = k === 'furnace',
    claw = k === 'bones' || iron
  const heavy = guard || iron
  const stride = sin(phase) * walk,
    sway = cos(phase) * walk
  const tilt = guard ? 1 : -1
  const buckle = ease(death, 0.135, 0.4)
  body.rotation.x += tilt * 1.47 * fall - 0.16 * recoil + walk * (heavy ? 0.064 : 0.13)
  body.rotation.z += 0.17 * fall + 0.064 * stride - 0.068 * wind + 0.073 * follow
  body.rotation.y += 0.158 * sway + 0.23 * strike - 0.28 * wind + 0.16 * follow
  body.position.y +=
    0.38 * fall -
    0.221 * (buckle - fall) +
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
    if (k === 'king') {
      arm.rotation.x += rest * (blade ? 0.25 : -0.55) - 0.57 * brace
      forearm.rotation.x -= 0.44 * rest + 0.5 * brace
      arm.rotation.z += s * 0.25 * brace
      arm.rotation.x -= charge * (blade ? 1.19 : 0.34)
      forearm.rotation.z += charge * (blade ? 0.76 : -0.32)
    }
    const leg = legs[s],
      end = leg.end
    const lift = Math.max(0, s * stride)
    // Work back from each planted sole to its hip, cancelling chest sway
    // and keeping a braced rear foot when the torso recoils.
    goal.copy(end)
    goal.y += (heavy ? 0.146 : 0.195) * lift + 0.049 * strike
    goal.z += -(heavy ? 0.31 : 0.385) * swing + (s > 0 ? 0.54 : 0.05) * strike + 0.18 * s * (buckle - fall)
    goal.x += s * 0.047 * (strike + wind)
    goal.addScaledVector(body.position, -(1 - fall) / body.scale.x).applyQuaternion(inverse)
    goal.lerp(end, fall)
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

function skitter(actor, m) {
  const { body, parts: p, kind: k } = actor
  const { clock, phase, walk, breath, wind, strike, follow, kick, twist, fall, twitch } = m
  const spider = k === 'spider' || k === 'scorpion',
    dog = k === 'hound'
  if (p.sting) {
    p.sting.rotation.set(
      0.148 * breath - 0.52 * wind + 0.88 * strike + 0.21 * follow - 0.46 * kick + 0.99 * fall,
      0.14 * walk * sin(phase),
      0.29 * twist
    )
  }
  if (!dog) body.position.z -= 0.344
  body.rotation.x += 0.105 * wind - 0.29 * strike + 0.13 * follow
  body.rotation.y += sin(phase) * walk * (spider ? 0.071 : dog ? 0.066 : 0.203)
  body.position.y +=
    (spider ? 0.31 : 0.28) * strike - 0.066 * wind + walk * (dog ? 0.13 : 0.065) * sin(phase) ** 2
  body.position.x += 0.07 * walk * cos(phase)
  if (spider) {
    body.rotation.z += PI * fall
    body.position.y += 1.051 * fall + 0.31 * sin(PI * fall)
    for (const s of sides)
      p['fang' + s].rotation.set(
        -0.23 * wind + 0.16 * strike,
        s * (0.079 * breath + 0.64 * wind - 0.38 * strike + 0.28 * kick + 0.1 * twitch),
        s * (0.11 * walk + 0.14 * wind)
      )
  } else {
    body.rotation.z += 1.59 * fall
    body.position.y += 0.11 * fall + 0.082 * sin(fall * PI)
    const pant = dog ? 0.19 + 0.094 * sin(clock * 11) : 0.056 + 0.065 * breath
    p.jaw.rotation.x = pant + 0.69 * wind + 0.41 * strike - 0.13 * follow + 0.28 * kick + 0.22 * fall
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
        (dog ? 0.312 : 0.229) * sin(clock * (dog ? 8 : 4) - i * 0.71) * (1 - fall) +
        0.25 * twitch +
        0.21 * sin(phase - i * 0.6) * walk -
        0.17 * twist
      tail.rotation.x = 0.093 * wind + 0.1 * kick - 0.085 * strike
    }
  }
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
            (spider ? -0.92 : -0.32) * fall +
            0.12 * twitch)
      )
      knee.rotation.set(
        (i === 0 ? 1 : -1) * (dog ? 0.67 : 0.39) * lift + 0.29 * reach * wind - 0.32 * reach * strike,
        -s * 0.18 * swing,
        s * (0.23 * lift - 0.34 * fall + 0.21 * kick)
      )
    }
}

function fly(actor, m) {
  const { body, parts: p, kind: k, chargePose: charge } = actor
  const { clock, phase, walk, breath, wind, strike, follow, kick, twist, fall, death, gaze } = m
  const moth = k === 'moth',
    bat = k === 'bat' || k === 'wasp',
    fish = k === 'angler' || k === 'ray',
    orb = k === 'oracle',
    flight = bat || moth || k === 'sentinel'
  const flap = sin(clock * (bat ? 18 : moth ? 8 : fish ? 5 : 2.5))
  if (k === 'puff') body.scale.x = body.scale.z = 1 + 0.071 * breath + 0.23 * charge - 0.16 * strike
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
  body.rotation.z += orb ? clock * 0.44 + death * 5 : flap * 0.054 + fall * 1.721 - bank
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
          0.956 * fall -
          0.41 * wind +
          0.37 * kick),
      s *
        ((flight ? 0.31 : fish ? 0.267 : orb ? 0.213 : 0.419) * beat +
          0.43 * wind +
          0.34 * charge +
          0.27 * kick) +
        bank
    )
  }
}

function haunt(actor, m) {
  const { body, parts: p } = actor
  const { clock, breath, walk, phase, wind, strike, follow, kick, twist, death, recoil } = m
  body.position.y = 0.343 + 0.11 * breath + 0.51 * death + 0.17 * wind + 0.19 * walk * sin(phase)
  body.rotation.y += death * death * 7
  body.scale.x = body.scale.z = 1.04 * (1 - 0.86 * ease(death, 0.21, 0.96))
  body.scale.y += 0.36 * recoil
  for (let i = 0; i < 9; i++)
    p['rag' + i].rotation.set(
      0.22 * sin(clock * 3 + i) + 0.46 * strike + walk * 0.52 - 0.36 * kick,
      0,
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
  const phase = actor.gait ?? clock * 18
  const king = k === 'king'
  const breath = sin(clock * (king ? 1.8 : k === 'hound' ? 4.8 : 2.89))
  const gaze = sin(clock * 1.51) * sin(clock * 0.77) ** 6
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
    fall = ease(death, 0.18, 0.63)
  const twitch = sin(death * 71) * sin(death * PI)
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
    0.069 * cos(clock * 1.74) + 0.28 * recoil + 0.17 * twist
  )
  if (p.eyes)
    p.eyes.scale.y =
      death > 0.22 || kick > 0.63 ? 0.04 : Math.max(0.04, 1 - Math.max(0, cos(clock * 1.92)) ** 200)
  const motion = {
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
  if (p.wing1) fly(actor, motion)
  else if (p.fang1 || p.jaw) skitter(actor, motion)
  else if (k === 'wraith') haunt(actor, motion)
  else biped(actor, motion)
}

export function defeat(actor, time) {
  const { g, kind } = actor
  const material = personalMaterial(actor)
  const decay = material.uniforms.decay
  if (actor.charge) actor.charge.visible = false
  const duration = kind === 'king' ? 1.58 : kind === 'wraith' ? 1.24 : 0.93
  return {
    g,
    t: time,
    duration,
    material,
    animate(t, u) {
      pose(actor, t, 0, u)
      decay.value = ease(u, kind === 'wraith' ? 0.24 : 0.63, 1)
      g.children[1].scale.setScalar(2.9 * (1 - decay.value))
    },
  }
}
