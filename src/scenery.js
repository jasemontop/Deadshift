// All scenery is painted into the map once. The walkable footprint and spawn
// edges are unchanged, including on the narrower party arena.
const sectorColors = ['#ffbd69', '#54ecd8', '#54cdff', '#c0f6ff', '#cef778', '#ff7945']
const mapPreviews = []
function makeArena(map, w, h) {
  const art = floorBase(map, w, h),
    old = ctx
  target(art)
  ctx.save()
  const random = seeded(114 + map * 183)
  const cx = round(w / 2),
    cy = round(h / 2) + 4,
    accent = sectorColors[map]
  const edge = (c) => {
    box(0, 0, w, h, c)
  }
  // Lift the center and cool the edges. No dark masks are drawn over actors.
  const grade = ctx.createRadialGradient(cx, cy, 30, cx, cy, hypot(w, h) * 0.54)
  grade.addColorStop(0, ['#fff1b813', '#ffd78e0d', '#a2eef614', '#ffffff22', '#def88516', '#ff8b4719'][map])
  grade.addColorStop(1, ['#21153479', '#1d153571', '#080f376e', '#1636666c', '#11283689', '#210a2996'][map])
  edge(grade)
  function bolt(x, y) {
    box(x - 2, y - 2, 5, 5, '#241d35')
    box(x - 1, y - 1, 3, 3, '#877a89')
    box(x - 1, y - 1, 2, 1, '#fff1bb')
  }
  function conduit(x, y, n) {
    box(x, y, n, 8, '#231f3b')
    box(x + 1, y + 1, n - 2, 5, '#7c7481')
    box(x + 1, y + 2, n - 2, 2, '#c6b5aa')
    for (let k = 4; k < n - 2; k += 19) {
      box(x + k, y - 1, 4, 9, '#3b3451')
      box(x + k, y, 3, 4, '#968486')
    }
  }
  function stencil(x, y, n, c) {
    ctx.save()
    ctx.fillStyle = c
    ctx.font = '18px Game,monospace'
    ctx.textAlign = 'center'
    ctx.fillText(n, round(x), round(y))
    ctx.restore()
  }
  if (!map) {
    box(0, 0, w, 30, grad(0, 30, '#78568c', '#eb837b', '#ffc36a'))
    oval(w * 0.77, 17, 13, 13, '#ffe7a0')
    for (let i = 0; i < 2; i++) {
      for (let x = -2; x < w; ) {
        const bw = 8 + floor(random() * 17),
          y = floor(random() * 17) + 2 + 8 * i
        box(x, y, bw, 32 - y, i ? '#413956' : '#946086')
        if (random() > 0.5) box(x + 3, y - 4, 4, 5, i ? '#534561' : '#835376')
        for (let j = x + 3; j < x + bw - 3; j += 5)
          for (let k = y + 2; k < 29; k += 5) {
            if (random() < 0.6) box(j, k, 2, 3, random() > 0.38 ? '#ffc580' : '#8d82ad')
          }
        x += bw + 1
      }
    }
    for (const x of [w * 0.19, w * 0.88]) {
      line(x, 24, x, 0, '#352948', 2)
      box(x - 4, 6, 10, 2, '#493552')
      box(x - 2, 1, 5, 2, '#ff645d')
    }
    for (const d of [-1, 1]) {
      const x = cx + d * min(w * 0.33, 139)
      for (let y = 68; y < h - 29; y += 24) box(x, y, 3, 12, '#fff4bf70')
      for (const y of [cy - 18, cy, cy + 18]) {
        line(x - d * 9, y - 4, x - d * 14, y, '#ffe7a5b8', 2)
        line(x - d * 14, y, x - d * 9, y + 4, '#ffe7a5b8', 2)
      }
      for (const y of [51, h - 34]) {
        const u = d < 0 ? 46 : w - 91
        conduit(u, y, 45)
        box(u + 8, y + 8, 28, 4, '#29163152')
      }
      box(d < 0 ? 10 : w - 16, 85, 5, h - 140, '#ffedc74b')
    }
    const rad = min(88, round(w * 0.27))
    for (let j = 0; j < 8; j++) {
      const a = (j * TAU) / 8
      const x = cx + cos(a) * (rad + 11),
        y = cy + sin(a) * (rad + 11)
      oval(x, y, 4, 4, '#514450')
      box(x - 2, y - 2, 5, 5, '#e98433')
      box(x - 1, y - 2, 3, 3, '#fff498')
    }
    stencil(66, h - 45, 'H1', '#fff6cf84')
    for (let j = 0; j < 4; j++) {
      const x = j % 2 ? w - 33 : 16,
        y = j < 2 ? 38 : h - 51
      poly('#241b453b', x, y, x + 27, y, x + 57, y + 43, x + 19, y + 43)
    }
  }
  if (map === 1) {
    for (let x = 0; x < w; x += 3)
      box(x, 14 + sin(x * 0.057) * 2, 3, 2, random() < 0.4 ? '#ecfff5' : '#66e3e6')
    for (const y of [21, h - 25])
      for (let x = 24; x < w - 30; x += 62) {
        box(x + 4, y + 4, 11, 6, '#eee1bf')
        box(x + 6, y + 5, 7, 2, '#746776')
        for (const a of [x + 39, x + 49]) {
          box(a, y + 2, 2, 18, '#252745')
          box(a, y + 2, 1, 17, '#adc0bf')
        }
        if (y < 40) box(x + 2, y + 29, 56, 6, '#251f375a')
      }
    for (let d of [-1, 1]) {
      const x = d < 0 ? 24 : w - 24
      for (let y = 58; y < h - 26; y += 8) {
        box(x + 18 * d, y, 5, 3, '#aff6e7')
        box(x + 21 * d, y + 3, 3, 2, '#60b1b6')
      }
      for (const y of [74, h - 54]) {
        oval(x, y + 4, 15, 11, '#30233769')
        ring(x, y, 11, ink, 1, 5)
        ring(x, y, 11, '#f05236', 1, 4)
        for (let j = 0; j < 4; j++)
          box(x + cos((j * TAU) / 4) * 11 - 1, y + sin((j * TAU) / 4) * 11 - 1, 6, 6, '#fffce0')
        ring(x + 2, y + 2, 7, '#d7b486')
      }
      for (let k = 0; k < 3; k++) {
        const y = cy - 12 + k * 12
        line(x - d * 4, y, x - d * 44, y - 20, '#fde4ab50', 2)
      }
      for (let y of [cy - 60, cy + 60]) {
        box(cx - 53, y, 106, 2, '#ffe69473')
        for (let i = -1; i <= 1; i++) box(cx + i * 42 - 3, y - 1, 6, 4, '#ffe5a0ac')
      }
    }
    for (let i = 0; i < 32; i++) box(cx - 4 + sin(i * 0.4) * 5, cy + 27 + i * 0.22, 8, 1, '#ffe3aa58')
  }
  if (map === 2) {
    for (const y of [45, h - 38]) {
      for (let x = 6; x < w - 7; x += 8) box(x, y, 3, 2, '#ffe681ba')
      box(0, y + 3, w, 1, '#1a284865')
    }
    for (const d of [-1, 1]) {
      const x = cx + d * w * 0.27
      box(x - 18, 69, 36, h - 121, '#18517525')
      for (let y = 71; y < h - 53; y += 17) box(x - 1, y, 2, 9, '#d3f7ff8d')
      for (const y of [53, h - 47]) {
        box(x - 24, y - 4, 48, 13, '#262643')
        box(x - 22, y - 3, 44, 2, '#88fff1')
        box(x - 21, y + 1, 7, 5, accent)
        for (let j = 0; j < 6; j++) box(x - 11 + j * 5, y + 1, 3, 3, j % 2 ? '#7eafbd' : '#627987')
        glow(x, y, 32, '#38dfed66')
      }
      for (const y of [cy - 40, cy + 40]) {
        box(cx - 62, y, 124, 2, '#e0f8ff4d')
        box(cx + d * 59, y - 3, 4, 8, '#ffffff8c')
      }
    }
    box(cx - 13, cy - 2, 26, 2, '#e6f9ffc0')
    stencil(cx, cy - 11, '03', '#fff9d3a6')
    for (let x of [1, w - 19]) {
      for (let y of [74, h - 89]) {
        box(x, y, 18, 36, '#24223e')
        box(x + 3, y + 2, 12, 30, '#36485f')
        for (let i = 0; i < 6; i++) box(x + 4, y + 4 + i * 5, 10, 2, i < 2 ? '#57ede0' : '#1d263e')
      }
    }
  }
  if (map === 3) {
    const r = min(w * 0.21, h * 0.225)
    for (let j = 0; j < 12; j++) {
      const a = (TAU * j) / 12
      const x = cx + cos(a) * (r + 5),
        y = cy + 4 + sin(a) * (r + 5)
      line(x, y, x + cos(a) * 9, y + sin(a) * 9, '#ddfbff94', 2)
      if (j % 2) star(x + cos(a) * 13, y + sin(a) * 13, 2, white)
    }
    for (const d of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const x = d < 0 ? 14 : w - 17,
          y = 60 + ((h - 100) * i) / 3
        for (let j = 0; j < 5; j++) {
          const tx = x - d * random() * 19,
            ty = y + random() * 17
          oval(tx, ty + 3, 15, 7, '#5d82aa')
          oval(tx, ty, 15, 7, '#e2fbff')
        }
        let px = x,
          py = y
        for (let j = 0; j < 6; j++) {
          const nx = px - d * (6 + random() * 10),
            ny = py + random() * 21 - 11
          line(px, py, nx, ny, '#4175a268', 2)
          line(px, py - 1, nx, ny - 1, '#d0fbffbc')
          px = nx
          py = ny
        }
        for (let j = 0; j < 3; j++) {
          const tx = x - d * (7 + j * 7),
            ty = y + 6 + j * 3
          const u = tx - d * 7,
            v = ty - 17 - random() * 21
          poly('#3e75bf', tx - 7, ty, tx + 1, ty + 3, tx + 7, ty, u, v)
          poly('#76ecff', tx - 4, ty, tx + 3, ty, u, v)
          line(tx - 5, ty, u, v, '#f5ffff', 2)
        }
      }
    for (let i = 0; i < 16; i++) {
      const x = random() * w
      poly('#f7fdff14', x, 45, x + 12, 45, x + 112, h - 30, x + 100, h - 30)
    }
  }
  if (map === 4) {
    for (let i = 0; i < 7; i++) {
      const x = random() * w
      poly('#fff0aa1b', x, 41, x + 9 + i * 6, 41, x - 88, h - 18, x - 96 - i * 6, h - 18)
    }
    const tree = (x, y, s) => {
      oval(x, y, 21 * s, 8 * s, '#20362e80')
      box(x - 3 * s, y - 25 * s, 6 * s, 24 * s, '#462c2c')
      for (let k = 0; k < 3; k++) {
        const v = y - (6 + k * 10) * s,
          r = (21 - k * 4) * s
        poly('#143933', x - r, v, x, v - 29 * s, x + r, v)
        poly('#33725a', x - r + 2, v - 4, x, v - 30 * s, x + r - 2, v - 4)
        poly('#559653', x - r + 3, v - 5, x, v - 30 * s, x + 3, v - 8)
        line(x - r + 4, v - 6, x, v - 30 * s, '#99c85f', 2)
      }
    }
    for (let i = 0; i < 140; i++) {
      const x = random() * w,
        y = 43 + random() * (h - 72)
      if (hypot(x - cx, y - cy) < h * 0.235) continue
      box(x, y, 5, 2, '#3b623ba8')
      line(x + 2, y + 1, x + 4, y - 3, '#a6bc57')
      if (i % 5 === 0) box(x - 2, y - 1, 3, 2, i % 2 ? '#ffd869' : '#ffadd7')
    }
    for (let d of [-1, 1]) {
      const x = d < 0 ? 9 : w - 11
      for (let y = 54; y < h + 24; y += 34) tree(x + random() * 10, y, 0.68 + random() * 0.63)
      for (let y of [80, h - 51]) {
        for (let j = 0; j < 3; j++) {
          const xx = x - d * (25 + j * 8),
            yy = y + 7 * sin(j * 2)
          box(xx, yy - 2, 3, 6, '#fff9bf')
          oval(xx + 1, yy - 3, 5, 3, '#a94138')
          box(xx - 1, yy - 6, 5, 2, '#ff9868')
        }
      }
    }
    for (let x = 12; x < w; x += 37) tree(x, 42 + random() * 12, 0.8 + random() * 0.45)
  }
  if (map === 5) {
    const r = round(min(h * 0.225, w * 0.21))
    for (let i = 0; i < 40; i++) {
      const a = (TAU * i) / 40
      box(cx + (r - 6) * cos(a) - 2, cy + 4 + (r - 6) * sin(a) - 2, 4, 4, i % 5 ? '#dc785b' : '#ffcf7b')
    }
    for (const d of [-1, 1]) {
      const x = d < 0 ? 14 : w - 36
      for (let y = 48; y < h - 22; y += 8) {
        box(x, y, 24, 8, '#20182c')
        box(x + 2, y + 1, 20, 5, '#bd4427')
        box(x + 3, y + 1, 19, 3, '#ff9b2c')
        box(x + 4, y + 1, 7 + random() * 7, 1, '#fff496')
      }
      for (let y = 45; y < h - 28; y += 54) {
        box(x - 5, y, 33, 12, '#251c35')
        box(x - 4, y + 1, 31, 7, '#7f5262')
        bolt(x, y + 5)
        bolt(x + 23, y + 5)
        glow(x + 12, y + 21, 30, '#ff651d70')
      }
      for (const y of [58, h - 44]) {
        const u = d < 0 ? 40 : w - 95
        conduit(u, y, 55)
        box(u + 12, y + 9, 29, 3, '#ffc67f')
        glow(u + 26, y + 10, 25, '#ff822d92')
      }
    }
  }
  ctx.restore()
  ctx = old
  return art
}
function sectorThumb(i) {
  if (!mapPreviews[i]) mapPreviews[i] = makeArena(i, 406, 264)
  return mapPreviews[i]
}
