/* SIM START */
// All three attacks use game time and the same paths on server and client.
function openGate(q) {
  q.powerT = 10
  q.powerAge = q.pulse = 0
  q.nextPower = G.total
  q.inv = max(q.inv, 1.3)
  if (!marathon()) {
    G.inferno = true
    G.spawnT = min(G.spawnT, 0.16)
  }
}
function beginRoyal() {
  p.judged = false
  if (sel === 29 && p.sovereign) {
    if (!marathon()) p.gateUntil = G.wave + 9
    openGate(p)
  }
}
function reaperPoint(q, i, t) {
  const a = t * 1.78 + (i * TAU) / 8
  const u = 0.5 - 0.5 * cos(t * 2.25 + (i % 2) * Math.PI)
  return { x: q.x + cos(a) * (42 + u * W * 0.67), y: q.y + sin(a) * (32 + u * H * 0.72), a }
}
function lancePoint(i, k) {
  const row = floor(i / 5),
    col = i % 5
  return {
    x: (W * (col + 0.5 + 0.23 * sin(k * 5 + i * 14))) / 5,
    y: (H * (row + 0.5 + 0.16 * cos(i * 7 + k * 4))) / 3,
  }
}
function royalPulse(d) {
  const t = p.powerAge
  p.pulse = 0.11
  if (sel === 29) {
    if (!p.sovereign) return
    // Keep consuming the real quest, XP and wave budget, including splitters.
    if (!marathon() && G.wave <= p.gateUntil) p.powerT = max(1, p.powerT)
    for (const q of [G.host || p, ...G.friends]) if (q.hp > 0 && !q.observer) q.inv = max(0.28, q.inv)
    for (const s of G.shots) if (s.enemy) s.life = 0
    for (const z of G.zs) if (z.hp > 0) damage(z, z.hp, false, true)
    return
  }
  const bone = sel === 27,
    finale = bone ? 7.9 : 8.85
  if (t >= finale) {
    if (p.judged === true) return
    p.judged = true
    for (const z of G.zs)
      if (z.hp > 0) {
        const critical = bone ? z.freeze > 0 : z.gilded
        damage(z, (critical ? z.hp : 0) + (bone ? 1800 : 4200) * d, false, true)
      }
    for (const s of G.shots) if (s.enemy) s.life = 0
    if (!bone)
      for (const q of [G.host || p, ...G.friends])
        if (q.hp > 0 && !q.observer) {
          heal(q.maxhp, q)
          q.inv = max(q.inv, 3)
        }
    G.shake = 3
    fx('boom')
    return
  }
  if (bone) {
    const blades = Array.from({ length: 8 }, (_, i) => reaperPoint(p, i, t))
    let stolen = 0
    for (const z of G.zs)
      if (z.hp > 0 && blades.some((b) => near(b, z, z.r + 49))) {
        z.freeze = max(z.freeze, 1.7)
        damage(z, 195 * d, false, true)
        stolen++
      }
    if (stolen) heal(min(stolen * 3, 18), p)
    return
  }
  const beat = floor(t / 0.8)
  if (t / 0.8 - beat < 0.43 || p.judged === beat) return
  p.judged = beat
  const targets = Array.from({ length: 15 }, (_, i) => lancePoint(i, beat))
  for (const z of G.zs)
    if (z.hp > 0 && targets.some((b) => near(b, z, z.r + max(69, W * 0.115)))) {
      z.gilded = true
      z.freeze = max(z.freeze, 1.55)
      damage(z, 475 * d, false, true)
    }
  for (const s of G.shots) if (s.enemy) s.life = 0
}
function siegeFire(a) {
  faceDir(p, a)
  p.kick = 1
  p.gun = 0.145
  p.shotNo = (p.shotNo || 0) + 1
  const reach = hypot(W, H) + 64,
    x = p.x + cos(a) * 48,
    y = p.y - 14 + sin(a) * 48
  G.bits.push({ type: 'flash', x, y, t: a, l: 0.09, c: '#ffcf6d' })
  for (const offset of [-0.22, 0, 0.22]) {
    const b = a + offset,
      u = cos(b),
      v = sin(b)
    G.bits.push({ type: 'siege', x, y, u: x + u * reach, v: y + v * reach, c: '#ff5541', l: 0.145 })
    for (const z of G.zs) {
      if (z.hp <= 0) continue
      const dx = z.x - p.x,
        dy = z.y - p.y,
        along = dx * u + dy * v
      if (along >= -z.r && abs(dx * v - dy * u) < z.r + 24 + max(0, along) * 0.07)
        damage(z, z.hp, false, true)
    }
  }
  fx('boom')
}
/* SIM END */

