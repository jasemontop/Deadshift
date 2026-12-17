const $ = (id) => document.getElementById(id),
  TAU = Math.PI * 2,
  { sin, cos, abs, floor, ceil, round, max, min, sqrt, atan2, hypot } = Math
/* SIM START */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  rand = (a = 1, b = 0) => b + Math.random() * (a - b),
  one = (a) => a[floor(rand(a.length))],
  seeded = (seed) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
/* SIM END */
const surface = (w, h) => {
  let c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
let ctx,
  cv = $('view'),
  W,
  H,
  time = 0,
  scene = 'home',
  ink = '#120e26',
  white = '#fff7e8',
  sun = '#ffda48'
let reducedFX = false
try {
  reducedFX = localStorage.getItem('deadshiftLowFx') === '1'
} catch {}
document.body.classList.toggle('lowFX', reducedFX)
let viewScale = 1,
  preferNative = false
function screenPixel(v) {
  return round(v * viewScale) / viewScale
}
function target(c) {
  ctx = c.getContext('2d')
  if (c === cv) ctx.setTransform(viewScale, 0, 0, viewScale, 0, 0)
  ctx.imageSmoothingEnabled = false
}
function fitView() {
  // Keep pixel art crisp, but allow half-pixel movement on large displays.
  // Offscreen art and game coordinates always retain their native size.
  const onlineView = scene === 'home' ? $('home').classList.contains('inTown') : !!party?.playing
  viewScale =
    onlineView &&
    !preferNative &&
    !reducedFX &&
    W * H <= 410000 &&
    innerHeight * devicePixelRatio >= H * (scene === 'home' ? 1.53 : 1.94)
      ? 2
      : 1
  cv.width = W * viewScale
  cv.height = H * viewScale
  target(cv)
}
function box(x, y, w, h, c) {
  ctx.fillStyle = c
  ctx.fillRect(round(x), round(y), round(w), round(h))
}
function line(x, y, u, v, c, r = 1) {
  const n = ceil(max(abs(u - x), abs(v - y), 1)),
    dx = (u - x) / n,
    dy = (v - y) / n,
    size = round(r)
  // Long trails are single canvas strokes. Pixel-sized details and all
  // offscreen sprites keep their hand-stepped edges.
  if (ctx.canvas === cv && n > 28 && size > 0 && size <= 10) {
    const off = size * 0.5
    if (y === v || x === u) {
      ctx.fillStyle = c
      ctx.fillRect(round(min(x, u)), round(min(y, v)), round(abs(x - u)) + size, round(abs(y - v)) + size)
      return
    }
    ctx.beginPath()
    ctx.moveTo(x + off, y + off)
    ctx.lineTo(u + off, v + off)
    ctx.strokeStyle = c
    ctx.lineWidth = size
    ctx.stroke()
    return
  }
  ctx.fillStyle = c
  for (let i = 0; i <= n; i++) ctx.fillRect(round(x + dx * i), round(y + dy * i), size, size)
}
function oval(x, y, a, b, c) {
  for (let i = -floor(b); i <= b; i++) {
    let w = round(a * sqrt(1 - (i / b) ** 2))
    box(x - w, y + i, w * 2 + 1, 1, c)
  }
}
// Reuse the angles and set fillStyle once per primitive, even for large rings.
const circles = new Map()
function ring(x, y, r, c, aspect = 1, d = 1) {
  if (!(r > 0)) return
  if (ctx.canvas === cv && r > 22 && aspect > 0 && d > 0) {
    largeRing(x + d / 2, y + d / 2, r, c, d, aspect)
    return
  }
  const n = min(1440, ceil((r * 7) / 8) * 8)
  let points = circles.get(n)
  if (!points) {
    points = new Float32Array(n * 2)
    for (let i = 0; i < n; i++) {
      const t = (TAU * i) / n
      points[2 * i] = cos(t)
      points[2 * i + 1] = sin(t)
    }
    circles.set(n, points)
  }
  ctx.fillStyle = c
  const h = r * aspect,
    size = round(d)
  let px, py
  for (let i = 0; i < points.length; i += 2) {
    const xx = round(x + points[i] * r),
      yy = round(y + points[i + 1] * h)
    if (px !== xx || py !== yy) ctx.fillRect(xx, yy, size, size)
    px = xx
    py = yy
  }
}
function poly(c, ...pts) {
  let ys = pts.filter((_, i) => i % 2),
    n = pts.length
  for (let y = min(...ys); y < max(...ys); y++) {
    let xx = []
    for (let i = 0; i < n; i += 2) {
      let j = (i + 2) % n
      if (pts[i + 1] <= y != pts[j + 1] <= y)
        xx.push(pts[i] + ((pts[j] - pts[i]) * (y - pts[i + 1])) / (pts[j + 1] - pts[i + 1]))
    }
    xx.sort((a, b) => a - b)
    for (let i = 0; i < xx.length; i += 2) box(round(xx[i]), y, round(xx[i + 1]) - round(xx[i]), 1, c)
  }
}
function grad(y, y2, ...cs) {
  let g = ctx.createLinearGradient(0, y, 0, y2)
  cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), c))
  return g
}
const glowTiles = new Map()
function glow(x, y, r, c) {
  if (reducedFX && ctx.canvas === cv) return
  if (
    ctx.canvas === cv &&
    r > 0 &&
    r <= 110 &&
    typeof c === 'string' &&
    /^#[a-f0-9]{6}(?:[a-f0-9]{2})?$/i.test(c)
  ) {
    let image = glowTiles.get(c)
    if (!image && glowTiles.size < 64) {
      image = make(112, 112, () => glow(56, 56, 56, c))
      glowTiles.set(c, image)
    }
    if (image) {
      ctx.drawImage(image, round(x - r), round(y - r), round(2 * r), round(2 * r))
      return
    }
  }
  let g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, c)
  g.addColorStop(1, c.slice(0, 7) + '00')
  box(x - r, y - r, r * 2, r * 2, g)
}
function star(x, y, r, c) {
  box(x - r, y, 2 * r + 1, 1, c)
  box(x, y - r, 1, 2 * r + 1, c)
  if (r > 2) box(x - 1, y - 1, 3, 3, c)
}
function blit(img, x, y, s = 1) {
  ctx.drawImage(img, round(x), round(y), round(img.width * s), round(img.height * s))
}
function make(w, h, fn) {
  let was = ctx,
    c = surface(w, h)
  target(c)
  fn()
  ctx = was
  return c
}
function outline(img, col = ink, d = 1) {
  let { width: w, height: h } = img
  return make(w, h, () => {
    for (let x = -d; x <= d; x++)
      for (let y = -d; y <= d; y++) if (x * x + y * y <= d * d + 0.5) blit(img, x, y)
    ctx.globalCompositeOperation = 'source-in'
    box(0, 0, w, h, col)
    ctx.globalCompositeOperation = 'source-over'
    blit(img, 0, 0)
  })
}
let atlas = new Map()
function sprite(id, w, h, draw, border = ink) {
  if (!atlas.has(id))
    atlas.set(
      id,
      outline(
        make(w, h, () => {
          ctx.translate(w / 2, h - 3)
          draw()
        }),
        border,
      ),
    )
  return atlas.get(id)
}
function stamp(img, x, y, s, dir = 1, angle = 0) {
  ctx.save()
  const snap = ctx.canvas === cv ? screenPixel : round
  ctx.translate(snap(x), snap(y))
  ctx.scale(dir * s, s)
  if (angle) ctx.rotate(angle)
  blit(img, -img.width / 2, 3 - img.height)
  ctx.restore()
}
/* SIM START */
const heroes = [
  {
    name: 'Yuki',
    gun: 'Frost beam',
    power: 'Blizzard',
    desc: 'Freeze every zombie for 4 seconds.',
    color: '#62f8ff',
    dark: '#2988d6',
    light: '#c7ffff',
    cd: 0.33,
    atk: 27,
  },
  {
    name: 'Blaze',
    gun: 'Rapid fire',
    power: 'Overdrive',
    desc: 'Hold fire for 6 seconds of fast piercing shots.',
    color: '#ffcb37',
    dark: '#ff6224',
    light: '#fff7a7',
    cd: 0.15,
    atk: 14,
  },
  {
    name: 'Nova',
    gun: 'Chain lightning',
    power: 'Thunderstorm',
    desc: 'Chain lightning through seven zombies at once.',
    color: '#f7a0ff',
    dark: '#ad4bff',
    light: '#fff1ff',
    cd: 0.36,
    atk: 26,
  },
]
/* SIM END */
function hairBack(id, t) {
  let q = sin((t * TAU) / 8),
    j = round(q * 1.6)
  if (id == 0) {
    for (let f of [-1, 1]) {
      ctx.save()
      ctx.scale(f, 1)
      poly(
        '#17345e',
        6,
        -28,
        10,
        -35,
        16,
        -33,
        19,
        -28,
        19,
        -14,
        20 + j,
        -8,
        16 + j,
        -2,
        14 + j,
        -1,
        14 + j,
        -5,
        10,
        -4,
        12,
        -12,
        10,
        -22,
      )
      poly(
        '#159db4',
        8,
        -28,
        11,
        -34,
        15,
        -32,
        18,
        -28,
        18,
        -14,
        19 + j,
        -9,
        16 + j,
        -4,
        16 + j,
        -9,
        12,
        -6,
        14,
        -14,
        11,
        -23,
      )
      poly('#27e2d8', 12, -32, 15, -31, 17, -28, 17, -13, 15, -9, 15, -20)
      box(15, -28, 2, 3, '#b3fff4')
      box(16, -25, 1, 6, '#55fff5')
      box(10, -32, 4, 6, ink)
      box(11, -31, 2, 4, '#fa4072')
      ctx.restore()
    }
  } else if (id == 1) {
    poly(
      '#9d2551',
      -5,
      -12,
      -13,
      -10,
      -16,
      -11 + j,
      -22,
      -8 + j,
      -17,
      -8 + j,
      -19,
      -5 + j,
      -13,
      -6 + j,
      -9,
      -8,
      -5,
      -8,
    )
    poly(
      '#ff911b',
      -5,
      -13,
      -12,
      -11,
      -16,
      -12 + j,
      -21,
      -9 + j,
      -14,
      -9 + j,
      -16,
      -7 + j,
      -10,
      -8,
      -5,
      -10,
    )
    line(-12, -11, -17, -11 + j, '#ffdf41')
  } else {
    for (let k = 0; k < 5; k++) {
      let x = -10 + round(cos(k * 1.2) * 5),
        y = -31 + round(sin(k * 1.2) * 5) + round(q)
      oval(x, y, 6, 6, '#221631')
      oval(x, y - 1, 6, 5, '#4a2269')
      oval(x, y - 3, 4, 3, '#7d3a9d')
      box(x - 2, y - 6, 4, 1, '#bc61d5')
    }
    for (let i = 0; i < 3; i++) {
      let x = -14 + i * 3,
        y = -10 + abs(i - 1) * -3
      line(x, -27, x + j, y, '#2d173f', 3)
      line(x, -24, x + j, y, '#7e36a6')
      box(x + j, y - 1, 3, 2, '#ffb529')
      box(x + j, y - 1, 1, 2, '#fff67f')
    }
    box(-11, -37, 6, 6, '#e88d27')
    box(-10, -36, 5, 2, '#fff486')
  }
}
function face(id, blink) {
  let [skin, half, deep, blush, iris, pup] = [
    ['#ffebda', '#ffbdad', '#cb6176', '#ff998e', '#11dbe2', '#126586'],
    ['#ffdeaf', '#f69966', '#ae4240', '#fa805e', '#53ebed', '#1278a1'],
    ['#bb654a', '#914044', '#5e2534', '#e36458', '#ffaaff', '#ab3de5'],
  ][id]
  oval(0, -23, 12, 11, ['#12637c', '#9b2831', '#392044'][id])
  box(-9, -23, 20, 9, deep)
  box(-7, -15, 16, 3, deep)
  box(-9, -24, 20, 9, half)
  box(-7, -15, 16, 2, half)
  box(-4, -14, 11, 2, half)
  box(-7, -22, 17, 7, skin)
  box(-6, -15, 15, 1, skin)
  box(-3, -14, 10, 1, skin)
  box(-11, -19, 3, 4, half)
  box(-10, -18, 2, 2, deep)
  for (let f of [-1, 1]) {
    let x = f < 0 ? -6 : 5
    box(x, -16, 3, 1, blush)
    if (blink) {
      box(x, -18, 5, 1, ink)
      continue
    }
    box(x, -21, 5, 5, '#fffcf7')
    box(x + 1, -21, 4, 5, ink)
    box(x + 1, -20, 3, 4, pup)
    box(x + 1, -18, 3, 2, iris)
    box(x + 1, -17, 1, 1, white)
    box(x + 2, -21, 1, 2, '#fff')
    box(x, -22, 5, 2, ink)
    if (id !== 1) {
      box(f < 0 ? x - 1 : x + 5, -22, 1, 1, ink)
      box(x, -21, 5, 1, ink)
    } else {
      box(f < 0 ? x - 1 : x + 3, -23, 3, 1, ink)
      box(f < 0 ? x + 4 : x, -21, 1, 2, ink)
    }
  }
  box(1, -15, 2, 1, id === 2 ? '#5a1e31' : '#ab4342')
  if (id === 2) {
    box(3, -16, 1, 1, '#742632')
    box(-9, -16, 2, 3, '#ffd84b')
    box(-9, -16, 1, 2, '#fff7bb')
  }
}
function fringe(id) {
  if (id === 0) {
    for (let f of [-1, 1]) {
      ctx.save()
      ctx.scale(f, 1)
      poly('#192342', 4, -32, 13, -39, 14, -27)
      poly('#5fffe5', 6, -32, 12, -37, 13, -28)
      poly('#ff5686', 8, -32, 11, -35, 12, -30)
      ctx.restore()
    }
    let p = ['#154468', '#128aa7', '#16c9c9', '#68fff0', '#dbfffd']
    poly(
      p[0],
      -12,
      -19,
      -13,
      -28,
      -10,
      -33,
      -4,
      -36,
      6,
      -35,
      12,
      -31,
      13,
      -25,
      11,
      -17,
      9,
      -23,
      6,
      -26,
      6,
      -22,
      2,
      -24,
      0,
      -20,
      -4,
      -24,
      -7,
      -23,
      -9,
      -16,
    )
    poly(
      p[1],
      -11,
      -21,
      -12,
      -28,
      -9,
      -33,
      -3,
      -35,
      5,
      -34,
      11,
      -31,
      12,
      -25,
      11,
      -22,
      7,
      -27,
      7,
      -24,
      4,
      -26,
      0,
      -22,
      -2,
      -26,
      -7,
      -24,
      -9,
      -19,
    )
    poly(
      p[2],
      -10,
      -23,
      -11,
      -29,
      -8,
      -32,
      -3,
      -35,
      5,
      -34,
      10,
      -31,
      11,
      -25,
      7,
      -29,
      6,
      -26,
      4,
      -27,
      1,
      -23,
      -1,
      -27,
      -3,
      -25,
      -4,
      -28,
      -8,
      -24,
    )
    poly(
      p[3],
      -9,
      -26,
      -9,
      -30,
      -5,
      -33,
      5,
      -33,
      9,
      -30,
      10,
      -28,
      6,
      -30,
      7,
      -27,
      3,
      -29,
      2,
      -25,
      0,
      -30,
      -3,
      -27,
      -4,
      -29,
    )
    box(-6, -31, 3, 2, p[4])
    box(-3, -30, 1, 2, p[4])
    box(4, -31, 3, 1, p[4])
    line(0, -34, 2, -37, p[2])
    line(2, -37, 5, -37, p[3])
    oval(-11, -21, 3, 5, ink)
    box(-14, -24, 5, 6, '#315075')
    box(-13, -24, 3, 5, p[2])
    box(-12, -23, 2, 3, p[4])
    box(-9, -19, 1, 3, ink)
    box(-8, -17, 2, 1, ink)
  } else if (id === 1) {
    let p = ['#842333', '#ca3430', '#f85527', '#ff9239', '#ffcd66']
    poly(
      p[0],
      -10,
      -14,
      -12,
      -19,
      -15,
      -18,
      -12,
      -24,
      -16,
      -24,
      -12,
      -29,
      -15,
      -34,
      -6,
      -33,
      -8,
      -38,
      -1,
      -35,
      3,
      -40,
      6,
      -35,
      12,
      -37,
      11,
      -32,
      16,
      -32,
      12,
      -27,
      14,
      -23,
      11,
      -24,
      10,
      -20,
      7,
      -25,
      4,
      -23,
      4,
      -26,
      -1,
      -21,
      0,
      -25,
      -5,
      -22,
      -6,
      -24,
      -9,
      -18,
    )
    poly(
      p[1],
      -11,
      -18,
      -11,
      -22,
      -13,
      -21,
      -11,
      -25,
      -15,
      -25,
      -10,
      -30,
      -13,
      -33,
      -5,
      -32,
      -7,
      -37,
      -1,
      -34,
      3,
      -39,
      5,
      -33,
      11,
      -36,
      10,
      -31,
      15,
      -31,
      11,
      -27,
      13,
      -24,
      9,
      -26,
      10,
      -22,
      7,
      -26,
      5,
      -24,
      5,
      -28,
      0,
      -23,
      1,
      -27,
      -5,
      -23,
      -6,
      -26,
    )
    poly(
      p[2],
      -11,
      -21,
      -10,
      -27,
      -13,
      -26,
      -8,
      -29,
      -13,
      -33,
      -4,
      -32,
      -6,
      -36,
      0,
      -33,
      3,
      -39,
      4,
      -33,
      10,
      -35,
      9,
      -30,
      14,
      -31,
      10,
      -28,
      12,
      -25,
      7,
      -28,
      6,
      -26,
      5,
      -29,
      1,
      -25,
      1,
      -28,
      -4,
      -24,
      -6,
      -27,
    )
    poly(
      p[3],
      -12,
      -33,
      -3,
      -31,
      -5,
      -35,
      0,
      -33,
      3,
      -38,
      3,
      -32,
      9,
      -35,
      7,
      -31,
      13,
      -31,
      10,
      -29,
      3,
      -30,
      2,
      -27,
      -1,
      -28,
      -4,
      -26,
      -4,
      -30,
    )
    line(-10, -33, -6, -32, p[4])
    line(1, -35, 3, -38, p[4])
    box(7, -34, 2, 1, p[4])
    box(-13, -30, 3, 4, '#2c2541')
    box(-13, -30, 2, 1, '#7989a0')
    box(-1, -31, 4, 3, ink)
    for (let a of [-10, 2]) {
      box(a, -33, 10, 5, ink)
      box(a + 1, -34, 8, 7, ink)
      box(a + 1, -33, 8, 5, '#706086')
      box(a + 2, -32, 6, 4, '#1b2344')
      box(a + 2, -32, 6, 2, '#2986b9')
      box(a + 2, -32, 4, 1, '#64e8fc')
      line(a + 5, -32, a + 3, -30, '#cbffff')
      box(a + 1, -28, 7, 1, '#483953')
    }
  } else {
    poly(
      '#24132e',
      -11,
      -17,
      -13,
      -26,
      -12,
      -32,
      -6,
      -36,
      5,
      -36,
      11,
      -32,
      13,
      -26,
      12,
      -19,
      9,
      -23,
      8,
      -27,
      4,
      -24,
      0,
      -21,
      0,
      -24,
      -6,
      -20,
      -6,
      -24,
    )
    for (let k = 0; k < 5; k++) {
      let x = -12 + k * 4,
        y = -30 - [0, 3, 4, 3, 1][k]
      poly('#4d245e', x, y + 9, x, y + 2, x + 3, y - 1, x + 7, y, x + 6, y + 5, x + 1, y + 10)
      poly('#873995', x, y + 6, x + 1, y + 2, x + 4, y - 1, x + 6, y + 1, x + 2, y + 4)
      line(x + 1, y + 3, x + 4, y, '#b655bc')
    }
    box(8, -29, 4, 4, '#653274')
    box(9, -27, 2, 1, '#ec87e8')
    box(-8, -26, 2, 3, '#ffb732')
    box(-8, -25, 2, 1, '#fff86f')
    line(-3, -25, 0, -27, '#f7a6f7')
    line(-3, -27, 0, -25, '#ffa6ed')
  }
}
function person(id, t, run, blink) {
  if (id >= 27) return royalBody(id, t, run, blink)
  if (id === 26) return luxBody(t, run, blink)
  if (id === 25) return lightBody(t, run, blink)
  if (id >= 23) return legendBody(id, t, run, blink)
  if (id === 22) return shadeBody(t, run, blink)
  if (id === 21) return quasarBody(t, run, blink)
  if (id >= 18) return spiritBody(id, t, run, blink)
  return sprite('h' + [id, t, +run, +blink], 50, 50, () => {
    let h = heroes[id],
      a = h.color,
      b = h.dark,
      j = run ? [0, 2, 3, 2, 0, -2, -3, -2][t] : 0
    for (let f of [-1, 1]) {
      let x = f * 3 + f * j - 2,
        y = run && (f > 0 ? t : t + 4) % 8 < 3 ? -1 : run ? 0 : t >= 4 ? 1 : 0
      box(x, -6, 4, 6 + y, '#1e1834')
      box(x, -5, 3, 2, '#47385b')
      box(x, y - 3, 4, 3, b)
      box(x, y - 2, 5, 2, a)
      box(x + 1, y - 2, 3, 1, h.light)
      box(x, y, 5, 1, '#bfbed4')
    }
    if (id > 2) mantle(id, t, h)
    else hairBack(id, t)
    box(-6, -13, 12, 8, '#24213a')
    box(-5, -12, 10, 6, '#393555')
    box(-2, -11, 5, 5, id === 0 ? '#e0efff' : '#201d35')
    box(-1, -11, 2, 4, '#8992ad')
    box(-6, -11, 2, 5, b)
    box(-5, -12, 1, 5, a)
    box(4, -12, 2, 6, b)
    box(-6, -6, 12, 2, ink)
    box(-1, -6, 3, 2, '#ecb64d')
    box(-4, -6, 2, 2, '#767799')
    face(h.base ?? id, blink)
    if (id > 2) headgear(id, t, h)
    else fringe(id)
    box(-6, -13, 11, 2, b)
    box(-4, -13, 8, 1, a)
    box(-5, -12, 3, 2, a)
    box(-5, -12, 2, 1, h.light)
    box(-7, -11, 3, 4, '#686690')
    box(-7, -11, 3, 2, '#afb9d0')
    box(-7, -8, 3, 2, ink)
  })
}
function caster(id) {
  let h = heroes[id],
    a = h.color,
    b = h.dark,
    c = h.light
  if (id === 21 || id === 22) {
    const shade = id === 22,
      edge = shade ? '#ebf3ff' : '#aa8aff',
      core = shade ? '#a7acc2' : '#5cffff'
    return sprite('cosmic' + id, 52, 18, () => {
      box(-5, -6, 8, 5, '#373651')
      box(-4, -6, 6, 1, edge)
      box(0, -3, 4, 6, '#15162a')
      box(0, -8, 14, 7, '#161329')
      box(1, -8, 12, 1, edge)
      box(1, -6, 9, 2, shade ? '#454656' : '#7b51ca')
      box(3, -6, 5, 1, core)
      box(9, -3, 4, 4, '#212539')
      box(13, -7, 8, 5, '#38354a')
      box(14, -6, 7, 2, core)
      for (let x of [12, 16, 20]) box(x, -8, 2, 7, '#171726')
      box(21, -7, 1, 5, edge)
      star(11, -5, 2, shade ? '#ffffff' : '#ffa3f5')
    })
  }
  return sprite('w' + id, 46, 15, () => {
    box(-4, -5, 6, 4, '#262342')
    box(-4, -5, 6, 1, '#6f7599')
    box(-1, -6, 12, 6, '#282538')
    box(0, -6, 11, 3, '#475476')
    box(0, -6, 11, 1, '#94a3ba')
    box(1, -4, 3, 1, a)
    box(6, -3, 2, 4, '#20203b')
    box(8, -5, 7, 4, '#1b1b2e')
    if (id === 1) {
      box(5, -8, 6, 2, ink)
      box(6, -8, 4, 1, '#647698')
      box(10, -8, 1, 2, '#ff5741')
      box(10, -5, 8, 2, '#51577b')
      box(12, -5, 5, 1, '#909fb4')
      box(16, -6, 3, 4, '#2f314c')
      box(10, -5, 1, 3, a)
      box(12, -5, 1, 3, b)
      box(17, -6, 2, 1, '#73879e')
    } else if (id === 0) {
      box(10, -7, 6, 6, '#4086b4')
      box(10, -6, 6, 3, '#d8f3fe')
      box(11, -5, 8, 2, a)
      box(16, -7, 3, 6, '#53608b')
      box(17, -6, 2, 4, a)
      box(2, -8, 5, 2, '#6e87a8')
      box(1, -8, 4, 1, white)
    } else {
      box(10, -6, 6, 5, b)
      box(10, -5, 6, 3, a)
      box(10, -4, 7, 1, c)
      for (let x of [9, 13, 17]) {
        box(x, -7, 2, 7, '#482961')
        box(x, -7, 1, 5, '#965283')
        box(x, -7, 2, 1, '#ffbd5c')
      }
    }
    box(0, -2, 4, 3, '#1f1a2f')
    box(0, -2, 3, 2, id >= 18 ? h.color : id === 2 ? '#e78f56' : '#ffc291')
    box(8, -2, 3, 2, id >= 18 ? h.light : id === 2 ? '#da825b' : '#ffc291')
  })
}
function hero(
  id,
  x,
  y,
  s,
  t,
  dir = 1,
  run = false,
  angle = 0.18,
  kick = 0,
  tier = 0,
  skin = id === sel ? account().skin : 0,
) {
  let f = floor(t * (run ? 14 : 5)) % 8,
    blink = (t + 0.13 * id) % 3.1 < 0.13,
    bob = run ? [0, 1, 2, 1, 0, 1, 2, 1][f] : f < 4 ? 0 : 1
  const motion = id === 21 || id === 22 || id === 24
  let yy = y - (motion || id >= 25 ? flightLift(id) : bob) * s
  if (id >= 27) royalAura(id, x, yy, s, time, dir, run)
  else if (id === 26) luxAura(x, yy, s, time, dir, run)
  else if (id === 25) {
    if (!reducedFX) {
      lightAura(x, yy, s, time)
      lightFlight(x, yy, s, dir, run)
    }
  } else if (id >= 23) {
    if (!reducedFX) legendAura(id, x, yy, s, time)
  } else if (id === 22) {
    if (!reducedFX) shadeAura(x, yy, s, time)
  } else if (id === 21) {
    if (!reducedFX) quasarAura(x, yy - 27 * s, s, time)
  } else if (id >= 18 && !reducedFX) spiritGlow(id, x, yy, s, time)
  if (motion && !reducedFX) eliteMovement(id, x, yy, s, dir, run, f)
  stamp(person(id, f, run, blink), x, yy, s, dir)
  if (tier === -99) return siegePose(x, yy, s, dir, angle, kick, id)
  if (id >= 18 && id !== 20) return quasarPose(x, yy, s, dir, angle, kick, tier, skin, id)
  if (skin && sets[skin - 1]) {
    const u = x + dir * 14 * s * cos(angle),
      v = yy + s * (14 * sin(angle) - 10)
    glow(u, v, 10 * s, chroma(skin) + '6a')
    star(u + dir * 3 * s, v - 4 * s + sin(time * 5) * s, round(s * 1.7), chroma(skin, 2))
  }
  stamp(
    paintWeapon(tier ? gunSprite(tier) : caster(id), skin),
    x - (3 + kick) * dir * s,
    yy - 6 * s,
    s,
    dir,
    angle - 0.06 * kick,
  )
}
