// Quasar's two orbiting galaxies share one clock with the server. All the
// stars, dust, lens flares and beam trails are drawn locally.
/* SIM START */
function binaryOrbit(t, dir) {
  const a = (dir || 1) * (t * 1.27 + t * t * 0.09),
    r = clamp((6.25 - t) / 1.8, 0, 1)
  return { x: W * 0.405 * r * cos(a), y: H * 0.377 * r * sin(a) }
}
function galaxyPulse(d) {
  const t = p.powerAge,
    x = W / 2,
    y = H / 2
  p.pulse = 0.12
  if (t >= 6.25) {
    if (!p.nova) {
      p.nova = true
      for (const s of G.shots) if (s.enemy) s.life = 0
      explode(x, y, hypot(W, H) * 0.55, 320 * d, '#a977ff')
      shock(x, y, 130, '#77fcff')
      G.shake = 4
      fx('boom')
    }
    return
  }
  const v = binaryOrbit(t, p.powerDir),
    length = max(1, v.x * v.x + v.y * v.y)
  for (const z of G.zs) {
    if (z.hp <= 0) continue
    const dx = z.x - x,
      dy = z.y - y
    const k = clamp((dx * v.x + dy * v.y) / length, -1, 1)
    const core = min(hypot(dx - v.x, dy - v.y), hypot(dx + v.x, dy + v.y)) < z.r + 52
    if (!core && hypot(dx - v.x * k, dy - v.y * k) > z.r + 15) continue
    z.slow = max(z.slow || 0, 0.8)
    damage(z, (core ? 79 : 46) * d)
  }
}
/* SIM END */
function quasarBody(f, run, blink) {
  return sprite('quasar' + [f, run, blink], 76, 66, () => {
    const a = (f * TAU) / 8,
      b = round(sin(a) * 2),
      ice = '#74fcff',
      violet = '#9c78ff',
      pink = '#ff77e0',
      gold = '#ffca69'
    for (const s of [-1, 1]) {
      ctx.save()
      ctx.scale(s, 1)
      // A split mantle of stars and two floating pauldrons.
      poly('#46278f', 0, -32, 21, -24, 31, -5 + b, 17, -10, 15, -1, 0, -12)
      poly('#895af2', 7, -22, 22, -20, 31, -5 + b, 15, -13)
      line(20, -20, 30, -7 + b, s === 1 ? ice : pink, 2)
      star(18, -16, 2, white)
      box(3, -12, 10, 10, '#171842')
      box(5, -9, 9, 6, '#6243b0')
      box(6, -5, 9, 3, ice)
      poly('#181342', 12, -19, 16, -33, 22, -38 + b, 29, -26, 25, -17)
      poly('#7851dc', 14, -24, 21, -36 + b, 28, -26, 23, -21)
      poly(s === 1 ? ice : pink, 15, -27, 21, -36 + b, 25, -30, 21, -31)
      line(16, -22, 26, -27, gold, 2)
      const h = round(sin(a + s) * (run ? 4 : 2))
      ctx.translate(0, h)
      box(18, -21, 10, 12, '#1a1b53')
      box(19, -19, 10, 8, '#7550c0')
      box(20, -18, 8, 3, s === 1 ? ice : pink)
      box(19, -12, 8, 2, '#352368')
      ctx.restore()
    }
    poly('#24245f', -16, -28, 16, -28, 11, -9, 0, -5, -11, -9)
    for (const side of [-1, 1]) {
      line(0, -12, side * 13, -21, violet, 3)
      line(0, -14, side * 12, -22, gold, 2)
    }
    // Helmet, black glass face, luminous eyes and crown stone.
    oval(0, -35, 19, 16, '#322c79')
    oval(-1, -37, 17, 14, '#8156d6')
    oval(-2, -39, 14, 11, '#b582ff')
    oval(1, -33, 16, 12, '#131338')
    oval(1, -34, 15, 10, '#080924')
    for (const s of [-1, 1]) {
      ctx.save()
      ctx.scale(s, 1)
      poly('#50309f', 0, -39, 12, -45, 23, -54 - b, 19, -37, 12, -29, 12, -39, 0, -34)
      poly(s === 1 ? ice : pink, 1, -39, 14, -45, 23, -54 - b, 18, -42, 10, -37)
      line(0, -38, 16, -43, gold, 2)
      line(17, -40, 21, -49, white)
      line(12, -29, 7, -23, violet, 2)
      if (blink) line(4, -31, 10, -32, ice)
      else {
        poly(s === 1 ? ice : pink, 3, -32, 12, -36, 9, -29, 5, -28)
        line(5, -32, 10, -34, white, 2)
      }
      star(12, -46, 2, white)
      ctx.restore()
    }
    poly(gold, 0, -52, 6, -43, 0, -34, -6, -43)
    poly('#2d60f4', 0, -50, 4, -43, 0, -37, -4, -43)
    star(0, -44, 3, ice)
    star(0, -44, 1, white)
    star(0, -18, 5, pink)
    star(0, -18, 3, white)
    box(-4, -24, 1, 1, white)
    box(6, -26, 1, 1, '#afaaff')
  })
}
const quasarAtlas = new Map()
function starDisk(x, y, s, t, style) {
  const f = floor(t * 18) % 40,
    key = style * 40 + f
  if (!quasarAtlas.has(key))
    quasarAtlas.set(
      key,
      make(150, 114, () => {
        const a = (f * TAU) / 40,
          hero = style === 0,
          c = style === 1 ? '#44efff' : '#ff53dd'
        ctx.translate(75, 57)
        glow(0, 0, 58, '#7633fad1')
        glow(0, 0, 39, c + 'ad')
        // Rotate three spiral arms around a tilted accretion disk.
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 39; j++) {
            const u = (i * TAU) / 3 + a + j * 0.082,
              r = 6 + j * 1.33
            const px = r * cos(u),
              py = r * sin(u) * 0.63 - px * 0.4
            const shade = [c, '#9776ff', '#69eaff'][i]
            box(px - 4, py - 3, 8, 7, shade + '32')
            box(px, py, 3, 2, j % 7 ? shade : white)
            if (j % 7 === 0) star(px, py + sin(i + j) * 7, j % 2 ? 2 : 3, white)
          }
        }
        for (const side of [-1, 1]) {
          ctx.save()
          ctx.rotate(side * 0.45)
          ring(0, 0, 56, side === 1 ? '#eb83ff' : '#77faff', 0.36)
          const u = a + side * 2,
            X = 56 * cos(u),
            Y = 20 * sin(u)
          oval(X, Y, 6, 6, '#371a64')
          oval(X, Y - 1, 5, 5, side === 1 ? '#ff60d2' : '#36bdff')
          line(X - 8, Y + 2, X + 8, Y - 2, '#ffeeaa', 2)
          star(X - 2, Y - 3, 2, white)
          ctx.restore()
        }
        if (!hero) {
          ring(0, 0, 16, c, 1, 3)
          oval(0, 0, 14, 14, '#10072e')
          ring(0, 0, 14, white, 1, 2)
          line(-24, 5, 24, -6, c, 3)
          star(0, 0, 8, white)
        }
      }),
    )
  blit(quasarAtlas.get(key), x - 75 * s, y - 57 * s, s)
}
function drawGalaxies(q, t) {
  const x = W / 2,
    y = H / 2
  if (t < 6.25) {
    const v = binaryOrbit(t, q.powerDir)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(atan2(v.y, v.x))
    const r = hypot(v.x, v.y)
    for (const [h, c] of [
      [29, '#7541ff35'],
      [13, '#f952ed69'],
      [5, '#73eaff'],
      [2, white],
    ])
      box(-r, -h / 2, 2 * r, h, c)
    for (let i = 0; i < 14; i++)
      star(r * (2 * ((i / 14 + t * 0.75) % 1) - 1), sin(i + t * 6) * 10, 2, white)
    ctx.restore()
    const s = min(1, t * 3) * (1 + 0.09 * sin(t * 6))
    starDisk(x + v.x, y + v.y, s, t, 1)
    starDisk(x - v.x, y - v.y, s, t, 2)
  } else {
    const r = clamp((t - 6.25) / 1.75, 0, 1),
      d = hypot(x, y)
    ctx.save()
    ctx.globalAlpha *= 1 - r
    glow(x, y, 180, '#b548ffdd')
    for (let i = 0; i < 28; i++) {
      const a = (i * TAU) / 28 + t * 0.37
      const l = (0.09 + r) * (i % 2 ? 0.67 : 1) * d
      line(
        x + cos(a) * l * 0.68,
        y + sin(a) * l * 0.68,
        x + cos(a) * l,
        y + sin(a) * l,
        i % 2 ? '#ff9bfd' : '#75faff',
        2,
      )
      star(x + cos(a) * l, y + sin(a) * l, 4, white)
    }
    ring(x, y, (0.08 + r) * d, '#cd94ff', 1, 3)
    ring(x, y, (0.1 + r) * d, '#90fffe', 1, 2)
    starDisk(x, y, 1.5 + r, t, 2)
    ctx.restore()
  }
}
