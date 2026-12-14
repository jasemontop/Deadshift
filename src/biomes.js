function extraArena(stage, w, h) {
  let r = seeded(stage * 141),
    cx = round(w / 2),
    cy = round(h / 2) + 8
  return make(w, h, () => {
    let ice = stage === 3,
      forest = stage === 4
    let base = ice ? '#92b3c8' : forest ? '#728856' : '#54425f',
      hi = ice ? '#c8e7ef' : forest ? '#9fa566' : '#966b84',
      dark = ice ? '#708caa' : forest ? '#586b47' : '#362c4b'
    box(0, 0, w, h, ice ? '#446088' : forest ? '#214938' : '#2c1e41')
    for (let x = 0; x < w; x += 6)
      for (let y = 0; y < h; y += 7)
        if (r() < 0.45)
          box(x, y, 6, 6, ice ? '#647ca1' : forest ? '#305341' : r() < 0.6 ? '#c34f3f' : '#fe923e')
    for (let y = 37; y < h - 20; y += 26)
      for (let x = 10; x < w - 19; x += 26) floorTile(x, y, 26, base, hi, dark, r)
    let rad = round(min(h * 0.225, w * 0.21))
    oval(cx, cy, rad, rad, dark)
    oval(cx, cy, rad - 4, rad - 4, base)
    ring(cx, cy, rad - 12, hi, 1, 2)
    if (ice) {
      for (let k = 0; k < 6; k++) {
        let a = (TAU * k) / 6
        line(cx, cy, cx + cos(a) * rad * 0.64, cy + sin(a) * rad * 0.64, '#ebfbff', 3)
        for (let d of [-1, 1])
          line(
            cx + cos(a) * rad * 0.32,
            cy + sin(a) * rad * 0.32,
            cx + cos(a + d * 0.38) * rad * 0.52,
            cy + sin(a + d * 0.38) * rad * 0.52,
            '#e1f6ff',
            2,
          )
      }
    } else if (forest) {
      for (let k = -1; k <= 1; k++)
        poly(
          '#385c3f',
          cx,
          cy - 34 + 18 * k,
          cx - 22 - 7 * k,
          cy - 4 + 18 * k,
          cx + 22 + 7 * k,
          cy - 4 + 18 * k,
        )
      box(cx - 4, cy + 12, 8, 14, '#385c3f')
    } else {
      poly('#ec7944', cx, cy - 34, cx + 36, cy + 23, cx - 36, cy + 23)
      poly(dark, cx, cy - 23, cx + 26, cy + 17, cx - 26, cy + 17)
      box(cx - 2, cy - 9, 5, 13, '#ffba65')
      box(cx - 2, cy + 8, 5, 5, '#ffba65')
    }
    for (let k = 0; k < w * 0.65; k++) {
      let x = r() * w,
        y = 41 + r() * (h - 52)
      if (hypot(cx - x, cy - y) > rad) box(x, y, 1 + r() * 4, 1 + r() * 2, r() > 0.5 ? hi : dark)
    }
    function edge(x, y) {
      if (ice) {
        for (let i = 0; i < 3; i++) {
          let k = x - 10 + i * 9,
            top = y - r() * 20 - 6
          poly('#49638a', k - 7, y + 7, k + 2, top, k + 7, y + 7)
          poly('#b0efff', k - 6, y + 5, k + 2, top, k + 4, y + 6)
          line(k - 3, y - 1, k + 1, top + 2, '#ebffff')
        }
      } else if (forest) {
        oval(x, y + 4, 18, 6, '#203938')
        box(x - 4, y - 15, 8, 20, '#73483c')
        for (let j = 0; j < 3; j++) {
          let a = 17 - j * 3,
            b = y - j * 8
          poly('#1f4537', x - a, b, x, b - 22, x + a, b)
          poly('#3d7153', x - a + 2, b - 4, x, b - 23, x + a - 3, b - 4)
          line(x - a + 5, b - 7, x, b - 22, '#83a05a', 2)
        }
      } else {
        box(x - 12, y - 13, 25, 19, '#291e32')
        box(x - 11, y - 11, 23, 12, '#8b5659')
        stripes(x - 11, y - 8, 22, 6, '#ff923f')
        box(x - 11, y - 11, 23, 2, '#ffbe81')
      }
    }
    for (let x = 10; x < w + 20; x += 25) {
      edge(x, 40)
      edge(x, H === h ? h - 2 : h + 3)
    }
    for (let y = 65; y < h; y += 31) {
      edge(-6, y)
      edge(w + 6, y)
    }
  })
}
function biomeFX() {
  for (let k = 0; k < 52; k++) {
    let x = (k * 163 + time * (stage === 4 ? 19 : 4) + sin(k + time) * 6) % W,
      y = (k * 191 + (stage === 5 ? -1 : 1) * time * (12 + (k % 14)) + H * 1000) % H
    if (stage === 3) box(x, y, k % 3 ? 1 : 2, 2, '#faffffcd')
    if (stage === 4) box(x, y, 3, 1, '#f6c06bb0')
    if (stage === 5) {
      box(x, y, 1, 2, '#ffb74ccc')
      if (k < 10) glow(x, y, 5, '#ff782648')
    }
  }
}
