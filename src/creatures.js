import { Object3D } from 'three'
import { Batch } from './art.js'

const bone = 0xffe9bc,
  ebony = 0x201724,
  brass = 0xd9963d,
  steel = 0x718398
const glow = [1.8, 0.33, 0.03],
  ghost = [0.19, 1.8, 1.63],
  coal = 0x2b2025
const sides = [-1, 1]
// Parts are drawn in model coordinates. Shift each batch back to its own hinge.
export function joint(root, b, name, x, y, z) {
  const part = b.mesh(root.material)
  part.geometry.translate(-x, -y, -z)
  part.position.set(x, y, z)
  part.name = name
  root.add(part)
  return part
}
// Batches use the same model coordinates even when their pivots are nested.
export function segment(parent, batch, name, pivot) {
  const part = joint(parent, batch, name, ...pivot)
  for (let node = parent; node.name; node = node.parent) part.position.sub(node.position)
  return part
}
// Pointed legs end in the shin mesh, with no separate boot to plant.
export function legTip(shin, knee, foot) {
  const tip = new Object3D()
  tip.name = shin.name.replace('knee', 'foot')
  tip.position.set(foot[0] - knee[0], foot[1] - knee[1], foot[2] - knee[2])
  shin.add(tip)
}
function eye(b, x, y, z, r, color) {
  const tilt = Math.sign(x) * 0.34
  b.ball(x, y, z, r * 1.24, r * 0.87, r, 0x0f0b11, 4, 0, 0, tilt, 1)
  b.ball(x, y, z + r * 0.42, r * 0.75, r * 0.37, r * 0.33, color, 5, 0, 0, tilt)
}
function spider(mat) {
  const shell = 0x31283b,
    ridge = 0x82544e,
    leg = 0x312139,
    red = 0x8a2126
  const b = new Batch()
  b.ball(0, 0.57, -0.39, 1.04, 1, 1.27, shell, 4, 0, 0, 0, 1)
  b.ball(0, 0.46, 0.19, 0.81, 0.69, 0.86, leg, 2, 0, 0, 0, 1)
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const z = -0.75 + i * 0.22
      b.rod(
        [s * 0.045, 1.055 - Math.abs(z + 0.4) * 0.52, z],
        [s * 0.41, 0.73, z - 0.11],
        0.086,
        0.038,
        i === 1 || i === 2 ? red : ridge,
        4,
        5
      )
      b.rod([s * 0.32, 0.81, z], [s * 0.56, 0.95, z - 0.14], 0.084, 0.003, shell)
    }
    b.rod([s * 0.32, 0.59, 0.23], [s * 0.52, 0.94, 0.08], 0.13, 0.004, ridge)
  }
  const root = b.mesh(mat)
  const head = new Batch()
  head.ball(0, 0.55, 0.54, 0.84, 0.58, 0.57, shell, 4, 0, 0, 0, 1)
  for (const s of sides) {
    eye(head, s * 0.135, 0.6, 0.765, 0.19, glow)
    eye(head, s * 0.295, 0.62, 0.696, 0.111, glow)
    eye(head, s * 0.207, 0.747, 0.646, 0.089, glow)
    eye(head, s * 0.344, 0.713, 0.551, 0.066, glow)
    head.rod([s * 0.036, 0.677, 0.761], [s * 0.37, 0.83, 0.521], 0.047, 0.012, leg)
    const jaw = new Batch()
    for (let j = 0; j < 3; j++)
      jaw.rod(
        [s * (0.119 + j * 0.039), 0.364, 0.834],
        [s * (0.055 + j * 0.047), 0.23 + j * 0.026, 0.913],
        0.021,
        0.002,
        bone
      )
    jaw.ball(s * 0.162, 0.389, 0.748, 0.266, 0.228, 0.255, red, 4, 0, 0, 0, 1)
    jaw.rod([s * 0.176, 0.38, 0.775], [s * 0.211, 0.259, 0.924], 0.095, 0.059, bone)
    jaw.rod([s * 0.211, 0.259, 0.924], [s * 0.095, 0.162, 0.922], 0.061, 0.001, 0xd59c65)
    jaw.rod([s * 0.275, 0.45, 0.58], [s * 0.426, 0.283, 0.751], 0.062, 0.041, ridge)
    jaw.rod([s * 0.426, 0.283, 0.751], [s * 0.372, 0.33, 0.955], 0.049, 0.002, bone)
    joint(root, jaw, 'fang' + s, s * 0.17, 0.44, 0.68)
    for (let i = 0; i < 4; i++) {
      const limb = new Batch(),
        z = 0.37 - i * 0.23
      const hip = [s * 0.26, 0.47, z],
        bend = [s * (0.73 + 0.13 * Math.sin(i)), 0.91 + 0.16 * Math.cos(i * 2), z * 1.98]
      const ankle = [s * (1.13 - 0.062 * Math.abs(i - 1.5)), 0.24, z * 2.64]
      const foot = [s * 1.05, 0.013, z * 2.79]
      limb.rod(hip, bend, 0.106, 0.074, shell, 4, 6)
      limb.ball(...bend, 0.221, 0.211, 0.221, ridge, 2)
      const upper = joint(root, limb, 'leg' + s + ':' + i, ...hip)
      const shin = new Batch()
      shin.rod(bend, ankle, 0.083, 0.046, leg, 4, 6)
      shin.rod(ankle, foot, 0.058, 0.002, coal)
      const onLeg = (u) => bend.map((v, j) => v + (ankle[j] - v) * u)
      for (const u of [0.13, 0.26, 0.68])
        shin.rod(
          onLeg(u),
          onLeg(u + 0.078),
          0.084 - u * 0.035,
          0.082 - u * 0.035,
          u === 0.68 ? ridge : red,
          4,
          6
        )
      for (const u of [0.25, 0.44, 0.62]) {
        const p = onLeg(u)
        shin.rod(p, [p[0] + s * 0.09, p[1] + 0.075, p[2]], 0.031, 0.001, ridge)
      }
      legTip(segment(upper, shin, 'knee' + s + ':' + i, bend), bend, foot)
    }
  }
  joint(root, head, 'head', 0, 0.5, 0.32)
  return root
}
function quadruped(mat, dog) {
  const b = new Batch(),
    fur = dog ? 0x716356 : 0x65252a,
    light = dog ? 0xaa967c : 0xa04424,
    back = dog ? 0x393336 : 0x321b27,
    h = dog ? 0.704 : 0.338
  if (dog) {
    // Deep breast, hollow flanks and a pronounced pelvic ridge.
    b.ball(0, 0.66, 0.209, 0.507, 0.684, 0.886, fur, 4, 0, 0, 0, 1)
    b.ball(0, 0.737, -0.236, 0.362, 0.404, 0.849, fur, 4, 0, 0, 0, 1)
    b.ball(0, 0.729, -0.512, 0.46, 0.465, 0.446, fur)
    b.rod([0, 0.884, -0.583], [0, 0.929, 0.283], 0.119, 0.157, back, 4)
    b.rod([0, 0.679, 0.293], [0, 1.04, 0.538], 0.244, 0.164, fur, 4)
    b.rod([0, 0.964, 0.598], [0, 0.366, 0.465], 0.15, 0.024, light, 4)
    for (const s of sides) {
      for (let i = 0; i < 4; i++) {
        const x = s * (0.241 - i * i * 0.006),
          z = 0.222 - i * 0.085
        b.rod([x * 0.79, 0.884, z], [x, 0.661, z - 0.041], 0.029, 0.021, 0x8d7e69, 4, 5)
        b.rod([x, 0.661, z - 0.041], [x * 0.75, 0.486 + i * 0.018, z + 0.037], 0.021, 0.009, 0x8d7e69, 4, 5)
      }
      for (let j = 0; j < 5; j++) {
        const z = 0.386 - j * 0.144
        b.rod([s * 0.094, 0.945, z], [s * 0.187, 0.81 - j * 0.013, z - 0.172], 0.063, 0.002, back, 4, 5)
      }
    }
  } else {
    b.ball(0, h, -0.076, 0.744, 0.549, 1.436, fur, 4, 0, 0, 0, 1)
    b.ball(0, h - 0.109, 0.031, 0.641, 0.415, 1.289, light)
    for (let i = 0; i < 8; i++) {
      const z = 0.371 - i * 0.129,
        y = 0.576 - 0.29 * z * z
      b.rod([0, y, z], [0, y + 0.359 - i * 0.028, z - 0.243], 0.12, 0.001, back, 4, 5)
      for (const s of sides) {
        b.rod([0, y, z], [s * 0.375, 0.407, z - 0.072], 0.098, 0.044, back, 4, 5)
        b.rod([s * 0.248, 0.478, z], [s * 0.408, 0.454, z - 0.137], 0.038, 0.002, i % 2 ? glow : light, 5)
      }
    }
  }
  const root = b.mesh(mat),
    head = new Batch(),
    jaw = new Batch()
  const y = dog ? 1.026 : 0.443,
    z = dog ? 0.647 : 0.576,
    mouth = y - 0.106
  if (dog) {
    head.ball(0, y, z, 0.508, 0.476, 0.551, fur, 4, 0, 0, 0, 1)
    head.rod([0, y - 0.014, z + 0.117], [0, y - 0.065, z + 0.494], 0.145, 0.078, light, 4, 7)
    head.ball(0, y - 0.039, z + 0.49, 0.184, 0.138, 0.141, ebony, 3, 0, 0, 0, 1)
    head.rod([0, y + 0.097, z + 0.151], [0, y - 0.026, z + 0.431], 0.074, 0.059, fur, 4, 5)
    jaw.rod([0, mouth - 0.033, z + 0.041], [0, mouth - 0.053, z + 0.468], 0.108, 0.048, light, 4)
    jaw.rod([0, mouth, z + 0.134], [0, mouth - 0.021, z + 0.482], 0.087, 0.036, ebony)
  } else {
    head.ball(0, y, z, 0.881, 0.464, 0.718, fur, 4, 0, 0, 0, 1)
    head.rod([0, y - 0.016, z + 0.124], [0, y - 0.042, z + 0.547], 0.204, 0.121, back, 4, 6)
    // Broad maxilla behind the curved tooth row, visible from above.
    head.ball(0, y - 0.019, z + 0.29, 0.747, 0.217, 0.496, fur, 4, 0, 0, 0, 1)
    jaw.ball(0, mouth - 0.041, z + 0.215, 0.672, 0.166, 0.671, 0x240e19, 4, 0, 0, 0, 1)
    jaw.ball(0, mouth - 0.112, z + 0.19, 0.689, 0.143, 0.694, light)
  }
  for (const s of sides) {
    if (dog) {
      const rim = [s * 0.177, y + 0.143, z - 0.035],
        tip = [s * 0.279, y + (s > 0 ? 0.297 : 0.441), z - 0.123]
      head.rod(rim, tip, 0.111, s > 0 ? 0.055 : 0.003, back, 4, 5)
      if (s > 0) head.rod(tip, [0.358, y + 0.224, z - 0.007], 0.058, 0.004, fur, 4, 5)
      head.rod(
        [s * 0.182, y + 0.153, z + 0.057],
        [tip[0] * 0.95, tip[1] - 0.035, tip[2] + 0.034],
        0.054,
        0.003,
        0x8a5c50,
        4
      )
      for (let i = 0; i < 3; i++)
        head.rod(
          [s * 0.17, y + 0.053 - i * 0.067, z],
          [s * (0.297 - i * 0.016), y - 0.069 - i * 0.097, z - 0.112],
          0.085,
          0.003,
          i === 2 ? light : fur,
          4
        )
      head.rod([s * 0.047, y + 0.102, z + 0.228], [s * 0.22, y + 0.068, z + 0.098], 0.032, 0.051, back, 4)
      // A tired amber iris and a small catchlight distinguish the stray from a hostile.
      head.ball(s * 0.132, y + 0.045, z + 0.205, 0.105, 0.082, 0.067, ebony, 4, 0, 0, -s * 0.15, 1)
      head.ball(s * 0.128, y + 0.043, z + 0.233, 0.054, 0.059, 0.022, 0xba7b35, 5)
      head.ball(s * 0.126, y + 0.047, z + 0.241, 0.033, 0.046, 0.014, 0x140f0c, 5)
      head.ball(s * 0.12, y + 0.058, z + 0.249, 0.014, 0.014, 0.007, 0xffe5b9, 5)
    } else {
      eye(head, s * 0.255, y + 0.082, z + 0.258, 0.188, glow)
      head.rod([s * 0.093, y + 0.106, z + 0.326], [s * 0.471, y + 0.235, z - 0.007], 0.058, 0.081, back, 4, 5)
      head.rod([s * 0.47, y + 0.235, z], [s * 0.599, y + 0.394, z - 0.311], 0.085, 0.001, 0xb08864)
      for (let j = 0; j < 3; j++) {
        const a = [s * 0.321, y + 0.04 - j * 0.046, z - 0.027],
          tip = [s * (0.733 - j * 0.057), y + 0.227 - j * 0.159, z - 0.306]
        head.rod(a, tip, 0.091, 0.003, j === 1 ? light : back, 4, 5)
        head.rod([s * 0.397, a[1], z], tip, 0.019, 0.001, glow, 5, 4)
      }
      head.ball(s * 0.059, y + 0.008, z + 0.548, 0.041, 0.048, 0.041, ebony)
      for (let j = 0; j < 6; j++) {
        const x = s * (0.036 + j * 0.051),
          d = z + 0.526 - j * j * 0.007
        const prev = j === 0 ? 0 : s * (0.036 + (j - 1) * 0.051)
        const depth = z + 0.526 - Math.max(0, j - 1) ** 2 * 0.007
        head.rod([prev, mouth + 0.066, depth], [x, mouth + 0.066, d], 0.049, 0.05, 0x58202a, 4, 6)
        jaw.rod([prev, mouth - 0.121, depth - 0.031], [x, mouth - 0.121, d - 0.031], 0.04, 0.04, fur, 4, 6)
        head.rod(
          [x, mouth + 0.052, d],
          [x * 0.936, mouth - (j === 3 ? 0.153 : 0.079), d + 0.046],
          0.033,
          0.001,
          bone
        )
        jaw.rod([x, mouth - 0.106, d - 0.034], [x * 1.024, mouth - 0.018, d + 0.019], 0.023, 0.001, bone)
      }
    }
    for (let i = 0; i < 2; i++) {
      const limb = new Batch(),
        front = i === 0,
        hip = [s * (dog ? 0.173 : 0.251), h, front ? 0.328 : -0.452]
      const knee = [s * (dog ? 0.193 : 0.514), dog ? 0.356 : 0.192, hip[2] + (front ? -0.084 : 0.128)]
      const ankle = [s * (dog ? 0.194 : 0.579), 0.099, hip[2] + (front ? 0.094 : -0.115)]
      limb.rod(hip, knee, dog ? 0.112 : 0.119, dog ? 0.061 : 0.079, fur, 4)
      const upper = joint(root, limb, 'leg' + s + ':' + i, ...hip)
      const shin = new Batch()
      shin.rod(knee, ankle, dog ? 0.058 : 0.079, dog ? 0.043 : 0.053, light, 4)
      const paw = dog ? shin : new Batch()
      paw.ball(...ankle, dog ? 0.143 : 0.152, 0.124, 0.242, light)
      for (let j = -1; j <= 1; j++) {
        const x = ankle[0] + j * 0.057
        paw.rod(
          [x, 0.079, ankle[2] + 0.05],
          [x + j * 0.046, 0.018, ankle[2] + (dog ? 0.158 : 0.21)],
          dog ? 0.023 : 0.029,
          0.008,
          dog ? ebony : bone
        )
      }
      const lower = segment(upper, shin, 'knee' + s + ':' + i, knee)
      if (!dog) segment(lower, paw, 'foot' + s + ':' + i, ankle)
    }
  }
  const skull = joint(root, head, 'head', 0, y, z - 0.23)
  segment(skull, jaw, 'jaw', [0, mouth, z + 0.009])
  let parent = root,
    base = [0, 0, 0],
    p = [0, h, -0.49]
  for (let i = 0; i < 5; i++) {
    const tail = new Batch(),
      end = [0, p[1] + (dog ? -0.156 + i * 0.037 : i < 2 ? -0.102 : -0.013), p[2] - (dog ? 0.158 : 0.213)]
    tail.rod(
      p,
      end,
      dog ? 0.074 - i * 0.013 : 0.188 - i * 0.036,
      dog ? 0.062 - i * 0.013 : 0.156 - i * 0.036,
      dog ? (i > 2 ? light : back) : i % 2 ? back : fur,
      4
    )
    if (!dog) tail.rod(p, [0, p[1] + 0.19 - i * 0.029, p[2] - 0.062], 0.06, 0.001, glow)
    parent = joint(parent, tail, 'tail' + i, ...p)
    parent.position.set(...p.map((v, j) => v - base[j]))
    base = p
    p = end
  }
  return root
}
export function beast(kind, mat) {
  if (kind === 'spider') return spider(mat)
  if (kind === 'wraith') return wraith(mat)
  return quadruped(mat, kind === 'hound')
}
function wraith(mat) {
  const cloth = 0x1d1b31,
    fold = 0x403254,
    blue = 0x258385
  const b = new Batch()
  b.rod([0, 0.76, 0], [0, 1.32, 0], 0.231, 0.441, cloth, 4, 9)
  b.rod([0, 1.03, 0.14], [0, 1.39, 0.11], 0.19, 0.3, ebony)
  for (const s of sides) {
    for (let i = 0; i < 4; i++)
      b.rod(
        [s * 0.021, 1.209 - i * 0.084, 0.443 - i * 0.027],
        [s * (0.377 - i * 0.027), 1.33 - i * 0.093, 0.183],
        0.025,
        0.046,
        i === 0 ? brass : 0x9e9aa7
      )
    b.rod([s * 0.234, 1.172, 0], [s * 0.72, 1.619, -0.071], 0.294, 0.006, fold, 4)
    b.rod([s * 0.341, 1.174, 0.18], [s * 0.706, 1.602, -0.051], 0.046, 0.007, blue)
  }
  b.box(0, 1.176, 0.469, 0.172, 0.172, 0.057, brass, 2, 0, 0, 0.785)
  b.box(0, 1.176, 0.506, 0.106, 0.106, 0.032, ghost, 5, 0, 0, 0.785)
  const root = b.mesh(mat)
  const head = new Batch()
  head.rod([0, 1.38, 0.04], [0, 1.86, -0.05], 0.393, 0.325, cloth, 4, 8)
  head.rod([0, 1.84, -0.05], [0, 2.064, -0.424], 0.329, 0.041, fold, 4, 8)
  head.ball(0, 1.589, 0.203, 0.658, 0.707, 0.462, 0x0c0a19, 4, 0, 0, 0, 1)
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const x = s * (0.219 + 0.051 * i)
      head.rod(
        [x, 1.749, 0.19],
        [x * 1.39, 2.205 - i * 0.11, -0.055],
        0.072,
        0.001,
        i === 1 ? blue : cloth,
        4,
        5
      )
      b.rod(
        [s * (0.255 + 0.071 * i), 1.31, 0.133],
        [s * (0.443 + i * 0.073), 0.788 + i * 0.127, 0.197],
        0.087,
        0.002,
        fold,
        4,
        5
      )
    }
    head.rod([0, 1.969, 0.275], [s * 0.315, 1.691, 0.32], 0.075, 0.069, fold, 4)
    head.rod([s * 0.315, 1.691, 0.32], [s * 0.281, 1.239, 0.37], 0.074, 0.007, blue)
    head.ball(s * 0.127, 1.646, 0.414, 0.154, 0.052, 0.043, ghost, 5, 0, 0, s * 0.31)
    head.rod([s * 0.123, 1.629, 0.422], [s * 0.13, 1.5, 0.424], 0.018, 0.001, blue, 5)
    head.rod([0, 1.511, 0.427], [s * 0.197, 1.583, 0.388], 0.053, 0.037, 0xb4b4a3)
    for (let i = 0; i < 3; i++)
      head.rod(
        [s * (0.026 + 0.051 * i), 1.512 + i * 0.02, 0.43 - i * 0.012],
        [s * (0.026 + 0.053 * i), 1.382 + i * 0.036, 0.433 - i * 0.014],
        0.022,
        0.002,
        bone
      )
    const arm = new Batch()
    const upper = new Batch()
    upper.rod([s * 0.352, 1.24, 0], [s * 0.647, 0.938, 0.187], 0.182, 0.105, fold, 4)
    arm.rod([s * 0.647, 0.938, 0.187], [s * 0.675, 1.064, 0.507], 0.128, 0.163, cloth, 4)
    arm.rod([s * 0.675, 1.064, 0.507], [s * 0.675, 1.084, 0.554], 0.169, 0.161, blue)
    arm.ball(s * 0.675, 1.084, 0.581, 0.243, 0.116, 0.196, 0x78bcbb)
    for (let j = -2; j <= 2; j++) {
      const x = s * (0.675 + j * 0.047)
      arm.rod([x, 1.101, 0.581], [x + j * s * 0.026, 1.176, 0.783], 0.027, 0.019, bone)
      arm.rod(
        [x + j * s * 0.026, 1.176, 0.783],
        [x + j * s * 0.037, 1.021, 0.946 - 0.027 * j * j],
        0.021,
        0.001,
        ghost
      )
    }
    const shoulder = joint(root, upper, 'arm' + s, s * 0.352, 1.24, 0)
    segment(shoulder, arm, 'elbow' + s, [s * 0.647, 0.938, 0.187])
  }
  joint(root, head, 'head', 0, 1.388, 0.02)
  for (let i = 0; i < 9; i++) {
    const strip = new Batch(),
      a = (i * Math.PI * 2) / 9,
      x = Math.sin(a),
      z = Math.cos(a)
    const tip = [x * 0.56, 0.042 + 0.103 * (i % 3), z * 0.54 - 0.15]
    strip.rod(
      [x * 0.191, 0.992, z * 0.191],
      [x * 0.291, 0.536, z * 0.291],
      0.158,
      0.131,
      i % 2 ? cloth : fold,
      4,
      5
    )
    strip.rod([x * 0.291, 0.536, z * 0.291], tip, 0.132, 0.001, i % 2 ? cloth : blue, 4, 5)
    strip.ball(tip[0], tip[1] - 0.037, tip[2], 0.022, 0.047, 0.022, ghost)
    joint(root, strip, 'rag' + i, x * 0.191, 0.992, z * 0.191)
  }
  return root
}

