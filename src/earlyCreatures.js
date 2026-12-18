import { Batch } from './art.js'
import { joint, legTip, segment } from './creatures.js'

const sides = [-1, 1]
const ink = 0x17151c,
  cream = 0xdac6a0,
  gold = 0xbe8544,
  leather = 0x623c2a

function oval(b, x, y, z, w, h, d, color, tilt = 0) {
  b.ball(x, y, z, w, h, d, color, 4, 0, 0, tilt, 1)
}
function eye(b, x, y, z, r, iris) {
  oval(b, x, y, z, r * 2.35, r * 1.96, r * 1.62, ink)
  oval(b, x, y, z + r * 0.36, r * 1.95, r * 1.58, r * 1.15, iris)
  oval(b, x, y, z + r * 0.84, r * 0.71, r * 1.38, r * 0.44, ink)
  b.ball(x - r * 0.34, y + r * 0.28, z + r, r * 0.25, r * 0.25, r * 0.14, cream, 5)
}

function newt(mat) {
  const orange = 0xa64323,
    spot = 0xe99942,
    belly = 0xc69358
  const body = new Batch(),
    head = new Batch(),
    jaw = new Batch()
  oval(body, 0, 0.34, -0.08, 0.68, 0.53, 1.35, orange)
  oval(body, 0, 0.27, 0.06, 0.64, 0.416, 1.09, belly)
  // Dark-edged spots run down the back and taper onto the swimming tail.
  for (const s of sides)
    for (let j = 0; j < 5; j++) {
      const x = s * 0.174,
        y = 0.555 - 0.011 * (j - 2) ** 2,
        z = 0.24 - j * 0.158
      oval(body, x, y, z, 0.159, 0.051, 0.114, 0x4d2923, -0.4 * s)
      oval(body, x, y + 0.014, z, 0.105, 0.042, 0.069, spot, -0.4 * s)
    }
  const root = body.mesh(mat)
  oval(head, 0, 0.457, 0.562, 0.769, 0.427, 0.731, orange)
  oval(head, 0, 0.432, 0.766, 0.692, 0.269, 0.633, orange)
  oval(head, 0, 0.362, 0.784, 0.69, 0.049, 0.584, 0x50261a)
  oval(jaw, 0, 0.317, 0.764, 0.666, 0.149, 0.59, 0xb27a40)
  for (const s of sides) {
    oval(head, s * 0.259, 0.564, 0.703, 0.246, 0.194, 0.309, 0x74351d)
    eye(head, s * 0.271, 0.566, 0.841, 0.052, 0xe7a348)
    oval(head, s * 0.266, 0.614, 0.803, 0.178, 0.063, 0.156, orange, 0.04 * s)
    oval(head, s * 0.094, 0.496, 1.016, 0.038, 0.026, 0.048, ink)
    for (let j = 0; j < 4; j++)
      oval(
        head,
        s * (0.31 + 0.022 * j),
        0.446 + 0.034 * (j % 2),
        0.87 - j * 0.106,
        0.05,
        0.041,
        0.047,
        j % 2 ? spot : 0x562417
      )
    for (let i = 0; i < 2; i++) {
      const id = s + ':' + i
      const hip = [s * 0.23, 0.34, i ? -0.39 : 0.3]
      const knee = [s * 0.494, 0.198, hip[2] + (i ? 0.147 : -0.124)]
      const ankle = [s * 0.53, 0.092, hip[2] + (i ? -0.112 : 0.093)]
      const thigh = new Batch(),
        shin = new Batch(),
        paw = new Batch()
      thigh.rod(hip, knee, 0.112, 0.078, orange, 4)
      shin.rod(knee, ankle, 0.08, 0.07, orange, 4)
      oval(paw, ...ankle, 0.173, 0.143, 0.193, orange)
      for (let j = -1; j <= 1; j++)
        paw.rod(
          ankle,
          [ankle[0] + s * 0.081 + 0.096 * j, 0.031, ankle[2] + 0.201 - s * j * 0.029],
          0.048,
          0.022,
          orange,
          4
        )
      const upper = joint(root, thigh, 'leg' + id, ...hip)
      const lower = segment(upper, shin, 'knee' + id, knee)
      segment(lower, paw, 'foot' + id, ankle)
    }
  }
  const skull = joint(root, head, 'head', 0, 0.49, 0.37)
  segment(skull, jaw, 'jaw', [0, 0.365, 0.56])
  let parent = root,
    start = [0, 0.33, -0.5]
  for (let i = 0; i < 5; i++) {
    const tail = new Batch(),
      end = [0, 0.26 + 0.013 * (i - 2) ** 2, -0.68 - 0.177 * i]
    tail.rod(start, end, 0.17 - i * 0.027, 0.147 - i * 0.027, orange, 4)
    oval(tail, 0, end[1] + 0.12 - i * 0.023, end[2], 0.108, 0.185, 0.255, spot)
    parent = segment(parent, tail, 'tail' + i, start)
    start = end
  }
  return root
}

