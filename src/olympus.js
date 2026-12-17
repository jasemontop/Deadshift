/* SIM START */
// The impact grid comes from the cast clock on both ends. No storms or bolts
// need to be streamed as extra projectiles, even with multiple casters.
function olympianStrike(beat, i) {
  const a = (i * TAU) / 6 + beat * 0.67
  return { x: W * (0.5 + 0.38 * cos(a)), y: H * (0.53 + 0.35 * sin(a)) }
}
function olympianPulse(d) {
  const t = p.powerAge,
    beat = floor(t * 2)
  p.pulse = 0.06
  if (p.stormBeat === beat) return
  p.stormBeat = beat
  const finish = beat >= 18
  const strikes = Array.from({ length: 6 }, (_, i) => olympianStrike(beat, i))
  for (const z of G.zs) {
    if (z.hp <= 0) continue
    const direct = finish || strikes.some((a) => near(a, z, z.r + W * 0.15)) || near(p, z, 84)
    if (direct) {
      z.plates = 0
      z.freeze = max(z.freeze || 0, 0.55)
    }
    damage(z, (finish ? 7400 : direct ? 1050 : 170) * d, false, direct)
  }
  for (const q of [G.host || p, ...G.friends])
    if (q.hp > 0 && !q.observer) {
      q.inv = max(q.inv, 0.55)
      if (beat === 18) heal(q.maxhp, q)
    }
  if (beat === 18) {
    G.shake = 4
    fx('boom')
  }
}
/* SIM END */
function olympianBody(f, run, blink) {
  return sprite(
    'zeus' + [f, run, blink],
    98,
    94,
    () => {
      const gold = '#ffbc32',
        lemon = '#fff5ae',
        copper = '#bb5c23',
        blue = '#234194',
        sky = '#67ddff',
        stone = '#9dadde',
        shade = '#52649c',
        skin = '#d8844f',
        light = '#ffc580',
        sway = round(sin((f * TAU) / 8) * (run ? 6 : 3))
      // Windblown cloak, split at the gold clasp.
      poly(blue, -20, -36, 17, -31, 26, -16, 32 + sway, -5, 10, -10, -12, -3, -39 + sway, -1, -29, -21)
      poly('#5677ec', -23, -31, -8, -29, -16, -9, -36 + sway, -4, -26, -17)
      line(-36 + sway, -3, -14, -8, gold, 2)
      for (const s of [-1, 1]) {
        ctx.save()
        ctx.scale(s, 1)
        const stride = run ? s * sway : 0
        box(4, -15, 8, 12 + stride * 0.5, skin)
        box(3, -8 + stride * 0.5, 11, 6, gold)
        box(4, -7 + stride * 0.5, 8, 2, lemon)
        box(3, -4 + stride * 0.5, 13, 3, copper)
        poly(stone, 0, -23, 13, -21, 18, -9, 2, -6)
        line(2, -9, 16, -11, gold, 2)
        poly(white, 0, -22, 7, -21, 11, -12, 5, -11)
        oval(17, -30, 9, 9, copper)
        oval(17, -32, 9, 8, gold)
        line(11, -36, 22, -36, lemon, 2)
        oval(18, -31, 4, 4, blue)
        star(18, -31, 3, sky)
        ctx.restore()
      }
      poly(light, -14, -37, 14, -37, 10, -19, -11, -19)
      poly(white, 10, -37, 18, -34, -7, -18, -15, -21)
      line(-12, -21, 14, -36, stone, 2)
      box(-13, -21, 26, 5, copper)
      box(-13, -21, 26, 2, gold)
      // Face framed by curls, beard and a two-sided laurel.
      oval(-1, -50, 22, 21, shade)
      for (let i = 0; i < 12; i++) {
        const a = (i * TAU) / 12,
          x = round(18 * cos(a)),
          y = round(-51 + 16 * sin(a))
        oval(x, y, 7, 7, stone)
        oval(x, y - 2, 6, 5, white)
      }
      oval(1, -49, 16, 14, skin)
      box(-11, -57, 26, 13, light)
      for (const s of [-1, 1]) {
        ctx.save()
        ctx.scale(s, 1)
        poly(stone, 0, -41, 16, -46, 17, -35, 11, -36, 12, -29, 6, -31, 0, -23)
        poly(white, 0, -40, 11, -42, 13, -36, 8, -37, 7, -32, 4, -33, 0, -26)
        line(3, -50, 12, -53, shade, 3)
        line(3, -52, 12, -55, white, 3)
        if (!blink) {
          box(4, -48, 9, 4, blue)
          box(5, -48, 7, 3, sky)
          box(6, -48, 5, 2, white)
        }
        for (let i = 0; i < 4; i++) {
          const x = 4 + i * 5,
            y = -59 - i * 2
          poly(gold, x, y + 2, x + 2, y - 7, x + 5, y - 3, x + 9, y - 9, x + 6, y + 1)
          line(x + 2, y, x + 6, y - 5, lemon, 2)
        }
        ctx.restore()
      }
      poly(gold, 0, -73, 7, -62, 0, -55, -7, -62)
      poly(blue, 0, -69, 4, -62, 0, -58, -4, -62)
      star(0, -63, 3, sky)
      box(-2, -43, 5, 2, skin)
      line(-3, -40, 5, -40, shade)
    },
    '#12162f',
  )
}
function olympianBolt(x, y, u, v, seed, width = 1) {
  const dx = u - x,
    dy = v - y
  ctx.beginPath()
  ctx.moveTo(x, y)
  for (let j = 1; j < 9; j++) {
    const n = 0.072 * sin(41 * j + seed * 7)
    ctx.lineTo(round(x + (dx * j) / 9 + dy * n), round(y + (dy * j) / 9 - dx * n))
  }
  ctx.lineTo(u, v)
  for (const [size, c] of [
    [7, '#5160ff77'],
    [3, '#46efff'],
    [1, '#ffffff'],
  ]) {
    ctx.strokeStyle = c
    ctx.lineWidth = width * size
    ctx.stroke()
  }
}
function olympianAura(x, y, s, t, dir, run) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s * dir, s)
  glow(0, -39, 91, '#319fff99')
  ring(0, -43, 44, '#ffbd3e', 1, 2)
  ring(0, -43, 47, '#fff5a1')
  for (let i = 0; i < 12; i++) {
    const a = t * 0.65 + (i * TAU) / 12
    const u = cos(a),
      v = sin(a)
    line(u * 46, -43 + v * 46, u * 52, -43 + v * 52, '#ffc633', 2)
    star(u * 53, -43 + v * 53, i % 3 ? 1 : 3, white)
  }
  if (!reducedFX) {
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      const lift = sin(t * 3 + side * 0.45) * (run ? 8 : 5)
      for (let i = 0; i < 4; i++) {
        const u = 75 - i * 6,
          v = -73 + 14 * i + lift
        poly('#455ada', 18, -21, 35, v + 15, u, v, u - 14, v + 19, 37, v + 25)
        poly('#99faff', 24, -28, 37, v + 16, u, v, u - 20, v + 15)
        line(41, v + 14, u - 1, v, white, 2)
      }
      olympianBolt(11, -78, 60, -24, floor(t * 9) + side)
      olympianBolt(60, -25, 34, -2, floor(t * 10))
      ctx.restore()
    }
  }
  ring(0, 2, 31 + 3 * sin(t * 4), '#7efdff', 0.2, 2)
  ctx.restore()
}
function olympianStorm(q, t) {
  const x = W / 2,
    y = H * 0.53,
    beat = floor(t * 2),
    phase = t * 2 - beat,
    final = t >= 9
  ctx.save()
  ctx.globalAlpha *= min(1, t * 5, q.powerT * 2) * (reducedFX ? 0.46 : 1)
  const gradient = ctx.createRadialGradient(x, y, 20, x, y, hypot(x, y))
  gradient.addColorStop(0, '#0e1d630d')
  gradient.addColorStop(1, '#252180ce')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, W, H)
  // A revolving band of Greek keys surrounds the central thunder seal.
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(1, (H / W) * 0.88)
  ctx.rotate(t * 0.43)
  const r = W * 0.39
  for (const k of [r - 13, r, r + 4]) ring(0, 0, k, '#ffdf799e', 1, 2)
  for (let i = 0; i < 48; i++) {
    ctx.rotate(TAU / 48)
    box(r - 12, -6, 9, 2, '#fff5ae')
    box(r - 5, -6, 2, 10, '#fff5ae')
    box(r - 10, 2, 7, 2, '#fff5ae')
  }
  ctx.restore()
  for (let i = 0; i < 6; i++) {
    const a = olympianStrike(beat, i),
      b = olympianStrike(beat + 1, i)
    ring(b.x, b.y, 10 + phase * 15, '#fff8a4ae', 0.54, 2)
    if (!reducedFX || i % 2 === 0) {
      glow(a.x, a.y, 54, '#39cfff88')
      olympianBolt(
        final ? x : a.x + cos(i * 7) * 65,
        -12,
        a.x,
        a.y,
        beat * 9 + i + floor(t * 12),
        final ? 2 : 1.2,
      )
      if (!reducedFX) olympianBolt(q.x, q.y - 35, a.x, a.y, i + floor(t * 8), 0.66)
      ring(a.x, a.y, phase * 59, '#93ffff', 0.6, 2)
      star(a.x, a.y, round(13 * (1 - phase)), white)
    }
  }
  if (final) {
    glow(x, y, W * 0.57, '#fff1a68a')
    for (let j = -1; j <= 1; j++) olympianBolt(x + 100 * j, -12, x, y, floor(t * 16) + j, 3)
    ring(x, y, (t - 9) * hypot(W, H) * 0.79, '#fff7c7', 1, 5)
  } else if (!reducedFX) {
    for (let i = 0; i < 13; i++)
      oval(((i + 0.5) * W) / 13, 0, ceil(W / 13), 20 + 6 * sin(i + t * 4), '#17256bd1')
  }
  ctx.restore()
}
