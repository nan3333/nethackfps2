import * as T from 'three'
import { Batch } from './art.js'
import { model } from './models.js'
import { armorStyle, hem, limbParts, tabard } from './armor.js'
import { cuirass } from './treasureModels.js'
import { roles } from './game.js'
import { flask } from './relics.js'
import { makeLimb, animateHero } from './heroMotion.js'
import { joint } from './creatures.js'

const gold = 0xca934a,
  black = 0x1b1620,
  steel = 0x4b5769,
  leather = 0x5a3024,
  fur = 0xb28762
const pine = 0x145140,
  moss = 0x386648,
  leaf = 0x99a955
const sides = [-1, 1]
const blue = [0.15, 1.23, 1.7],
  amber = [1.52, 0.65, 0.13]

function headgear(role) {
  const b = new Batch()
  if (role === 'Warden') {
    b.rod([0, -0.17, 0], [0, 0.119, 0], 0.166, 0.205, steel, 2, 10)
    b.rod([0, 0.105, 0], [0, 0.188, 0], 0.207, 0.129, 0x8e9eaf, 2, 10)
    b.rod([0, 0.18, 0], [0, 0.224, 0], 0.141, 0.053, steel, 2, 10)
    b.rod([0, 0.069, 0], [0, 0.099, 0], 0.216, 0.216, gold, 2, 10)
    b.box(0, 0.025, 0.176, 0.312, 0.075, 0.076, black, 2)
    b.box(0, -0.035, 0.219, 0.034, 0.265, 0.034, gold, 2)
    for (const s of sides) {
      b.rod([0, 0.04, 0.232], [s * 0.197, 0.094, 0.122], 0.023, 0.029, steel, 2, 4)
      b.rod([0, -0.181, 0.205], [s * 0.16, -0.129, 0.126], 0.019, 0.012, gold)
      b.box(0.087 * s, -0.08, 0.173, 0.157, 0.15, 0.07, 0x94a5bd, 2, 0, 0.38 * s)
      for (let i = 0; i < 3; i++)
        b.box(s * (0.045 + i * 0.035), -0.08, 0.228 - i * 0.013, 0.014, 0.086, 0.017, black)
      b.ball(0.136 * s, 0.086, 0.168, 0.029, 0.029, 0.029, 0xffea94)
    }
    for (let i = 0; i < 9; i++) {
      const t = i / 8
      b.ball(
        0,
        0.215 + 0.071 * Math.sin(t * 4) - 0.11 * t * t,
        0.075 - t * 0.32,
        0.099,
        0.108,
        0.113,
        i % 2 ? 0x651122 : 0x992126,
        4
      )
    }
  } else if (role === 'Ranger') {
    // Folded hunting hood, a wrapped half mask and a pair of barred feathers.
    b.rod([0, -0.197, -0.02], [0, 0.109, 0], 0.247, 0.216, pine, 4, 10)
    b.rod([0, 0.092, 0], [0, 0.23, -0.108], 0.228, 0.121, moss, 4, 10)
    b.rod([0, 0.198, -0.086], [0, 0.113, -0.348], 0.126, 0.016, pine, 4)
    b.ball(0, -0.009, 0.147, 0.359, 0.333, 0.199, black, 4, 0, 0, 0, 1)
    for (const s of sides) {
      b.rod([s * 0.206, 0.029, 0.139], [0, 0.156, 0.236], 0.039, 0.044, moss, 4)
      b.rod([s * 0.195, 0.047, 0.185], [0, 0.161, 0.261], 0.009, 0.012, leaf)
      b.rod([s * 0.205, 0.057, 0.124], [s * 0.214, -0.175, 0.106], 0.036, 0.058, moss, 4)
      b.box(s * 0.071, 0.023, 0.244, 0.082, 0.022, 0.018, [1.1, 1.7, 0.33], 2, 0, 0, s * 0.23)
      for (let j = 0; j < 4; j++)
        b.rod(
          [s * (0.04 + j * 0.036), -0.069 - j * 0.012, 0.249 - j * 0.012],
          [s * (0.06 + j * 0.036), -0.036 - j * 0.012, 0.249 - j * 0.012],
          0.007,
          0.005,
          fur,
          4,
          4
        )
      b.rod([s * 0.151, -0.079, 0.141], [0, -0.053, 0.195], 0.063, 0.077, 0x4b281e, 3)
      b.rod([s * 0.182, -0.109, 0.152], [0, -0.147, 0.193], 0.055, 0.068, pine, 4)
    }
    for (let i = 0; i < 2; i++) {
      const x = 0.245 + i * 0.117,
        y = 0.359 - i * 0.099
      b.rod([0.165, 0.084, 0.027], [x, y, -0.099], 0.048, 0.001, i ? 0xe69932 : 0xf1d89d, 4, 5)
      b.rod([0.155, 0.051, 0.092], [x, y, -0.092], 0.012, 0.002, 0x603528)
    }
    b.ball(0.178, 0.092, 0.15, 0.086, 0.085, 0.052, gold)
  } else if (role === 'Hexblade') {
    b.rod([0, -0.201, -0.02], [0, 0.118, 0], 0.249, 0.206, 0x2c2869, 4, 9)
    b.rod([0, 0.11, 0], [0, 0.294, -0.083], 0.214, 0.023, 0x403683, 4, 9)
    b.ball(0, -0.026, 0.144, 0.335, 0.394, 0.2, black, 4, 0, 0, 0, 1)
    for (const s of sides) {
      b.rod([0.185 * s, 0.077, 0.155], [0, 0.186, 0.176], 0.026, 0.017, gold)
      b.rod([0.183 * s, 0.082, 0.157], [0.195 * s, -0.17, 0.163], 0.024, 0.018, gold)
      b.rod([s * 0.125, 0.115, 0.007], [s * 0.271, 0.33, -0.094], 0.049, 0.001, 0x756589, 2, 5)
      for (let j = 0; j < 3; j++)
        b.rod(
          [s * (0.033 + j * 0.046), -0.058, 0.251 - j * 0.012],
          [s * (0.027 + j * 0.046), -0.224 + j * 0.037, 0.242 - j * 0.014],
          0.024,
          0.001,
          0x796199,
          2,
          4
        )
      b.box(0.074 * s, 0.014, 0.24, 0.089, 0.027, 0.02, blue, 2, 0, 0, 0.18 * s)
      b.rod([0, -0.103, 0.25], [0.201 * s, -0.054, 0.183], 0.072, 0.028, 0x443483, 4)
    }
    b.ball(0, 0.147, 0.199, 0.055, 0.108, 0.045, blue)
  } else {
    b.ball(0, 0.054, 0, 0.419, 0.364, 0.413, 0x48434a, 2, 0, 0, 0, 1)
    b.rod([0, 0.052, 0], [0, 0.106, 0], 0.216, 0.21, 0xb17c42, 2, 9)
    b.box(0, -0.019, 0.094, 0.321, 0.17, 0.219, 0x9b5939, 4)
    b.box(0, 0.013, 0.202, 0.281, 0.059, 0.026, black)
    b.box(0, -0.007, 0.225, 0.04, 0.203, 0.046, 0xb38650, 2)
    for (const s of sides) {
      b.box(s * 0.076, 0.003, 0.222, 0.068, 0.018, 0.014, amber)
      b.rod([s * 0.143, 0.104, 0], [s * 0.325, 0.159, 0], 0.094, 0.064, 0xb77d45)
      b.rod([s * 0.318, 0.155, 0], [s * 0.37, 0.316, -0.03], 0.067, 0.006, 0xffdeac)
      for (let j = 0; j < 3; j++)
        b.rod(
          [s * 0.119, -0.104 - j * 0.049, 0.208],
          [s * 0.147, -0.158 - j * 0.049, 0.224],
          0.03,
          0.032,
          j === 1 ? gold : 0x542217,
          2,
          6
        )
      b.ball(s * 0.135, -0.109, 0.14, 0.145, 0.236, 0.15, 0x6e2d18, 4)
    }
    for (let j = -3; j <= 3; j++)
      b.rod(
        [j * 0.036, -0.072, 0.186],
        [j * 0.031, -0.304 + 0.035 * Math.abs(j), 0.26],
        0.052,
        0.014,
        j % 2 ? 0x8a3415 : 0xac4f1d,
        4
      )
  }
  return b
}

