// Animated elementals share the same hand anchors as Solar and Shade.
function shard(x, y, h, w, lean = 0) {
  const tip = x + lean
  poly('#173ec7', x - w, y - h * 0.19, tip, y - h, x + w, y - h * 0.28, x + w * 0.55, y, x - w * 0.65, y)
  poly('#26a5ff', x - w + 1, y - h * 0.2, tip, y - h + 1, x, y - 1)
  poly('#527aff', x, y - 1, tip, y - h + 1, x + w - 1, y - h * 0.28, x + w * 0.5, y - 1)
  poly('#87faff', tip, y - h, x - w * 0.6, y - h * 0.28, x, y - h * 0.42)
  line(tip, y - h + 1, x + w * 0.7, y - h * 0.42, '#d6ffff')
  line(x - w * 0.72, y - h * 0.24, tip, y - h + 2, '#66eeff')
}
function flame(x, y, h, w, t) {
  const tip = x + sin(t) * w * 0.66
  poly(
    '#dc1336',
    x - w,
    y - 2,
    x - w * 0.53,
    y - h * 0.46,
    x - w * 0.84,
    y - h * 0.76,
    x - w * 0.15,
    y - h * 0.53,
    tip,
    y - h,
    x + w * 0.62,
    y - h * 0.47,
    x + w,
    y - h * 0.61,
    x + w * 0.79,
    y - h * 0.2,
    x + w * 0.42,
    y,
    x - w * 0.42,
    y,
  )
  poly(
    '#ff5322',
    x - w * 0.79,
    y - 2,
    x - w * 0.3,
    y - h * 0.46,
    tip,
    y - h * 0.82,
    x + w * 0.53,
    y - h * 0.41,
    x + w * 0.47,
    y,
    x - w * 0.21,
    y,
  )
  poly(
    '#ffc42c',
    x - w * 0.5,
    y - 1,
    x - w * 0.17,
    y - h * 0.4,
    x + w * 0.35,
    y - h * 0.53,
    x + w * 0.41,
    y - 1,
    x,
    y + 1,
  )
  if (h > 10) line(x, y - 2, x - w * 0.12, y - h * 0.28, '#fff8a6', 2)
}
function pinions(x, y, scale, t, frost = false) {
  const colors = frost
    ? ['#225dd6', '#4ebeff', '#9ef4ff', '#e6ffff']
    : ['#b27ab6', '#ffca52', '#ffecae', '#fffef5']
  const [d, m, b, l] = colors
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.translate(round(x), round(y))
    ctx.scale(scale * side, scale)
    const lift = sin(t) * 6
    for (let i = 5; i >= 0; i--) {
      const u = 42 - i * 3 + cos(t) * 2,
        v = -24 + i * 6 - lift * (1 - i * 0.08)
      const y0 = i * 1.6
      poly(d, 1, y0, u - 12, v + 5, u, v - 3, u - 2, v + 4, u - 7, v + 9, 12, y0 + 10, 2, y0 + 7)
      poly(b, 2, y0, u - 12, v + 5, u - 1, v - 1, u - 4, v + 4, u - 8, v + 7, 12, y0 + 9)
      poly(l, 4, y0, u - 14, v + 4, u - 1, v - 2, u - 8, v + 5, 12, y0 + 6)
      line(7, y0 + 4, u - 8, v + 5, i % 2 ? l : b)
    }
    poly(m, 2, 1, 10, -7, 21, -6, 38, -19 - lift, 29, -6 - lift * 0.6, 19, 2, 10, 6)
    poly(l, 2, 0, 10, -9, 23, -8, 39, -21 - lift, 29, -9 - lift * 0.6, 18, 0, 10, 4)
    for (let j = 0; j < 4; j++) {
      const a = 9 + 4 * j,
        k = -4 - j * j * 0.74
      oval(a, k, 4, 3, b)
      oval(a + 1, k - 1, 4, 3, l)
    }
    star(30, -9 - lift, 2, white)
    ctx.restore()
  }
}
function elementalBody(id, f, run, blink) {
  return sprite('element' + [id, f, +run, +blink], 60, 62, () => {
    const ice = id === 18,
      phase = (f * TAU) / 8
    const [rim, light, mid, base, low, dark] = ice
      ? ['#e5ffff', '#83fcff', '#31c6ff', '#167bff', '#153ec7', '#101e75']
      : ['#fff9af', '#ffca34', '#ff6422', '#f1261e', '#b30834', '#650829']
    for (const side of [-1, 1]) {
      const stride = run ? round(sin(phase) * side * 4) : 0
      const lift = run ? max(0, round(cos(phase) * side * 4)) : 0
      const x = 5 * side + stride
      line(5 * side - 3, -14, x - 3, -8 - lift, low, 7)
      box(x - 3, -10 - lift, 6, 8, base)
      box(x - 2, -8 - lift, 3, 5, mid)
      box(x - 3, -5 - lift, 9, 4, low)
      box(x - 2, -5 - lift, 7, 2, base)
      box(x, -5 - lift, 4, 1, light)
    }
    poly(low, -11, -20, 0, -25, 11, -20, 7, -9, 0, -7, -7, -9)
    poly(mid, -10, -19, 0, -23, 10, -19, 5, -11, -3, -11)
    poly(base, -10, -18, -1, -14, 9, -19, 4, -10, -5, -10)
    for (const d of [-1, 1]) {
      line(9 * d, -19, 0, -12, light, 2)
      line(7 * d, -19, 0, -14, rim)
    }
    if (!ice) {
      for (let j = -2; j <= 2; j++) {
        const h = 11 + round(sin(phase + 2 * j) * 4) + (2 - abs(j)) * 3
        flame(j * 5, -34, h, 5, phase + j)
      }
    } else {
      for (const d of [-1, 1]) shard(10 * d, -34, 14, 4, d * 5)
      shard(-2, -36, 15, 5, 2)
    }
    // A single faceted head with a deep inset face and luminous eyes.
    poly(low, -14, -27, -13, -37, -6, -43, 6, -43, 14, -36, 14, -26, 9, -20, 0, -18, -8, -20)
    poly(mid, -14, -29, -12, -37, -6, -43, 6, -43, 14, -36, 12, -27, 7, -21, -6, -21)
    poly(light, -13, -35, -6, -43, 5, -43, 12, -37, 2, -34)
    poly(base, -12, -33, -5, -39, 3, -34, 8, -38, 14, -34, 11, -26, 5, -21, -5, -22)
    poly(low, -11, -33, -6, -35, 1, -31, 9, -35, 13, -32, 11, -25, 4, -21, -5, -22, -11, -27)
    poly(dark, -9, -31, -3, -31, 1, -29, 8, -32, 12, -31, 10, -25, 4, -22, -4, -23, -9, -26)
    line(-12, -36, -6, -42, rim, 2)
    line(6, -42, 11, -37, rim)
    line(-8, -24, -3, -21, light)
    line(6, -22, 10, -25, mid)
    for (const d of [-1, 1]) {
      ctx.save()
      ctx.translate(1, -28)
      ctx.scale(d, 1)
      if (blink) line(2, 1, 9, -1, light)
      else {
        poly(mid, 1, -1, 11, -5, 9, 1, 5, 4, 2, 3)
        poly(light, 1, 0, 10, -4, 8, 1, 5, 3, 2, 2)
        poly(rim, 2, 0, 9, -3, 7, 1, 4, 2)
        box(5, -1, 2, 3, white)
        line(1, -2, 9, -6, light)
      }
      ctx.restore()
    }
    if (ice) {
      poly(rim, -2, -38, 1, -41, 4, -38, 1, -32)
      line(0, -37, 1, -34, mid)
      star(-8, -39, 2, white)
    } else {
      poly(low, -4, -42, 2, -38, 7, -41, 5, -37, 1, -32)
      line(1, -41, -1, -38, rim)
      line(-1, -38, 2, -37, light)
      line(2, -37, 1, -34, rim)
      line(-13, -32, -11, -28, light)
    }
  })
}
function spiritBody(id, f, run, blink) {
  if (id !== 20) return elementalBody(id, f, run, blink)
  return sprite('spirit' + [id, f, +run, +blink], 56, 58, () => {
    const t = (f * TAU) / 8,
      b = round(sin(t) * 2)
    {
      // Seraph wears a pearl robe with a split gold hem.
      poly('#7761ac', -6, -16, 6, -16, 11, -4, 6, -4, 4, 0, 0, -2, -5, 0, -11, -4)
      poly('#fff1bf', -5, -15, 5, -15, 9, -5, 3, -2, 0, -5, -4, -2, -9, -4)
      poly('#ffffff', -3, -12, 3, -12, 4, -3, 0, -5, -4, -3)
      line(-8, -5, -3, -3, '#ffb12e', 2)
      line(2, -3, 7, -5, '#ffb12e', 2)
      for (let side of [-1, 1]) {
        oval(10 * side, -19, 5, 12, '#b67d71')
        oval(11 * side, -20, 4, 12, '#ffe299')
        star(13 * side, -15 + b, 2, white)
      }
      oval(0, -24, 13, 12, '#faaf57')
      oval(0, -25, 12, 11, '#fff2b0')
      oval(1, -21, 10, 8, '#ecaa85')
      oval(1, -20, 9, 7, '#ffe6ce')
      for (let i = -2; i <= 2; i++) {
        const u = i * 5,
          v = -29 + abs(i)
        poly('#efb05a', u - 3, v - 1, u + 4, v - 3, u + 3, v + 1, u - 2, v + 7)
        poly('#fff6c6', u - 3, v - 2, u + 4, v - 4, u + 3, v, u - 2, v + 5)
      }
      for (let s of [-1, 1]) {
        line(0, -28, s * 10, -32, '#e59532', 2)
        line(0, -29, s * 10, -33, '#fff9ac')
      }
      star(0, -28, 4, '#fda520')
      star(0, -28, 2, white)
      star(0, -11, 3, '#ffbd25')
      star(0, -11, 1, white)
      box(0, -15, 3, 1, '#a75652')
    }
    for (let s of [-1, 1]) {
      const x = s * 5 - 1
      const color = id === 18 ? '#63f9ff' : id === 19 ? '#ffcb35' : '#e69d16'
      if (blink) {
        box(x, -19, 5, 1, id === 20 ? ink : color)
        continue
      }
      box(x - 1, -23, 6, 7, id === 20 ? '#592254' : ink)
      box(x, -22, 4, 6, color)
      box(x, -22, 3, 4, '#ffffef')
      box(x + 3, -18, 1, 2, white)
      if (id !== 20) line(x + 2 - s * 3, -22, x + 2 + s * 3, -24, color)
    }
  })
}
const spiritFrames = new Map()
function spiritGlow(id, x, y, s, t) {
  const f = floor(t * 13) % 32,
    key = id * 32 + f
  if (!spiritFrames.has(key)) {
    spiritFrames.set(
      key,
      make(124, 94, () => {
        ctx.translate(62, 72)
        const a = (f * TAU) / 32,
          c = heroes[id].color
        glow(0, -18, id === 20 ? 44 : 33, c + '8f')
        if (id === 20) {
          ring(0, -19, 27, '#ffec9288', 1, 1)
          ring(0, -19, 29, '#ffe461a8')
          for (let k = 0; k < 12; k++) {
            let u = (k * TAU) / 12 + a * 0.5
            line(cos(u) * 27, -19 + sin(u) * 27, cos(u) * 34, -19 + sin(u) * 34, '#fff19ba2', 1)
          }
          pinions(0, -15, 1, 2 * a)
          ring(0, -40 + 2 * sin(a), 13, '#ffad26', 0.24, 3)
          ring(0, -41 + 2 * sin(a), 13, '#fffbb2', 0.24, 2)
          star(10, -41 + 2 * sin(a), 3, white)
        } else if (id === 18) {
          glow(0, -24, 47, '#218fffbb')
          ring(0, -23, 32, '#73faff9c')
          ring(0, -3, 32, '#cafaffc5', 0.23)
          // Splayed crystal fans and a rotating six-point snowflake.
          for (let j = 0; j < 6; j++) {
            ctx.save()
            ctx.translate(0, -23)
            ctx.rotate((j * TAU) / 6 + a)
            line(0, -17, 0, -39, '#c5feff', 2)
            for (const d of [-1, 1]) line(0, -26, d * 5, -31, '#99faff', 2)
            star(0, -39, 3, white)
            ctx.restore()
          }
          for (const d of [-1, 1]) {
            for (let j = 0; j < 3; j++) {
              const y = -17 + 8 * j + 2 * sin(a * 2 + j)
              shard(d * (16 + 3 * j), y, 34 - 10 * j, 6, d * (12 + 4 * j))
              star(d * (27 + 7 * j), y - 33 + 10 * j, 3, white)
            }
          }
          for (let j = 0; j < 5; j++) {
            const k = a + (j * TAU) / 5
            shard(32 * cos(k), -16 + sin(k) * 14, 9, 3, cos(k) * 4)
          }
        } else {
          glow(0, -24, 45, '#ff4000ca')
          ring(0, -4, 30, '#ffbc56', 0.24, 2)
          for (const d of [-1, 1]) {
            for (let j = 0; j < 4; j++) {
              const h = 31 - 4 * j + 6 * sin(a * 3 + j + d)
              flame(d * (13 + j * 5), -17 + j * 5, h, 8 - j, a * 2 + j)
            }
            for (let j = 0; j < 27; j++) {
              const k = a * 2 + j * 0.06 + (d === 1 ? 0 : Math.PI)
              const x = 36 * cos(k),
                y = -25 + 29 * sin(k) - x * 0.25
              const r = 1 + floor(j / 7)
              box(x - r, y - r, 2 * r, 2 * r, j < 19 ? '#ff4527' : '#ffb32d')
              if (j >= 10) box(x - 1, y - 1, 2, 2, '#ffeb7d')
              if (j === 26) star(x, y, 5, white)
            }
          }
        }
        for (let j = 0; j < 16; j++) {
          let k = a + j * 13.4,
            z = (j * 0.654 + f / 32) % 1
          const u = (id === 20 ? 45 : 41) * sin(k),
            v = 2 - z * 60
          if (j % 3 === 0) star(u, v, 1 + round(sin(a * 3 + j) * 0.6), white)
          else box(u, v, 2, 2, j % 2 ? c : heroes[id].light)
        }
      }),
    )
  }
  blit(spiritFrames.get(key), x - 62 * s, y - 72 * s, s)
}
// Ability geometry is derived from synchronized power age, so a full
// arena of effects adds no particle lists to the network snapshots.
/* SIM START */
function iceFront(age) {
  const progress = age < 2.8 ? age / 2.8 : 1 - (age - 2.8) / 2.8
  return progress * (W + 120) - 60
}
function dragon(q, side, t) {
  const a = side * Math.PI + q.powerDir * t * 3.45
  const r = 28 + min(1, t * 0.92) * (126 + 46 * sin(t * 2.15 - 1.4))
  return { x: q.x + r * cos(a), y: q.y + r * sin(a) * 0.89 }
}
function beginSpiritPower() {
  if (sel >= 27) beginRoyal()
  if (sel === 23) {
    p.landings = Array(ballCount).fill(0)
    p.arcHits = Array.from({ length: ballCount }, () => new WeakMap())
  }
  if (sel === 24) p.refraction = (p.refraction || 0) + 1
  if (sel !== 29) p.inv = max(p.inv, 1.25)
  if (sel === 18) p.iceCast = (p.iceCast || 0) + 1
  if (sel === 20) {
    for (const unit of new Set([G.host || p, ...G.friends])) {
      if (unit.observer) continue
      if (unit.hp <= 0) {
        unit.hp = ceil(unit.maxhp * 0.5)
        unit.inv = 2.4
        unit.gun = 0
        unit.dash = 0
      } else heal(ceil(unit.maxhp * 0.35), unit)
      circleFX(unit.x, unit.y, 68, '#ffeb76', 0.72)
    }
  }
}
function spiritPulse(d) {
  if (sel >= 27) return royalPulse(d)
  if (sel === 26) return luxPulse(d)
  if (sel === 25) return daybreakPulse(d)
  if (sel === 23) return reboundPulse(d)
  if (sel === 24) return refractPulse(d)
  if (sel === 22) return shadePulse(d)
  if (sel === 21) return galaxyPulse(d)
  const a = p.powerAge
  const key = p.slot
  if (sel === 18) {
    p.pulse = 0.06
    const phase = a < 2.8 ? 1 : 2,
      x = iceFront(a)
    for (const z of G.zs) {
      if (z.hp <= 0 || abs(z.x - x) > z.r + max(30, W * 0.03)) continue
      z.iceHit ??= {}
      const stamp = 2 * p.iceCast + phase
      if (z.iceHit[key] === stamp) continue
      z.iceHit[key] = stamp
      if (phase === 1) {
        z.freeze = max(z.freeze, z.boss ? 1.4 : 6)
        damage(z, 48 * d)
      } else {
        const frozen = z.freeze > 0
        z.freeze = 0
        z.slow = 1.5
        burst(z.x, z.y - 12, '#7efaff', 6, 90)
        damage(z, (frozen ? 275 : 135) * d)
      }
    }
  } else if (sel === 19) {
    p.pulse = 0.105
    for (let side = 0; side < 2; side++) {
      const head = dragon(p, side, a)
      const body = [
        head,
        dragon(p, side, max(0, a - 0.14)),
        dragon(p, side, max(0, a - 0.28)),
        dragon(p, side, max(0, a - 0.42)),
      ]
      for (const z of G.zs) if (z.hp > 0 && body.some((b) => near(z, b, z.r + 29))) damage(z, 53 * d)
      if (a > 6.05 && !p.nova) {
        for (let j = 0; j < 2; j++) {
          const m = dragon(p, j, a)
          explode(m.x, m.y, 144, 225 * d, '#ff3925')
          shock(m.x, m.y, 76, '#ff742e')
        }
        G.shake = 3
        p.nova = true
        fx('boom')
      }
    }
  } else {
    p.pulse = 0.49
    if (a >= 6.93 && !p.nova) {
      p.nova = true
      for (const z of G.zs) if (z.hp > 0) damage(z, 168 * d)
      for (const unit of new Set([G.host || p, ...G.friends])) heal(ceil(unit.maxhp * 0.13), unit)
      fx('boom')
    }
    const targets = []
    for (let i = 0; i < 3; i++) {
      let best = null
      for (const z of G.zs)
        if (z.hp > 0 && (!best || z.hp > best.hp) && !targets.some((o) => near(z, o, 68))) best = z
      if (!best) break
      const hit = { x: best.x, y: best.y }
      targets.push(hit)
      G.bits.push({ type: 'heaven', x: hit.x, y: hit.y, l: 0.47 })
      explode(hit.x, hit.y, 62, 116 * d, '#ffd762')
    }
    for (const q of new Set([G.host || p, ...G.friends])) heal(3, q)
  }
}
/* SIM END */
function heavenLight(x, y, l) {
  const r = 5 + sin((l / 0.47) * Math.PI) * 15
  box(x - r, 0, r * 2, y, '#ffc12b63')
  box(x - r * 0.58, 0, r * 1.16, y, '#fff694c4')
  box(x - 3, 0, 6, y, '#fffef4')
  for (const side of [-1, 1]) box(x + side * (r + 5), 0, 2, y, '#fffaad')
  ring(x, y, r * 2, '#ffec5f', 0.4, 2)
  star(x, y - 19, ceil(r * 1.35), white)
  pinions(x, y - 15, 0.53, 4 * l)
}
function spiritTalent(q, t) {
  if (q.id >= 27) return royalArt(q, t)
  if (q.id === 26) return luxArt(q, t)
  if (q.id === 25) return daybreakArt(q, t)
  if (q.id === 23) return reboundArt(q, t)
  if (q.id === 24) return refractArt(q, t)
  if (q.id === 22) return shadeStrike(q, t)
  if (q.id === 21) return drawGalaxies(q, t)
  if (q.id === 18) {
    const x = iceFront(t),
      side = t < 2.8 ? 1 : -1
    box(x - (side > 0 ? 65 : 0), 0, 65, H, '#418aff40')
    for (let k = 0; k < (reducedFX ? 1 : busyScreen ? 2 : 4); k++) {
      const u = x - side * k * 22
      line(u, 0, u, H, k ? '#5cdeff99' : '#d6ffffac', 2)
      for (let y = 24; y <= H + 24; y += busyScreen ? 48 : 30) {
        let v = y + 11 * k,
          xx = u + sin(y * 0.62 + k + t * 4) * 9
        const size = (k === 0 ? 60 : 33) + sin(t * 5 + y) * 11
        shard(xx, v, size, 10, side * 12)
        star(xx + side * 9, v - size + 2, 3, white)
      }
    }
  } else if (q.id === 19) {
    for (let side = 0; side < 2; side++) {
      const n = reducedFX ? 7 : busyScreen ? 13 : 22
      for (let j = n; j >= 0; j--) {
        const b = dragon(q, side, max(0, t - (0.52 * j) / n)),
          r = 17 - (13 * j) / n
        oval(b.x, b.y, r + 4, r + 4, '#c4173788')
        oval(b.x, b.y, r, r, '#ff4422')
        oval(b.x, b.y, r * 0.6, r * 0.6, '#ffb731')
        if (j % 3 === 0) flame(b.x, b.y, r * 2.8, r, t * 7 + j)
        if (j === 0) {
          glow(b.x, b.y, 38, '#ff712aab')
          ctx.save()
          ctx.translate(round(b.x), round(b.y))
          ctx.scale(1.3, 1.3)
          ctx.rotate(side * Math.PI + q.powerDir * (t * 3.45 + Math.PI / 2))
          for (const s of [-1, 1]) {
            ctx.save()
            ctx.scale(1, s)
            poly('#900f35', -17, -15, 1, -8, 16, -4, 18, 1, -10, 1)
            poly('#ffe05b', -22, -17, -3, -10, 3, -3, -8, -5)
            poly('#ff4225', -15, -10, 5, -6, 16, -3, 16, 0, -8, 0)
            line(1, -5, 7, -3, white, 2)
            ctx.restore()
          }
          ctx.restore()
        }
      }
    }
  } else {
    const r = 96 + sin(t * 4) * 6
    glow(q.x, q.y - 13, 128, '#ffe47269')
    ring(q.x, q.y, r, '#ffe273', 0.55, 2)
    ring(q.x, q.y, r - 7, white, 0.55)
    for (let i = 0; i < 12; i++) {
      const a = t * 1.25 + (i * TAU) / 12
      star(q.x + r * cos(a), q.y + 0.55 * r * sin(a), 3, sun)
    }
    if (!reducedFX) pinions(q.x, q.y - 26, 2.15, t * 4)
    ring(q.x, q.y - 69 + sin(t * 3) * 4, 44, '#ffc744', 0.27, 3)
    ring(q.x, q.y - 70 + sin(t * 3) * 4, 41, '#fffee2', 0.27, 2)
  }
}
function elementalShot(s, x, y) {
  if (s.element >= 27) {
    const c = heroes[s.element]
    line(x - s.vx * 0.047, y - s.vy * 0.047, x, y, c.color, 4)
    star(x, y, 6, c.light)
    star(x, y, 3, white)
    return
  }
  if (s.element === 26) {
    line(x, y, x - s.vx * 0.07, y - s.vy * 0.07, '#9fffff97', 3)
    star(x, y, 6, '#ffffff')
    return
  }
  if (s.element === 25) {
    const a = atan2(s.vy, s.vx)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    box(-19, -2, 19, 4, '#ffb51eab')
    box(-13, -1, 14, 2, white)
    star(0, 0, 6, '#ffcf29')
    star(0, 0, 4, white)
    ctx.restore()
    return
  }
  if (s.element === 23) return drawBall(x, y, 6, time)
  if (s.element === 24) {
    star(x - s.vx * 0.03, y - s.vy * 0.03, 4, '#fac1ff')
    cutGem(x, y, 7)
    return
  }
  const n = hypot(s.vx, s.vy) || 1,
    u = s.vx / n,
    v = s.vy / n
  if (s.element === 22) {
    for (let i = 4; i >= 0; i--) {
      const k = sin(time * 20 + i) * i
      const xx = x - u * i * 5 - v * k,
        yy = y - v * i * 5 + u * k
      oval(xx, yy, 6 - i, 6 - i, '#000000')
      if (i > 0) box(xx + i, yy - i * 2, 2, 2, '#000000')
    }
    ring(x, y, 6, '#434343')
    return
  }
  if (s.element === 21) {
    glow(x, y, 18, '#954affcc')
    for (let i = 0; i < 5; i++) {
      const k = sin(time * 20 + i) * i
      star(x - u * i * 5 - v * k, y - v * i * 5 + u * k, 4 - floor(i * 0.75), i % 2 ? '#ff58ed' : '#58eeff')
    }
    ring(x, y, 5, '#ed93ff', 0.8, 2)
    star(x, y, 4, white)
    return
  }
  const ice = s.element === 18,
    fire = s.element === 19,
    c = heroes[s.element].color
  glow(x, y, 14, c + '91')
  for (let i = 0; i < 4; i += busyScreen ? 2 : 1) {
    const d = i * 6,
      k = sin(time * 19 + i * 3 + x * 0.3) * i * 1.1
    const xx = x - u * d - v * k,
      yy = y - v * d + u * k
    if (ice) star(xx, yy, 3 - floor(i / 2), i % 2 ? '#038aff' : '#c4ffff')
    else if (fire) flame(xx, yy + 2, 6 + sin(i + time * 18) * 3, 4 - i * 0.5, time * 12 + i)
    else star(xx, yy, 4 - i, '#ffe05d')
  }
  if (ice) {
    poly(
      '#0082ff',
      x + u * 7,
      y + v * 7,
      x - v * 4,
      y + u * 4,
      x - u * 11,
      y - v * 11,
      x + v * 4,
      y - u * 4,
    )
    line(x - u * 8, y - v * 8, x + u * 6, y + v * 6, '#adffff', 2)
  } else if (fire) {
    oval(x, y, 5, 4, '#fc2025')
    oval(x, y, 3, 3, '#ff9122')
  } else ring(x, y, 5, sun)
  star(x, y, 3, white)
}

