function wordmark() {
  const letters = {
    D: ['1111110', '1111111', '1100011', '1100011', '1100011', '1100011', '1100011', '1111111', '1111110'],
    E: ['1111111', '1111111', '1100000', '1111110', '1111110', '1100000', '1100000', '1111111', '1111111'],
    A: ['0111110', '1111111', '1100011', '1100011', '1111111', '1111111', '1100011', '1100011', '1100011'],
    S: ['0111111', '1111111', '1100000', '1111110', '0111111', '0000011', '0000011', '1111111', '1111110'],
    H: ['1100011', '1100011', '1100011', '1111111', '1111111', '1100011', '1100011', '1100011', '1100011'],
    I: ['1111', '1111', '1111', '1111', '1111', '1111', '1111', '1111', '1111'],
    F: ['1111111', '1111111', '1100000', '1111110', '1111110', '1100000', '1100000', '1100000', '1100000'],
    T: [
      '11111111',
      '11111111',
      '00011000',
      '00011000',
      '00011000',
      '00011000',
      '00011000',
      '00011000',
      '00011000',
    ],
  }
  let c = make(288, 54, () => {
    let o = 6,
      random = seeded(179)
    for (let l of 'DEADSHIFT') {
      let a = letters[l]
      for (let y = 0; y < 9; y++)
        for (let x = 0; x < a[y].length; x++)
          if (a[y][x] == 1) {
            let X = o + x * 4,
              Y = 5 + y * 4
            box(
              X,
              Y,
              4,
              4,
              [
                '#fff784',
                '#ffea57',
                '#ffe54a',
                '#ffdb39',
                '#ffca2f',
                '#ffb51c',
                '#ffa019',
                '#ff8c16',
                '#ff7815',
              ][y],
            )
            if (a[y - 1]?.[x] != 1) box(X, Y, 4, 2, y < 3 ? '#fffcca' : '#fff16b')
            if (a[y + 1]?.[x] != 1) box(X, Y + 3, 4, 1, '#ed4815')
            if (a[y][x - 1] != 1) box(X, Y, 1, 3, y < 4 ? '#fff887' : '#ffc03c')
            if (a[y][x + 1] != 1) box(X + 3, Y + 1, 1, 3, y < 4 ? '#ffbf27' : '#fa6015')
            if (random() < 0.12 && y >= 4) box(X + 1, Y + 2, 2, 2, '#ff8b1b')
            if (y == 8 && random() < 0.2) {
              box(X + 1, Y, 2, 2, '#f7560a')
              box(X, Y + 2, 2, 2, '#be3c13')
            }
          }
      o += 4 + 4 * a[0].length
    }
  })
  return outline(
    make(c.width, c.height, () => {
      for (let i = 6; i > 0; i--) {
        blit(c, 0, i)
        ctx.globalCompositeOperation = 'source-atop'
        box(0, 0, c.width, c.height, i > 4 ? '#622038' : '#aa2f21')
        ctx.globalCompositeOperation = 'source-over'
      }
      blit(c, 0, 0)
    }),
    '#110d23',
    4,
  )
}
let logo = wordmark()
function city(w, hh) {
  let r = seeded(1769),
    X = w / 2
  return make(w, hh, () => {
    box(0, 0, w, 206, grad(0, 180, '#211546', '#53317d', '#9b4e99', '#eb6e90', '#ff9b6f', '#ffcd79'))
    for (let i = 0; i < 125; i++) {
      let x = r() * w,
        y = r() * 106
      if (i % 19 === 1) star(x, y, 1, '#ffd4bf')
      else box(x, y, 1, 1, '#ffcfca88')
    }
    let sx = round(X - min(205, w * 0.349)),
      sy = 136
    glow(sx, sy, 100, '#ff905dce')
    oval(sx, sy, 31, 31, '#ffed94')
    oval(sx, sy - 2, 30, 29, '#fff7b7')
    for (let i = 0; i < 7; i++) box(sx - 34, sy + i * 4, 68, 1 + floor(i * 0.26), '#ffb479')
    function cloud(x, y, l, top, c) {
      for (let i = 0; i < 7; i++) {
        let a = round(x + l * r() * 0.78),
          b = round(y - r() * l * 0.09),
          width = round((0.12 + 0.17 * r()) * l)
        box(a - 2, b + 1, width + 4, y - b + 1, top)
        box(a, b - 1, width, y - b + 2, top)
        box(a, b, width, y - b, c)
      }
      box(x, y - 1, l, 2, c)
      box(x - 6, y, l + 12, 1, top)
      box(x + 7, y + 3, l * 0.7, 1, top)
    }
    for (let i = 0; i < w / 32; i++) {
      let y = floor(r() * 83 + 39)
      cloud(
        r() * (w + 100) - 95,
        y,
        round(r() * 76 + 24),
        y > 90 ? '#ffab87' : '#d16aa2',
        y > 90 ? '#f07b92' : '#97468e',
      )
    }
    for (let f of [-1, 1]) {
      for (let i = 0; i < 4; i++)
        cloud(f == -1 ? -70 + r() * 45 : w - 80 + r() * 70, round(r() * 32 + 50), 120, '#be5e9c', '#79408a')
    }
    for (let l = 0; l < 3; l++) {
      let cols = [
        ['#b45a89', '#e67a87', '#fca481'],
        ['#6e4179', '#90508c', '#e87b93'],
        ['#362957', '#513475', '#9a5091'],
      ][l]
      for (let x = -10; x < w; ) {
        let a = ceil(r() * (9 + l * 7)) + 6 + 4 * l,
          y = floor(139 + r() * 20 + l * 13 - min(1, (abs(x - X) / w) * 2) ** 4 * 35)
        box(x, y, a, 190 - y, cols[0])
        box(x, y, a, 1, cols[2])
        box(x + (x < X ? a - 4 : 0), y + 1, 4, 186 - y, cols[1])
        if (r() < 0.65) {
          box(x + 3, y - 4, a * 0.5, 5, cols[0])
          box(x + 5, y - 7, 2, 4, cols[0])
        }
        if (r() < 0.24) {
          box(x + 3, y - 13, 1, 14, cols[0])
          box(x + 3, y - 13, 1, 1, '#ff9a8c')
        }
        for (let xx = x + 2; xx < x + a - 2; xx += 4)
          for (let yy = y + 4; yy < 188; yy += 5)
            if (r() < 0.52) box(xx, yy, 2, l > 0 ? 3 : 2, r() < 0.21 ? '#ffae77' : cols[1])
        x += a + 1
      }
    }
    function tower(x, y, c) {
      for (let f of [-1, 1]) {
        line(x + f * 8, y, x + f * 10, y + 34, c, 2)
        line(x + f * 9, y + 2, x - f * 9, y + 24, c)
        box(x + f * 9, y + 2, 1, 29, c)
      }
      box(x - 13, y - 19, 27, 20, c)
      poly(c, x - 17, y - 19, x - 2, y - 27, x + 2, y - 27, x + 18, y - 19)
      box(x - 14, y - 19, 30, 2, c)
      box(x - 15, y - 1, 31, 2, c)
      box(x - 17, y + 2, 36, 2, c)
      box(x + 8, y - 16, 3, 15, '#6c3969')
      box(x + 12, y - 16, 1, 15, '#a65377')
      box(x - 14, y - 8, 29, 2, c)
      line(x - 2, y - 27, x + 15, y - 20, '#ab5b83')
      box(x - 1, y - 31, 2, 6, c)
    }
    let side = '#231d41'
    tower(w * 0.885, 137, '#342047')
    function building(x, y, a) {
      box(x, y, a, 190 - y, side)
      box(x - 2, y, a + 4, 3, '#1d1936')
      box(x - 2, y, a + 4, 1, '#955484')
      for (let u = x + 3; u < x + a - 3; u += 7)
        for (let v = y + 6; v < 183; v += 9) {
          box(u, v, 4, 6, r() < 0.2 ? '#dc7376' : '#452555')
          box(u, v + 2, 4, 1, side)
        }
    }
    building(round(w * 0.812), 148, 80)
    building(-4, 143, w * 0.122)
    building(w - 20, 106, 34)
    let ax = round(0.16 * w),
      ay = 157
    building(ax - 18, ay, 36)
    for (let i = 0; i < 5; i++) {
      let a = 11 - i * 2,
        y = ay - i * 11
      line(ax - a, y, ax + a - 2, y - 11, side)
      line(ax + a, y, ax - a + 2, y - 11, side)
      line(ax - a, y, ax - a + 2, y - 11, side, 2)
      line(ax + a, y, ax + a - 2, y - 11, side, 2)
      box(ax - a, y, a * 2 + 1, 1, side)
    }
    box(ax, 87, 1, 24, side)
    box(ax - 3, 99, 7, 3, side)
    box(ax - 2, 92, 5, 1, side)
    box(ax, 88, 1, 2, '#ffa781')
    for (let f of [-1, 1]) {
      ctx.save()
      if (f == 1) {
        ctx.translate(w, 0)
        ctx.scale(-1, 1)
      }
      let a = round(min(42, w * 0.073)),
        y = f < 0 ? 94 : 82
      box(a, y - 9, 4, 108, '#1b152f')
      box(a + 3, y, 1, 100, '#81416a')
      for (let i of [0, 10]) {
        box(a - 10, y + i, 24, 2, ink)
        for (let j of [-8, -4, 5, 9]) {
          box(a + j, y + i - 4, 2, 4, ink)
          box(a + j - 1, y + i - 3, 4, 1, side)
        }
      }
      for (let k of [0, 3, 11]) {
        for (let x = -2; x <= a + 9; x++) {
          let t = x / (a + 9),
            b = (1 - t) * (-20 - k * 2) + sin(t * Math.PI) * 7
          box(x, y - 2 + k + b, 1, 2, ink)
        }
        let end = round(w * (f < 0 ? 0.24 : 0.2))
        for (let x = a + 7; x < end; x++) {
          let t = (x - a - 7) / (end - a - 7)
          box(x, y - 3 + k + t * (151 - y) + sin(t * 3.1) * (15 + k / 2), 1, 2, side)
        }
      }
      ctx.restore()
    }
    // Parapet and tiles
    box(0, 180, w, hh - 180, '#161328')
    box(0, 182, w, 13, '#322242')
    box(0, 183, w, 1, '#ad5674')
    box(0, 186, w, 2, '#1c1831')
    for (let i = 0; i < w; i += 24) {
      box(i, 182, 2, 15, ink)
      box(i + 2, 183, 1, 4, '#563055')
    }
    box(0, 196, w, hh - 196, grad(196, 350, '#644063', '#362849', '#211c38', '#17152d', '#100f21'))
    glow(X, 195, 180, '#ea62752c')
    for (let y = 196; y < hh; y += 9 + (y - 196) * 0.26) {
      box(0, y, w, 2, '#120e285e')
      box(0, y + 2, w, 1, '#d085aa21')
      for (let i = 0; i < w / 12; i++) {
        let x = round(r() * w),
          yy = y + 3 + floor(r() * (5 + (y - 196) * 0.2))
        box(x, yy, 2 + r() * 6, 1, r() < 0.56 ? '#130e222f' : '#e58cac18')
      }
    }
    for (let i = -20; i <= 20; i++) {
      line(X + i * 27, 196, X + i * 104, hh, '#0f0b223e', 2)
      line(X + i * 27 + 2, 196, X + i * 104 + 2, hh, '#ed8fb015')
    }
    for (let f of [-1, 1]) {
      ctx.save()
      if (f == 1) {
        ctx.translate(w, 0)
        ctx.scale(-1, 1)
      }
      let ww = min(w * 0.19, 128)
      for (let i = 0; i < ww; i += 22) {
        box(i, 169, 2, 21, ink)
        box(i, 169, 2, 1, '#bc647c')
        box(i, 171, 22, 2, ink)
        box(i, 177, 22, 1, ink)
      }
      for (let i = 0; i < ww; i += 12) {
        box(i, 188, 10, 5, ink)
        for (let j = 0; j < 5; j++) box(i + 4 - j, 188 + j, 5, 1, '#b26b52')
      }
      let m = round(min(58, w * 0.094))
      box(-10, 172, m + 12, 45, ink)
      box(0, 173, m, 40, '#403256')
      box(0, 173, m, 2, '#c56c87')
      box(0, 178, m - 3, 33, '#2c2746')
      for (let i = 0; i < 5; i++) {
        box(0, 182 + i * 5, m - 7, 4, ink)
        box(0, 182 + i * 5, m - 7, 1, '#50405d')
      }
      box(m - 25, 165, 15, 7, side)
      box(m - 27, 164, 19, 3, ink)
      box(m - 27, 164, 19, 1, '#f48881')
      function crate(x, y, b) {
        box(x - 3, y + b - 2, b + 6, 5, '#1b142f')
        box(x, y, b, b, ink)
        box(x + 2, y + 2, b - 4, b - 4, '#5c394f')
        box(x + 2, y + 2, b - 4, 2, '#ad5c68')
        box(x + 5, y + 6, b - 10, b - 10, '#2c213e')
        for (let i = 0; i < 3; i++) box(x + 6 + i * 6, y + 8, 5, b - 14, '#442a43')
        line(x + 5, y + 5, x + b - 9, y + b - 9, '#744056', 4)
        line(x + 5, y + 5, x + b - 8, y + b - 8, '#ac5960')
        for (let i of [3, b - 6]) for (let j of [4, b - 5]) box(x + i, y + j, 2, 2, '#281e36')
      }
      crate(m - 17, 196, 31)
      crate(m - 45, 202, 28)
      ctx.restore()
    }
  })
}
function menuSize() {
  let mobile = W < 425,
    scale = min(1, (W - 10) / 355)
  return {
    mobile,
    step: round(115 * scale),
    y: mobile ? 207 : 209,
    s: mobile ? clamp(W / 170, 0.9, 1.85) : 2,
  }
}
function drawHome() {
  blit(sky, 0, 0)
  for (let j = 0; j < 3; j++) {
    const x = ((time * 6 + j * 130) % (W + 100)) - 50,
      y = 124 + j * 14
    ctx.globalAlpha = 0.25
    poly('#ffbfd0', x - 43, y, x - 26, y - 2, x + 12, y - 2, x + 24, y)
    ctx.globalAlpha = 1
  }
  let cx = round(W / 2),
    { mobile, step, y, s } = menuSize()
  // A small air taxi traces the skyline.
  let ax = round((time * 24 + W * 0.4) % (W + 110)) - 50,
    ay = 144 + round(sin(time * 1.4) * 2)
  box(ax - 2, ay - 2, 14, 4, ink)
  box(ax + 3, ay - 4, 7, 3, '#46314f')
  box(ax + 7, ay - 3, 3, 2, '#6ffbff')
  line(ax - 14, ay, ax - 3, ay, '#ffba6577')
  box(ax, ay - 1, 2, 2, sun)
  let tx = round(W * 0.16)
  glow(tx, 88, 6, '#ff3e76ba')
  box(tx, 88, 1, 1, sin(time * 4) > 0 ? '#ffefc3' : '#e95468')
  for (let i = 0; i < 8; i++) {
    let x = ((W * 0.61 + i * 7 + time * 4.8) % (W + 86)) - 25,
      y = 115 - abs(i - 4) * 2.25 + sin(time * 1.7 + i) * 2
    let d = round(sin(time * 6 + i) * 1.5)
    line(x - 3, y + d, x, y + 1, '#422146')
    line(x, y + 1, x + 3, y + d, '#422146')
  }
  for (let i = 0; i < 42; i++) {
    let x = (i * 93 + time * (3 + (i % 3))) % W,
      y = 265 - ((i * 136 + time * (3 + (i % 5))) % 155)
    ctx.globalAlpha = 0.45 + 0.35 * sin(time * 2 + i)
    box(x, y, 1 + (i % 4 == 0), 1, '#ffcd6b')
    ctx.globalAlpha = 1
  }
  let ls = W < 365 ? min(0.92, (W - 12) / logo.width) : min(1.245, (W - 147) / logo.width),
    ly = W < 365 ? max(39, 91 - logo.height * ls) : round(13 + (1.245 - ls) * 25)
  blit(logo, cx - (logo.width * ls) / 2, ly, ls)
  for (let [x, v, phase] of [
    [-115, 6, 0],
    [76, 23, 3],
    [-4, 38, 2],
    [136, 5, 4],
  ]) {
    let a = max(0, sin(time * 2 + phase))
    if (a > 0.3) star(cx + x * ls, ly + v * ls, round(a * 3), '#fffde2')
  }
  const shown = min(3, heroes.length - (owns(29) ? 0 : 1) - pageIndex * 3)
  for (let i = 0; i < shown; i++) {
    let id = pageIndex * 3 + i,
      on = sel === id,
      x = cx + (i - (shown - 1) / 2) * step,
      f = i === 2 ? -1 : 1
    let mix = clamp((time - changed) * 5.2, 0, 1),
      ease = mix * mix * (3 - 2 * mix),
      weight = (on ? ease : 0) + (id === lastSel ? 1 - ease : 0)
    let sz = (id >= 21 ? 0.76 : 1) * s * (0.88 + 0.2 * weight) * (mobile ? 0.97 : 1),
      w = round(min(step * 0.462, sz * 25)),
      c = heroes[id].color
    let lift = on ? round(4 * sin(mix * 3.142) + 1.6 * sin(time * 3)) : 1
    oval(x, y + 2, w + 4, 9, '#140d24')
    oval(x, y + 1, w + 2, 8, on ? '#b74d23' : '#362143')
    oval(x, y, w + 2, 8, on ? '#ffbb15' : '#714464')
    oval(x, y, w, 7, on ? '#fff684' : '#926284')
    oval(x, y, w - 3, 6, on ? '#ea7923' : '#462a50')
    oval(x, y, w * 0.64, 4, '#271432')
    if (on) {
      glow(x, y - 4, w + 15, '#ffad1440')
      for (let k = 0; k < 12; k++) {
        let t = (time * 0.51 + k * 0.217) % 1,
          u = x + (k % 2 == 0 ? 1 : -1) * (0.32 + 0.67 * abs(sin(76 * k))) * w
        ctx.globalAlpha = 1 - t
        box(u, y - 3 - t * 44, 1.3, 2, '#ffea4e')
        ctx.globalAlpha = 1
      }
      let y1 = y - (id >= 21 ? 58 : 42) * sz - 10 - lift + round(sin(time * 4) * 1.6)
      for (let j = 0; j < 3; j++) {
        let q = [ink, sun, '#fff889'][j]
        for (let k = 0; k < 6 - j; k++) box(x - 7 + k + j, y1 + k + j, 15 - k * 2 - j * 2, [6, 4, 1][j], q)
      }
      for (let k of [-1, 1]) star(x + k * 0.82 * w, y - 15 + sin(time * 3 + k) * 4, 2, '#fff365')
    }
    if (on) paintPet(account().pet, x - w * 0.67, y - 4, sz * 0.77, time)
    hero(id, x, y - 2 - lift, sz, time + i * 1.93, f, false, 0.12 + 0.022 * sin(time * 4 + i))
    if (on && account().hat) drawHat(account().hat, x, y - 2 - lift, sz, time)
  }
}