function spider(mat) {
  const shell = 0x4a3633,
    band = 0xab774d,
    legColor = 0x382625
  const b = new Batch(),
    head = new Batch()
  oval(b, 0, 0.562, -0.247, 0.916, 0.774, 1.139, shell)
  for (const s of sides)
    for (let j = 0; j < 3; j++) {
      const z = 0.028 - j * 0.204
      b.rod([0, 0.936, z - 0.07], [s * 0.309, 0.815, z], 0.041, 0.024, band, 4)
    }
  const root = b.mesh(mat)
  oval(head, 0, 0.494, 0.436, 0.732, 0.481, 0.727, 0x654334)
  for (const s of sides) {
    for (const [x, y, z, r] of [
      [0.089, 0.54, 0.789, 0.066],
      [0.218, 0.548, 0.718, 0.048],
      [0.125, 0.641, 0.696, 0.038],
      [0.282, 0.593, 0.619, 0.039],
    ]) {
      oval(head, s * x, y, z, 2.2 * r, 2 * r, 1.85 * r, ink)
      oval(head, s * x, y + 0.009, z + r * 0.81, r, r * 0.88, r * 0.4, 0xc49553)
    }
    const palp = new Batch()
    oval(palp, s * 0.107, 0.379, 0.773, 0.181, 0.201, 0.203, legColor)
    palp.rod([s * 0.117, 0.35, 0.828], [s * 0.079, 0.24, 0.865], 0.044, 0.008, 0xa88765)
    palp.rod([s * 0.214, 0.389, 0.596], [s * 0.286, 0.334, 0.801], 0.051, 0.026, band)
    joint(root, palp, 'fang' + s, s * 0.128, 0.417, 0.672)
    for (let i = 0; i < 4; i++) {
      const z = 0.35 - i * 0.234,
        id = s + ':' + i
      const hip = [s * 0.257, 0.449, z],
        knee = [s * (0.69 + Math.sin(i) * 0.13), 0.746 + 0.087 * Math.cos(i * 2), z * 1.87]
      const foot = [s * 0.999, 0.015, z * 2.54]
      const leg = new Batch(),
        shin = new Batch()
      leg.rod(hip, knee, 0.079, 0.054, legColor, 4)
      oval(leg, ...knee, 0.135, 0.138, 0.131, shell)
      shin.rod(knee, foot, 0.06, 0.009, legColor, 4)
      const at = (u) => knee.map((v, j) => v + u * (foot[j] - v))
      for (const u of [0.12, 0.28, 0.67])
        shin.rod(at(u), at(u + 0.087), 0.064 - u * 0.05, 0.061 - u * 0.05, band, 4)
      const upper = joint(root, leg, 'leg' + id, ...hip)
      legTip(segment(upper, shin, 'knee' + id, knee), knee, foot)
    }
  }
  joint(root, head, 'head', 0, 0.484, 0.32)
  return root
}