// These cosmetics can be worn by every character. Their IDs are appended
// after the original catalog, preserving all existing equipment numbers.
function spiritHat(i, t) {
  if (i === 11) {
    for (let j = -2; j <= 2; j++) shard(j * 5, 2, 14 - abs(j) * 3 + sin(t * 3 + j), 3, j * 1.6)
    box(-11, 0, 23, 2, '#89faff')
    star(0, -2, 3, white)
  } else if (i === 12) {
    for (let side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      poly('#811034', 4, 0, 14, -2, 18, -12, 12, -6, 7, -6)
      poly('#ff5f20', 6, -1, 13, -3, 16, -9, 11, -5, 7, -5)
      flame(11, -4, 9 + 2 * sin(t * 7), 4, t * 5)
      ctx.restore()
    }
    box(-7, 0, 14, 2, '#eb4523')
    star(0, 0, 3, '#ffd558')
  } else {
    pinions(0, -1, 0.49, t * 4)
    ring(0, -12 + sin(t * 3), 10, sun, 0.22, 2)
    star(0, -3, 5, sun)
    star(0, -3, 3, white)
  }
}
function spiritPet(i, f) {
  if (i === 21) {
    for (const side of [-1, 1]) {
      oval(side * 6, -15 + f, 4, 4, '#58deff')
      oval(side * 6, -15 + f, 2, 2, '#174bb1')
    }
    oval(0, -8, 9, 8, '#2583ff')
    oval(0, -9, 8, 6, '#a3f6ff')
    oval(0, -5, 4, 3, white)
    box(-1, -7, 3, 2, ink)
    star(0, -13, 3, white)
  } else if (i === 22) {
    flame(0, -4, 17 + f * 4, 9, f * 4)
    for (let side of [-1, 1]) poly('#ffbe31', side * 4, -11, side * 10, -17, side * 8, -7)
    oval(0, -7, 8, 6, '#fc3426')
    oval(0, -7, 6, 4, '#660f48')
  } else {
    pinions(0, -8, 0.32, f * 3 + 1)
    ring(0, -17 + f, 6, sun, 0.3, 2)
    oval(0, -8, 7, 6, '#ffc145')
    oval(0, -9, 6, 5, white)
    star(0, -5, 2, sun)
  }
  for (let x of [-4, 2]) {
    box(x, -10 + f, 2, 4, i === 22 ? '#fff367' : ink)
    box(x, -10 + f, 1, 1, white)
  }
}
function spiritFinish(x, y, i, t) {
  const d = sqrt(clamp(t, 0, 1)),
    r = 5 + d * 49,
    c = sets[i - 1][2]
  ctx.save()
  ctx.translate(round(x), round(y))
  ctx.globalAlpha *= min(1, 3 * (1 - t))
  glow(0, 0, 35, c + 'be')
  ring(0, 0, r, c, 0.66, 2)
  if (i === 23) {
    pinions(0, 0, d * 1.22, 4 * t)
    box(-5, -60 * d, 10, 60 * d, '#ffed82c7')
    ring(0, -38 * d, r * 0.46, sun, 0.3, 2)
  }
  for (let j = 0; j < (busyScreen ? 6 : 10); j++) {
    const a = (TAU * j) / (busyScreen ? 6 : 10) + t * 0.64,
      u = cos(a) * r * 0.8,
      v = sin(a) * r * 0.54
    if (i === 21) shard(u, v, 10 + 16 * (1 - t), 4, cos(a) * 9)
    else if (i === 22) flame(u, v, 14 + 12 * (1 - t), 7, j + t * 8)
    star(u, v - 9, 3, white)
  }
  star(0, 0, round(16 * (1 - t)), white)
  ctx.restore()
}
function spiritAura(id, a) {
  const c = heroes[id].color
  ring(0, 0, 36, c, 0.3, 2)
  if (id === 18) {
    for (let j = 0; j < 13; j++) {
      const b = (TAU * j) / 13,
        x = cos(b) * 34,
        y = sin(b) * 9
      if (sin(b) < 0.25) shard(x, y, 25 + 10 * sin(a * 2 + j), 7, cos(b) * 13)
    }
    for (let j = 0; j < 37; j++) {
      let y = -43 + 8 * sin(a + j * 0.26)
      box(j * 2 - 36, y, 2, 18 + 6 * sin(a * 2 + j * 0.5), '#54ffdf54')
      box(j * 2 - 36, y, 2, 2, '#9bfffe')
    }
  } else if (id === 19) {
    for (let j = 0; j < 9; j++) {
      const b = a * 2 + (TAU * j) / 9
      const x = 35 * cos(b),
        y = -22 + 21 * sin(b)
      flame(x, y, 16 + 5 * sin(a * 3 + j), 7, a * 4 + j)
    }
    for (let j = 0; j < 4; j++) ring(0, -19, 32 + j * 2, j % 2 ? '#ffc632ac' : '#ff2a1ac8', 0.86)
  } else {
    for (let k = 0; k < 4; k++) pinions(0, -31 + k * 13, 1.32 - k * 0.19, a * 2 + k)
    for (let r of [21, 32]) ring(0, -55 + sin(a * 3) * 2, r, '#ffdf6d', 0.24, 2)
    star(0, -57, 7, sun)
    star(0, -57, 4, white)
  }
  for (let j = 0; j < 12; j++) star(38 * cos(a + j * 4), -19 + 30 * sin(a * 2 + j), j % 3 ? 1 : 3, white)
}
