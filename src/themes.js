import { rng } from './game.js'

// World surfaces and light are paired. Gear, creatures and the HUD keep their own palette.
export const themes = [
  {
    haze: [0.105, 0.245, 0.3],
    ambient: [0.19, 0.235, 0.33],
    lamp: [2.4, 1.05, 0.27],
    fire: 0xff8423,
    mote: 0xffdfa0,
    wall: 0xfffafe,
    floor: 0xeee6e1,
    rows: 9,
    speed: 0.04,
  },
  {
    haze: [0.28, 0.3, 0.224],
    ambient: [0.29, 0.283, 0.233],
    lamp: [1.64, 2.22, 1.34],
    fire: 0xbdff95,
    mote: 0xf9ffd6,
    wall: 0xe6d5b8,
    floor: 0x988a74,
    rows: 6,
    speed: -0.23,
  },
  {
    haze: [0.39, 0.126, 0.059],
    ambient: [0.29, 0.19, 0.175],
    lamp: [2.9, 0.78, 0.15],
    fire: 0xff6f18,
    mote: 0xffac43,
    wall: 0x898993,
    floor: 0x73747c,
    rows: 5,
    speed: 1.01,
  },
  {
    haze: [0.16, 0.38, 0.56],
    ambient: [0.29, 0.43, 0.55],
    lamp: [0.59, 1.68, 2.76],
    fire: 0x67dfff,
    mote: 0xf1ffff,
    wall: 0xb1d9fa,
    floor: 0x78acdb,
    rows: 7,
    speed: -0.66,
  },
  {
    haze: [0.049, 0.278, 0.234],
    ambient: [0.134, 0.278, 0.26],
    lamp: [0.45, 2.28, 1.64],
    fire: 0x52ffb9,
    mote: 0xb3ff79,
    wall: 0x81a899,
    floor: 0x296969,
    rows: 11,
    speed: 0.17,
  },
  {
    haze: [0.421, 0.083, 0.037],
    ambient: [0.32, 0.141, 0.136],
    lamp: [3.14, 0.56, 0.16],
    fire: 0xff4712,
    mote: 0xff7928,
    wall: 0x635254,
    floor: 0x66595d,
    rows: 6,
    speed: 1.47,
  },
  {
    haze: [0.281, 0.179, 0.389],
    ambient: [0.309, 0.238, 0.41],
    lamp: [2.09, 1.28, 2.35],
    fire: 0xeb9eff,
    mote: 0xffcef3,
    wall: 0xffecde,
    floor: 0xeedcea,
    rows: 4,
    speed: -0.12,
  },
  {
    haze: [0.265, 0.037, 0.089],
    ambient: [0.211, 0.134, 0.247],
    lamp: [2.91, 0.419, 0.38],
    fire: 0xff2946,
    mote: 0xffba60,
    wall: 0x675973,
    floor: 0x554560,
    rows: 7,
    speed: 0.41,
  },
  {
    haze: [0.118, 0.305, 0.088],
    ambient: [0.237, 0.316, 0.185],
    lamp: [1.18, 2.34, 0.34],
    fire: 0xadff30,
    mote: 0xcaff58,
    wall: 0x697745,
    floor: 0x948055,
    rows: 5,
    speed: 0.23,
  },
  {
    haze: [0.4, 0.247, 0.105],
    ambient: [0.31, 0.228, 0.171],
    lamp: [2.76, 1.51, 0.435],
    fire: 0xffba3a,
    mote: 0xffc576,
    wall: 0x947052,
    floor: 0x7e6556,
    rows: 4,
    speed: -0.32,
  },
  {
    haze: [0.455, 0.151, 0.031],
    ambient: [0.361, 0.211, 0.107],
    lamp: [2.89, 1.11, 0.172],
    fire: 0xff9016,
    mote: 0xffcb31,
    wall: 0xe38229,
    floor: 0xa54314,
    rows: 6,
    speed: 0.13,
  },
  {
    haze: [0.063, 0.131, 0.432],
    ambient: [0.166, 0.191, 0.39],
    lamp: [0.669, 1.127, 3.124],
    fire: 0x668dff,
    mote: 0x9be3ff,
    wall: 0x48449c,
    floor: 0x324178,
    rows: 5,
    speed: 0.689,
  },
]
const size = 128
const { sin, cos, abs, min, max, floor } = Math
// Start from the original noisy masonry and paint two new 128px textures per depth.
export function paintDepth(original, depth) {
  const spec = themes[depth - 1],
    r = rng(depth * 718)
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = original.width
  const c = sheet.getContext('2d', { willReadFrequently: true })
  c.drawImage(original, 0, 0)
  for (let k = 0; k < 2; k++) {
    const img = c.getImageData(k * size, 0, size, size),
      data = img.data
    const color = k ? spec.floor : spec.wall
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4,
          ed = min(x, y, 127 - x, 127 - y)
        const grain = data[i] / 190
        const wave = sin(x * 0.088 + y * 0.059 + 2.2 * sin(y * 0.15 + x * 0.031) + grain * 0.49)
        const vein = abs(wave)
        let value = grain
        if (depth === 2) {
          // Strata with crystallized salt on the rims.
          value *= 0.89 + 0.13 * sin(y * 0.29 + wave * 2 + grain) + 0.09 * sin(y * 0.94 + wave * 3)
          if ((ed < 3 + grain * 6 && r() > 0.37) || r() < 0.032) value += 0.6
        } else if (depth === 3) {
          const dx = min(x, 127 - x),
            dy = min(y, 127 - y),
            bolt = Math.hypot(dx - 11, dy - 11)
          value = 0.94 + 0.53 * (grain - 1) + 0.041 * sin(y * 0.67)
          if (k && abs(((x + y) % 24) - 12) < 2 && abs(((x - y + 144) % 24) - 12) > 3) value += 0.25
          if (ed <= 4) value *= ed < 2 ? 0.27 : 1.4
          if (bolt < 5) value = bolt < 3 ? (y % 116 < 11 ? 1.8 : 1.15) : 0.33
          if (wave < -0.5 && r() < 0.43) value -= 0.23
        } else if (depth === 4) {
          value = 0.97 + (grain - 1) * 0.47 + floor(wave * 3) * 0.046
          if (vein < 0.038 || abs(sin(x * 0.108 - y * 0.062 + 0.47 * wave)) < 0.02) value += 0.51
          if (ed < 7 * grain) value += 0.28
        } else if (depth === 5) {
          const moss = sin(x * 0.25 + wave) + sin(x * 0.37) + grain * 3 - y * 0.032
          value *= 0.9 + 0.19 * wave
          if (moss > 2.3 || r() < 0.035) {
            data[i] = 58 * grain
            data[i + 1] = 105 * grain
            data[i + 2] = 50 * grain
            continue
          }
        } else if (depth === 6) {
          const fissure = abs(sin(x * 0.048 - y * 0.042 + 1.6 * sin(y * 0.073) + grain * 0.5))
          value *= 0.95 + floor(wave * 2) * 0.125
          if (fissure < 0.061 || (k && vein < 0.04) || (ed < 1.8 && k)) {
            data[i] = 255
            data[i + 1] = 65 + floor(104 * r())
            data[i + 2] = 9
            continue
          }
        } else if (depth === 7) {
          value = 0.98 + (grain - 1) * 0.36 - 0.155 * (vein < 0.093) - 0.14 * (vein < 0.036)
          if (ed === 1 || ed === 6) {
            data[i] = 238
            data[i + 1] = 178
            data[i + 2] = 86
            continue
          }
        } else if (depth === 8) {
          value = 0.96 + (grain - 1) * 0.61 + 0.074 * floor(3 * wave)
          if (ed === 3 || ed === 5 || abs(x - 64) + abs(y - 64) === 32) {
            data[i] = 206
            data[i + 1] = 104
            data[i + 2] = 55
            continue
          }
        } else if (depth === 9) {
          const gills = abs(sin(0.17 * x + wave * 2 + sin(y * 0.094)))
          value *= 0.72 + 0.38 * gills
          if (gills < 0.08 && r() < 0.24) value += 0.98
        } else if (depth === 10) {
          const dial = Math.hypot(x - 64, y - 64)
          value = 0.82 + grain * 0.13 + 0.092 * sin(dial * 2)
          if (ed === 6 || ed === 8 || abs(dial - 45) < 1 || abs(dial - 21) < 2) value = 1.74
          if (dial > 30 && dial < 42 && abs(sin(Math.atan2(y - 64, x - 64) * 12)) < 0.23) value = 0.34
        } else if (depth === 11) {
          const row = floor(y / 32)
          const dx = abs(((x + (row % 2) * 16) % 32) - 16),
            dy = abs((y % 32) - 16)
          const rim = max(dx, dy + 0.51 * dx)
          value *= rim > 14 ? 1.28 : 0.57 + 0.021 * rim
          if (rim > 16) value *= 0.68
        } else if (depth === 12) {
          value *= 0.77 + wave * 0.241 + 0.13 * sin(y * 0.63 + wave)
          if (r() < 0.0035 || vein < 0.012) value += 1.37
        }
        for (let j = 0; j < 3; j++) data[i + j] = ((color >> (16 - j * 8)) & 255) * value
      }
    c.putImageData(img, k * size, 0)
  }
  return sheet
}