function flier(mat, kind) {
  const moth = kind === 'moth',
    fur = moth ? 0xa2b8c1 : 0x593a32,
    trim = moth ? 0x83afc5 : 0x976359
  const b = new Batch(),
    head = new Batch()
  b.rod([0, 0.131, 0], [0, -0.497, -0.153], 0.184, 0.074, fur, 4)
  for (let j = 0; j < 4; j++) {
    const y = -0.17 - 0.085 * j
    b.rod(
      [0, y, -0.063 - 0.021 * j],
      [0, y - 0.031, -0.069 - 0.021 * j],
      0.146 - 0.015 * j,
      0.142 - 0.015 * j,
      moth ? 0x527b96 : 0x806357,
      4
    )
  }
  for (const s of sides) {
    const foot = [s * 0.173, -0.437, -0.018]
    b.rod([s * 0.091, -0.227, -0.02], foot, 0.034, 0.021, fur)
    b.rod(foot, [s * 0.201, -0.475, 0.076], 0.023, 0.006, leather)
  }
  const root = b.mesh(mat)
  oval(head, 0, 0.112, 0.132, 0.486, 0.439, 0.436, fur)
  if (!moth) {
    oval(head, 0, 0.054, 0.31, 0.263, 0.196, 0.281, 0x866055)
    oval(head, 0, 0.109, 0.438, 0.153, 0.085, 0.074, 0x321f21)
    oval(head, 0, 0.013, 0.405, 0.201, 0.039, 0.065, ink)
  }
  for (const s of sides) {
    eye(head, s * 0.137, 0.16, 0.309, moth ? 0.068 : 0.042, moth ? 0x334551 : 0xbb803b)
    const wing = new Batch()
    if (moth) {
      head.rod([s * 0.084, 0.263, 0.15], [s * 0.343, 0.547, 0.029], 0.023, 0.006, 0x49667b)
      for (let i = 0; i < 5; i++) {
        const x = 0.139 + i * 0.039,
          y = 0.321 + i * 0.043,
          z = 0.123 - i * 0.018
        head.rod([s * x, y, z], [s * (x - 0.012), y + 0.095 - i * 0.012, z], 0.018, 0.005, cream)
      }
      for (let i = 0; i < 2; i++) {
        const x = s * (i ? 0.61 : 0.749),
          y = i ? -0.231 : 0.249,
          a = s * (i ? -0.44 : 0.57)
        const w = i ? 0.86 : 1.22,
          h = i ? 0.64 : 0.81
        oval(wing, x, y, -0.12, w, h, 0.133, 0x38628d, a)
        oval(wing, x, y, -0.069, w * 0.85, h * 0.8, 0.111, trim, a)
        oval(wing, x * 1.16, y * 1.34, -0.008, 0.21, 0.205, 0.043, cream)
        oval(wing, x * 1.16, y * 1.34, 0.009, 0.131, 0.126, 0.038, 0x5075ba)
      }
      for (let j = 0; j < 4; j++) {
        const end = [s * (0.61 + j * 0.14), 0.598 - j * 0.164, -0.028]
        wing.rod([s * 0.23, 0.028, -0.029], end, 0.016, 0.005, 0x496780)
      }
      oval(head, s * 0.094, -0.078, 0.178, 0.223, 0.147, 0.15, cream)
      head.rod([0, 0.063, 0.319], [s * 0.037, -0.058, 0.394], 0.028, 0.009, 0x334551)
    } else {
      head.rod([s * 0.154, 0.201, 0.077], [s * 0.343, 0.566, -0.016], 0.126, 0.021, fur, 4)
      head.rod([s * 0.166, 0.232, 0.164], [s * 0.324, 0.525, 0.012], 0.077, 0.009, trim, 4)
      head.rod([s * 0.064, 0.026, 0.433], [s * 0.056, -0.037, 0.452], 0.018, 0.003, cream)
      const start = [s * 0.12, 0.05, 0]
      const edge = [
        [0.15, 0.11],
        [0.57, 0.478],
        [0.877, 0.431],
        [1.16, 0.117],
        [1.245, -0.26],
        [0.966, -0.092],
        [0.711, -0.326],
        [0.493, -0.148],
        [0.28, -0.321],
      ].map(([x, y]) => [s * x, y, -0.19 * x])
      for (let j = 1; j < edge.length; j++) {
        wing.quad(start, edge[j - 1], edge[j], start, j % 2 ? 0x784849 : 0x674044, 4)
        if (j < 5) wing.rod(edge[j - 1], edge[j], 0.05, 0.033, fur)
        if (j % 2 === 0) wing.rod(start, edge[j], 0.035, 0.015, fur)
      }
    }
    joint(root, wing, 'wing' + s, s * 0.135, 0, 0)
  }
  joint(root, head, 'head', 0, 0.084, 0.093)
  return root
}

