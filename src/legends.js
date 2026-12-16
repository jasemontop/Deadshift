// Flight and refraction use the same clock in the renderer and on the server.
// There is no need to stream twelve ball positions every tick.
/* SIM START */
const ballCount = 12
const bounceTime = 0.84
function ballAt(q, i, t) {
  const cycles = clamp((t - i * 0.055) / bounceTime, 0, 7)
  const a = ((i + 0.18) * TAU) / ballCount
  const dist = cycles * (91 + 11 * (i % 3))
  function mirror(raw, lo, hi) {
    const size = hi - lo
    return lo + size - abs(((((raw - lo) % (2 * size)) + 2 * size) % (2 * size)) - size)
  }
  const u = cycles % 1
  return {
    x: mirror(q.cx + cos(a) * dist, 20, W - 20),
    y: mirror(q.cy + sin(a) * dist, 50, H - 21),
    height: 4 * u * (1 - u) * (40 + 5 * (i % 3)),
    cycles,
  }
}
function reboundPulse(d) {
  p.pulse = 0.045
  const hits = p.landings
  for (let i = 0; i < ballCount; i++) {
    if (hits[i] === 7) continue
    const pos = ballAt(p, i, p.powerAge)
    if (!pos.cycles) continue
    // Never miss a floor impact, even if a frame skipped the contact time.
    while (hits[i] < floor(pos.cycles)) {
      const n = ++hits[i]
      const hit = ballAt(p, i, i * 0.055 + n * bounceTime)
      const radius = n === 7 ? 96 : 54
      for (const z of G.zs)
        if (z.hp > 0 && near(z, hit, z.r + radius)) {
          damage(z, (n === 7 ? 174 : 86) * d)
          z.slow = max(z.slow || 0, 0.28)
        }
    }
    if (pos.cycles >= 7) continue
    for (const z of G.zs)
      if (z.hp > 0 && near(z, pos, z.r + 17)) {
        // Once per target per arc, even on slow or very fast displays.
        if (p.arcHits[i].get(z) === hits[i]) continue
        p.arcHits[i].set(z, hits[i])
        damage(z, 60 * d)
      }
  }
}
function crystalNodes(t, dir) {
  const phase = t * (0.47 + 0.09 * t) * (dir || 1),
    radius = clamp((6.3 - t) / 1.5, 0, 1)
  const nodes = []
  for (let i = 0; i < 6; i++) {
    const a = phase + (i * TAU) / 6
    nodes.push({ x: W * (0.5 + 0.455 * radius * cos(a)), y: H * (0.5 + 0.427 * radius * sin(a)) })
  }
  return nodes
}
function refractPulse(d) {
  p.pulse = 0.12
  if (p.powerAge >= 6.3) {
    if (!p.nova) {
      p.nova = true
      for (const z of G.zs)
        if (z.hp > 0) {
          damage(z, (z.facets?.[p.slot] === p.refraction ? 362 : 196) * d)
          z.freeze = max(z.freeze || 0, z.boss ? 0.32 : 1.35)
        }
      G.shake = 3
      fx('boom')
    }
    return
  }
  const nodes = crystalNodes(p.powerAge, p.powerDir)
  // Three crossing beams. Cap damage to one hit per tick at the intersection.
  for (const z of G.zs) {
    if (z.hp <= 0) continue
    for (let i = 0; i < 3; i++) {
      const a = nodes[i],
        b = nodes[i + 3],
        ux = b.x - a.x,
        uy = b.y - a.y
      const k = clamp(((z.x - a.x) * ux + (z.y - a.y) * uy) / max(1, ux * ux + uy * uy), 0, 1)
      if (hypot(z.x - a.x - ux * k, z.y - a.y - uy * k) > z.r + 18) continue
      ;(z.facets ??= {})[p.slot] = p.refraction
      z.slow = max(z.slow || 0, 0.7)
      damage(z, 46 * d)
      break
    }
  }
}
/* SIM END */
const diamondColors = ['#66fbff', '#ff91fa', '#b8a6ff', '#f9faff', '#459fff', '#ffdb65']
function cutGem(x, y, r) {
  ctx.save()
  ctx.translate(round(x), round(y))
  ctx.scale(r / 10, r / 10)
  poly('#4747d9', -11, -3, -6, -9, 6, -9, 11, -3, 0, 11)
  poly('#86fcff', -10, -3, -5, -8, 5, -8, 10, -3, 0, 9)
  poly('#3282ed', -10, -3, -4, -3, 0, 9)
  poly('#865df8', 4, -3, 10, -3, 0, 9)
  poly('#ebffff', -4, -3, 0, -8, 4, -3, 0, 8)
  poly('#6bdcff', -4, -3, 4, -3, 0, 6)
  poly('#fbaaff', 5, -8, 4, -3, 9, -3)
  line(-9, -3, 9, -3, white)
  line(-5, -8, 5, -8, white)
  star(-5, -5, 2, white)
  ctx.restore()
}
function legendBody(id, f, run, blink) {
  return sprite('legend' + [id, f, run, blink], 70, 74, () => {
    const phase = (TAU * f) / 8,
      gem = id === 24
    for (const side of [-1, 1]) {
      const step = run ? round(4 * sin(phase) * side) : 0
      const x = (gem ? 6 : 7) * side + step,
        y = run ? min(0, round(cos(phase) * 5 * side)) : 0
      box(x - 4, -16, 9, 14 + y, gem ? '#4359d0' : '#6a361f')
      box(x - 3, -10, 7, 6 + y, gem ? '#7effff' : '#fff4c4')
      box(x - 4, -5 + y, gem ? 12 : 11, 4, gem ? '#59c3f8' : '#5c29a0')
      box(x - 4, -2 + y, gem ? 12 : 11, 2, gem ? '#ddffff' : '#ffbb22')
      if (gem) {
        poly('#9a75ef', x - 3, -14, x + 3, -12, x - 2, -3 + y)
        line(x - 4, -11, x - 4, -4 + y, '#ecffff')
      } else {
        box(x - 5, -16, 10, 7, '#ed8615')
        box(x - 4, -14, 9, 4, '#ffca29')
        box(x + (side < 0 ? -4 : 3), -14, 2, 5, '#3b267d')
        box(x - 5, -10, 10, 1, '#fff9d3')
        box(x - 3, -9, 7, 3 + y, '#8f4b33')
        box(x - 4, -6 + y, 8, 4, '#fffce7')
        box(x + 2, -4 + y, 4, 2, white)
        box(x - 2, -4 + y, 4, 1, '#372767')
      }
    }
    if (gem) {
      // The body is a single cut crystal with internal reflections.
      poly('#3b56cb', -14, -23, 0, -30, 14, -23, 10, -11, 0, -7, -11, -12)
      poly('#82fcff', -13, -23, 0, -26, 13, -23, 0, -9)
      poly('#9684ff', -10, -22, 2, -16, 0, -9)
      poly('#edfcff', -6, -19, 0, -22, 7, -19, 0, -12)
      poly('#60afff', -18, -36, -14, -47, -5, -53, 8, -53, 17, -45, 19, -34, 12, -24, 1, -20, -11, -24)
      poly('#adffff', -17, -37, -13, -46, -4, -52, 8, -52, 16, -45, 18, -34, 11, -25, 1, -21, -11, -25)
      poly('#608aff', -16, -36, -12, -44, 0, -39, 17, -44, 13, -30, 2, -22, -10, -26)
      poly('#eaffff', -12, -46, -4, -52, 1, -43, 8, -52, 14, -45, 1, -40)
      poly('#8b74ff', -4, -52, 8, -52, 1, -43)
      poly('#309cf3', -15, -37, -11, -46, 1, -40, -5, -32)
      poly('#efa5ff', 17, -36, 14, -44, 10, -37, 13, -30)
      poly('#7858dc', -15, -36, -11, -26, 1, -21, -4, -31)
      poly('#1f307f', -11, -36, 1, -32, 14, -37, 11, -28, 2, -24, -8, -28)
      poly('#95ffff', -7, -27, 1, -24, 11, -28, 1, -21)
      for (const d of [-1, 1]) {
        ctx.save()
        ctx.translate(1, -32)
        ctx.scale(d, 1)
        if (blink) box(3, 0, 7, 1, white)
        else {
          poly('#33ecff', 2, 0, 12, -4, 10, 2, 6, 4, 3, 3)
          poly(white, 2, 0, 11, -3, 9, 1, 5, 3)
          star(7, 0, 2, white)
        }
        ctx.restore()
      }
      star(-11, -45, 4, white)
      line(-15, -39, -5, -50, white)
      star(12, -26, 2, white)
      return
    }
    // Gold number 6 kit, close crop and full beard from the reference.
    ctx.translate(0, -3)
    const trim = '#392672',
      gold = '#ffcc24',
      hair = '#191626'
    poly(trim, -14, -25, -10, -29, 9, -29, 14, -25, 10, -11, -11, -11)
    poly('#eb8617', -13, -25, -9, -28, 9, -28, 13, -24, 9, -12, -10, -12)
    poly(gold, -11, -25, -6, -28, 9, -26, 9, -14, -8, -14)
    for (const d of [-1, 1]) {
      box(d < 0 ? -11 : 8, -25, 3, 11, white)
      box(d < 0 ? -11 : 10, -24, 1, 10, trim)
      box(d < 0 ? -8 : 6, -23, 2, 7, '#ffeb79')
    }
    oval(0, -27, 9, 5, white)
    oval(0, -27, 8, 4, trim)
    oval(0, -27, 7, 3, '#633221')
    box(-7, -22, 3, 1, white)
    box(5, -22, 2, 2, trim)
    // Deliberately stepped temples, ears and hairline.
    poly(
      '#542b25',
      -16,
      -42,
      -15,
      -50,
      -10,
      -55,
      10,
      -55,
      16,
      -49,
      17,
      -39,
      14,
      -31,
      7,
      -25,
      -7,
      -25,
      -15,
      -32,
    )
    box(-14, -49, 29, 15, '#8f4e33')
    box(-11, -51, 24, 18, '#ac6340')
    box(-8, -50, 20, 11, '#be734a')
    box(-6, -49, 15, 3, '#ce8455')
    box(5, -49, 5, 1, '#edaa73')
    for (const d of [-1, 1]) {
      oval(d * 16, -38, 3, 4, '#673321')
      oval(d * 16, -39, 2, 3, '#bf6b3e')
      box(d * 16 - 1, -40, 2, 3, '#80422f')
      box(d * 16 - 1, -42, 2, 1, '#efa36a')
    }
    poly(
      hair,
      -16,
      -39,
      -16,
      -48,
      -14,
      -52,
      -9,
      -56,
      -5,
      -57,
      7,
      -57,
      12,
      -55,
      16,
      -51,
      16,
      -40,
      14,
      -41,
      13,
      -48,
      10,
      -52,
      -8,
      -52,
      -12,
      -49,
      -14,
      -41,
    )
    poly('#36303c', -14, -49, -13, -52, -7, -55, 7, -55, 12, -53, 14, -50, 10, -52, -8, -52)
    for (const [a, b] of [
      [-9, -54],
      [-5, -55],
      [-1, -54],
      [4, -55],
      [8, -54],
      [12, -52],
      [-14, -49],
      [-13, -47],
    ])
      box(a, b, 2, 1, '#61505a')
    // Brow ridge and warm reflected light around the eyes.
    for (const d of [-1, 1]) {
      ctx.save()
      ctx.translate(1, -39)
      ctx.scale(d, 1)
      box(2, -3, 10, 6, '#84442d')
      box(3, -2, 8, 6, '#66321f')
      if (blink) box(3, 1, 8, 2, hair)
      else {
        box(3, -1, 8, 4, '#fff5dd')
        box(4, -2, 6, 6, '#fff5dd')
        const iris = d < 0 ? 4 : 6
        box(iris, -2, 5, 6, hair)
        box(iris + 1, 2, 3, 2, '#754029')
        box(iris + (d < 0 ? 2 : 1), -2, 2, 2, white)
        box(3, -2, 8, 1, '#32212a')
      }
      box(2, -5, 6, 2, hair)
      box(7, -6, 4, 2, hair)
      box(11, -5, 2, 2, '#442328')
      box(2, -4, 2, 2, hair)
      box(5, 4, 5, 1, '#d98a52')
      ctx.restore()
    }
    // Nose and beard have separate edge highlights to keep the jaw legible.
    box(0, -39, 2, 5, '#d78b5a')
    box(-1, -35, 5, 2, '#874029')
    box(1, -35, 3, 1, '#fac08d')
    box(-2, -34, 2, 1, '#502320')
    box(4, -34, 2, 1, '#502320')
    poly(
      hair,
      -15,
      -42,
      -12,
      -38,
      -11,
      -34,
      -7,
      -31,
      -4,
      -32,
      -2,
      -33,
      5,
      -33,
      9,
      -31,
      12,
      -33,
      15,
      -41,
      15,
      -32,
      12,
      -27,
      7,
      -24,
      3,
      -23,
      -5,
      -23,
      -11,
      -26,
      -15,
      -32,
    )
    poly('#332634', -14, -36, -10, -31, -7, -30, -5, -26, -10, -28, -13, -31)
    box(-9, -27, 3, 1, '#50414b')
    box(-12, -32, 2, 1, '#5f4346')
    box(9, -29, 2, 1, '#4a3442')
    box(-3, -25, 3, 1, '#352a37')
    box(-3, -31, 10, 3, '#814035')
    box(-2, -31, 8, 1, '#edb28e')
    box(-2, -30, 8, 1, '#2f1822')
    box(0, -29, 5, 1, '#e28c6b')
    box(-1, -27, 6, 1, '#41303b')
  })
}
const facetFrames = []
function legendAura(id, x, y, s, t) {
  if (id === 23) {
    glow(x, y - 22 * s, 46 * s, '#ffbb3a72')
    ring(x, y, 27 * s, '#ffa327', 0.25, 2)
    for (let i = 0; i < 8; i++) {
      const a = t * 2 + (i * TAU) / 8
      star(x + cos(a) * 32 * s, y + (-19 + sin(a) * 23) * s, i % 3 ? 2 : 4, i % 2 ? sun : '#ae7cff')
    }
    return
  }
  const f = floor(t * 20) % 60
  const tex = (facetFrames[f] ??= make(204, 142, () => {
    ctx.translate(102, 98)
    const a = (f * TAU) / 60
    glow(0, -28, 68, '#46daffda')
    for (let d of [-1, 1]) {
      ctx.save()
      ctx.scale(d, 1)
      for (let j = 0; j < 4; j++) {
        const u = 51 + 9 * j + 4 * sin(a + j),
          v = -81 + j * 21 + 4 * cos(a * 2 + j)
        poly('#9c70fa9e', 10, -17, u, v, u - 14, v + 22, 13, -7)
        poly('#66edff98', 10, -17, u, v, u - 22, v + 15)
        line(11, -17, u, v, '#c5feff', 1)
        star(u, v, 3, white)
      }
      ctx.restore()
    }
    for (let i = 0; i < 3; i++) {
      ctx.save()
      ctx.translate(0, -24)
      ctx.rotate((i * TAU) / 3 + a * 0.5)
      ring(0, 0, 58, diamondColors[i] + 'c9', 0.47, 2)
      for (const d of [-1, 1]) {
        const b = 2 * a + i
        cutGem(d * 58 * cos(b), d * 27 * sin(b), 7)
      }
      ctx.restore()
    }
    for (let i = 0; i < 20; i++) {
      const k = a + i * 23
      star(77 * cos(k), -26 + 53 * sin(k * 3), 1 + (i % 3), i % 3 ? white : '#68feff')
    }
  }))
  blit(tex, x - 102 * s, y - 98 * s, s)
}
const courtBalls = []
function drawBall(x, y, r, t) {
  const f = floor(t * 24) % 24
  const ball = (courtBalls[f] ??= make(40, 40, () => {
    ctx.translate(20, 20)
    oval(0, 0, 19, 19, '#311531')
    oval(0, 0, 18, 18, '#ae3820')
    oval(-1, -2, 17, 16, '#fa7222')
    oval(-4, -6, 12, 10, '#ffae38')
    ctx.rotate((TAU * f) / 24)
    const dark = '#4a1d35'
    line(-17, -1, 16, -1, dark, 2)
    line(-1, -17, -1, 16, dark, 2)
    for (let i = -12; i <= 12; i++) {
      const u = round(7 + 0.035 * i * i)
      box(-u - 1, i, 2, 2, dark)
      box(u, i, 2, 2, dark)
    }
    ctx.rotate((-TAU * f) / 24)
    line(-13, -7, -8, -12, '#ffeb98', 2)
    star(-11, -10, 2, white)
  }))
  blit(ball, x - r, y - r, r / 20)
}
function reboundArt(q, t) {
  for (let i = 0; i < ballCount; i++) {
    const age = t - i * 0.055
    if (age < 0) continue
    const b = ballAt(q, i, t),
      last = floor(b.cycles)
    if (last) {
      const phase = (age - last * bounceTime) / 0.33
      if (phase >= 0 && phase < 1) {
        const hit = ballAt(q, i, i * 0.055 + last * bounceTime)
        ctx.save()
        ctx.globalAlpha *= 1 - phase
        largeRing(
          hit.x,
          hit.y,
          (last === 7 ? 72 : 45) * sqrt(phase),
          last === 7 ? '#eb89ff' : '#ffdf4d',
          4,
          0.63,
        )
        if (last === 7) star(hit.x, hit.y - 10, 18 * (1 - phase), white)
        ctx.restore()
      }
    }
    if (last >= 7) continue
    const y = b.y - b.height - 18
    oval(b.x, b.y, 16 - b.height * 0.13, 4, '#2c164f75')
    if (!reducedFX) {
      const old = ballAt(q, i, max(0, t - 0.18))
      line(old.x - 4, old.y - old.height - 22, b.x - 4, y - 4, i % 2 ? '#af70ff9f' : '#ffe66490', 9)
    }
    drawBall(b.x, y, 17, t + i)
  }
}
function refractArt(q, t) {
  const x = W / 2,
    y = H / 2,
    d = hypot(x, y)
  if (t < 6.3) {
    const nodes = crystalNodes(t, q.powerDir)
    for (let i = 0; i < 3; i++) {
      const a = nodes[i],
        b = nodes[i + 3]
      ctx.save()
      ctx.translate(a.x, a.y)
      ctx.rotate(atan2(b.y - a.y, b.x - a.x))
      const len = hypot(b.x - a.x, b.y - a.y)
      box(0, -11, len, 22, diamondColors[i] + '42')
      box(0, -4, len, 8, diamondColors[i])
      box(0, -1, len, 2, white)
      if (!reducedFX)
        for (let j = 0; j < 13; j++) star(len * ((j / 13 + t * 0.59) % 1), sin(j + t * 7) * 8, 3, white)
      ctx.restore()
    }
    for (const a of nodes) cutGem(a.x, a.y, 16)
    cutGem(x, y, 19 + clamp((t - 4.7) / 1.6, 0, 1) * 41)
  } else {
    const u = clamp((t - 6.3) / 1.7, 0, 1)
    ctx.save()
    ctx.globalAlpha *= 1 - u
    glow(x, y, d, '#93eaffbc')
    for (let j = 0; j < 6; j++) largeRing(x, y, d * (u * 1.75 - j * 0.09), diamondColors[j], 4)
    for (let i = 0; i < (reducedFX ? 12 : 42); i++) {
      const a = i * 2.4 + t * 0.25,
        k = d * (0.2 + (i % 7) * 0.16) * sqrt(u)
      cutGem(x + cos(a) * k, y + sin(a) * k, 6 + (i % 10))
    }
    ctx.restore()
  }
}
