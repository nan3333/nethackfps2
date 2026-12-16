// Nine rows per capital. Each bit is a chiseled pixel, with separate widths
// for narrow letters so the smaller captions stay legible.
const glyphs = {
  A: '081c1c36363e636377',
  B: '7e333336333333337e',
  C: '1e336360606063331e',
  D: '7c363333333333367c',
  E: '7f3331303c3031337f',
  F: '7f3331303c30303078',
  G: '1e336360676363331f',
  H: '773636363e36363677',
  I: '0f060606060606060f',
  J: '1f060606060626261c',
  K: '7733363c383c363377',
  L: '78303030303031337f',
  M: '6377777f6b63636363',
  N: '6373737b6b6f676763',
  O: '1c366363636363361c',
  P: '7e3333333e30303078',
  Q: '1c36636363636b361d',
  R: '7e3333333e36333373',
  S: '1f3360603e0303667c',
  T: '7f6b4908080808081c',
  U: '77636363636363361c',
  V: '7763636336361c1c08',
  W: '636363636b7f777763',
  X: '7763361c081c366377',
  Y: '776363361c0808081c',
  Z: '7f6306060c1830337f',
}
const faces = new Map()
function lettersFor(text) {
  return Array.from(text.toUpperCase(), (c) => {
    const rows = glyphs[c]?.match(/../g).map((v) => parseInt(v, 16)) || []
    return { rows, w: rows.length ? Math.ceil(Math.log2(1 + Math.max(...rows))) : 3 }
  })
}
// Use the same cut for lit gold on dark surfaces and pressed ink on parchment.
function face(text, gap, ink) {
  const key = text + ':' + gap + ':' + ink
  if (!faces.has(key)) {
    const letters = lettersFor(text)
    const sheet = document.createElement('canvas')
    const scale = ink ? 4 : 1
    sheet.width = letters.reduce((sum, { w }) => sum + w + gap, 2 - gap) * scale
    sheet.height = 11 * scale
    const g = sheet.getContext('2d')
    g.scale(scale, scale)
    const colors = ink
      ? ['#713319', '#582111', '#52200e', '#4d1b0c', '#42170b', '#4c190b', '#59200c', '#69260f', '#782d10']
      : ['#fff6ce', '#ffeab6', '#ffe2a2', '#f6ce87', '#ebae60', '#efbb73', '#f6ca85', '#e3ab5b', '#b87a40']
    let x = 0
    for (const { rows, w } of letters) {
      for (let y = 0; y < 9; y++)
        for (let i = 0; i < w; i++) {
          if (!(rows[y] & (1 << (w - 1 - i)))) continue
          g.fillStyle = ink ? '#ffedbe' : '#451d0c'
          g.fillRect(x + i, y + (ink ? 0.5 : 1), ink ? 1 : 2, 1)
          g.fillStyle = colors[y]
          g.fillRect(x + i, y, 1, 1)
        }
      x += w + gap
    }
    faces.set(key, sheet.toDataURL())
  }
  return faces.get(key)
}

export function gild(text, gap = 1) {
  return '<img class="gild" alt="' + text + '" src="' + face(text, gap, false) + '">'
}

// Only fixed captions use the bitmap alphabet. Keep their text available to screen readers.
export function ink(text, gap = 1) {
  return (
    '<span class="choice-label">' +
    text +
    '</span><img class="ink" alt="" src="' +
    face(text, gap, true) +
    '">'
  )
}

// Cut the HUD alphabet into a thicker casting for the title. The bevel follows
// the outline of each glyph, including the counter inside the A and P.
export function titleMark() {
  const name = 'NetHack FPS II'
  if (!faces.has(name)) {
    const plate = document.createElement('canvas')
    const height = 45
    plate.height = height + 6
    const blocks = []
    let x = 2
    for (const [word, size, ember] of [
      ['NetHack', 5, false],
      ['FPS', 4, false],
      ['II', 5, true],
    ]) {
      for (const { rows, w } of lettersFor(word)) {
        blocks.push({ rows, w, x, size, ember })
        x += (w + 1) * size
      }
      x += 11
    }
    plate.width = x - 12
    const g = plate.getContext('2d')
    const mask = new Uint8Array(plate.width * plate.height)
    for (const { rows, w, x, size, ember } of blocks) {
      for (let j = 0; j < 9; j++)
        for (let i = 0; i < w; i++) {
          if (!(rows[j] & (1 << (w - 1 - i)))) continue
          for (let k = 0; k < size; k++) {
            const offset = (height - 9 * size + j * size + k) * plate.width + x + i * size
            mask.fill(ember ? 2 : 1, offset, offset + size)
          }
        }
    }
    const gold = [
      '#fffad4',
      '#ffe4a1',
      '#f6c47a',
      '#e5a453',
      '#c58038',
      '#efa855',
      '#ffcd72',
      '#e49d50',
      '#c7853d',
    ]
    const copper = [
      '#ffe18f',
      '#ffb959',
      '#ff9335',
      '#f27222',
      '#cc4313',
      '#ff6820',
      '#ff8433',
      '#ee571e',
      '#be3c13',
    ]
    for (let p = 0; p < mask.length; p++) {
      const hot = mask[p] === 2
      if (!mask[p]) continue
      const width = plate.width,
        u = p % width,
        v = Math.floor(p / width)
      const top = !mask[p - width],
        left = !mask[p - 1],
        right = !mask[p + 1],
        bottom = !mask[p + width]
      g.fillStyle = '#210d09'
      g.fillRect(u, v, 3, 7)
      g.fillStyle = hot ? '#6c1406' : '#6e3916'
      g.fillRect(u + 1, v + 1, 1, 4)
      g.fillStyle = top
        ? '#fffbd8'
        : left
          ? hot
            ? '#ffce70'
            : '#ffedac'
          : bottom
            ? hot
              ? '#8f240a'
              : '#914515'
            : right
              ? hot
                ? '#a92c09'
                : '#a45a25'
              : (hot ? copper : gold)[Math.floor(v / 5)]
      g.fillRect(u, v, 1, 1)
      if (!top && !left && !right && !bottom && (u * 53 + v * 107 + u * v) % 43 === 0) {
        g.fillStyle = '#69271238'
        g.fillRect(u, v, 1, 1)
      }
    }
    faces.set(name, plate.toDataURL())
  }
  return '<img alt="' + name + '" src="' + faces.get(name) + '">'
}