function wraith(mat) {
  const veil = 0x34465e,
    hem = 0x617991,
    glow = 0x99cfd0
  const body = new Batch(),
    hood = new Batch()
  body.rod([0, 0.69, 0], [0, 1.27, 0], 0.256, 0.393, veil, 4, 9)
  body.rod([0, 1.191, 0], [0, 1.339, 0], 0.463, 0.308, hem, 4, 9)
  for (const s of sides) body.rod([s * 0.364, 1.254, 0.211], [0, 1.071, 0.366], 0.027, 0.021, gold)
  body.box(0, 1.074, 0.372, 0.146, 0.146, 0.059, gold, 2, 0, 0, 0.785)
  body.box(0, 1.074, 0.406, 0.093, 0.093, 0.039, glow, 5, 0, 0, 0.785)
  const root = body.mesh(mat)
  hood.rod([0, 1.303, 0], [0, 1.793, -0.038], 0.361, 0.301, veil, 4, 10)
  hood.rod([0, 1.791, -0.039], [0, 1.984, -0.313], 0.305, 0.071, veil, 4)
  oval(hood, 0, 1.535, 0.207, 0.559, 0.592, 0.39, 0x121724)
  for (const s of sides) {
    const temple = [s * 0.279, 1.665, 0.311]
    hood.rod([0, 1.833, 0.284], temple, 0.056, 0.055, hem, 4)
    hood.rod(temple, [s * 0.269, 1.293, 0.329], 0.056, 0.072, hem, 4)
    oval(hood, s * 0.107, 1.552, 0.391, 0.09, 0.049, 0.047, glow)
    const arm = new Batch(),
      hand = new Batch()
    const shoulder = [s * 0.318, 1.191, 0],
      elbow = [s * 0.562, 0.885, 0.132]
    arm.rod(shoulder, elbow, 0.165, 0.119, veil, 4)
    hand.rod(elbow, [s * 0.611, 1.022, 0.402], 0.12, 0.169, veil, 4)
    hand.rod([s * 0.611, 1.022, 0.402], [s * 0.622, 1.04, 0.449], 0.178, 0.181, hem, 4)
    oval(hand, s * 0.62, 1.048, 0.512, 0.196, 0.122, 0.223, glow)
    for (let j = -1; j <= 1; j++)
      hand.rod(
        [s * 0.62 + j * 0.05, 1.052, 0.551],
        [s * 0.62 + j * 0.075, 1.108, 0.711 - j * j * 0.029],
        0.026,
        0.014,
        glow
      )
    segment(joint(root, arm, 'arm' + s, ...shoulder), hand, 'elbow' + s, elbow)
  }
  joint(root, hood, 'head', 0, 1.35, 0)
  for (let j = 0; j < 9; j++) {
    const a = (2 * Math.PI * j) / 9,
      x = Math.sin(a),
      z = Math.cos(a)
    const cloth = new Batch(),
      pivot = [x * 0.189, 1.012, z * 0.189],
      tip = [x * 0.408, 0.101 + 0.101 * (j % 3), z * 0.408 - 0.089]
    cloth.rod(pivot, tip, 0.14, 0.049, j % 2 ? veil : 0x455973, 4, 5)
    joint(root, cloth, 'rag' + j, ...pivot)
  }
  return root
}

