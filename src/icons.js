import { hasPortrait, portrait } from './portraits.js'
const cache = {}
export function icon(k) {
  if (cache[k]) return cache[k]
  if (hasPortrait(k)) return (cache[k] = portrait(k))
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 32
  const g = canvas.getContext('2d')
  const pixel = (x, y, w, h, c) => {
    g.fillStyle = c
    g.fillRect(Math.round(x), Math.round(y), w, h)
  }
  const line = (x, y, X, Y, c, r = 1) => {
    const n = Math.max(Math.abs(x - X), Math.abs(y - Y), 1)
    for (let i = 0; i <= n; i++) pixel(x + ((X - x) * i) / n, y + ((Y - y) * i) / n, r, r, c)
  }
  const dot = (x, y, r, c) => {
    for (let j = -r; j <= r; j++) {
      const dx = Math.floor(Math.sqrt(r * r - j * j))
      pixel(x - dx, y + j, dx * 2 + 1, 1, c)
    }
  }
  const hi = '#fff3b0',
    gold = '#e5ae4f',
    bronze = '#875127',
    dark = '#191521',
    white = '#effaff',
    silver = '#9aa9bd',
    steel = '#4a5367',
    red = '#cc3022'
  if (k === 'chime') {
    dot(16, 6, 4, dark)
    dot(16, 6, 3, gold)
    dot(16, 6, 1, dark)
    dot(16, 26, 4, dark)
    dot(16, 26, 3, bronze)
    dot(15, 27, 1, hi)
    for (let i = 0; i < 17; i++) {
      const w = [3, 5, 7, 8, 8, 9, 9, 9, 9, 9, 9, 9, 10, 11, 12, 13, 13][i]
      pixel(15 - w, 7 + i, 2 * w + 3, 1, dark)
      if (i === 0) continue
      pixel(16 - w, 7 + i, 2 * w + 1, 1, bronze)
      pixel(16 - w, 7 + i, Math.round(w * 1.51), 1, gold)
      pixel(18 - w, 7 + i, 2, 1, hi)
    }
    pixel(2, 23, 29, 4, dark)
    pixel(3, 23, 27, 2, gold)
    pixel(5, 23, 15, 1, hi)
    pixel(8, 17, 17, 2, bronze)
    dot(16, 17, 3, dark)
    dot(16, 17, 2, red)
    pixel(15, 16, 2, 1, hi)
  } else if (k === 'hound') {
    for (let i = 0; i < 10; i++) {
      pixel(4, 3 + i, 2 + i, 1, steel)
      pixel(26 - i, 3 + i, 2 + i, 1, steel)
      if (i > 2) {
        pixel(6, 3 + i, i - 2, 1, bronze)
        pixel(28 - i, 3 + i, i - 2, 1, bronze)
      }
    }
    dot(16, 16, 11, steel)
    for (const s of [-1, 1]) {
      dot(16 + s * 5, 15, 4, dark)
      dot(16 + s * 5, 15, 2, gold)
      line(16 + s * 3, 12, 16 + s * 9, 9, silver, 2)
      dot(16 + s * 3, 21, 4, hi)
    }
    pixel(15, 9, 3, 10, hi)
    pixel(13, 18, 7, 4, dark)
    pixel(12, 24, 9, 2, dark)
    pixel(14, 26, 5, 2, silver)
    line(20, 8, 24, 14, bronze, 1)
  } else if (k === 'hood') {
    const pine = '#174d3f',
      moss = '#368356',
      leaf = '#89be59'
    for (let y = 2; y < 30; y++) {
      const w = Math.min(13, Math.floor(Math.sqrt((y - 2) * 9)) + 2)
      pixel(16 - w, y, 2 * w, 1, dark)
      pixel(17 - w, y, 2 * w - 2, 1, y < 8 ? moss : pine)
      const open = Math.min(9, Math.floor((y - 7) * 1.6))
      if (open > 0) {
        pixel(14 - open, y, open * 2 + 4, 1, leaf)
        pixel(15 - open, y, open * 2 + 2, 1, moss)
        pixel(16 - open, y, open * 2, 1, dark)
      }
    }
    for (const s of [-1, 1]) {
      line(15 + 7 * s, 14, 15 + 2 * s, 16, '#c3fc50', 2)
      line(15 + 7 * s, 20, 15, 18, bronze, 3)
      line(15 + 10 * s, 21, 15, 25, pine, 4)
      line(15 + 12 * s, 23, 15, 26, moss, 2)
      line(15 + 11 * s, 26, 15, 29, pine, 3)
    }
    line(24, 11, 28, 2, hi, 2)
    line(25, 11, 30, 6, gold, 2)
    dot(25, 11, 2, bronze)
    dot(25, 10, 1, hi)
  } else if (k === 'helm' || k === 'cowl' || k === 'horns') {
    const colors = {
      '#': '#160f17',
      S: '#596276',
      s: '#323340',
      l: '#a8b2bc',
      w: white,
      Y: gold,
      y: bronze,
      h: hi,
      R: red,
      r: '#741d17',
      o: '#ff8121',
      V: '#9383ec',
      v: '#50409f',
      p: '#2b205c',
      B: '#39cfff',
      b: '#156487',
      a: '#b74817',
      A: '#f58834',
      t: '#592719',
    }
    // Mirror each half, shading the right side of the face.
    const cowl = [
      '               #',
      '              #V',
      '             #VV',
      '            #VVv',
      '           #VVvp',
      '          #VVvpY',
      '         #VVvpYh',
      '        #VVvpYhB',
      '       #VVvpYhBw',
      '      #VVvpYhYBb',
      '     #VVvpYh##YB',
      '     #VvpYh####Y',
      '    #VVvYh######',
      '    #VvpY#######',
      '    #VvpY#b#####',
      '    #VvpY#BBwb##',
      '   #VVvpY##bBwB#',
      '   #VvvpY####bb#',
      '   #VvppY#######',
      '  #VvvppY#Vv####',
      '  #VvpppY#vVVVvv',
      '  #VvpppY#pvVVVV',
      ' #Vvp#ppY#ppvvVV',
      ' #vp#VvpY#vpppvv',
      '#vp#VVvpY##vvppp',
      '#p#VVvvpY#Y#vvvp',
      '##VVvvpppYhY#pvv',
      '#VVvvpppp#YhY##p',
      '#vvp#YYypp#YYyh#',
      '#vp#YhhYypp##YYh',
      '#p#YhBBhYyppp###',
      '################',
    ]
    const horns = [
      '  #             ',
      ' #h#            ',
      ' #h#            ',
      '#hwY#        ###',
      '#hwY#      ##llS',
      '#hwYy#    #llSSs',
      '#YwhYy#  #lSSss#',
      ' #YwhYy##lSSss#Y',
      ' #yYhYy#SlSSss#h',
      '  #yYY#Yy#YYhhhY',
      '   #yy#hYyhyYyhY',
      '    ##yYYyYYhyYY',
      '     #s#y####YYh',
      '     #S#t#######',
      '     #l#t#Aho##Y',
      '     #S#t##AAo#h',
      '     #s#at####tY',
      '     ##aAttaaa#Y',
      '    #taAatAAtatY',
      '    #aAaaAtAaaAA',
      '   #taAtAAaAt###',
      '   #at#aAtataAaa',
      '  #st#taAtAatAAa',
      ' #lS#taatAAtAata',
      ' #S##ta#tAatAata',
      '#lS#Y#t#tatAa#tA',
      '#S#YhY##ta#Aa#ta',
      '#s#hYy#s#t#at#ta',
      '#s#yY#sSs##t##ta',
      '##yy#sSSss###s#t',
      '#yy#sSSss##Yy###',
      '################',
    ]
    const helm = [
      '             ###',
      '           ##YYY',
      ' #       ##llw#Y',
      ' #h     #Slwwl#h',
      ' #hY   #Slllwl#h',
      ' #hYy #sSllwwl#h',
      ' #hYYy#sSlllwl#Y',
      '  #hYYy#sSllwl#Y',
      '  #hYYYy#SSlll#Y',
      '   #hYyy#YYhhhYY',
      '   #yYyy#yyyyyyy',
      '    #yy#sssssss#',
      '    ##y#llllllSS',
      '    #s#y#SSSlllw',
      '    #l#Yy####SSl',
      '    #S#Yy#oo####',
      '    #s#yy##oho##',
      '    #s#ySs#####Y',
      '    #s#SSlll#YYh',
      '    #s#SlSlS#yyh',
      '    #s#SsSlSl##Y',
      '   ##s#s#SlSl#lY',
      '  #Yy#sS#SlSl#lY',
      ' #hy#r#s#SlSl#SY',
      ' #y#Rr##sSlSl#SY',
      ' #rRrrr##sSSl#SY',
      ' #RrRrrr##sSSs#Y',
      ' #Rrr##rr##SSs#Y',
      ' #rr#YYyrr##ss#y',
      ' #r#YYyyyr#####y',
      ' #R#yy##yrRRr###',
      ' ################',
    ]
    const half = { cowl, horns, helm }[k]
    const shade = { w: 'l', l: 'S', S: 's', h: 'Y', Y: 'y', V: 'v', v: 'p', A: 'a', a: 't' }
    half.forEach((row, y) =>
      [...row].forEach((v, x) => {
        if (v === ' ') return
        pixel(x, y, 1, 1, colors[v])
        pixel(31 - x, y, 1, 1, colors[shade[v] || v])
      })
    )
  } else if (['heal', 'ether', 'vial'].includes(k)) {
    const cols =
      k === 'heal'
        ? ['#70101a', '#c91622', '#fa4330', '#ff9673']
        : k === 'ether'
          ? ['#18236e', '#2553d0', '#399ffb', '#8ff8ff']
          : ['#2f6124', '#65a934', '#8aff49', '#ffffac']
    dot(16, 20, 10, dark)
    dot(16, 20, 9, silver)
    dot(16, 20, 8, steel)
    pixel(12, 7, 9, 7, silver)
    pixel(14, 7, 5, 6, steel)
    dot(16, 21, 8, cols[0])
    dot(15, 20, 7, cols[1])
    dot(15, 19, 6, cols[2])
    pixel(10, 16, 13, 2, cols[3])
    pixel(10, 18, 3, 4, white)
    pixel(13, 24, 3, 1, cols[3])
    pixel(13, 2, 7, 6, bronze)
    pixel(13, 2, 6, 2, gold)
    pixel(11, 6, 11, 3, bronze)
    pixel(11, 6, 10, 2, hi)
  } else if (k === 'wand') {
    line(4, 25, 23, 6, dark, 4)
    line(4, 26, 23, 7, bronze, 2)
    dot(23, 7, 6, gold)
    dot(23, 7, 4, red)
    dot(5, 27, 2, gold)
  } else if (k === 'food' || k === 'meat') {
    for (let i = 0; i < 12; i++) dot(10 + i, 21 - i, 7, bronze)
    for (let i = 0; i < 12; i++) dot(9 + i, 20 - i, 6, k === 'food' ? gold : red)
    for (let i = 0; i < 3; i++) line(7 + i * 4, 16 - i * 4, 11 + i * 4, 20 - i * 4, hi, 2)
  } else if (k === 'map' || k === 'ward') {
    for (let j = 0; j < 14; j++)
      line(5 + j, (17 + j * 0.55) | 0, 12 + j, (4 + j * 0.55) | 0, j < 2 ? bronze : hi, 2)
    for (let j = 0; j < 3; j++) line(10 - j, 10 + j * 2, 18 - j, 14 + j * 2, bronze)
    line(9, 3, 26, 11, gold, 3)
    line(3, 16, 20, 24, gold, 4)
    dot(18, 19, 4, red)
  } else if (k === 'haste') {
    for (const x of [3, 14]) {
      line(x, 5, x + 9, 15, '#71d4fc', 5)
      line(x + 9, 15, x, 24, '#71d4fc', 5)
      line(x, 5, x + 9, 15, white, 2)
    }
  } else if (k === 'guard') {
    line(5, 8, 15, 24, gold, 5)
    line(15, 24, 24, 8, gold, 5)
    line(5, 8, 24, 8, hi, 4)
    pixel(13, 11, 7, 7, white)
  } else if (k === 'poison') {
    dot(15, 14, 11, '#bbee54')
    pixel(9, 19, 14, 9, '#bbee54')
    for (const x of [8, 18]) pixel(x, 12, 6, 6, dark)
    for (const x of [12, 17]) pixel(x, 23, 3, 6, dark)
  } else if (k === 'aegis') {
    for (let i = 0; i < 24; i++) {
      const w = Math.round(i < 4 ? 7 + i : 11 - 0.03 * (i - 4) ** 2)
      pixel(16 - w, 4 + i, 2 * w + 1, 1, '#11bbac')
      pixel(16 - w, 4 + i, w, 1, '#097671')
      pixel(16 - w, 4 + i, 2, 1, '#95ffdd')
      pixel(15 + w, 4 + i, 2, 1, '#95ffdd')
    }
    line(16, 5, 16, 24, white, 2)
    line(9, 13, 23, 13, white, 2)
  } else if (k === 'siphon') {
    dot(16, 19, 10, '#8e103e')
    for (let i = 0; i < 16; i++) line(16, 3, 8 + i, 18, i < 8 ? '#d61144' : '#ff4175')
    dot(16, 19, 8, '#ff4175')
    line(12, 16, 11, 20, '#ffdbb8', 2)
    pixel(13, 22, 3, 2, white)
  } else if (k === 'lance') {
    line(4, 25, 26, 3, bronze, 4)
    line(5, 25, 26, 4, hi, 2)
    line(14, 8, 28, 3, gold, 2)
    line(28, 3, 23, 17, gold, 2)
    line(7, 16, 16, 25, white, 2)
    dot(23, 9, 3, white)
  } else if (k === 'fireball') {
    for (const [x, y] of [
      [12, 4],
      [24, 2],
      [28, 12],
      [25, 9],
    ])
      line(x, y, 12, 19, '#ba2511', 3)
    line(24, 5, 10, 18, '#ff6420', 4)
    dot(12, 19, 10, '#a61b0b')
    dot(12, 19, 9, '#ff4b13')
    dot(11, 20, 7, '#ffb123')
    dot(10, 21, 4, '#fff9c5')
    line(17, 16, 23, 10, hi, 2)
    pixel(16, 3, 2, 2, hi)
    pixel(26, 19, 2, 2, gold)
  } else if (k === 'healing') {
    for (let i = 0; i < 4; i++) {
      const color = ['#104838', '#0e9964', '#63ffaf', white][i]
      pixel(10 + i * 1.5, 3 + i * 1.5, 12 - i * 3, 26 - i * 3, color)
      pixel(3 + i * 1.5, 10 + i * 1.5, 26 - i * 3, 12 - i * 3, color)
    }
    for (const [x, y] of [
      [5, 6],
      [26, 25],
      [25, 5],
    ]) {
      pixel(x - 2, y, 5, 1, hi)
      pixel(x, y - 2, 1, 5, hi)
    }
  } else if (k === 'teleport') {
    dot(16, 16, 12, '#31175d')
    for (let i = 0; i < 119; i++) {
      const t = i * 0.098,
        r = 13 - i * 0.1
      const x = 14 + r * Math.cos(t),
        y = 14 + r * Math.sin(t)
      dot(Math.round(x + 1), Math.round(y + 1), 2, '#9737ed')
      pixel(x, y, 2, 2, i < 52 ? '#e9bcff' : white)
    }
    for (const [x, y] of [
      [7, 5],
      [26, 24],
      [4, 22],
    ]) {
      pixel(x - 3, y, 7, 1, white)
      pixel(x, y - 3, 1, 7, white)
    }
  } else if (k === 'bolt' || k === 'ice') {
    for (let i = 0; i < 3; i++) {
      const c = ['#2a449b', '#469bff', '#d7ffff'][i],
        size = [6, 4, 2][i]
      line(19 + i, 3 + i, 8 + i, 15 + i, c, size)
      line(8 + i, 15 + i, 18 + i, 13 + i, c, size)
      line(18 + i, 13 + i, 9 + i, 25 + i, c, size)
      if (k === 'ice') line(3 + i, 7 + i, 25 + i, 21 + i, c, size)
    }
  } else if (k === 'trophy') {
    // Fluted cup, curled handles and a garnet on a stepped plinth.
    for (const side of [-1, 1]) {
      const outer = side < 0 ? 2 : 26
      pixel(outer, 6, 4, 7, bronze)
      pixel(outer, 5, 4, 6, gold)
      pixel(side < 0 ? 3 : 21, 5, 8, 2, hi)
      line(outer + 1, 10, 15 + side * 5, 16, bronze, 3)
      line(outer + 1, 10, 15 + side * 5, 16, gold, 2)
    }
    pixel(13, 16, 6, 9, bronze)
    pixel(14, 17, 3, 8, hi)
    for (let y = 5; y <= 19; y++) {
      const half = Math.min(9, Math.round(3 + Math.sqrt(19 - y) * 2))
      pixel(16 - half, y, half * 2, 1, bronze)
      pixel(17 - half, y, half + 2, 1, gold)
      pixel(18 - half, y, 2, 1, hi)
    }
    pixel(6, 3, 20, 3, gold)
    pixel(6, 3, 20, 1, hi)
    pixel(8, 6, 16, 1, bronze)
    dot(16, 12, 4, bronze)
    dot(16, 12, 3, red)
    pixel(15, 10, 2, 2, hi)
    for (const [x, y] of [
      [12, 21],
      [10, 24],
      [7, 27],
    ]) {
      pixel(x, y, 32 - 2 * x, 3, bronze)
      pixel(x, y, 32 - 2 * x, 1, gold)
      pixel(x + 1, y, 3, 1, hi)
    }
  } else if (k === 'blade') {
    line(6, 23, 24, 5, dark, 5)
    for (let i = 0; i < 17; i++) {
      const x = 10 + i,
        y = 21 - i
      const reach = Math.min(3, 17 - i)
      line(x - reach, y, x, y - reach, white)
      line(x + reach, y, x, y + reach, steel)
      line(x - reach + 1, y, x, y - reach + 1, silver)
      line(x + reach - 1, y, x, y + reach - 1, '#637893')
      pixel(x, y, 1, 1, white)
    }
    line(26, 5, 29, 2, white)
    line(3, 25, 9, 19, dark, 4)
    line(4, 25, 10, 19, bronze, 2)
    for (const i of [0, 3, 6]) line(4 + i, 25 - i, 5 + i, 26 - i, gold)
    line(5, 15, 14, 24, bronze, 4)
    line(5, 15, 15, 25, hi, 2)
    for (const [x, y] of [
      [4, 27],
      [6, 16],
      [16, 26],
      [11, 21],
    ]) {
      dot(x, y, 3, bronze)
      dot(x, y - 1, 2, gold)
      pixel(x - 1, y - 2, 2, 1, hi)
    }
    dot(11, 20, 2, red)
    pixel(10, 19, 1, 1, hi)
  } else if (k === 'standard') {
    // Crimson pennant hung from a bronze crossbar.
    for (let x = 4; x <= 27; x++) {
      const edge = Math.min(x - 4, 27 - x)
      const h = 20 + Math.floor(edge * 0.64)
      pixel(x, 3, 1, h, dark)
      pixel(
        x,
        3,
        1,
        h - 2,
        [
          '#491515',
          '#c68a44',
          '#631a12',
          '#852012',
          '#a32814',
          '#791812',
          '#5b1411',
          '#771713',
          '#982311',
          '#a42d17',
          '#b73719',
          '#c4441c',
        ][edge]
      )
      pixel(x, h + 1, 1, 1, edge % 3 ? gold : bronze)
    }
    pixel(1, 2, 30, 2, bronze)
    pixel(2, 2, 28, 1, gold)
    for (const x of [2, 29]) {
      dot(x, 3, 2, bronze)
      dot(x, 2, 1, hi)
    }
    for (const x of [7, 22]) {
      pixel(x, 1, 3, 5, '#4c2416')
      pixel(x, 2, 2, 3, gold)
    }
    for (const [i, row] of [
      '      yy      ',
      '     ywwy     ',
      'y    ywwy    y',
      'wy  ywwwwy  yw',
      'wwyywwrrwwyyww',
      ' ywwwwrrwwwwy ',
      ' ywwwwwwwwwwy ',
      '  yyyyyyyyyy  ',
      '              ',
      '  wwwwwwwwww  ',
      '    yyyyyy    ',
      '      yy      ',
    ].entries())
      for (let j = 0; j < row.length; j++)
        if (row[j] !== ' ') {
          pixel(9 + j, 10 + i, 1, 1, '#44100e')
          pixel(9 + j, 9 + i, 1, 1, row[j] === 'y' ? gold : row[j] === 'w' ? hi : '#711910')
        }
  } else if (k === 'heart') {
    dot(10, 11, 7, red)
    dot(22, 11, 7, red)
    for (let i = 0; i < 12; i++) pixel(4 + i, 15 + i, 25 - 2 * i, 1, i > 7 ? '#9a1418' : red)
    pixel(7, 7, 5, 3, '#ffab78')
  } else if (k === 'gem') {
    for (let i = 0; i < 27; i++) {
      const n = Math.round(10 - Math.abs(13 - i) * 0.75)
      pixel(16 - n, 3 + i, n, 1, '#619dff')
      pixel(16, 3 + i, n, 1, '#2a53d0')
    }
    line(14, 9, 9, 15, '#e3ffff', 2)
  } else if (k === 'crown') {
    for (let i = 0; i < 19; i++) {
      const inset = Math.floor(i * 0.27)
      const h = 6 + i
      if (i >= 9) pixel(3 + inset, h, 26 - inset * 2, 1, i < 12 ? '#812020' : '#a03518')
      for (const side of [-1, 1]) {
        const x = side < 0 ? 3 + inset : 24 - inset
        if (i >= 3) {
          pixel(x, h, 5, 1, bronze)
          pixel(x + 1, h, 3, 1, gold)
          pixel(x + 1, h, 1, 1, hi)
        }
        const w = Math.min(8, 1 + Math.floor(i * 0.56))
        pixel(side < 0 ? 16 - w : 16, h, w, 1, side < 0 ? gold : bronze)
      }
    }
    for (const [x, y] of [
      [4, 8],
      [16, 4],
      [27, 8],
    ]) {
      dot(x, y, 3, bronze)
      dot(x, y, 2, gold)
      pixel(x - 1, y - 1, 2, 1, hi)
    }
    for (const y of [19, 24]) {
      pixel(6, y, 20, 3, bronze)
      pixel(6, y, 20, 1, hi)
      pixel(7, y + 1, 18, 1, gold)
    }
    for (let i = -5; i <= 5; i++) {
      const w = 4 - Math.floor(Math.abs(i) * 0.8)
      pixel(16 - w, 17 + i, w * 2 + 1, 1, i < 0 ? '#ffdfa2' : bronze)
      if (w > 0) pixel(17 - w, 17 + i, w * 2 - 1, 1, i < 0 ? '#ff4920' : '#a01912')
    }
    pixel(15, 15, 2, 2, hi)
  } else if (k === 'fist') {
    pixel(3, 6, 26, 9, steel)
    pixel(7, 6, 18, 22, silver)
    pixel(11, 6, 10, 6, dark)
    pixel(7, 21, 18, 4, bronze)
    pixel(14, 21, 5, 4, gold)
    for (let j = 0; j < 3; j++) pixel(8, 14 + j * 2, 16, 1, steel)
  } else {
    dot(16, 17, 10, bronze)
    dot(16, 16, 9, gold)
    dot(15, 15, 7, hi)
    dot(16, 16, 6, gold)
  }
  return (cache[k] = canvas.toDataURL())
}
export const img = (k) => '<img draggable="false" alt="" src="' + icon(k) + '">'
