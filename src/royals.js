/* SIM START */
// All three attacks use game time and the same paths on server and client.
// Holding is sampled every tick. A release, an interrupted connection or a
// new run can't leave the caster with an autonomous damage effect.
function channelGate(held) {
  if (sel !== 29 || !p.demon || p.observer) return
  if (!held || p.hp <= 0 || G.won) {
    if (p.powerT > 0) {
      p.powerT = 0
      // Another gifted Dreadlord may still be holding the gate open.
      G.inferno =
        !marathon() && [G.host || p, ...G.friends].some((q) => q.demon && q.hp > 0 && q.powerT > 0)
    }
    return
  }
  if (!(p.powerT > 0)) castSpecial()
  p.powerT = 2
}
function beginRoyal() {
  p.judged = false
  if (sel === 29 && p.demon && !marathon()) {
    G.inferno = true
    G.spawnT = min(G.spawnT, 0.16)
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
    if (!p.demon) return
    // Keep consuming the real quest, XP and wave budget, including splitters.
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

// Bare luminous bodies. Each set of bones and each strand of the mane is
// built once per animation frame, even if several people wear the skin.
function neonBody(id, f, run, blink) {
  const bone = id === 27,
    t = (f * TAU) / 8
  return sprite(
    'neon' + [id, f, run, blink],
    106,
    106,
    () => {
      const cold = '#65ffef',
        frost = '#cbfffa',
        deep = '#23194d',
        mint = '#26bdc5',
        sun = '#fff48b',
        amber = '#ffac09',
        hot = '#ff6a04',
        umber = '#8d340c'
      for (const side of [-1, 1]) {
        ctx.save()
        ctx.scale(side, 1)
        const lift = round(max(0, side * sin(t)) * (run ? 6 : 2))
        ctx.translate(0, -lift)
        if (bone) {
          poly(deep, 2, -20, 13, -18, 16, -11, 14, -7, 14, -4, 20, -2, 19, 0, 6, 0, 7, -9, 4, -11)
          line(6, -17, 9, -10, mint, 5)
          line(6, -16, 10, -11, frost, 3)
          oval(11, -10, 5, 3, cold)
          box(10, -12, 5, 2, white)
          box(9, -8, 3, 6, frost)
          box(14, -8, 1, 5, cold)
          for (let i = 0; i < 3; i++) box(8 + 4 * i, -3, 3, 3, i === 0 ? cold : white)
        } else {
          poly(hot, 2, -23, 14, -24, 19, -12, 16, -7, 23, -2, 20, 0, 7, 0, 5, -10)
          poly(amber, 4, -17, 16, -20, 17, -13, 13, -8, 20, -3, 8, -4)
          poly(sun, 10, -16, 15, -19, 16, -13, 13, -9, 9, -7)
          box(10, -4, 10, 3, sun)
          box(12, -3, 8, 2, white)
        }
        ctx.restore()
      }
      if (bone) {
        poly(deep, -20, -39, 20, -39, 16, -26, 9, -15, 0, -11, -9, -15, -16, -26)
        box(-3, -42, 6, 29, mint)
        box(-1, -40, 2, 26, white)
        for (let side of [-1, 1]) {
          ctx.save()
          ctx.scale(side, 1)
          for (let i = 0; i < 4; i++) {
            const y = -34 + 5 * i,
              edge = 17 - 2 * i
            poly(mint, 2, y + 1, edge, y - 3, edge + 1, y, edge - 1, y + 3, edge - 1, y, 4, y + 4)
            line(3, y + 1, edge - 2, y - 2, frost, 2)
          }
          oval(21, -34, 9, 7, deep)
          oval(22, -35, 8, 5, mint)
          oval(21, -36, 7, 4, frost)
          line(20, -38, 25, -37, white, 2)
          line(20, -32, 25, -20, deep, 7)
          line(21, -31, 25, -21, cold, 4)
          line(21, -31, 25, -21, white, 2)
          oval(28, -20, 4, 4, mint)
          oval(29, -20, 3, 3, frost)
          ctx.restore()
        }
        // Carved cheekbones, individual teeth, and empty eye sockets.
        poly(
          deep,
          -25,
          -55,
          -25,
          -65,
          -21,
          -72,
          -13,
          -77,
          11,
          -77,
          21,
          -73,
          26,
          -65,
          26,
          -55,
          23,
          -50,
          23,
          -44,
          15,
          -40,
          13,
          -34,
          7,
          -31,
          -8,
          -31,
          -14,
          -34,
          -16,
          -40,
          -22,
          -43,
        )
        poly(
          '#59cbd8',
          -24,
          -57,
          -23,
          -66,
          -16,
          -74,
          -10,
          -76,
          11,
          -76,
          20,
          -72,
          25,
          -63,
          24,
          -55,
          21,
          -50,
          22,
          -45,
          13,
          -41,
          11,
          -35,
          5,
          -33,
          -9,
          -34,
          -13,
          -42,
          -21,
          -45,
          -19,
          -51,
        )
        poly(
          frost,
          -22,
          -60,
          -20,
          -68,
          -13,
          -74,
          12,
          -75,
          21,
          -70,
          24,
          -63,
          23,
          -55,
          18,
          -48,
          21,
          -45,
          13,
          -44,
          10,
          -38,
          -10,
          -38,
          -12,
          -44,
          -20,
          -46,
          -17,
          -50,
        )
        poly(white, -20, -64, -15, -71, -9, -74, 11, -74, 18, -69, 9, -69, -5, -66, -11, -62)
        for (const side of [-1, 1]) {
          ctx.save()
          ctx.scale(side, 1)
          poly('#65d8d7', 2, -54, 21, -64, 18, -56, 5, -49)
          poly(deep, 3, -54, 19, -61, 20, -55, 17, -48, 11, -45, 5, -47)
          poly('#080c2b', 5, -53, 18, -58, 17, -51, 13, -48, 7, -48)
          if (!blink) {
            glow(12, -52, 9, '#00ffe9b0')
            oval(12, -52, 4, 4, '#00ffdd')
            box(11, -55, 3, 6, white)
            box(7, -53, 11, 1, white)
          } else line(7, -50, 16, -54, cold, 1)
          line(14, -42, 20, -45, white, 2)
          ctx.restore()
        }
        poly(deep, -4, -43, 0, -50, 4, -43, 1, -43, 0, -44, -2, -43)
        poly(deep, -13, -43, -10, -40, 10, -40, 13, -43, 11, -36, 6, -34, -6, -34, -11, -36)
        for (let j = -2; j <= 2; j++) {
          const y = -40 - abs(j)
          box(4 * j - 1, y, 3, 4, white)
          box(4 * j - 1, y + 5, 3, 2, cold)
        }
        line(-6, -76, -2, -69, deep, 2)
        line(-2, -69, -7, -66, deep, 2)
        line(-7, -66, -4, -61, mint, 2)
        line(-2, -69, 3, -70, mint, 1)
      } else {
        // The mane is made of hot light, with a white core down the chest.
        poly(hot, -23, -41, 23, -41, 13, -15, 0, -9, -15, -16)
        for (const side of [-1, 1]) {
          ctx.save()
          ctx.scale(side, 1)
          const flick = round(sin(t + side) * 3)
          poly(amber, 0, -36, 16, -40, 24, -33, 11, -22, 0, -14)
          oval(22, -31, 10, 10, hot)
          oval(23, -33, 9, 8, amber)
          poly(sun, 17, -37, 28, -39, 32, -31, 24, -34, 20, -30)
          poly(hot, 17, -31, 29, -33, 34, -21, 28, -16, 19, -18)
          poly(amber, 22, -29, 29, -31, 32, -22, 25, -19)
          poly(sun, 27, -30, 30, -27, 32, -21, 28, -22)
          for (let j = 0; j < 4; j++) {
            const x = 19 - 2 * j,
              y = -65 + 9 * j,
              u = 43 - 3 * j + flick
            poly(hot, x - 7, y + 1, u, y - 8, u - 6, y + 5, x + 3, y + 17, x - 8, y + 12)
            poly(amber, x, y + 1, u, y - 8, u - 10, y + 7, x, y + 13)
            poly(sun, x, y + 3, u - 2, y - 6, u - 11, y + 3, x, y + 9)
            line(x, y + 5, u - 7, y - 3, white, 1)
          }
          poly(umber, 8, -64, 30, -76, 27, -55, 13, -48)
          poly(sun, 12, -64, 29, -75, 24, -57, 15, -53)
          poly(hot, 15, -63, 25, -69, 22, -57)
          ctx.restore()
        }
        poly(sun, -17, -38, 17, -38, 9, -28, 5, -29, 0, -18, -5, -29, -9, -28)
        poly(white, -10, -35, 10, -35, 0, -23)
        poly(
          amber,
          -23,
          -60,
          -18,
          -68,
          -7,
          -71,
          7,
          -71,
          18,
          -68,
          23,
          -60,
          22,
          -47,
          16,
          -41,
          8,
          -34,
          0,
          -32,
          -9,
          -35,
          -19,
          -42,
          -23,
          -51,
        )
        poly(sun, -22, -62, -12, -69, 12, -69, 22, -62, 20, -54, 15, -46, 0, -39, -15, -46, -20, -54)
        for (const side of [-1, 1]) {
          ctx.save()
          ctx.scale(side, 1)
          poly(hot, 4, -54, 21, -63, 19, -48, 14, -42, 7, -44)
          poly('#431029', 3, -52, 20, -59, 17, -49, 12, -46, 6, -47)
          if (!blink) {
            poly('#2cffff', 5, -51, 18, -56, 14, -49, 8, -48)
            box(11, -54, 3, 6, white)
            box(8, -52, 10, 1, white)
          }
          poly(white, 4, -55, 19, -65, 20, -61)
          poly(sun, 6, -44, 13, -43, 23, -49, 17, -41, 10, -39)
          poly(white, 0, -47, 11, -42, 9, -38, 3, -38, 0, -40)
          ctx.restore()
        }
        poly(umber, -5, -45, 5, -45, 3, -42, 0, -40)
        poly(white, -5, -36, 5, -36, 0, -33)
        poly(white, -4, -67, 0, -70, 4, -67, 0, -55)
        royalCrown(0, -74 + round(sin(t)), 1)
      }
    },
    bone ? '#84ffed' : '#fff583',
  )
}
// Share the tall wisps across all players, then animate only their placement.
function neonAura(id, x, y, s, t, dir, run) {
  const bone = id === 27,
    w = sin(3.5 * t),
    rim = bone ? '#54ffed' : '#fff774',
    bright = bone ? '#2affdf' : '#ffdb20',
    edge = bone ? '#8536fc' : '#ff6004'
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(dir * s, s)
  glow(0, -42, 91 + 3 * w, edge + 'e0')
  glow(0, -40, 68, bright + 'ee')
  if (!reducedFX) {
    const plume = sprite(
      'wisp' + id,
      68,
      102,
      () => {
        poly(
          edge + 'ac',
          -22,
          0,
          -27,
          -32,
          -20,
          -51,
          -21,
          -65,
          -13,
          -54,
          -5,
          -78,
          12,
          -96,
          3,
          -69,
          11,
          -42,
          23,
          -59,
          19,
          -42,
          26,
          -22,
          18,
          -4,
        )
        poly(
          bright,
          -19,
          -5,
          -22,
          -32,
          -16,
          -49,
          -13,
          -40,
          0,
          -74,
          10,
          -91,
          0,
          -63,
          7,
          -32,
          21,
          -52,
          14,
          -29,
          21,
          -13,
          14,
          -2,
        )
        poly(rim, -16, -5, -18, -31, -12, -21, 1, -60, -1, -35, 3, -21, 13, -32, 11, -9, 0, -2)
        poly(white, -12, -5, -4, -26, 0, -19, 7, -23, 4, -10)
      },
      edge + '53',
    )
    if (!bone) {
      ring(0, -45, 50 + 2 * w, '#fff375b8', 1, 2)
      ring(0, -45, 54 + 2 * w, '#ffd96191')
      for (let j = 0; j < 18; j++) {
        const a = (j * TAU) / 18 + 0.28 * t,
          r = cos(a),
          v = sin(a),
          k = 55 + 7 * (j % 3 === 0)
        line(51 * r, -45 + 51 * v, k * r, -45 + k * v, rim, 2)
        if (j % 3 === 0) star(k * r, -45 + k * v, 4, white)
      }
    }
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      for (let j = 0; j < 3; j++) {
        const pulse = sin(t * 4.5 + j * 1.9 + side)
        const a = (bone ? 0.25 : 0.56) + j * 0.33 + pulse * 0.09 - (run ? 0.1 * side : 0)
        stamp(plume, 19 + j * 4, -10 - j * 6, 0.91 - 0.13 * j + 0.065 * pulse, 1, a)
      }
      const u = 51 + 5 * sin(3 * t + side),
        v = -40 + 12 * sin(t * 2 + side)
      glow(u, v, 26, bright + 'b8')
      star(u, v, 6, white)
      ctx.restore()
    }
    for (let i = 0; i < 26; i++) {
      const u = (t * 0.55 + 0.618 * i) % 1,
        dx = sin(i * 31 + u * 1.7) * (46 + 35 * u),
        v = 7 - 105 * u
      star(dx, v, round((i % 3 ? 2 : 4) * sin(u * Math.PI)), i % 2 ? white : rim)
    }
  }
  ctx.restore()
}

function royalBody(id, f, run, blink) {
  if (id !== 29) return neonBody(id, f, run, blink)
  return sprite(
    'royal' + [id, f, run, blink],
    108,
    106,
    () => {
      const h = heroes[id],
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
        poly(shade, 2, -19, 14, -17, 13, -9, 19, -4, 18, 0, 5, 0, 4, -8)
        poly(core, 5, -13, 12, -14, 11, -8, 17, -4, 15, -3, 7, -4)
        box(7, -5, 8, 2, rim)
        box(12, -2, 3, 2, white)
        ctx.restore()
      }
      const dark = '#330f29',
        a = '#ef2640'
      poly(dark, -22, -34, -13, -38, 14, -38, 23, -29, 11, -10, 0, -6, -13, -10)
      for (const s of [-1, 1]) {
        ctx.save()
        ctx.scale(s, 1)
        poly(shade, 0, -28, 14, -38, 23, -34, 29, -21, 23, -22, 17, -14, 10, -19, 7, -13, 2, -12)
        poly(core, 3, -25, 17, -33, 22, -31, 25, -24, 18, -26, 13, -21, 4, -18)
        line(7, -24, 19, -30, rim, 2)
        poly(dark, 17, -22, 24, -24, 23, -15, 17, -10, 14, -14)
        box(19, -21, 3, 5, a)
        poly(dark, 6, -55, 18, -66, 31, -68, 43, -88, 41, -64, 32, -51, 19, -46, 12, -36)
        poly('#ae1533', 13, -57, 29, -65, 41, -83, 37, -64, 29, -55, 15, -50)
        poly('#ff6140', 19, -60, 32, -65, 41, -83, 35, -63, 26, -56)
        line(29, -64, 40, -83, rim, 2)
        for (let i = 0; i < 3; i++) line(22 + 5 * i, -61 - i * 4, 27 + 5 * i, -55 - i * 4, dark, 2)
        poly(shade, 15, -45, 35, -56, 31, -42, 18, -30)
        poly(core, 18, -40, 32, -51, 26, -40)
        ctx.restore()
      }
      poly(dark, -20, -56, -10, -66, 10, -66, 21, -54, 17, -38, 9, -30, 0, -27, -12, -32, -19, -42)
      poly(shade, -19, -56, -2, -65, 18, -59, 18, -52, 9, -56, 0, -47, -11, -55, -19, -52)
      poly(core, -12, -63, -3, -70, 0, -78, 7, -62, 0, -52)
      poly(rim, -3, -63, 0, -70, 3, -62, 0, -58)
      for (let i = -10; i <= 10; i += 4) poly('#ffedd2', i, -38, i + 3, -37, i + 2, -33 + abs(i) * 0.18)
      line(-8, -33, 0, -30, core, 2)
      line(2, -30, 10, -34, core, 2)
      for (const s of [-1, 1]) {
        ctx.save()
        ctx.scale(s, 1)
        poly(night, 3, -47, 17, -53, 14, -43, 5, -42)
        if (!blink) {
          poly('#ff680f', 4, -46, 15, -50, 12, -45, 6, -44)
          box(7, -47, 4, 2, white)
        }
        line(3, -50, 14, -55, core, 2)
        ctx.restore()
      }
      poly(core, 0, -29, 6, -22, 0, -14, -6, -22)
      poly(rim, 0, -26, 3, -22, 0, -17, -3, -22)
      box(-1, -24, 3, 4, white)
    },
    '#ff5b46',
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
  if (id !== 29) return neonAura(id, x, y, s, t, dir, run)
  const h = heroes[id],
    w = sin(4 * t)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(dir * s, s)
  glow(0, -36, 95, h.color + '94')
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
  if (!reducedFX)
    for (let i = 0; i < 19; i++) {
      const u = (t * 0.55 + 0.618 * i) % 1,
        dx = sin(i * 34 + u * 2) * (27 + 24 * u)
      const v = 7 - 90 * u
      poly(i % 2 ? '#fc3e27' : '#ffad1d', dx, v + 5, dx - 3, v, dx + 2, v - 10, dx + 2, v)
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
      stamp(royalBody(27, 0, false, false), u, v + H * 0.37, min(W / 90, H / 90) * (1 + sin(t * 3) * 0.025))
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
      stamp(royalBody(27, 0, false, false), u, v + H * 0.42, min(W / 90, H / 90) * k)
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