export function heroModel(role, mat, display = true) {
  const { armor, kit } = roles[role]
  const mage = role === 'Hexblade',
    knight = role === 'Warden'
  const ranger = role === 'Ranger'
  const cloth = ranger ? pine : mage ? 0x362579 : knight ? 0x9e201a : 0x533024
  const trim = ranger ? leaf : mage ? blue : gold
  const plinth = new Batch(),
    hips = new Batch(),
    back = new Batch()
  for (const [y, h, r, c, k] of [
    [-0.15, 0.065, 0.862, 0x403842, 1],
    [-0.093, 0.024, 0.833, gold, 2],
    [-0.069, 0.074, 0.793, 0x60535a, 1],
  ]) {
    plinth.rod([0, y, 0], [0, y + h, 0], r, r, c, k, 12)
  }
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6
    plinth.box(0.791 * Math.sin(a), -0.032, 0.791 * Math.cos(a), 0.054, 0.051, 0.051, trim, 2, 0, a, 0.785)
  }
  hips.rod([0, 0.69, 0], [0, 0.975, 0], 0.31, 0.222, cloth, 4, 9)
  hips.rod([0, 0.904, 0], [0, 0.985, 0], 0.273, 0.27, leather, 3, 10)
  hips.box(0, 0.945, 0.275, 0.147, 0.096, 0.04, gold)
  hips.box(0, 0.945, 0.298, 0.09, 0.05, 0.015, black)
  for (const s of sides) {
    hips.box(s * 0.284, 0.863, -0.075, 0.139, 0.182, 0.243, leather, 3, 0, 0, -s * 0.21)
    hips.box(s * 0.296, 0.895, -0.118, 0.146, 0.063, 0.211, 0x77442b, 3)
    hips.ball(s * 0.342, 0.891, -0.225, 0.039, 0.038, 0.029, gold)
    for (let j = 0; j < 4; j++) {
      const x = s * (0.204 + 0.037 * j)
      back.rod(
        [x, 1.444 - j * 0.018, -0.089],
        [x * 1.23, 1.203 - j * 0.029, -0.242],
        0.081,
        0.004,
        knight ? steel : mage ? 0x342953 : ranger ? pine : fur,
        knight ? 2 : 4,
        5
      )
    }
  }
  if (role === 'Reaver') {
    for (let i = -4; i <= 4; i++)
      back.ball(
        0.276 * Math.sin(i * 0.55),
        1.427,
        -0.253 * Math.cos(i * 0.55),
        0.194,
        0.17,
        0.201,
        i % 2 ? fur : 0x886448
      )
  }
  if (ranger) {
    // Leather quiver and a fan of separately fletched arrows above the shoulder.
    back.rod([-0.195, 0.873, -0.316], [0.24, 1.504, -0.331], 0.092, 0.124, 0x67301f, 3, 9)
    for (const t of [0.08, 0.81, 0.98])
      back.rod(
        [-0.195 + 0.435 * t, 0.873 + 0.631 * t, -0.329],
        [-0.18 + 0.435 * t, 0.896 + 0.631 * t, -0.329],
        0.104 + t * 0.032,
        0.104 + t * 0.032,
        gold
      )
    for (let j = -2; j <= 2; j++) {
      const x = 0.421 + j * 0.067,
        y = 1.79 - Math.abs(j) * 0.033
      back.rod([0.212 + j * 0.033, 1.451, -0.32], [x, y, -0.363], 0.012, 0.012, 0xf5d88a, 3)
      back.rod(
        [x - 0.08 - j * 0.014, y - 0.114, -0.361],
        [x, y, -0.363],
        0.016,
        0.038,
        j % 2 ? leaf : 0xf5d88a,
        4,
        4
      )
    }
    back.rod([0, 1.366, 0], [0, 1.511, 0], 0.356, 0.228, pine, 4, 12)
    back.rod([0, 1.409, 0], [0, 1.466, 0], 0.333, 0.286, moss, 4, 12)
    back.ball(0, 1.392, 0.347, 0.101, 0.123, 0.059, gold)
    back.ball(0, 1.392, 0.371, 0.056, 0.08, 0.044, leaf)
  }
  back.rod([0, 1.37, 0], [0, 1.57, 0], 0.147, 0.135, black, 4)
  const root = display ? plinth.mesh(mat) : new T.Group()
  const body = hips.mesh(mat),
    torso = joint(body, back, 'spine', 0, 0.94, 0)
  root.add(body)
  const plain = armorStyle('tunic', cloth, trim)
  const clothPanels = sides.map((s, i) => joint(body, hem(plain, s), 'tail' + i, s * 0.112, 0.937, -0.232))
  const front = joint(body, tabard(plain, cloth), 'apron', 0, 0.884, 0.25)
  const limbs = []
  for (const s of sides) {
    const x = s * 0.231,
      z = s * 0.082
    const end = s < 0 ? [-0.485, 1.121, 0.419] : mage ? [0.509, 1.23, 0.388] : [0.436, 0.817, 0.227]
    const points = {
      s,
      leg: [
        [s * 0.135, 0.816, 0],
        [x, 0.465, z],
        [x, 0.125, z],
      ],
      arm: [[s * 0.341, 1.329, 0], [s * 0.436, 1.058, 0.065], end],
    }
    const parts = limbParts(plain, points)
    const leg = makeLimb(body, parts.leg, points.leg, ['hip', 'knee', 'boot'], s)
    const arm = makeLimb(torso, parts.arm, points.arm, ['shoulder', 'elbow', 'arm'], s, 0.94)
    limbs.push({ s, leg, arm, points })
  }
  const helm = headgear(role).mesh(mat)
  helm.name = 'helm'
  helm.position.y = 1.675 - torso.position.y
  torso.add(helm)
  const tunic = new Batch()
  tunic.rod([0, 0.062, 0], [0, 0.568, 0], 0.236, 0.306, cloth, 4, 8)
  for (const s of sides)
    tunic.rod([s * 0.213, 0.55, 0.212], [-s * 0.136, 0.1, 0.235], 0.043, 0.039, leather, 3)
  tunic.ball(0, 0.273, 0.273, 0.096, 0.096, 0.038, trim)
  // Swap geometry on the rig itself. Preserve held items, joint transforms
  // and the number of draw calls even after cycling through every set.
  const wardrobe = new Map()
  function fit(kind) {
    if (wardrobe.has(kind)) return wardrobe.get(kind)
    const style = armorStyle(kind, cloth, trim)
    const chest = kind === 'tunic' ? tunic : new Batch()
    if (kind !== 'tunic') cuirass(chest, kind, true)
    const jacket = chest.mesh(mat)
    jacket.name = kind
    jacket.position.y = 0.854 - 0.94
    const pieces = new Map()
    function bind(mesh, batch, [x, y, z]) {
      pieces.set(mesh, batch ? batch.geometry().translate(-x, -y, -z) : mesh.geometry)
    }
    bind(front, kind !== 'tunic' && tabard(style, cloth), front.position.toArray())
    for (const [i, limb] of limbs.entries()) {
      const parts = kind === 'tunic' ? null : limbParts(style, limb.points)
      for (const link of ['leg', 'arm']) {
        const { upper, lower, tip } = limb[link]
        const joints = [upper, lower, tip]
        joints.forEach((mesh, j) => bind(mesh, parts?.[link][j], limb.points[link][j]))
      }
      const panel = clothPanels[i]
      bind(panel, parts && hem(style, limb.s), panel.position.toArray())
    }
    const outfit = { jacket, pieces }
    wardrobe.set(kind, outfit)
    return outfit
  }
  fit('tunic')
  const gear = new Map()
  const get = (kind) => {
    if (!gear.has(kind)) gear.set(kind, model(kind, mat))
    const mesh = gear.get(kind)
    mesh.name = kind
    return mesh
  }
  const hand = limbs[0].arm.tip,
    palm = limbs[1].arm.tip
  let coat, blade
  function wear(weapon, armorKind) {
    const kind = armorKind || 'tunic'
    if (coat?.name !== kind) {
      const { jacket, pieces } = fit(kind)
      coat?.removeFromParent()
      coat = jacket
      torso.add(coat)
      for (const [mesh, geometry] of pieces) mesh.geometry = geometry
    }
    if ((blade?.name || 'fist') !== weapon) {
      blade?.removeFromParent()
      blade = weapon === 'fist' ? null : get(weapon)
      if (blade) {
        blade.scale.setScalar(1.28)
        hand.add(blade)
      }
    }
  }
  const spark = new Batch()
  if (mage) {
    spark.ball(0, 0, 0, 0.206, 0.238, 0.206, blue, 5)
    for (let j = 0; j < 5; j++)
      spark.box(0.129 * Math.cos(j * 1.257), 0.124 * Math.sin(j * 1.257), 0, 0.039, 0.052, 0.039, blue)
  }
  const orb = mage ? spark.mesh(mat) : null
  if (orb) palm.add(orb)
  let prop, focus
  function showProp(kind, eating, scale) {
    if (prop && prop.name !== kind) {
      prop.removeFromParent()
      prop = null
    }
    if (!kind) return
    if (!eating && !gear.has(kind)) {
      const bottle = new Batch()
      flask(bottle, kind, true)
      gear.set(kind, bottle.mesh(mat))
    }
    if (!prop) {
      prop = get(kind)
      prop.position.set(-0.045, eating ? 0.016 : -0.091, 0.034)
      palm.add(prop)
    }
    prop.scale.setScalar((eating ? 0.69 : 0.61) * scale)
  }
  function focusSpell(color, size) {
    if (!focus && size > 0) {
      focus = new T.Mesh(new T.OctahedronGeometry(0.135), new T.MeshBasicMaterial({ color }))
      focus.name = 'charge'
      focus.position.set(0, 0.082, 0.101)
      palm.add(focus)
    }
    if (!focus) return
    focus.visible = size > 0
    focus.scale.setScalar(size)
    if (size) focus.material.color.setHex(color)
  }
  const rig = { body, torso, helm, limbs, mage, orb, showProp, focusSpell, clothPanels, front }
  return {
    root,
    palm,
    wear,
    startingGear() {
      wear(kit, armor)
    },
    pose(t, motion) {
      animateHero(rig, blade, t, motion)
    },
  }
}