export function regalia(chest, head, arms, kind) {
  const king = kind === 'king',
    goblin = kind === 'goblin'
  const trim = king ? 0xffcb57 : goblin ? brass : 0xb8cfde,
    metal = king ? 0x45242a : 0x303747
  if (goblin) {
    // A scavenged jawbone lashed over one shoulder, and a hooked chopping edge.
    for (let i = 0; i < 5; i++) {
      const x = 0.22 + 0.083 * i,
        y = 1.33 - 0.026 * i
      chest.rod([x, y, 0.163], [x + 0.174, y + 0.25 - i * 0.023, 0.199], 0.07, 0.004, 0xa89979, 4, 5)
      chest.rod([x, y, 0.18], [x + 0.079, y - 0.226, 0.27], 0.081, 0.001, 0x432c30, 4, 5)
    }
    const hook = arms[0]
    hook.quad(
      [-0.65, 1.283, 0.59],
      [-0.832, 1.348, 0.641],
      [-0.995, 1.929, 0.837],
      [-0.767, 1.722, 0.746],
      0x523638
    )
    hook.rod([-0.831, 1.346, 0.651], [-0.995, 1.929, 0.837], 0.036, 0.002, 0xc5afa0, 2, 4)
    // Layered crimson neck wrap, teeth and a stitched cuirass.
    chest.rod([0, 1.129, 0.017], [0, 1.258, 0.017], 0.362, 0.398, 0x651b24, 4, 9)
    for (let i = -2; i <= 2; i++) {
      chest.rod([i * 0.069, 1.158, 0.361], [i * 0.081, 1.01 + 0.018 * Math.abs(i), 0.378], 0.037, 0.003, bone)
      chest.box(i * 0.085, 0.911, 0.285 - Math.abs(i) * 0.017, 0.052, 0.018, 0.038, brass, 2, 0, 0, 0.38)
    }
    head.rod([0, 1.437, 0.537], [0, 1.336, 0.544], 0.046, 0.036, 0x47532e, 4, 5)
    for (const s of sides) {
      head.ball(s * 0.051, 1.39, 0.526, 0.037, 0.029, 0.028, ebony)
      head.rod([s * 0.137, 1.426, 0.438], [s * 0.262, 1.484, 0.351], 0.039, 0.068, 0x536338, 4, 5)
      head.rod([s * 0.357, 1.413, 0.171], [s * 0.394, 1.313, 0.17], 0.017, 0.017, brass)
      head.ball(s * 0.394, 1.302, 0.17, 0.064, 0.087, 0.065, trim)
      for (let j = 0; j < 3; j++)
        head.rod(
          [s * (0.073 + j * 0.055), 1.637, 0.38 - j * 0.019],
          [s * (0.09 + j * 0.052), 1.697, 0.338 - j * 0.019],
          0.016,
          0.008,
          0x893033
        )
    }
    for (let i = 0; i < 5; i++)
      head.rod(
        [0, 1.741, 0.225 - i * 0.064],
        [0.036, 1.89 - i * 0.012, 0.149 - i * 0.08],
        0.079,
        0.009,
        i % 2 ? 0x451e23 : 0x6f2921,
        4,
        5
      )
  } else {
    // Ridged breastplate, hanging tabard and a kite shield with a boss.
    for (let i = 0; i < 3; i++)
      chest.rod(
        [0, 0.842 + i * 0.091, 0],
        [0, 0.941 + i * 0.091, 0],
        0.31 + i * 0.029,
        0.35 + i * 0.027,
        metal,
        2,
        8
      )
    chest.box(0, 0.61, 0.327, 0.331, 0.382, 0.056, king ? 0x9b2317 : 0x193660, 4)
    chest.box(0, 0.61, 0.362, 0.067, 0.293, 0.013, trim)
    for (const s of sides) {
      chest.rod([s * 0.035, 0.961, 0.33], [s * 0.325, 1.213, 0.25], 0.036, 0.056, trim)
      head.rod([s * 0.08, 1.4, 0.562], [s * 0.307, 1.478, 0.403], 0.024, 0.032, trim)
      for (let i = 0; i < 3; i++) {
        chest.rod(
          [s * (0.288 + 0.072 * i), 1.216, 0.168],
          [s * (0.37 + 0.089 * i), 1.464 - 0.035 * i, 0.217],
          0.073,
          0.003,
          king ? bone : metal
        )
        if (king)
          chest.rod(
            [s * (0.25 + 0.073 * i), 1.198, 0.168],
            [s * (0.36 + 0.079 * i), 0.984, 0.289],
            0.112,
            0.011,
            0xe6c491,
            4
          )
      }
    }
    if (!king)
      for (let j = 0; j < 7; j++)
        head.rod(
          [0, 1.864, 0.262 - j * 0.066],
          [0, 2.165 - j * 0.019, 0.164 - j * 0.095],
          0.098,
          0.054,
          j % 2 ? 0x3c1b28 : 0x641728,
          4,
          5
        )
    const shield = arms[1]
    for (const s of sides) {
      for (let i = 0; i < 3; i++) {
        const x = 0.626 + s * (0.093 + i * 0.065)
        shield.rod(
          [x, 1.046 - i * 0.061, 0.578],
          [x - s * 0.077, 0.531 + i * 0.088, 0.548],
          0.045,
          0.001,
          king ? 0xb37334 : 0x6b7a89,
          2,
          4
        )
      }
      shield.rod([0.627, 1.006, 0.601], [0.626 + s * 0.223, 1.217, 0.479], 0.041, 0.007, trim)
    }
    const rim = [
      [0.335, 1.149],
      [0.626, 1.264],
      [0.922, 1.149],
      [0.89, 0.694],
      [0.626, 0.346],
      [0.364, 0.694],
    ]
    for (let i = 0; i < 6; i++) {
      const a = [...rim[i], 0.46],
        b = [...rim[(i + 1) % 6], 0.46],
        c = [0.626, 0.913, 0.582]
      shield.quad(a, b, c, c, i % 2 ? metal : king ? 0x80281b : 0x253d5c)
      shield.rod(a, b, 0.038, 0.037, trim)
      shield.ball(...a, 0.093, 0.091, 0.097, brass)
    }
    shield.rod([0.626, 0.485, 0.522], [0.626, 1.199, 0.515], 0.042, 0.043, trim)
    shield.rod([0.359, 0.942, 0.5], [0.894, 0.942, 0.5], 0.035, 0.033, trim)
    shield.ball(0.626, 0.922, 0.572, 0.25, 0.257, 0.145, trim, 2)
    shield.ball(0.626, 0.922, 0.622, 0.153, 0.156, 0.089, king ? glow : metal)
  }
  for (const s of sides) {
    const arm = arms[s === -1 ? 0 : 1]
    for (let j = 0; j < 3; j++)
      arm.rod(
        [s * (0.539 + j * 0.037), 0.859, 0.427 - s * 0.12],
        [s * (0.539 + j * 0.037), 0.786, 0.427 - s * 0.12],
        0.026,
        0.022,
        goblin ? 0x566928 : steel
      )
    arm.rod([s * 0.519, 0.889, 0.03 - s * 0.12], [s * 0.529, 0.883, 0.077 - s * 0.12], 0.138, 0.139, trim)
  }
  const blade = arms[0]
  blade.rod([-0.625, 1.094, 0.563], [-0.792, 1.811, 0.792], 0.032, 0.003, king ? glow : metal, 2, 4)
  blade.ball(-0.627, 1.098, 0.589, 0.114, 0.112, 0.099, king ? glow : brass)
  if (king) {
    for (let j = 0; j < 4; j++)
      blade.rod(
        [-0.642 - j * 0.031, 1.198 + j * 0.133, 0.571 + j * 0.044],
        [-0.861 - j * 0.023, 1.298 + j * 0.133, 0.621 + j * 0.04],
        0.064,
        0.006,
        brass
      )
  }
}
