// Pixel accessories use the same origin as the character's feet.
function drawHat(i, x, y, s, t, wearer = sel) {
  if (wearer === 18 || wearer === 19) y -= 7 * s
  if (wearer >= 21) y -= flightLift(wearer) * s
  if (wearer === 29) y -= 13 * s
  if (wearer === 30) y -= 23 * s
  if (wearer === 28) y -= 37 * s
  if (wearer === 27) y -= 27 * s
  if (wearer === 23) y -= 7 * s
  if (wearer >= 21) {
    y -= 9 * s
    s *= 1.2
  }
  if (i >= 14 && i <= 20) return festivalHat(i - 14, x, y - 34 * s, s, t)
  if (!hatLevels[i - 1] && i !== 1 && i !== 2) return
  ctx.save()
  ctx.translate(screenPixel(x), screenPixel(y - 34 * s))
  ctx.scale(s, s)
  const k = hatLevels[i - 1],
    p = round(sin(t * 4) * 1.5),
    c = qualityColor[k]
  if (k > 2) glow(0, -6, 17, c + '55')
  if (i >= 11) spiritHat(i, t)
  if (i === 1) {
    oval(0, -1, 11, 5, '#aa3b40')
    box(-11, -2, 22, 4, '#ff624d')
    box(-1, 1, 17, 2, '#ffc560')
    star(3, -1, 2, white)
  }
  if (i === 2) {
    oval(0, -1, 10, 6, '#187e67')
    line(0, -4, 1, -11, '#8df237', 2)
    oval(-3, -11, 4, 2, '#6dcc5c')
    oval(4, -12, 4, 2, '#cffa60')
    box(-10, 1, 21, 2, '#aafa55')
  }
  if (i === 3) {
    box(-12, -2, 25, 3, '#4d394a')
    for (let x of [-6, 6]) {
      oval(x, -1, 6, 5, '#69263e')
      oval(x, -2, 5, 4, '#f69733')
      oval(x, -2, 4, 3, '#38bdf0')
      box(x - 2, -4, 3, 1, white)
    }
  }
  if (i === 4) {
    for (let d of [-1, 1]) {
      ctx.save()
      ctx.scale(d, 1)
      poly('#ff7e40', 1, 2, 10, -12, 12, 2)
      poly('#ffdfb7', 5, -1, 9, -8, 9, 1)
      ctx.restore()
    }
    oval(0, 0, 7, 4, white)
    box(-4, 0, 9, 1, ink)
  }
  if (i === 5) {
    box(-8, -13, 17, 14, '#391e63')
    box(-7, -13, 15, 3, '#8461cb')
    box(-8, -6, 17, 3, '#e45c8e')
    oval(0, 0, 14, 3, '#2a183b')
    star(6, -6, 4, sun)
  }
  if (i === 6) {
    oval(0, -5 + p, 10, 8, c)
    oval(3, -8 + p, 9, 7, '#493169')
    star(8, -8 + p, 4, sun)
    star(-11, -8 - p, 2, white)
  }
  if (i === 7)
    for (let d of [-1, 1]) {
      ctx.save()
      ctx.scale(d, 1)
      poly('#ff3b93', 6, 1, 15, -12, 13, 3)
      poly('#81ffed', 9, 0, 14, -11, 12, 0)
      star(14, -11 + p, 2, white)
      ctx.restore()
    }
  if (i === 8) {
    ring(0, -8 + p, 14, sun, 0.3, 2)
    for (let j = -1; j <= 1; j++) oval(j * 7, -4 + p, 5, 3, white)
    star(11, -9 + p, 3, '#ff88d1')
  }
  if (i === 9) {
    for (let j = -2; j <= 2; j++) {
      const h = round(10 + sin(j + t * 4) * 4)
      poly(chroma(6, j), 6 * j - 3, 0, 6 * j, -h, 6 * j + 3, 0)
      star(6 * j, -h, 2, white)
    }
    box(-14, 0, 29, 2, c)
  }
  if (i === 10) {
    oval(0, -8 + p, 9, 9, '#f7f5ff')
    oval(0, -8 + p, 8, 8, ink)
    ctx.save()
    ctx.rotate(-0.3)
    for (let j = 0; j < 4; j++) ring(2, -7 + p, 12 + j * 2, chroma(7, j), 0.24)
    ctx.restore()
    for (let j = 0; j < 6; j++) star(18 * sin(t * 2 + j), -7 + 8 * cos(t * 2 + j), 2, chroma(7, j))
  }
  ctx.restore()
}
function specialPet(i, f, c, d) {
  const a = white
  // Ears, fins, wings, stems and tails use a separate animation frame.
  if (i >= 21) return spiritPet(i, f)
  if (i === 8) {
    oval(0, -7, 7, 6, c)
    box(-6, -5, 12, 2, d)
    for (let x of [-5, 3]) box(x, -9, 2, 2, ink)
    box(-2, -3, 5, 1, a)
    return
  }
  if (i === 9) {
    oval(0, -9, 9, 8, d)
    oval(0, -10, 8, 6, c)
    for (let x of [-6, -2, 2, 6]) line(x, -6, x + f * 2 - 1, 0, c, 2)
  }
  if (i === 10) {
    box(-9, -14, 19, 13, d)
    box(-8, -13, 17, 9, c)
    line(0, -14, 0, -20, d)
    star(0, -20, 2, sun)
    box(-6, -10, 13, 5, ink)
  }
  if (i === 11) {
    oval(0, -8, 8, 6, c)
    poly(d, -6, -8, -14, -16 + f * 3, -13, -3)
    box(4, -14, 3, 3, d)
    box(-6, -9, 2, 7, a)
  }
  if (i === 12) {
    for (let s of [-1, 1]) oval(5 * s, -13 - f * 2, 4, 5, a)
    oval(0, -7, 8, 6, c)
    box(-5, -13, 3, 12, d)
    box(1, -13, 2, 12, d)
  }
  if (i === 13) {
    for (let s of [-1, 1]) {
      poly(d, s * 4, -8, s * 14, -17 + f * 6, s * 11, -3)
      poly(c, s * 3, -12, s * 9, -20, s * 8, -9)
    }
    oval(0, -7, 8, 7, c)
  }
  if (i === 14) {
    oval(0, -7, 8, 6, c)
    for (let s of [-1, 1]) for (let h of [0, 4, 8]) line(6 * s, -5 - h, 12 * s, -3 - h - f * 2, d, 2)
    box(-3, -4, 6, 1, d)
  }
  if (i === 15) {
    box(-5, -13, 11, 13, c)
    oval(0, -14, 11, 7, d)
    oval(0, -16, 9, 4, c)
    for (let x of [-6, 0, 5]) oval(x, -16 + f, 2, 2, a)
  }
  if (i === 16) {
    for (let s of [-1, 1]) {
      oval(9 * s, -12, 4 + f, 7, c)
      oval(8 * s, -4, 4, 4, d)
      star(s * 10, -12, 2, a)
    }
    oval(0, -8, 6, 6, d)
  }
  if (i === 17) {
    oval(0, -8, 8, 8, c)
    oval(0, -8, 6, 6, d)
    ring(0, -8, 13, a, 0.32)
    star(12, -7 + f, 3, sun)
  }
  if (i === 18) {
    poly(d, -9, -3, -6, -21, 0, -15, 6, -23, 9, -3)
    oval(0, -7, 8, 6, c)
    star(0, -16, 3, a)
    for (let x of [-8, 8]) star(x, -6 - f * 2, 2, sun)
  }
  if (i === 19) {
    for (let s of [-1, 1]) {
      poly(d, s * 4, -5, s * 12, -21 + 5 * f, s * 13, -7, s * 5, -3)
      line(s * 5, -6, s * 11, -15 + 4 * f, c, 2)
    }
    oval(0, -7, 7, 7, c)
    poly(a, -3, -5, 3, -5, 0, -1)
    star(0, -15, 4, sun)
  }
  if (i === 20) {
    for (let j = 0; j < 8; j++)
      star(cos(j * 0.785 + f) * 10, -10 + sin(j * 0.785 + f) * 10, 3, spectra[7][j % 7])
    oval(0, -9, 8, 7, d)
    oval(0, -8, 6, 4, ink)
    star(0, -17, 3, c)
  }
  for (let x of [-4, 2]) {
    box(x, -9, 2, 3, [10, 16, 17, 20].includes(i) ? a : ink)
    box(x, -9, 1, 1, a)
  }
}
function rareBurst(x, y, i, t) {
  const rank = levels[i - 1]
  const radius = (24 + rank * 8) * sqrt(t),
    n = 7 + rank * 2
  const col = chroma(i),
    spin = ((i % 3) - 1) * t * 1.17
  ctx.save()
  ctx.translate(screenPixel(x), screenPixel(y))
  if (rank >= 3) {
    glow(0, 0, 44, col + '88')
    ring(0, 0, radius * 0.87, col, i % 2 ? 0.55 : 1)
  }
  if (rank >= 5) {
    for (let k = 0; k < 3; k++)
      ring(0, 0, radius * (0.49 + k * 0.22), chroma(i, k), 0.5 + sin(t * 3 + k) * 0.23, 2)
    star(0, 0, round(28 * (1 - t)), white)
  }
  for (let j = 0; j < n; j++) {
    const a = (TAU * j) / n + spin,
      r = radius * (1 - (j % 2) * 0.17),
      u = cos(a) * r,
      v = sin(a) * r,
      h = chroma(i, j)
    switch (i) {
      case 8:
        oval(u, v - t * 8, 3, 2, h)
        break
      case 9:
        ring(u, v, 3 + (j % 4), h)
        break
      case 10:
        box(u, v, 4, 4, h)
        box(u - 2, v - 2, 2, 2, white)
        break
      case 11:
        line(u, v + 9 * t, u + 4, v - 2, h, 2)
        break
      case 12:
        star(u, v * 1.2, 3, h)
        break
      case 13:
        line(u * 0.47, v * 0.47, u, v, h, 2)
        star(u, v, 2, white)
        break
      case 14:
        poly(h, u - 4, v, u, v - 6, u + 4, v, u, v + 6)
        break
      case 15:
        oval(u, v - 13 * t, 4, 2, h)
        box(u - 1, v - 5 - 13 * t, 2, 4, white)
        break
      case 16:
        line(u, v, u + cos(a + 1.7) * 9, v + sin(a + 1.7) * 9, h, 3)
        star(u, v, 2, white)
        break
      case 17:
        star(u, v * 0.62, 5, h)
        line(u, v * 0.62, u * 0.8, v * 0.4, white)
        break
      case 18:
        poly(h, u, v, u * 0.65 - 4, v * 0.65, u * 0.65 + 5, v * 0.65)
        star(u, v, 3, white)
        break
      case 19:
        line(u, v, u - 8, v - 16, h, 3)
        star(u, v, 5, white)
        break
      case 20:
        line(u, v, cos(a + (TAU * 3) / n) * r, sin(a + (TAU * 3) / n) * r, h)
        star(u, v, 5, h)
        star(u, v, 2, white)
        break
    }
  }
  ctx.restore()
}