function goblinHead(head) {
  const green = 0x768b44
  oval(head, 0, 1.423, 0.124, 0.762, 0.648, 0.644, green)
  oval(head, 0, 1.287, 0.302, 0.592, 0.303, 0.343, 0x84904e)
  for (const s of sides) {
    head.rod([s * 0.249, 1.409, 0.092], [s * 0.689, 1.605, -0.056], 0.143, 0.009, green, 4)
    head.rod([s * 0.283, 1.42, 0.186], [s * 0.604, 1.566, 0.008], 0.075, 0.005, 0x987350, 4)
    eye(head, s * 0.152, 1.456, 0.429, 0.053, 0xe9b14c)
    head.rod([s * 0.05, 1.506, 0.454], [s * 0.28, 1.541, 0.356], 0.036, 0.032, 0x60743a, 4)
    head.rod([0, 1.275, 0.483], [s * 0.194, 1.254, 0.439], 0.013, 0.012, 0x422d20)
    head.rod([s * 0.152, 1.243, 0.451], [s * 0.164, 1.317, 0.464], 0.025, 0.005, cream)
    oval(head, s * 0.064, 1.349, 0.519, 0.046, 0.025, 0.024, 0x433d21)
  }
  head.rod([0, 1.49, 0.384], [0, 1.355, 0.52], 0.053, 0.077, 0x91a257, 4)
  oval(head, 0.461, 1.357, 0.043, 0.081, 0.114, 0.074, gold)
  // Stitched leather skullcap.
  oval(head, 0, 1.622, 0.064, 0.799, 0.397, 0.711, 0x5c3826)
  head.rod([0, 1.568, 0.07], [0, 1.629, 0.07], 0.421, 0.41, 0x805138, 3, 12)
  for (let i = -2; i <= 2; i++)
    oval(head, 0.396 * Math.sin(i * 0.54), 1.598, 0.07 + 0.4 * Math.cos(i * 0.54), 0.046, 0.042, 0.044, gold)
}

function guardHead(head) {
  const steel = 0x798a98
  oval(head, 0, 1.497, 0.04, 0.729, 0.73, 0.686, steel)
  head.rod([0, 1.228, 0.088], [0, 1.562, 0.092], 0.307, 0.362, 0x262532, 2, 10)
  head.rod([0, 1.554, 0.047], [0, 1.665, 0.047], 0.45, 0.341, steel, 2, 14)
  head.rod([0, 1.537, 0.047], [0, 1.569, 0.047], 0.456, 0.456, 0x45536a, 2, 14)
  head.box(0, 1.32, 0.413, 0.481, 0.207, 0.079, steel, 2)
  for (let i = -2; i <= 2; i++) head.box(i * 0.074, 1.322, 0.459, 0.024, 0.121, 0.02, 0x24232e, 2)
  for (const s of sides) {
    head.box(s * 0.117, 1.471, 0.438, 0.091, 0.029, 0.026, 0xc09551, 5)
    head.box(s * 0.272, 1.383, 0.279, 0.087, 0.311, 0.275, steel, 2, 0, s * 0.26)
    oval(head, s * 0.273, 1.452, 0.42, 0.051, 0.055, 0.034, gold)
  }
  head.box(0, 1.472, 0.461, 0.057, 0.201, 0.056, steel, 2)
  head.rod([0, 1.832, 0.054], [0, 1.913, 0.054], 0.087, 0.079, gold)
  head.rod([0, 1.902, 0.056], [0, 1.969, -0.286], 0.081, 0.119, 0x932f2b, 4)
  head.rod([0, 1.972, -0.277], [0, 1.694, -0.512], 0.12, 0.023, 0x7a2628, 4)
}