// Sprites are drawn on integer grids, then cached per walk and blink frame.
function royalBody(id, f, run, blink) {
  return sprite(
    'royal' + [id, f, run, blink],
    108,
    106,
    () => {
      const h = heroes[id],
        bone = id === 27,
        king = id === 28,
        red = id === 29,
        t = (f * TAU) / 8,
        night = '#16112a',
        rim = h.light,
        core = h.color,
        shade = h.dark
      for (const s of [-1, 1]) {
        ctx.save()
        ctx.scale(s, 1)
        const lift = round(max(0, s * sin(t)) * (run ? 5 : 2))
        ctx.translate(0, -lift)
        if (bone) {
          box(4, -15, 4, 13, '#8eb5ba')
          box(5, -13, 2, 10, rim)
          box(3, -14, 7, 4, rim)
          box(4, -4, 9, 4, rim)
          box(3, -1, 11, 2, shade)
        } else {
          poly(shade, 2, -19, 14, -17, 13, -9, 19, -4, 18, 0, 5, 0, 4, -8)
          poly(core, 5, -13, 12, -14, 11, -8, 17, -4, 15, -3, 7, -4)
          box(7, -5, 8, 2, rim)
          box(12, -2, 3, 2, white)
        }
        ctx.restore()
      }
      if (bone) {
        // Floating ribs, frayed scarf and a luminous skull.
        poly('#193953', -13, -27, -27, -18, -21, -17, -31, -6, -14, -10, -8, -20, 14, -24, 11, -33)
        line(-24, -11, -14, -20, core, 2)
        box(-3, -29, 6, 20, '#7cacc0')
        box(-1, -26, 2, 16, rim)
        for (const s of [-1, 1]) {
          for (let i = 0; i < 4; i++) line(s * 2, -23 + i * 4, s * (12 - i), -25 + 4 * i, rim, 2)
          oval(s * 13, -24, 5, 4, '#9ebfc3')
          oval(s * 13, -26, 4, 3, rim)
        }
        box(-12, -31, 25, 6, shade)
        box(-9, -29, 19, 3, core)
        poly(
          '#9dbfc6',
          -19,
          -40,
          -18,
          -51,
          -10,
          -57,
          12,
          -57,
          20,
          -49,
          19,
          -35,
          13,
          -31,
          11,
          -26,
          -9,
          -26,
          -12,
          -32,
          -18,
          -34,
        )
        oval(0, -45, 18, 13, rim)
        box(-14, -43, 30, 10, rim)
        box(-9, -34, 20, 6, rim)
        for (const s of [-1, 1]) {
          oval(s * 9 + 1, -41, 6, 6, night)
          box(s * 9 - 4, -44, 11, 6, night)
          if (!blink) {
            box(s * 8, -43, 4, 5, core)
            box(s * 8 + 1, -42, 2, 2, white)
          }
        }
        poly(night, 1, -38, -2, -33, 4, -33)
        box(-8, -31, 19, 1, shade)
        for (let i = -6; i < 11; i += 4) box(i, -31, 1, 4, '#46667f')
        line(-10, -56, -6, -52, shade)
        line(-6, -52, -8, -49, shade)
        box(-3, -55, 10, 2, '#ffffff')
      } else {
        const dark = king ? '#653222' : '#330f29',
          a = king ? '#ffed62' : '#ef2640'
        // Faceted gold mane or a split obsidian breastplate.
        poly(dark, -22, -34, -13, -38, 14, -38, 23, -29, 11, -10, 0, -6, -13, -10)
        for (const s of [-1, 1]) {
          ctx.save()
          ctx.scale(s, 1)
          poly(shade, 0, -28, 14, -38, 23, -34, 29, -21, 23, -22, 17, -14, 10, -19, 7, -13, 2, -12)
          poly(core, 3, -25, 17, -33, 22, -31, 25, -24, 18, -26, 13, -21, 4, -18)
          line(7, -24, 19, -30, rim, 2)
          poly(dark, 17, -22, 24, -24, 23, -15, 17, -10, 14, -14)
          box(19, -21, 3, 5, a)
          if (king) {
            for (let i = 0; i < 4; i++) {
              const y = -60 + 7 * i
              poly(shade, 12, y, 28 - i, y - 5, 26 - i, y + 3, 16, y + 13, 11, y + 8)
              poly(core, 13, y + 2, 26 - i, y - 3, 22 - i, y + 3, 15, y + 9)
              line(16, y + 2, 23 - i, y - 1, rim, 2)
            }
          } else {
            poly(dark, 6, -55, 18, -66, 31, -68, 43, -88, 41, -64, 32, -51, 19, -46, 12, -36)
            poly('#ae1533', 13, -57, 29, -65, 41, -83, 37, -64, 29, -55, 15, -50)
            poly('#ff6140', 19, -60, 32, -65, 41, -83, 35, -63, 26, -56)
            line(29, -64, 40, -83, rim, 2)
            for (let i = 0; i < 3; i++) line(22 + 5 * i, -61 - i * 4, 27 + 5 * i, -55 - i * 4, dark, 2)
            poly(shade, 15, -45, 35, -56, 31, -42, 18, -30)
            poly(core, 18, -40, 32, -51, 26, -40)
          }
          ctx.restore()
        }
        poly(dark, -20, -56, -10, -66, 10, -66, 21, -54, 17, -38, 9, -30, 0, -27, -12, -32, -19, -42)
        if (king) {
          poly(a, -18, -55, -8, -60, 12, -58, 19, -51, 15, -39, 8, -33, 0, -30, -11, -35, -18, -44)
          poly('#ffb40e', -17, -48, -3, -44, 0, -36, 5, -44, 17, -49, 15, -39, 1, -31, -12, -36)
          poly('#fff4a6', -7, -40, 2, -44, 10, -40, 9, -35, 2, -31, -7, -35)
          poly(dark, -3, -40, 6, -40, 1, -36)
          line(1, -37, 1, -34, shade, 1)
          royalCrown(0, -57, 1)
        } else {
          poly(shade, -19, -56, -2, -65, 18, -59, 18, -52, 9, -56, 0, -47, -11, -55, -19, -52)
          poly(core, -12, -63, -3, -70, 0, -78, 7, -62, 0, -52)
          poly(rim, -3, -63, 0, -70, 3, -62, 0, -58)
          for (let i = -10; i <= 10; i += 4) poly('#ffedd2', i, -38, i + 3, -37, i + 2, -33 + abs(i) * 0.18)
          line(-8, -33, 0, -30, core, 2)
          line(2, -30, 10, -34, core, 2)
        }
        for (const s of [-1, 1]) {
          ctx.save()
          ctx.scale(s, 1)
          poly(night, 3, -47, 17, -53, 14, -43, 5, -42)
          if (!blink) {
            poly(king ? '#46ffff' : '#ff680f', 4, -46, 15, -50, 12, -45, 6, -44)
            box(7, -47, 4, 2, white)
          }
          line(3, -50, 14, -55, king ? '#ffb01a' : core, 2)
          ctx.restore()
        }
        poly(core, 0, -29, 6, -22, 0, -14, -6, -22)
        poly(rim, 0, -26, 3, -22, 0, -17, -3, -22)
        box(-1, -24, 3, 4, white)
      }
    },
    id === 29 ? '#ff5b46' : ink,
  )
}
function royalCrown(x, y, s) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s, s)
  poly('#ad4e16', -17, -15, -8, -7, 0, -23, 8, -7, 17, -15, 14, 1, -14, 1)
  poly('#ffda2c', -16, -16, -8, -10, 0, -23, 8, -10, 16, -16, 13, -3, -14, -3)
  line(-14, -3, 13, -3, '#fffac1', 2)
  poly('#b74a24', 0, -18, 5, -10, 0, -5, -5, -10)
  poly('#47fafa', 0, -15, 3, -10, 0, -7, -3, -10)
  box(-1, -13, 2, 3, white)
  for (let j of [-1, 1]) box(j * 16 - 1, -18, 3, 4, '#fff99b')
  ctx.restore()
}
function royalAura(id, x, y, s, t, dir, run) {
  const h = heroes[id],
    w = sin(4 * t)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(dir * s, s)
  glow(0, -36, id === 29 ? 95 : 76, h.color + '94')
  if (id === 29) {
    for (let side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      ctx.translate(13, -31)
      ctx.rotate((reducedFX ? 0 : w * 0.105) + (run ? 0.11 : 0))
      poly(
        '#190f26',
        0,
        -3,
        12,
        -22,
        43,
        -38,
        68,
        -42,
        56,
        -32,
        71,
        -13,
        61,
        -15,
        64,
        17,
        47,
        5,
        39,
        28,
        31,
        13,
        13,
        22,
      )
      poly('#7d1031', 6, -4, 21, -21, 51, -32, 65, -17, 55, -20, 60, 10, 47, 0, 38, 18, 29, 8, 13, 18)
      for (let i = 0; i < 3; i++) {
        const dx = 60 - 14 * i,
          dy = i === 0 ? -14 : i === 1 ? 4 : 15
        poly('#d32739', 23, -16, dx - 12, dy - 8, dx, dy)
        line(21, -20, dx, dy, '#390e22', 3)
      }
      line(10, -17, 47, -36, '#ff3834', 3)
      line(47, -36, 65, -40, '#ff9944', 2)
      poly('#ffb656', 17, -21, 24, -35, 24, -23)
      ctx.restore()
    }
  } else if (id === 28) {
    ring(0, -40, 44 + 2 * w, '#ffe76c', 1, 2)
    ring(0, -40, 47 + 2 * w, '#ffce3179')
    for (let i = 0; i < 14; i++) {
      const a = (i * TAU) / 14 + t * 0.36
      const r = 51 + 5 * sin(i * 3 + t * 3)
      line(40 * cos(a), -40 + 40 * sin(a), r * cos(a), -40 + r * sin(a), '#ffe458', 2)
      star(r * cos(a), -40 + r * sin(a), 2, '#fffbbe')
    }
  } else {
    for (let i of [-1, 1]) {
      ctx.save()
      ctx.scale(i, 1)
      ctx.translate(20, -16 + 3 * w)
      ctx.rotate(0.34 + w * 0.09)
      box(-2, -42, 4, 55, '#262447')
      box(-1, -42, 2, 54, '#89cebb')
      poly('#36b79b', -6, -40, 5, -46, 21, -37, 24, -17, 14, -31, -4, -34)
      poly('#caffef', 2, -44, 18, -37, 24, -17, 16, -32)
      ctx.restore()
    }
  }
  if (!reducedFX)
    for (let i = 0; i < 19; i++) {
      const u = (t * 0.55 + 0.618 * i) % 1,
        dx = sin(i * 34 + u * 2) * (27 + 24 * u)
      const v = 7 - 90 * u
      if (id === 29) poly(i % 2 ? '#fc3e27' : '#ffad1d', dx, v + 5, dx - 3, v, dx + 2, v - 10, dx + 2, v)
      else star(dx, v, round(3 * sin(u * Math.PI)), i % 3 ? heroes[id].light : white)
    }
  ctx.restore()
}
// The barrel, grip and vent rings rotate together, with the back grip
// pinned to the character. The normal weapon tier remains intact.
function siegePose(x, y, s, dir, a, kick, id) {
  const tube = sprite('colossus', 146, 39, () => {
    const alloy = '#685d82',
      black = '#201735',
      blaze = '#ff492e'
    box(-12, -21, 56, 17, black)
    box(-9, -24, 22, 23, black)
    box(-8, -21, 21, 16, alloy)
    box(0, -23, 15, 4, '#a4a4c2')
    for (let j = 0; j < 3; j++) box(-6 + j * 5, -16, 3, 9, black)
    box(10, -19, 40, 13, '#ad2831')
    box(11, -15, 38, 6, '#ff7725')
    box(11, -14, 40, 3, '#fff0ac')
    for (let i = 0; i < 5; i++) {
      const x = 13 + i * 7
      box(x, -22, 4, 20, black)
      box(x, -21, 2, 18, alloy)
      box(x, -19, 2, 4, '#c7c0df')
    }
    for (const y of [-25, -5]) {
      box(6, y, 48, 5, black)
      box(7, y + 1, 44, 2, '#736688')
      box(14, y + 1, 24, 1, '#cbc4d7')
    }
    box(46, -26, 13, 26, black)
    box(48, -25, 6, 23, '#5e4865')
    for (let i = 0; i < 3; i++) box(53, -23 + i * 8, 7, 5, blaze)
    box(58, -21, 5, 18, black)
    box(61, -19, 3, 14, '#ffba37')
    box(-2, -5, 7, 5, ink)
    box(20, -5, 6, 6, ink)
  })
  ctx.save()
  ctx.translate(x, y - 14 * s)
  ctx.scale(dir * s, s)
  ctx.rotate(a)
  ctx.translate(3 - 4 * kick, 0)
  stamp(tube, 0, 12, 1)
  for (const t of [0, 21]) {
    box(t - 4, 5, 9, 7, ink)
    box(t - 3, 6, 7, 5, heroes[id].light)
  }
  glow(60, 0, 13 + kick * 18, '#ff5722c7')
  star(65, 0, 3 + round(6 * kick), '#fff0af')
  ctx.restore()
}
function royalArt(q, t) {
  const id = q.id,
    red = id === 29,
    bone = id === 27,
    c = heroes[id].color,
    u = W / 2,
    v = H / 2,
    r = hypot(u, v),
    light = heroes[id].light
  ctx.save()
  ctx.globalAlpha *= min(1, t * 4, q.powerT * 2) * (reducedFX ? 0.46 : 1)
  const bg = ctx.createRadialGradient(u, v, 0, u, v, r)
  bg.addColorStop(0, '#150e2600')
  bg.addColorStop(1, red ? '#a20a37cd' : bone ? '#054968ad' : '#ffa711a3')
  box(0, 0, W, H, bg)
  if (red) {
    const cycle = t % 1,
      scale = min(W / 565, H / 350)
    const rise = min(1, t * 2)
    ctx.save()
    ctx.translate(u, v)
    ctx.globalAlpha *= 0.44 * rise
    const k = scale * (3.1 + sin(t * 3) * 0.18)
    royalAura(id, 0, 33 * k, k, t, 1, false)
    stamp(royalBody(29, 0, false, false), 0, 33 * k, k)
    ctx.restore()
    for (let i = 0; i < 3; i++) {
      const a = (cycle + i / 3) % 1
      ctx.save()
      ctx.globalAlpha *= 1 - a
      ring(u, v, r * a + 2, i === 1 ? '#ffd354' : '#ff5133', 0.84, 4)
      ctx.restore()
    }
    if (!reducedFX) {
      for (let i = 0; i < 14; i++) {
        const a = (i * TAU) / 14 + t * 0.21,
          d = 42 + 14 * cos(i * 4 + t)
        let x = u + cos(a) * d,
          y = v + sin(a) * d
        for (let j = 1; j <= 6; j++) {
          const l = d + (j * r) / 6,
            off = sin(i * 13 + j * 6.9 + floor(t * 9)) * 0.12
          const nx = u + cos(a + off) * l,
            ny = v + sin(a + off) * l
          line(x - 2, y - 2, nx - 2, ny - 2, '#fc233885', 5)
          line(x, y, nx, ny, '#ffae4d', 1)
          x = nx
          y = ny
        }
      }
      for (let i = 0; i < 27; i++) {
        const k = (i * 0.618 + t * 1.3) % 1,
          x = ((i + 0.5) * W) / 27,
          dy = k * k * H * 0.46
        const g = ctx.createLinearGradient(x, H - dy, x, H)
        g.addColorStop(0, '#ff440000')
        g.addColorStop(1, '#ff301baa')
        box(x - W / 54, H - dy, W / 27 + 1, dy, g)
        star(x, H - dy, 4, '#ffd374')
      }
    }
    glow(q.x, q.y - 32, 87, '#ff46089a')
  } else if (bone) {
    if (t < 7.9 && !reducedFX) {
      ctx.save()
      ctx.globalAlpha *= 0.24
      stamp(royalBody(27, 0, false, false), u, v + H * 0.37, min(W / 65, H / 66) * (1 + sin(t * 3) * 0.025))
      ctx.restore()
      const wave = (t * 1.45) % 1
      ring(q.x, q.y, 27 + wave * r, '#5bffcf77', 0.94, 2)
      ring(q.x, q.y, 29 + wave * r, '#f1fffd65', 0.94, 1)
    }
    if (t < 7.9)
      for (let i = 0; i < 8; i++) {
        const { x, y, a } = reaperPoint(q, i, t)
        if (x < -64 || x > W + 64 || y < -64 || y > H + 64) continue
        if (!reducedFX) {
          let px = x,
            py = y
          for (let j = 1; j <= 6; j++) {
            const b = reaperPoint(q, i, t - j * 0.025)
            line(px, py, b.x, b.y, '#62ffc586', 8 - j)
            px = b.x
            py = b.y
          }
        }
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(a + t * 3)
        glow(0, 0, 52, '#38f8eaab')
        line(0, -22, 0, 28, '#122644', 5)
        line(1, -22, 1, 28, '#a5dfca', 2)
        poly('#3be3c6', -12, -20, 4, -27, 28, -15, 36, 6, 26, -5, 7, -14, -9, -13)
        poly('#eeffff', -3, -23, 4, -27, 28, -15, 36, 6, 23, -12)
        star(2, -20, 5, white)
        ctx.restore()
      }
    if (t > 7.26) {
      const k = clamp((t - 7.26) / 0.66, 0, 1)
      ctx.save()
      ctx.globalAlpha *= k * 0.75
      stamp(royalBody(27, 0, false, false), u, v + H * 0.42, min(W / 65, H / 66) * k)
      ctx.restore()
      ring(u, v, 2 + abs(t - 7.91) * r * 1.6, c, 1, 6)
    }
  } else {
    const beat = floor(t / 0.8),
      a = t / 0.8 - beat
    if (t < 8.8) {
      for (let i = 0; i < 15; i++) {
        const { x, y } = lancePoint(i, beat)
        const h = min(1, a / 0.43)
        const top = y - H * (1 - h * h)
        ring(x, y, 5 + 53 * abs(0.43 - a), light, 0.4, 2)
        ctx.save()
        ctx.globalAlpha *= min(1, (1 - a) * 2)
        line(x - 3, top - 84, x - 3, top - 6, '#f2850ab5', 7)
        line(x - 1, top - 83, x - 1, top - 8, white, 3)
        poly('#ffcc22', x - 10, top - 25, x, top - 32, x + 10, top - 25, x, top + 1)
        poly(white, x - 5, top - 23, x, top - 29, x + 3, top - 23, x, top - 6)
        if (h === 1) {
          ring(x, y, (a - 0.42) * 142, c, 0.62, 3)
          star(x, y, 12, white)
        }
        ctx.restore()
      }
      ctx.save()
      ctx.globalAlpha *= 0.72
      royalCrown(u, H * 0.28 + 5 * sin(5 * t), min(W, H) * 0.008)
      ctx.restore()
    } else {
      const k = min(1, (t - 8.8) * 2)
      glow(u, v, r, '#fff081bd')
      royalCrown(u, v + H * 0.28, min(H / 34, W / 48) * (0.66 + 0.34 * k))
      ring(u, v, k * r, c, 1, 6)
      ring(u, v, k * r * 0.87, white, 1, 2)
    }
  }
  if (!reducedFX)
    for (let i = 0; i < 38; i++) {
      const m = (t * 0.47 + i * 0.619) % 1
      star(
        W * ((i * 0.382 + sin(i + t) * 0.02 + 1) % 1),
        H * (1 - m),
        round(((i % 4) + 2) * sin(m * Math.PI)),
        i % 2 ? light : c,
      )
    }
  ctx.restore()
}
