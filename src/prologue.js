import { ink } from './lettering.js'

// Print the skyline in whole pixels, leaving the parchment visible between the layers.
let print
function belfry() {
  if (print) return print
  const canvas = document.createElement('canvas')
  canvas.width = 184
  canvas.height = 52
  const c = canvas.getContext('2d')
  const dark = '#45200e'
  const cut = '#ffeac1'
  const rect = (x, y, w, h, color = dark) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const ridge = (points, bottom, color) => {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1]
      const [end, height] = points[i]
      for (let j = x; j < end; j++) {
        const top = Math.round(y + ((height - y) * (j - x)) / (end - x))
        rect(j, top, 1, bottom - top, color)
      }
    }
  }
  for (let y = -17; y <= 17; y++) {
    const w = Math.round(Math.sqrt(17 * 17 - y * y))
    rect(102 - w, 24 + y, 2 * w + 1, 1, '#a1442c')
  }
  ridge(
    [
      [12, 38],
      [55, 14],
      [68, 23],
      [80, 19],
      [111, 34],
      [134, 14],
      [159, 32],
      [173, 39],
    ],
    39,
    '#45200e36'
  )
  ridge(
    [
      [21, 39],
      [61, 21],
      [74, 31],
      [87, 23],
      [105, 34],
      [125, 21],
      [130, 24],
      [143, 19],
      [168, 39],
    ],
    39,
    '#45200e4d'
  )
  function pine(x, y, height, color = dark) {
    for (let i = 0; i < height; i++) {
      const branch = Math.floor((i * 3) / height)
      const w = Math.floor(i * 0.18 + ((i * 3) % height) * 0.1)
      rect(x - w, y + i, w * 2 + 1, 1, color)
      if (branch && i % 5 === 0) rect(x + w, y + i + 1, 1, 1, color)
    }
    rect(x - 1, y + height, 3, 3, color)
  }
  for (const side of [-1, 1]) {
    for (const [x, h] of [
      [44, 16],
      [50, 20],
      [56, 13],
    ])
      pine(92 + side * x, 38 - h, h, '#755139')
    for (const [x, h] of [
      [54, 26],
      [64, 21],
      [71, 28],
      [79, 17],
      [85, 13],
    ])
      pine(92 + side * x, 38 - h, h)
  }
  for (const [x, y] of [
    [122, 10],
    [130, 5],
    [128, 13],
  ]) {
    rect(x - 2, y, 2, 1)
    rect(x, y + 1, 1, 1)
    rect(x + 1, y, 2, 1)
    rect(x + 3, y - 1, 1, 1)
  }
  // Two watchtowers flank the open bell arch.
  for (const [x, y] of [
    [68, 8],
    [113, 13],
  ]) {
    ridge(
      [
        [x - 5, y + 12],
        [x, y],
        [x + 5, y + 12],
      ],
      y + 13,
      dark
    )
    rect(x - 3, y + 12, 7, 16)
    rect(x - 1, y + 13, 2, 4, cut)
  }
  ridge(
    [
      [42, 40],
      [60, 27],
      [65, 31],
      [78, 22],
      [90, 30],
      [105, 27],
      [112, 32],
      [118, 29],
      [135, 40],
    ],
    40,
    dark
  )
  rect(90, 1, 1, 6)
  ridge(
    [
      [81, 15],
      [85, 9],
      [90, 5],
      [96, 9],
      [100, 15],
    ],
    16,
    dark
  )
  rect(83, 16, 15, 19)
  for (let i = 0; i < 14; i++) {
    const w = Math.min(5, i + 1)
    rect(90 - w, 12 + i, 2 * w + 1, 1, i < 5 ? '#e59b65' : '#ce7344')
  }
  rect(90, 12, 1, 7)
  rect(88, 17, 5, 5)
  rect(87, 18, 7, 4)
  rect(86, 21, 9, 2)
  rect(90, 23, 1, 2)
  rect(88, 19, 1, 2, '#b36334')
  ridge(
    [
      [0, 41],
      [15, 34],
      [34, 36],
      [45, 38],
      [72, 32],
      [116, 33],
      [140, 38],
      [160, 34],
      [184, 41],
    ],
    41,
    dark
  )
  for (let i = 0; i < 9; i++) {
    const w = [80, 66, 49, 33, 23, 16, 12, 7, 3][i]
    rect(92 - w, 41 + i, w * 2, 1)
  }
  for (let i = 0; i < 6; i++) rect(90 - i, 34 + i * 2, 3 + i * 2, 1, cut)
  print = canvas.toDataURL()
  return print
}

export function prologue(name, replaceSave, crown) {
  return `<article class="oath">
    <img class="belfry" alt="" src="${belfry()}">
    <h2>${ink('The Buried Bells', 2)}</h2>
    <p>They buried the city bells with the Cinder King. For a hundred years the streets were silent. Last night, beneath our feet, the bells began to ring.</p>
    <h3>Your charge, ${name}</h3>
    <p>Descend to the <strong>Throne of Ash on <span>depth ${crown}</span></strong>. Slay the Cinder King, guardian of the Hollow Crown.</p>
    <p>Take the crown and escape up the <strong>ladder on <span>depth 1</span></strong>. Each floor grows more dangerous as you climb.</p>
    <button data-do="descend" class="primary">Enter the Undercroft</button>
    ${replaceSave ? '<small>Entering replaces your saved run.</small>' : ''}
  </article>`
}