function bonesHead(head) {
  oval(head, 0, 1.512, 0.094, 0.655, 0.627, 0.599, cream)
  oval(head, 0, 1.333, 0.208, 0.477, 0.306, 0.347, cream)
  for (const s of sides) {
    oval(head, s * 0.135, 1.485, 0.353, 0.21, 0.188, 0.112, 0x201d21)
    oval(head, s * 0.127, 1.48, 0.411, 0.037, 0.042, 0.021, 0x92c2b2)
    oval(head, s * 0.19, 1.388, 0.304, 0.156, 0.091, 0.115, cream)
    head.rod([s * 0.216, 1.39, 0.253], [s * 0.142, 1.187, 0.319], 0.043, 0.041, cream)
  }
  head.rod([0, 1.425, 0.387], [0, 1.339, 0.39], 0.012, 0.043, ink)
  head.box(0, 1.249, 0.364, 0.327, 0.123, 0.105, 0x392b28, 2)
  for (let i = -2; i <= 2; i++) {
    head.box(i * 0.06, 1.284, 0.417, 0.052, 0.049, 0.033, cream, 2)
    head.box(i * 0.06, 1.214, 0.41, 0.05, 0.043, 0.039, cream, 2)
  }
  head.box(0, 1.182, 0.35, 0.32, 0.061, 0.127, cream, 2)
}

function furnaceHead(head) {
  const iron = 0x514343
  head.box(0, 1.463, 0.024, 0.607, 0.427, 0.534, iron, 2)
  head.box(0, 1.663, 0.024, 0.661, 0.086, 0.593, 0x995533, 2)
  head.box(0, 1.484, 0.303, 0.522, 0.156, 0.06, 0x201c20, 2)
  for (const s of sides) {
    head.rod([s * 0.287, 1.471, 0.016], [s * 0.382, 1.471, 0.016], 0.124, 0.092, gold)
    head.box(s * 0.134, 1.493, 0.337, 0.149, 0.048, 0.027, 0xf2a453, 5)
    head.rod([s * 0.198, 1.673, -0.178], [s * 0.198, 1.872, -0.178], 0.061, 0.073, iron)
    head.rod([s * 0.198, 1.828, -0.178], [s * 0.198, 1.877, -0.178], 0.085, 0.085, gold)
  }
  for (let i = -2; i <= 2; i++) head.box(0.067 * i, 1.322, 0.303, 0.039, 0.106, 0.036, 0x191822, 2)
}

