/* SIM START */
// Four pairs of enormous afterimages sweep inward, alternating directions.
// Each zombie is struck once per pass even if both images cross it.
function twinSweep(t) {
  const pass = floor(t / 1.8),
    u = min(1, (t / 1.8 - pass) * 1.32)
  return { pass, u, vertical: pass % 2 === 1, front: (1 - cos(u * Math.PI)) * 0.56 }
}
function luxPulse(d) {
  p.pulse = 0.055
  const t = p.powerAge,
    seq = twinSweep(t)
  if (t >= 7.2) {
    if (p.nova) return
    p.nova = true
    for (const z of G.zs) if (z.hp > 0) damage(z, (z.boss ? 1450 : 620) * d)
    for (const s of G.shots) if (s.enemy) s.life = 0
    for (const q of new Set([G.host || p, ...G.friends]))
      if (!q.observer && q.hp > 0) {
        heal(ceil(q.maxhp * 0.4), q)
        q.inv = max(q.inv, 2)
      }
    G.shake = 3
    fx('boom')
    return
  }
  const edge = seq.vertical ? H : W,
    reach = edge * seq.front + 18
  const key = 'whitePass' + (p.slot || 0),
    stamp = p.nextPower * 10 + seq.pass
  for (const z of G.zs) {
    if (z.hp <= 0 || z[key] === stamp) continue
    const pos = seq.vertical ? z.y : z.x
    if (min(pos, edge - pos) > reach + z.r) continue
    z[key] = stamp
    z.freeze = max(z.freeze || 0, z.boss ? 0.4 : 1.15)
    damage(z, (z.boss ? 425 : 170) * d)
  }
  for (const shot of G.shots)
    if (shot.enemy) {
      const pos = seq.vertical ? shot.y : shot.x
      if (min(pos, edge - pos) < reach) shot.life = 0
    }
}
/* SIM END */
function luxBody(f, run, blink) {
  return sprite(
    'lux' + [f, run, blink],
    72,
    74,
    () => {
      const w = '#ffffff',
        phase = (f * TAU) / 8
      // Weightless tapered mantle, detached heels and a swept flame silhouette.
      for (const s of [-1, 1]) {
        const a = run ? -6 : round(sin(phase + s) * 2)
        poly(w, s * 3, -12, s * 9, -12, s * 11 + a, -6, s * 9 + a, -3, s * 5 + a, -4)
        box(s * 7 - 2 + a, -2, 4, 2, w)
      }
      poly(w, -14, -23, -8, -28, 8, -28, 14, -23, 10, -18, 8, -13, 5, -12, 0, -6, -6, -13, -10, -15)
      const wind = round(2 * cos(phase)) - (run ? 5 : 0)
      poly(
        w,
        -15,
        -33,
        -20,
        -45,
        -18 + wind,
        -61,
        -9,
        -53,
        -5,
        -54,
        2 + wind,
        -65,
        7,
        -54,
        12,
        -54,
        19 + wind,
        -60,
        18,
        -47,
        20,
        -40,
        17,
        -33,
        10,
        -28,
        -10,
        -28,
      )
      oval(1, -42, 18, 14, w)
      for (const s of [-1, 1]) {
        const x = s * 8 + 2
        if (blink) box(x - 3, -39, 6, 2, '#000000')
        else {
          oval(x, -40, 3, 5, '#000000')
          box(x - 1, -45, 3, 10, '#000000')
          box(x + s * 3 - 1, -44, 2, 3, '#000000')
        }
      }
    },
    '#a5faff',
  )
}
function luxAura(x, y, s, t, dir, run) {
  ctx.save()
  ctx.translate(x, y - 26 * s)
  ctx.scale(dir * s, s)
  glow(0, 0, 78, '#70ffffb8')
  glow(0, -4, 48, '#ffffffea')
  if (!reducedFX) {
    for (const side of [-1, 1]) {
      // Silk trails break into a string of little stars behind the player.
      for (let j = 0; j < 2; j++) {
        ctx.beginPath()
        ctx.moveTo(0, 12)
        const wave = 10 * sin(3 * t + side + j)
        ctx.bezierCurveTo(
          54 * side,
          38 - wave,
          27 * side,
          -34 + wave,
          side * (39 + j * 7) - (run ? 28 : 4),
          -43 + j * 15 + wave,
        )
        ctx.strokeStyle = j ? '#caffffab' : '#ffffff'
        ctx.lineWidth = j ? 1 : 2
        ctx.stroke()
      }
    }
    for (let i = 0; i < 15; i++) {
      const u = (t * 0.57 + i * 0.618) % 1
      const dx = sin(i * 37 + u * 2) * (24 + 20 * u) - u * (run ? 46 : 4)
      star(dx, 30 - 79 * u, 1 + round(2 * sin(Math.PI * u)), i % 2 ? '#aaffff' : '#fff')
    }
  }
  ctx.restore()
}
function luxArt(q, t) {
  const { u, vertical, front } = twinSweep(t)
  const white = '#ffffff',
    cyan = '#90ffff'
  ctx.save()
  if (t < 7.2) {
    const width = vertical ? H : W,
      height = vertical ? W : H
    const a = sin(Math.PI * u)
    if (vertical) {
      ctx.translate(W, 0)
      ctx.rotate(Math.PI / 2)
    }
    for (const side of [-1, 1]) {
      ctx.save()
      if (side === 1) {
        ctx.translate(width, 0)
        ctx.scale(-1, 1)
      }
      const x = width * front
      const g = ctx.createLinearGradient(x - 86, 0, x + 6, 0)
      g.addColorStop(0, '#b8ffff00')
      g.addColorStop(0.94, '#79efffb5')
      g.addColorStop(1, '#ffffff')
      ctx.globalAlpha *= reducedFX ? 0.26 : 0.68
      box(x - 86, 0, 92, height, g)
      box(x, 0, 3, height, white)
      if (!reducedFX) {
        for (let j = 0; j < 24; j++) {
          const dy = height * ((j * 0.618 + u * 0.12) % 1)
          const len = 9 + abs(sin(j * 37)) * 57
          box(x - len, dy, len, 1 + (j % 3), j % 3 ? white : cyan)
        }
        ctx.globalAlpha *= a * 0.78
        stamp(luxBody(floor(t * 8) % 8, true, false), x - 25, height / 2 + 69, 2.35, 1)
      }
      ctx.restore()
    }
  } else {
    const k = clamp((t - 7.2) / 1.3, 0, 1),
      a = (1 - k) ** 2
    ctx.globalAlpha *= reducedFX ? 0.24 : 0.82
    box(0, 0, W, H, 'rgba(210,255,255,' + a * 0.67 + ')')
    const x = q.x,
      y = q.y - 24
    const r = (1 - a) * hypot(W, H)
    ring(x, y, r + 1, white, 1, 3)
    ring(x, y, r * 0.8 + 1, cyan, 1, 2)
    if (!reducedFX) {
      ctx.globalAlpha *= 1 - k
      glow(x, y, 140, '#ffffffee')
      for (let i = 0; i < 32; i++) {
        const b = (i * TAU) / 32,
          l = (0.25 + 0.72 * abs(sin(i * 57))) * r
        star(x + cos(b) * l, y + sin(b) * l, 6, white)
      }
    }
  }
  ctx.restore()
}
