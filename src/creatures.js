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
function eye(b, x, y, z, r, color) {
  b.ball(x, y, z, r * 1.27, r * 1.22, r, ebony, 4, 0, 0, 0, 1)
  b.ball(x, y, z + r * 0.24, r, r, r * 0.78, color, 5, 0, 0, 0, 1)
  b.ball(x, y, z + r * 0.55, r * 0.29, r * 0.89, r * 0.2, ebony)
  b.ball(x - r * 0.18, y + r * 0.22, z + r * 0.61, r * 0.2, r * 0.21, r * 0.12, 0xfff4db, 5)
}
function spider(mat) {
  const shell = 0x47354b,
    ridge = 0x986656,
    leg = 0x312139,
    red = 0xed4419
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
    const jaw = new Batch()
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
      segment(upper, shin, 'knee' + s + ':' + i, bend)
    }
  }
  joint(root, head, 'head', 0, 0.5, 0.32)
  return root
}
function quadruped(mat, dog) {
  const b = new Batch(),
    fur = dog ? 0x776961 : 0xb03719,
    light = dog ? 0xe5c59b : 0xff8e24
  const back = dog ? 0x3b3233 : 0x531e27,
    h = dog ? 0.68 : 0.338
  b.ball(0, h, -0.06, 0.84, dog ? 0.83 : 0.573, 1.38, fur, 4, 0, 0, 0, 1)
  b.ball(0, h - 0.107, 0.061, 0.73, dog ? 0.72 : 0.438, 1.34, light, 4, 0, 0, 0, 1)
  b.ball(0, h + 0.122, -0.21, 0.68, dog ? 0.667 : 0.416, 1.12, back, 4, 0, 0, 0, 1)
  if (dog) {
    b.ball(0, 0.816, 0.351, 0.918, 0.93, 0.719, fur, 4, 0, 0, 0, 1)
    b.rod([0, 1.076, 0.466], [0, 0.472, 0.584], 0.387, 0.061, light, 4)
    b.rod([0, 0.893, 0.434], [0, 1.03, 0.502], 0.41, 0.392, 0x852322, 3, 10)
    b.ball(0, 0.881, 0.848, 0.182, 0.181, 0.055, brass, 2)
  } else {
    for (let i = 0; i < 8; i++) {
      const z = 0.353 - i * 0.13,
        y = 0.619 - 0.19 * (z + 0.1) ** 2
      b.rod([0, y, z], [0, y + 0.29 - i * 0.021, z - 0.13], 0.106, 0.001, i % 2 ? glow : light, 4, 5)
    }
  }
  for (const s of sides)
    for (let i = 0; i < 5; i++) {
      const z = 0.28 - i * 0.174
      if (dog) b.rod([s * 0.24, 0.99, z], [s * 0.383, 0.745, z - 0.16], 0.093, 0.002, back, 4)
      else b.ball(s * 0.339, 0.444, z, 0.114, 0.077, 0.116, i % 2 ? light : glow, 5)
    }
  const root = b.mesh(mat)
  const head = new Batch(),
    jaw = new Batch()
  const y = dog ? 1.135 : 0.46,
    z = dog ? 0.636 : 0.602
  head.ball(0, y, z, dog ? 0.784 : 0.943, dog ? 0.737 : 0.459, 0.757, fur, 4, 0, 0, 0, 1)
  head.ball(0, y - 0.047, z + 0.248, dog ? 0.48 : 0.88, dog ? 0.329 : 0.256, 0.544, light, 4, 0, 0, 0, 1)
  if (dog) {
    head.ball(0, y - 0.014, z + 0.491, 0.261, 0.16, 0.162, ebony, 3, 0, 0, 0, 1)
    head.rod([0, y + 0.302, z + 0.103], [0, y + 0.024, z + 0.43], 0.087, 0.061, light, 4)
  } else {
    head.rod([0, y + 0.115, z + 0.28], [0, y + 0.054, z + 0.491], 0.089, 0.044, fur, 4)
  }
  const mouth = y - 0.127
  jaw.ball(0, mouth - 0.046, z + 0.234, dog ? 0.428 : 0.81, 0.172, 0.56, ebony, 4, 0, 0, 0, 1)
  jaw.ball(0, mouth - 0.114, z + 0.198, dog ? 0.414 : 0.793, 0.157, 0.575, light, 4, 0, 0, 0, 1)
  jaw.ball(0, mouth - 0.051, z + 0.461, 0.17, 0.065, 0.192, 0xc83c40)
  for (const s of sides) {
    if (dog) {
      head.rod([s * 0.214, y + 0.184, z - 0.044], [s * 0.316, y + 0.557, z - 0.112], 0.178, 0.004, back, 4, 5)
      head.rod(
        [s * 0.23, y + 0.253, z + 0.024],
        [s * 0.3, y + 0.469, z - 0.043],
        0.093,
        0.002,
        0xb36956,
        4,
        5
      )
      for (let i = 0; i < 3; i++)
        head.rod(
          [s * 0.246, y + 0.098 - i * 0.09, z],
          [s * (0.49 - i * 0.027), y - 0.023 - i * 0.128, z - 0.078],
          0.142,
          0.004,
          i === 2 ? light : fur,
          4
        )
      head.rod([s * 0.075, y + 0.116, z + 0.302], [s * 0.316, y + 0.19, z + 0.177], 0.052, 0.074, back, 4)
      eye(head, s * 0.182, y + 0.058, z + 0.281, 0.139, [1.32, 0.74, 0.13])
    } else {
      eye(head, s * 0.291, y + 0.114, z + 0.177, 0.232, [1.76, 0.819, 0.088])
      for (let i = 0; i < 3; i++) {
        head.rod(
          [s * 0.369, y + 0.045 - i * 0.04, z - 0.067],
          [s * (0.632 - i * 0.031), y + 0.234 - i * 0.157, z - 0.17],
          0.077,
          0.014,
          0xe63619,
          4
        )
        head.ball(s * (0.632 - i * 0.031), y + 0.234 - i * 0.157, z - 0.17, 0.061, 0.061, 0.061, glow)
      }
      head.ball(s * 0.084, y + 0.027, z + 0.479, 0.041, 0.034, 0.031, ebony)
    }
    for (let i = 0; i < 3; i++) {
      const x = s * ((dog ? 0.127 : 0.223) - i * 0.049)
      head.rod([x, mouth + 0.032, z + 0.439], [x, mouth - (i ? 0.061 : 0.116), z + 0.47], 0.031, 0.001, bone)
    }
    for (let i = 0; i < 2; i++) {
      const limb = new Batch(),
        front = i === 0,
        hip = [s * 0.251, h, front ? 0.328 : -0.452]
      const knee = [s * (dog ? 0.307 : 0.514), dog ? 0.356 : 0.192, hip[2] + (front ? -0.084 : 0.128)]
      const ankle = [s * (dog ? 0.314 : 0.579), 0.099, hip[2] + (front ? 0.094 : -0.115)]
      limb.rod(hip, knee, dog ? 0.173 : 0.119, dog ? 0.129 : 0.079, fur, 4)
      const upper = joint(root, limb, 'leg' + s + ':' + i, ...hip)
      const shin = new Batch()
      shin.rod(knee, ankle, dog ? 0.108 : 0.079, dog ? 0.078 : 0.053, light, 4)
      shin.ball(...ankle, dog ? 0.24 : 0.152, 0.16, 0.242, light)
      for (let j = -1; j <= 1; j++) {
        const x = ankle[0] + j * 0.057
        shin.rod(
          [x, 0.079, ankle[2] + 0.05],
          [x + j * 0.046, 0.018, ankle[2] + (dog ? 0.158 : 0.21)],
          dog ? 0.036 : 0.029,
          0.008,
          dog ? ebony : light
        )
      }
      segment(upper, shin, 'knee' + s + ':' + i, knee)
    }
  }
  const skull = joint(root, head, 'head', 0, y, z - 0.23)
  segment(skull, jaw, 'jaw', [0, mouth, z + 0.009])
  let parent = root,
    base = [0, 0, 0],
    p = [0, h, -0.49]
  for (let i = 0; i < 5; i++) {
    const tail = new Batch(),
      end = [0, p[1] + (dog ? 0.18 : i < 2 ? -0.102 : -0.013), p[2] - (dog ? 0.158 : 0.213)]
    tail.rod(
      p,
      end,
      0.188 - i * 0.036,
      0.156 - i * 0.036,
      dog ? (i > 2 ? light : back) : i % 2 ? light : fur,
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
  const cloth = 0x29253f,
    fold = 0x463d68,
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
    // Layered crimson neck wrap, teeth and a stitched cuirass.
    chest.rod([0, 1.129, 0.017], [0, 1.258, 0.017], 0.362, 0.398, 0xa31d20, 4, 9)
    for (let i = -2; i <= 2; i++) {
      chest.rod([i * 0.069, 1.158, 0.361], [i * 0.081, 1.01 + 0.018 * Math.abs(i), 0.378], 0.037, 0.003, bone)
      chest.box(i * 0.085, 0.911, 0.285 - Math.abs(i) * 0.017, 0.052, 0.018, 0.038, brass, 2, 0, 0, 0.38)
    }
    head.rod([0, 1.437, 0.537], [0, 1.336, 0.544], 0.046, 0.036, 0x688141, 4, 5)
    for (const s of sides) {
      head.ball(s * 0.051, 1.39, 0.526, 0.037, 0.029, 0.028, ebony)
      head.rod([s * 0.137, 1.426, 0.438], [s * 0.262, 1.484, 0.351], 0.039, 0.068, 0x728b32, 4, 5)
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
        i % 2 ? 0x8f2225 : 0xc84022,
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
          j % 2 ? 0x992323 : 0xc64931,
          4,
          5
        )
    const shield = arms[1]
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
