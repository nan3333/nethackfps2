import { items } from './game.js'
import { coffer } from './coffer.js'
import { bowModel, drawingHand } from './bows.js'
import { treasures, codices, bowRange } from './loot.js'
import { specialWeapon, cuirass, charm } from './treasureModels.js'
import { localModels } from './locals.js'
import { joint, segment, beast, regalia } from './creatures.js'
import { glassSaber, sunsteel, ashAxe, flask, trinket } from './relics.js'
import { Batch } from './art.js'
import { scenery } from './dungeon.js'
const iron = 0x788294,
  edge = 0xdbe2ed,
  black = 0x29202a,
  leather = 0x66301e,
  bronze = 0xb46a2e,
  gold = 0xffbf57,
  glint = 0xffeb99
const eyes = [1.85, 0.65, 0.045],
  fang = 0xffebbe

// Local +Y follows the blade, +Z faces the player
function weapon(b, kind) {
  if (kind === 'fist') return
  const hot = [1.18, 0.18, 0.06]
  b.rod([0, -0.159, 0], [0, 0.125, 0], 0.027, 0.024, leather, 3)
  for (let i = 0; i < 12; i++)
    b.rod([0, i * 0.022 - 0.143, 0], [0, i * 0.022 - 0.138, 0], 0.027, 0.028, black)
  b.ball(0, -0.16, 0, 0.102, 0.091, 0.099, gold, 2)
  if (treasures[kind]) return specialWeapon(b, kind)
  if (kind === 'axe') return ashAxe(b)
  if (kind === 'saber') return glassSaber(b)
  if (kind === 'rune') return sunsteel(b)
  for (const s of [-1, 1]) {
    const layer = (y, w, z, u, v) => [s * w * u, y, z * v]
    const steps = [
      [0.108, 0.054, 0.018],
      [0.18, 0.06, 0.019],
      [0.217, 0.047, 0.015],
      [0.585, 0.037, 0.013],
      [0.736, 0, 0],
    ]
    const colors = s === 1 ? [0x48516b, 0xa5b4cd, 0xfaffff] : [0x697785, 0xe6f2ff, 0xffffff]
    for (let j = 1; j < steps.length; j++) {
      const p = (i, u, v) => layer(...steps[i], u, v)
      for (const [a, h, c, d, col] of [
        [0, 0.82, 0.22, 1, colors[0]],
        [0.22, 1, 0.8, 0.46, colors[1]],
        [0.8, 0.46, 1, 0, colors[2]],
      ]) {
        b.quad(p(j - 1, a, h), p(j - 1, c, d), p(j, c, d), p(j, a, h), col)
      }
    }
    b.rod([s * 0.015, 0.129, 0], [s * 0.144, 0.094, 0], 0.036, 0.023, bronze, 2, 5)
    b.rod([s * 0.022, 0.147, 0.013], [s * 0.15, 0.108, 0.014], 0.016, 0.01, gold)
    b.rod([s * 0.141, 0.094, 0], [s * 0.18, 0.133, 0], 0.027, 0.011, gold)
    b.ball(s * 0.179, 0.133, 0, 0.028, 0.034, 0.032, glint)
    b.ball(s * 0.095, 0.12, 0.027, 0.014, 0.014, 0.014, glint)
    b.rod([s * 0.042, 0.127, 0.02], [s * 0.055, 0.203, 0.01], 0.014, 0.001, gold)
  }
  for (let j = 0; j < 3; j++) {
    const y = 0.242 + j * 0.048
    b.rod([-0.008, y, 0.017], [0.009, y + 0.02, 0.017], 0.002, 0.002, gold, 5, 4)
    b.rod([0.008, y - 0.003, 0.017], [-0.006, y + 0.026, 0.017], 0.002, 0.002, gold, 5, 4)
  }
  b.box(0, 0.129, 0.022, 0.086, 0.086, 0.042, bronze, 2, 0, 0, 0.785)
  b.box(0, 0.129, 0.046, 0.064, 0.064, 0.015, gold, 2, 0, 0, 0.785)
  b.ball(0, 0.129, 0.059, 0.054, 0.068, 0.036, hot, 2)
  b.ball(-0.008, 0.144, 0.076, 0.014, 0.012, 0.009, glint)
}
function meal(b, kind) {
  if (kind === 'food') {
    b.ball(0, 0.153, 0, 0.516, 0.308, 0.329, 0xb05a1e, 4, 0, 0, 0, 1)
    b.ball(0, 0.202, 0, 0.491, 0.242, 0.308, 0xe19940, 4, 0, 0, 0, 1)
    for (const x of [-0.12, 0, 0.12]) {
      b.rod(
        [x - 0.034, 0.224, 0.128],
        [x + 0.016, 0.298 - Math.abs(x) * 0.18, 0.052],
        0.017,
        0.02,
        0xffd992,
        4
      )
      b.rod(
        [x + 0.016, 0.298 - Math.abs(x) * 0.18, 0.052],
        [x + 0.04, 0.299 - Math.abs(x) * 0.18, -0.069],
        0.021,
        0.009,
        0xffd992,
        4
      )
    }
  } else {
    b.rod([0, -0.021, 0], [0.011, 0.216, 0], 0.034, 0.031, fang)
    b.ball(0, 0.213, 0, 0.313, 0.356, 0.28, 0x963724, 4, 0, 0, 0, 1)
    for (let i = 0; i < 4; i++)
      b.rod([-0.084, 0.145 + i * 0.05, 0.088], [0.075, 0.165 + i * 0.05, 0.113], 0.012, 0.014, 0x582822, 3)
  }
}
export function hand(mat, kind) {
  const b = new Batch()
  const drink = ['heal', 'ether', 'vial'].includes(kind)
  const eat = ['food', 'meat'].includes(kind)
  if (!drink && !eat && !bowRange[kind]) weapon(b, kind)
  b.rod([0.018, -0.06, -0.022], [0.152, -0.31, 0.21], 0.08, 0.137, 0x43251b, 3)
  b.rod([0.149, -0.294, 0.195], [0.405, -0.76, 0.43], 0.136, 0.167, 0x4d3028, 3)
  b.rod([0.148, -0.31, 0.207], [0.168, -0.346, 0.23], 0.141, 0.144, bronze)
  for (let j = 0; j < 5; j++) {
    const y = -0.071 - j * 0.036,
      x = 0.034 + j * 0.019,
      z = 0.008 + j * 0.033,
      r = 0.087 + j * 0.009
    b.rod([x, y, z], [x + 0.017, y - 0.033, z + 0.03], r, r + 0.009, j === 0 || j === 4 ? bronze : iron)
    b.rod([x, y, z], [x + 0.006, y - 0.01, z + 0.01], r + 0.004, r + 0.006, j === 0 ? gold : 0x373336)
  }
  b.ball(0.032, 0.007, -0.031, 0.159, 0.194, 0.143, leather, 3, 0, 0, -0.24, 1)
  for (let i = 0; i < 4; i++) {
    const y = 0.055 - i * 0.037
    b.rod([0.059, y, 0.011], [-0.011, y - 0.009, 0.044], 0.025, 0.022, 0x44201b, 3)
    b.rod([-0.012, y - 0.009, 0.044], [-0.043, y - 0.004, 0.021], 0.021, 0.018, 0x8c5034, 3)
    b.ball(0.041, y, 0.04, 0.071, 0.039, 0.036, iron, 2, 0, 0.26, -0.1)
    b.ball(0.059, y + 0.004, 0.05, 0.014, 0.014, 0.015, gold)
  }
  b.rod([0.039, 0.014, 0.041], [-0.027, 0.081, 0.04], 0.036, 0.026, 0x73402c, 3)
  b.ball(0.013, 0.052, 0.065, 0.067, 0.053, 0.03, 0x956045, 3, 0, 0, -0.7)
  const result = b.mesh(mat)
  if (bowRange[kind]) {
    const bow = bowModel(mat, kind),
      draw = drawingHand(mat)
    bow.name = 'bow'
    draw.name = 'draw'
    draw.visible = false
    result.add(bow, draw)
  }
  if (eat) {
    const food = new Batch()
    meal(food, kind)
    const piece = food.mesh(mat)
    piece.scale.setScalar(0.62)
    piece.position.set(-0.024, 0.018, 0.006)
    result.add(piece)
  }
  if (drink) {
    const bottle = new Batch()
    flask(bottle, kind, true)
    const held = bottle.mesh(mat)
    held.scale.setScalar(0.57)
    held.position.set(-0.048, -0.096, -0.066)
    result.add(held)
  }
  return result
}
function humanoid(b, kind, mat) {
  const head = new Batch(),
    lids = new Batch()
  const limbs = []
  const forearms = []
  const swordArm = new Batch()
  const guard = kind === 'knight' || kind === 'king',
    king = kind === 'king',
    merchant = kind === 'merchant',
    cloth = merchant
  const skin = guard ? 0x998476 : cloth ? 0x372f4b : 0x86ad49,
    shade = guard ? 0x695b4d : cloth ? 0x453756 : 0x546827
  const metal = king ? gold : 0x867779
  for (const s of [-1, 1]) {
    const off = s * 0.12
    const leg = new Batch(),
      arm = s === -1 ? swordArm : new Batch()
    const thigh = new Batch(),
      foot = new Batch(),
      upper = new Batch()
    forearms.push(arm)
    limbs.push([s, thigh, leg, foot, upper, arm])
    thigh.rod(
      [s * 0.157, 0.79, 0],
      [s * 0.273, 0.427, off + 0.102],
      0.154,
      0.124,
      cloth ? 0x372639 : 0x633c2d,
      3
    )
    leg.rod([s * 0.273, 0.427, off + 0.102], [s * 0.324, 0.117, off], 0.137, 0.098, leather, 3)
    foot.ball(s * 0.338, 0.118, off + 0.08, 0.314, 0.257, 0.489, 0x452820, 3, 0, -s * 0.32, 0, 1)
    leg.rod([s * 0.297, 0.235, off + 0.046], [s * 0.278, 0.364, off + 0.091], 0.122, 0.143, metal)
    leg.ball(s * 0.27, 0.411, off + 0.216, 0.21, 0.222, 0.121, metal, 2)
    upper.rod([s * 0.237, 1.176, 0], [s * 0.51, 0.89, -off], 0.154, 0.128, skin, 4)
    arm.rod([s * 0.51, 0.89, -off], [s * 0.576, 0.833, 0.312 - off], 0.112, 0.119, shade, 4)
    arm.rod([s * 0.54, 0.87, 0.089 - off], [s * 0.563, 0.842, 0.225 - off], 0.131, 0.139, leather, 3)
    arm.rod([s * 0.563, 0.842, 0.22 - off], [s * 0.568, 0.841, 0.26 - off], 0.132, 0.134, bronze)
    arm.ball(s * 0.579, 0.832, 0.343 - off, 0.28, 0.27, 0.287, skin, 4)
    b.ball(s * 0.348, 1.18, 0, 0.49, 0.34, 0.529, metal, 2, 0, 0, -s * 0.35)
    if (!cloth) b.rod([s * 0.38, 1.264, 0.03], [s * 0.465, 1.48, 0.06], 0.083, 0, fang)
    for (let j = 0; j < 3; j++)
      b.ball(s * (0.22 + 0.118 * j), 1.191 - 0.03 * j, 0.219, 0.049, 0.052, 0.06, gold)
  }
  b.rod([0, 0.673, 0], [0, 1.23, 0], 0.256, 0.371, cloth ? 0x603d75 : guard ? iron : 0x86462c, 3, 9)
  b.rod([-0.214, 0.857, 0.172], [0.217, 1.275, 0.185], 0.07, 0.08, 0x402428, 3)
  b.rod([0, 0.735, 0], [0, 0.86, 0], 0.298, 0.308, 0x382625, 3)
  b.box(0, 0.802, 0.299, 0.163, 0.112, 0.049, gold)
  b.box(0, 0.802, 0.327, 0.092, 0.063, 0.02, black)
  b.rod([0, 0.733, 0], [0, 0.439, 0.026], 0.241, 0.338, 0x7f1820, 4)
  if (cloth) b.rod([0, 1.158, 0], [0, 0.052, 0], 0.351, 0.542, merchant ? 0x973638 : 0x493457, 4)
  head.ball(0, 1.475, 0.144, 0.705, 0.634, 0.61, skin, 4, 0, 0, 0, 1)
  head.ball(0, 1.32, 0.32, 0.529, 0.315, 0.359, skin, 4, 0, 0, 0, 1)
  head.ball(0, 1.31, 0.484, 0.39, 0.107, 0.068, black)
  for (const s of [-1, 1]) {
    if (!guard && !cloth) {
      head.rod([s * 0.224, 1.46, 0.114], [s * 0.681, 1.729, 0.02], 0.169, 0, skin, 4, 5)
      head.rod([s * 0.31, 1.49, 0.219], [s * 0.593, 1.659, 0.071], 0.075, 0, 0x9c542e, 3)
      head.ball(s * 0.389, 1.391, 0.159, 0.061, 0.107, 0.047, gold)
    }
    head.ball(s * 0.144, 1.51, 0.41, 0.233, 0.161, 0.081, 0x22191b, 4, 0, 0, s * 0.29)
    lids.ball(s * 0.142, 1.5, 0.449, 0.152, 0.073, 0.041, merchant ? glint : eyes, 5, 0, 0, s * 0.3)
    lids.ball(s * 0.139, 1.505, 0.47, 0.023, 0.069, 0.009, 0x38151b)
    head.rod([s * 0.035, 1.539, 0.442], [s * 0.299, 1.637, 0.337], 0.061, 0.078, shade, 4, 5)
    if (!cloth && !guard) head.rod([s * 0.152, 1.258, 0.494], [s * 0.18, 1.417, 0.534], 0.046, 0, fang)
    if (!cloth && !guard)
      for (let j = 0; j < 2; j++)
        head.rod(
          [s * (0.041 + j * 0.056), 1.35, 0.511],
          [s * (0.041 + j * 0.056), 1.297, 0.527],
          0.025,
          0,
          fang
        )
  }
  head.rod([0, 1.579, 0.397], [0, 1.409, 0.546], 0.048, 0.101, skin, 4, 5)
  if (guard || cloth) {
    head.ball(0, 1.68, 0.102, 0.858, 0.577, 0.751, cloth ? 0x704271 : metal, 2)
    head.rod([0, 1.557, 0.12], [0, 1.635, 0.12], 0.45, 0.456, king ? gold : iron)
    if (guard) {
      head.box(0, 1.304, 0.524, 0.457, 0.27, 0.08, king ? bronze : iron)
      for (let i = -2; i <= 2; i++) head.box(i * 0.079, 1.304, 0.568, 0.04, 0.199, 0.012, black)
      head.box(0, 1.46, 0.548, 0.082, 0.37, 0.073, king ? gold : edge)
      head.box(0, 1.592, 0.526, 0.65, 0.081, 0.097, king ? gold : iron)
    }
    if (king) {
      for (let j = -2; j < 3; j++)
        head.rod([j * 0.151, 1.675, 0.361], [j * 0.206, 2.132 - 0.108 * (j % 2) ** 2, 0.324], 0.119, 0, gold)
      head.ball(0, 1.756, 0.489, 0.153, 0.223, 0.108, eyes, 2)
      b.rod([0, 0.2, -0.28], [0, 1.22, -0.181], 0.59, 0.331, 0x951c18, 4)
      for (const s of [-1, 1]) {
        head.rod([s * 0.342, 1.657, 0.061], [s * 0.657, 1.81, 0.094], 0.109, 0.083, bronze)
        head.rod([s * 0.657, 1.81, 0.094], [s * 0.764, 2.119, 0.131], 0.092, 0, gold)
        b.rod([0, 0.99, 0.352], [s * 0.345, 1.234, 0.251], 0.034, 0.038, gold)
      }
      b.ball(0, 0.99, 0.354, 0.136, 0.186, 0.11, eyes)
    }
    if (merchant) {
      b.rod([0, 1.242, 0.24], [0, 1.412, 0.24], 0.359, 0.316, 0xd9983a, 4)
      for (const s of [-1, 1]) {
        const pt = (j) => [
          s * 0.159 + Math.cos((j * Math.PI) / 6) * 0.121,
          1.495 + Math.sin((j * Math.PI) / 6) * 0.112,
          0.493,
        ]
        for (let j = 0; j < 12; j++) head.rod(pt(j), pt(j + 1), 0.013, 0.013, gold, 2, 4)
        head.rod([0, 1.497, 0.497], pt(s < 0 ? 0 : 6), 0.012, 0.012, gold)
      }
      head.ball(0.186, 1.86, 0.136, 0.484, 0.271, 0.481, 0xb37336)
      b.rod([-0.31, 1.19, 0.241], [0.199, 0.672, 0.366], 0.047, 0.048, leather, 3)
      b.box(0.224, 0.665, 0.363, 0.319, 0.288, 0.191, leather, 3)
      b.box(0.224, 0.695, 0.466, 0.097, 0.088, 0.065, gold, 2)
    }
  }
  swordArm.rod([-0.561, 0.589, 0.38], [-0.726, 1.371, 0.596], 0.046, 0.044, leather, 3)
  if (!cloth) {
    swordArm.rod([-0.595, 0.968, 0.501], [-0.806, 1.917, 0.806], 0.086, 0, edge, 2, 4)
    swordArm.rod([-0.827, 1.069, 0.571], [-0.429, 1.14, 0.563], 0.04, 0.04, gold)
  } else swordArm.ball(-0.726, 1.371, 0.596, 0.175, 0.21, 0.17, eyes)
  if (!merchant) regalia(b, head, forearms, kind)
  const body = b.mesh(mat)
  const skull = joint(body, head, 'head', 0, 1.28, 0.126)
  joint(skull, lids, 'eyes', 0, 1.505, 0.46).position.set(0, 0.225, 0.334)
  for (const [s, thigh, shin, foot, upper, arm] of limbs) {
    const off = s * 0.12
    const hip = joint(body, thigh, 'leg' + s, s * 0.157, 0.79, 0)
    const knee = segment(hip, shin, 'knee' + s, [s * 0.273, 0.427, off + 0.102])
    segment(knee, foot, 'foot' + s, [s * 0.324, 0.117, off])
    const shoulder = joint(body, upper, 'arm' + s, s * 0.237, 1.176, 0)
    segment(shoulder, arm, 'elbow' + s, [s * 0.51, 0.89, -off])
  }
  return body
}
export function model(k, mat, across = false) {
  if (k === 'chest') return coffer(mat)
  if (localModels[k]) return localModels[k](mat, k)
  const b = new Batch()
  if (['goblin', 'knight', 'king', 'merchant'].includes(k)) return humanoid(b, k, mat)
  else if (['spider', 'newt', 'hound', 'wraith'].includes(k)) return beast(k, mat)
  else if (items[k]?.[1] === 'hand') {
    if (bowRange[k]) {
      const bow = bowModel(mat, k)
      bow.rotation.set(0, 1.34, -0.72, 'ZXY')
      bow.scale.setScalar(1.42)
      return bow
    }
    weapon(b, k)
    const m = b.mesh(mat)
    m.scale.setScalar(2.3)
    m.rotation.z = -0.79
    return m
  } else if (items[k]?.[1] === 'body') cuirass(b, k)
  else if (treasures[k]) charm(b, k)
  else if (['heal', 'ether', 'vial'].includes(k)) flask(b, k)
  else if (['ring', 'amulet', 'pearl'].includes(k)) trinket(b, k)
  else if (k === 'gold' || k === 'crown') {
    for (let i = 0; i < 5; i++)
      b.rod(
        [Math.sin(i) * 0.186, 0.009, Math.cos(i) * 0.168],
        [Math.sin(i) * 0.186, i * 0.045 + 0.057, Math.cos(i) * 0.168],
        0.134,
        0.137,
        [1.23, 0.76, 0.18]
      )
    if (k === 'crown')
      for (let i = 0; i < 8; i++)
        b.rod(
          [Math.cos(i * 0.785) * 0.23, 0.1, Math.sin(i * 0.785) * 0.23],
          [Math.cos(i * 0.785) * 0.29, 0.55, Math.sin(i * 0.785) * 0.29],
          0.12,
          0,
          gold
        )
  } else if (['map', 'ward', 'wand'].includes(k)) {
    b.rod([-0.369, 0.126, 0], [0.369, 0.126, 0], 0.097, 0.097, k === 'wand' ? bronze : fang)
    b.rod([-0.05, 0.126, 0], [0.05, 0.126, 0], 0.106, 0.106, 0x8e1e22)
  } else if (['food', 'meat'].includes(k)) meal(b, k)
  else if (codices[k]) {
    const { spell, cover, color } = codices[k]
    b.box(0, 0.335, 0, 0.449, 0.582, 0.149, 0xf2cf91, 4)
    b.box(-0.218, 0.335, 0, 0.084, 0.64, 0.232, cover, 4)
    for (const s of [-1, 1]) {
      b.box(0, 0.335, s * 0.096, 0.505, 0.635, 0.042, cover, 4)
      b.box(0.013, 0.335 + s * 0.265, 0.12, 0.44, 0.019, 0.015, gold)
      b.box(0.208, 0.335 + s * 0.27, 0.122, 0.077, 0.086, 0.021, gold, 2)
      b.box(-0.221, 0.335 + s * 0.218, 0, 0.099, 0.046, 0.244, gold, 2)
    }
    b.box(-0.166, 0.335, 0.123, 0.015, 0.618, 0.021, gold)
    b.box(0.027, 0.335, 0.13, 0.256, 0.256, 0.023, gold, 2, 0, 0, 0.785)
    b.box(0.027, 0.335, 0.146, 0.212, 0.212, 0.022, black, 4, 0, 0, 0.785)
    if (spell === 'lance') {
      b.rod([0.027, 0.226, 0.173], [0.027, 0.4, 0.173], 0.011, 0.011, color)
      b.rod([0.027, 0.36, 0.173], [0.027, 0.45, 0.173], 0.048, 0, color)
    } else if (spell === 'siphon') {
      b.ball(0.027, 0.299, 0.173, 0.129, 0.129, 0.062, color)
      b.rod([0.027, 0.307, 0.173], [0.027, 0.45, 0.173], 0.06, 0, color)
    } else if (spell === 'aegis') {
      b.box(0.027, 0.35, 0.169, 0.14, 0.115, 0.024, color)
      b.rod([0.027, 0.317, 0.169], [0.027, 0.222, 0.169], 0.075, 0, color, 2, 4)
    } else if (spell === 'fireball') {
      b.ball(0.027, 0.309, 0.171, 0.139, 0.137, 0.066, color)
      b.rod([0.027, 0.343, 0.169], [0.072, 0.444, 0.169], 0.051, 0, color)
    } else if (spell === 'teleport') {
      for (let i = 0; i < 8; i++)
        b.box(
          0.027 + 0.069 * Math.cos(i * 0.785),
          0.335 + 0.069 * Math.sin(i * 0.785),
          0.17,
          0.03,
          0.062,
          0.031,
          color,
          2,
          0,
          0,
          i * 0.785
        )
    } else
      for (let i = 0; i < (spell === 'ice' ? 3 : 2); i++)
        b.box(
          0.027,
          0.335,
          0.173,
          0.036,
          0.199,
          0.034,
          color,
          2,
          0,
          0,
          (i * Math.PI) / (spell === 'ice' ? 3 : 2)
        )
  } else scenery(k, b, across)
  return b.mesh(mat)
}