// The same joint names let each outfit use the existing strikes, footwork and collapse.
function walker(mat, kind) {
  const goblin = kind === 'goblin',
    bones = kind === 'bones',
    furnace = kind === 'furnace',
    guard = kind === 'knight'
  const coat = goblin ? 0x764b31 : bones ? cream : furnace ? 0x514343 : 0x425068
  const skin = goblin ? 0x768b44 : bones ? cream : furnace ? 0x995533 : 0x798a98
  const b = new Batch(),
    head = new Batch()
  const face = { goblin: goblinHead, knight: guardHead, bones: bonesHead, furnace: furnaceHead }
  face[kind](head)
  if (bones) {
    b.rod([0, 0.62, -0.044], [0, 1.36, -0.065], 0.066, 0.055, cream)
    b.rod([-0.32, 1.118, 0], [0.32, 1.118, 0], 0.046, 0.046, cream)
    b.rod([0, 0.873, 0.189], [0, 1.117, 0.154], 0.034, 0.047, cream)
    for (const s of sides) {
      oval(b, s * 0.109, 0.689, 0, 0.253, 0.193, 0.235, cream, -s * 0.34)
      for (let i = 0; i < 4; i++) {
        const y = 1.107 - 0.077 * i
        const edge = [s * (0.234 - 0.012 * i), y - 0.055, 0.013]
        b.rod([0, y, -0.068], edge, 0.032, 0.031, cream)
        b.rod(edge, [0, y - 0.021, 0.167 + 0.008 * i], 0.031, 0.025, cream)
      }
    }
  } else if (furnace) {
    b.box(0, 0.93, 0, 0.733, 0.588, 0.528, coat, 2)
    for (const y of [0.685, 1.186]) b.box(0, y, 0, 0.799, 0.089, 0.596, skin, 2)
    b.box(0, 0.941, 0.275, 0.526, 0.37, 0.08, gold, 2)
    b.box(0, 0.941, 0.321, 0.45, 0.297, 0.049, ink, 2)
    for (let i = -2; i <= 2; i++) b.box(i * 0.085, 0.941, 0.35, 0.044, 0.243, 0.022, [1.4, 0.45, 0.09], 5)
    for (const s of sides)
      for (const y of [0.68, 1.18]) oval(b, s * 0.327, y, 0.304, 0.061, 0.061, 0.04, gold)
  } else {
    b.rod([0, 0.564, 0], [0, 0.827, 0], 0.321, 0.239, coat, 4, 10)
    b.rod([0, 0.747, 0], [0, 1.153, 0], 0.237, 0.337, guard ? skin : coat, guard ? 2 : 3, 10)
    b.rod([0, 1.138, 0], [0, 1.258, 0], 0.319, 0.203, guard ? coat : skin, 4, 10)
    b.rod([0, 0.72, 0], [0, 0.811, 0], 0.295, 0.271, 0x3e291f, 3, 10)
    b.box(0, 0.766, 0.286, 0.137, 0.102, 0.038, gold, 2)
    if (goblin) {
      b.rod([0.22, 1.166, 0.24], [-0.144, 0.791, 0.265], 0.054, 0.048, 0x43281e, 3)
      b.box(-0.218, 0.717, 0.208, 0.169, 0.174, 0.104, leather, 3)
      b.box(-0.218, 0.744, 0.266, 0.162, 0.068, 0.022, 0x9c6339, 3)
    } else {
      b.box(0, 0.668, 0.31, 0.22, 0.452, 0.027, 0x842f31, 4)
      b.box(0, 0.765, 0.337, 0.101, 0.101, 0.036, gold, 2, 0, 0, 0.785)
    }
  }
  const root = b.mesh(mat)
  joint(root, head, 'head', 0, 1.289, 0.105)
  for (const s of sides) {
    const thigh = new Batch(),
      shin = new Batch(),
      boot = new Batch()
    const hip = [s * 0.144, 0.671, 0],
      knee = [s * 0.225, 0.373, 0.107],
      ankle = [s * 0.239, 0.113, 0]
    const radius = bones ? 0.047 : furnace ? 0.145 : 0.104
    thigh.rod(hip, knee, radius * 1.14, radius, goblin ? 0x403429 : coat)
    shin.rod(knee, ankle, radius, radius * 0.86, goblin ? leather : skin)
    oval(shin, ...knee, radius * 2.4, radius * 2.3, radius * 2.4, skin)
    if (bones) {
      for (let i = -1; i <= 1; i++)
        boot.rod(ankle, [ankle[0] + i * 0.062, 0.035, 0.231 - 0.026 * i * s], 0.049, 0.033, cream)
    } else {
      const width = furnace ? 0.338 : 0.241
      boot.box(ankle[0], 0.103, 0.067, width, 0.161, 0.373, furnace ? coat : leather, 2)
      boot.box(ankle[0], 0.034, 0.067, width + 0.019, 0.061, 0.391, 0x30252a, 2)
      if (!goblin) boot.box(ankle[0], 0.112, 0.19, width + 0.012, 0.134, 0.145, skin, 2)
    }
    const upper = joint(root, thigh, 'leg' + s, ...hip)
    const lower = segment(upper, shin, 'knee' + s, knee)
    segment(lower, boot, 'foot' + s, ankle)
    const arm = new Batch(),
      hand = new Batch()
    const shoulder = [s * (furnace ? 0.405 : 0.301), 1.115, 0],
      elbow = [s * 0.468, 0.821, 0.07],
      grip = [s * 0.516, 0.837, 0.398]
    arm.rod(shoulder, elbow, radius * 1.18, radius, skin)
    if (furnace) arm.box(...shoulder, 0.334, 0.258, 0.45, skin, 2)
    else oval(arm, ...shoulder, radius * 2.94, radius * 2.43, radius * 2.87, guard ? skin : coat)
    hand.rod(elbow, grip, radius * 0.91, radius, skin)
    if (bones) {
      for (let i = -1; i <= 1; i++) {
        const knuckle = [s * 0.517, grip[1] + i * 0.053, 0.454]
        hand.rod(grip, knuckle, 0.028, 0.023, cream)
        hand.rod(knuckle, [s * 0.433, knuckle[1] - 0.011, 0.512], 0.024, 0.015, cream)
      }
    } else {
      hand.rod(
        [s * 0.487, 0.828, 0.196],
        [s * 0.502, 0.833, 0.306],
        radius * 1.18,
        radius * 1.11,
        goblin ? leather : coat
      )
      if (furnace) {
        hand.box(...grip, 0.331, 0.39, 0.331, coat, 2)
        for (let i = -1; i <= 1; i++)
          hand.box(grip[0], grip[1] + 0.117 * i, 0.562, 0.281, 0.093, 0.063, skin, 2)
      } else {
        const palm = guard ? leather : skin
        oval(hand, ...grip, 0.211, 0.229, 0.196, palm)
        for (let i = -1; i <= 1; i++)
          oval(hand, grip[0], grip[1] + i * 0.061, 0.47, 0.156, 0.071, 0.094, palm)
        oval(hand, s * 0.433, 0.876, 0.436, 0.084, 0.129, 0.118, palm, s * 0.39)
      }
    }
    if (guard && s === 1) {
      hand.rod([0.541, 0.856, 0.466], [0.541, 0.856, 0.549], 0.373, 0.373, gold, 2, 12)
      hand.rod([0.541, 0.856, 0.542], [0.541, 0.856, 0.577], 0.326, 0.326, coat, 3, 12)
      hand.box(0.541, 0.856, 0.598, 0.231, 0.231, 0.061, cream, 2, 0, 0, 0.785)
      oval(hand, 0.541, 0.856, 0.642, 0.131, 0.131, 0.078, gold)
    }
    if ((guard || goblin) && s === -1) {
      hand.rod([-0.467, 0.634, 0.339], [-0.606, 1.103, 0.495], 0.046, 0.052, leather, 3)
      if (guard) {
        hand.rod([-0.592, 1.043, 0.481], [-0.776, 1.63, 0.694], 0.097, 0.069, 0xdce6ee, 2, 4)
        hand.rod([-0.776, 1.63, 0.694], [-0.827, 1.798, 0.754], 0.069, 0.006, cream, 2, 4)
        hand.rod([-0.791, 1.086, 0.488], [-0.414, 0.991, 0.482], 0.041, 0.047, gold)
      } else {
        hand.rod([-0.57, 0.978, 0.462], [-0.775, 1.55, 0.692], 0.065, 0.141, 0xbf7543, 3)
        hand.rod([-0.736, 1.44, 0.65], [-0.753, 1.502, 0.675], 0.145, 0.15, gold)
      }
    }
    segment(joint(root, arm, 'arm' + s, ...shoulder), hand, 'elbow' + s, elbow)
  }
  return root
}

const earlyModels = {
  newt,
  spider,
  bat: flier,
  moth: flier,
  wraith,
  goblin: walker,
  bones: walker,
  knight: walker,
  furnace: walker,
}

// Use the same effective depth as combat. A crowned return has a higher
// threat even on floor one, while a pre-crown visit keeps the early forms.
export function earlyModel(game, kind) {
  return game.threat <= 4 && !game.crowned ? earlyModels[kind] : undefined
}
