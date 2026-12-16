import { rng } from './game.js'

// Paint at the same low resolution as the dungeon. The outer 20 pixels of
// the trim stay intact as the middle repeats around different sized panels.
export function ironwork() {
  const random = rng(0x52a74)
  function tile(name, size, paint) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const c = canvas.getContext('2d')
    paint(c, size)
    document.documentElement.style.setProperty('--' + name, 'url(' + canvas.toDataURL() + ')')
  }
  tile('slate', 192, (c, n) => {
    c.fillStyle = '#231f22'
    c.fillRect(0, 0, n, n)
    for (let scale = 64; scale >= 1; scale /= 2) {
      for (let i = 0; i < (n * n) / scale ** 2; i++) {
        c.fillStyle = random() < 0.52 ? '#00000a15' : '#ffdfaa08'
        c.fillRect(
          Math.floor(random() * n),
          Math.floor(random() * n),
          Math.ceil(scale * 1.35),
          Math.ceil(scale * 0.64)
        )
      }
    }
    for (let i = 0; i < 14; i++) {
      let x = Math.floor(random() * n),
        y = Math.floor(random() * n)
      for (let j = 0; j < 24; j++) {
        c.fillStyle = '#0b090c50'
        c.fillRect(x, y, 2, 1)
        c.fillStyle = '#e2cab30e'
        c.fillRect(x, y + 1, 2, 1)
        x += Math.floor(random() * 3)
        y += Math.round(random() * 1.7) - 1
      }
    }
  })
  tile('paper', 320, (c, n) => {
    // Warm vellum, dark at the edges with nicks and folds.
    const grain = c.createImageData(n, n)
    const knots = Array.from({ length: 50 }, () => [random() * n, random() * n, random() * 17 + 1])
    for (let y = 0; y < n; y++) {
      const torn = 2 + Math.floor(random() * 3 + 1.7 * Math.sin(y * 0.19) + 1.4 * Math.sin(y * 0.27))
      for (let x = 0; x < n; x++) {
        const d = Math.min(x, n - x) - torn
        if (d < 0) continue
        const i = 4 * (x + y * n)
        const edge = Math.min(d, y, n - y)
        const light =
          9 * random() +
          3 * Math.sin(0.13 * x + 0.08 * y) +
          3 * Math.sin(0.02 * x - 0.045 * y) -
          98 * Math.exp(-edge / 6) -
          24 * Math.exp(-edge / 26)
        grain.data.set([229 + light, 193 + light * 1.21, 133 + light * 1.11, 255], i)
      }
    }
    c.putImageData(grain, 0, 0)
    c.globalCompositeOperation = 'source-atop'
    for (const [x, y, r] of knots) {
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, '#96502020')
      g.addColorStop(0.88, '#72351109')
      g.addColorStop(1, '#98511c00')
      c.fillStyle = g
      c.fillRect(x - r, y - r, r * 2, r * 2)
    }
    for (let i = 0; i < 4100; i++) {
      c.fillStyle = random() < 0.44 ? '#69371419' : '#fff3b21c'
      c.fillRect(Math.floor(random() * n), Math.floor(random() * n), Math.floor(1 + random() * 3), 1)
    }
    for (const side of [0, 1]) {
      for (let j = 0; j < 7; j++) {
        const y = 10 + Math.floor(random() * (n - 20))
        for (let x = 0; x < 10 + random() * 13; x++) {
          const off = y + Math.round(Math.sin(x * 0.4) * 2 + x * 0.27)
          c.clearRect(x, off, 1, Math.max(1, 6 - Math.floor(x * 0.56)))
          c.fillStyle = '#71311798'
          c.fillRect(x, off - 1, 1, 1)
        }
      }
      c.translate(n, 0)
      c.scale(-1, 1)
    }
  })
  tile('iron', 72, (c, n) => {
    const rect = (x, y, w, h, color) => {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    function diamond(x, y, r, light, shade) {
      for (let i = -r; i <= r; i++) {
        const d = r - Math.abs(i)
        rect(x - d, y + i, d * 2 + 1, 1, i < 0 ? light : shade)
      }
    }
    for (let side = 0; side < 4; side++) {
      const strips = [
        '#0e0909',
        '#805531',
        '#d19a54',
        '#493126',
        '#151216',
        '#565052',
        '#393338',
        '#302b2d',
        '#191419',
        '#95643a',
        '#cc975a',
        '#362119',
        '#0c0909',
      ]
      strips.forEach((col, i) => rect(0, i, n, 1, col))
      for (let j = 0; j < 86; j++)
        rect(
          Math.floor(random() * n),
          2 + Math.floor(random() * 9),
          1 + Math.floor(random() * 3),
          1,
          random() < 0.5 ? '#00000044' : '#ffffcc21'
        )
      for (let i = 0; i < 4; i++) {
        const x = 24 + i * 8
        diamond(x, 6, 2, '#0c0b0c', '#918271')
        diamond(x, 6, 1, '#695446', '#211b1e')
      }
      c.translate(n, 0)
      c.rotate(Math.PI / 2)
    }
    for (let side = 0; side < 4; side++) {
      for (let y = 0; y < 20; y++) {
        const width = y < 5 ? 20 - y : y < 14 ? 16 : 20 - y
        rect(0, y, width, 1, '#0b0707')
        if (y < 19) rect(1, y, width - 2, 1, y < 3 || y === 13 ? '#fad68a' : y > 10 ? '#674027' : '#a5733f')
      }
      diamond(8, 8, 8, '#ebbd71', '#4c301d')
      diamond(8, 8, 6, '#2d1a16', '#d79441')
      diamond(8, 8, 5, '#110e0e', '#251410')
      diamond(8, 8, 3, '#ef652c', '#99270e')
      rect(7, 6, 2, 2, '#ffeaaa')
      rect(10, 9, 1, 2, '#5d100d')
      c.translate(n, 0)
      c.rotate(Math.PI / 2)
    }
  })
}
