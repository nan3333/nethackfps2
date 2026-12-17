import { rng } from './game.js'

// Paint at the same low resolution as the dungeon. The outer 20 pixels of
// the trim stay intact as the middle repeats around different sized panels.
export function ironwork() {
  const random = rng(0x52a74)
  function tile(name, size, paint, height = size) {
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = height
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
  // Nine-slice bronze mount. The metal ends and garnets stay the same
  // size when a caption stretches the central strip of dyed leather.
  for (const steel of [false, true])
    tile(steel ? 'steel' : 'mount', 48, (c, n) => {
      const rect = (x, y, w, h, color) => {
        c.fillStyle = color
        c.fillRect(x, y, w, h)
      }
      for (let y = 0; y < n; y++) {
        const edge = Math.min(y, n - 1 - y)
        const cut = Math.max(0, 8 - edge)
        const top = y < n / 2
        rect(
          cut,
          y,
          n - cut * 2,
          1,
          (steel
            ? ['#100e11', top ? '#ddc38c' : '#735439', '#896243', '#392e2a', '#110e11', '#917552']
            : ['#190e0d', top ? '#ffe69c' : '#85502a', '#af6935', '#4b2518', '#1f0d0b', '#d3924a'])[edge] ||
            (steel ? '#231f22' : '#52201b')
        )
        if (edge < 6) continue
        for (let x = 6; x < n - 6; x++) {
          const fleck = random()
          rect(
            x,
            y,
            1,
            1,
            steel
              ? edge < 9
                ? '#171419'
                : fleck < 0.18
                  ? '#242126'
                  : fleck > 0.79
                    ? '#3e3735'
                    : '#302c2d'
              : edge < 9
                ? '#351517'
                : fleck < 0.18
                  ? '#421820'
                  : fleck > 0.79
                    ? '#792d1e'
                    : '#642119'
          )
        }
        if (!steel && edge === 8) for (let x = 1; x < n; x += 4) rect(x, y, 2, 1, '#d7974f')
      }
      for (let side = 0; side < 2; side++) {
        for (let y = 1; y < 47; y++) {
          const x = Math.max(0, 8 - Math.min(y, 47 - y))
          for (const [i, color] of [
            '#1d0e0a',
            '#fdce80',
            '#ab6732',
            '#633319',
            '#1a0f0a',
            '#bb803c',
          ].entries())
            rect(x + i, y, 1, 1, color)
        }
        if (steel) {
          for (const y of [10, 37]) {
            rect(6, y - 2, 5, 5, '#100f13')
            rect(7, y - 1, 3, 3, '#956839')
            rect(7, y - 1, 2, 1, '#eac58a')
          }
          c.translate(n, 0)
          c.scale(-1, 1)
          continue
        }
        for (const [r, hi, lo] of [
          [9, '#180e0a', '#180e0a'],
          [8, '#fff0ae', '#81421c'],
          [6, '#c38446', '#573119'],
          [5, '#310f0b', '#190c0a'],
          [3, '#ffb146', '#db300e'],
        ]) {
          for (let j = -r; j <= r; j++) {
            const d = r - Math.abs(j)
            rect(9 - d, 24 + j, 2 * d + 1, 1, j < 0 ? hi : lo)
          }
        }
        rect(8, 22, 2, 2, '#fffac3')
        c.translate(n, 0)
        c.scale(-1, 1)
      }
    })
  // Low health gathers at the top and bottom. Poison creeps in from the
  // sides so the two warnings stay distinct even when both are active.
  for (const poison of [false, true]) {
    tile(poison ? 'miasma' : 'wounds', 256, (c, n) => {
      const pixels = c.createImageData(n, n)
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const u = Math.abs((2 * x + 1) / n - 1)
          const v = Math.abs((2 * y + 1) / n - 1)
          const edge = poison ? u : v
          const along = poison ? y : x
          const ripple = Math.sin(along * 0.17 + edge * 7) + 0.45 * Math.sin(along * 0.53)
          const depth = edge + (poison ? v : u) ** 3 * 0.12 + ripple * 0.027
          const glow = Math.max(0, (depth - 0.62) / 0.38) ** 2
          const grain = random()
          const alpha = Math.min(1, glow * (0.65 + 0.35 * grain))
          const color = poison ? [78 + grain * 47, 171 + grain * 46, 30] : [171 + grain * 58, 16, 23]
          pixels.data.set([...color, Math.round(alpha * 24) * 10], (y * n + x) * 4)
        }
      }
      c.putImageData(pixels, 0, 0)
    })
  }
  // Short repeating strips keep the highlights at the same pixel scale as a
  // meter drains. All three use the same bevel but different mineral colors.
  for (const [name, colors] of [
    ['ruby', ['#470d19', '#781222', '#a51326', '#cc2231', '#e94038', '#ff7351', '#ffc38a']],
    ['sapphire', ['#101839', '#152a64', '#2043a0', '#2a60c9', '#377fe3', '#67b6ff', '#c3edff']],
    ['amber', ['#401c10', '#763911', '#9d5314', '#c07718', '#df9a2b', '#ffc85a', '#ffed96']],
  ]) {
    tile(
      name,
      64,
      (c, w) => {
        const bands = [1, 5, 4, 4, 3, 3, 3, 2, 2, 1, 3, 0]
        for (let y = 0; y < bands.length; y++) {
          for (let x = 0; x < w; x++) {
            const facet = (x + Math.floor(y * 0.65)) % 16
            const gleam = facet < 3 && y < 5 ? 1 : 0
            const grain = random()
            const tone = bands[y] + gleam + (grain < 0.12 ? -1 : grain > 0.92 ? 1 : 0)
            c.fillStyle = colors[Math.max(0, Math.min(6, tone))]
            c.fillRect(x, y, 1, 1)
          }
        }
      },
      12
    )
  }
}
