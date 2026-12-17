// Daybreak shares geometry and timing between the local renderer and server.
/* SIM START */
function rayClock(t, dir) {
  return (dir || 1) * (0.25 + t * (0.45 + 0.095 * t))
}
function daybreakPulse(d) {
  p.pulse = 0.085
  const a = p.powerAge
  if (a >= 7) {
    if (p.nova) return
    p.nova = true
    for (const shot of G.shots) if (shot.enemy) shot.life = 0
    for (const z of G.zs)
      if (z.hp > 0) {
        damage(z, (z.boss ? 880 : 475) * d)
        z.freeze = max(z.freeze || 0, z.boss ? 0.55 : 2)
      }
    G.shake = 3
    fx('boom')
    return
  }
  const t = rayClock(a, p.powerDir)
  // Eight spokes share a single cooldown, including at the center.
  for (const z of G.zs) {
    if (z.hp <= 0) continue
    const x = z.x - p.x,
      y = z.y - p.y
    const angle = atan2(y, x) - t
    const arc = angle - (round((angle * 4) / Math.PI) * Math.PI) / 4
    const range = hypot(x, y)
    if (abs(sin(arc)) * range > z.r + 12 + range * 0.035) continue
    z.slow = max(z.slow || 0, 0.84)
    damage(z, (z.boss ? 113 : 69) * d)
  }
}
/* SIM END */
const lightFrames = []
function lightBody(f, run, blink) {
  return sprite(
    'light' + [f, run, blink],
    64,
    68,
    () => {
      const a = (TAU * f) / 8
      for (const side of [-1, 1]) {
        const step = run ? (side < 0 ? -6 : -3) : 0,
          x = side * 6 + step,
          y = run ? (side < 0 ? -4 : -1) : side < 0 ? -2 : 0
        box(x - 5, -16, 10, 14 + y, '#ffb221')
        box(x - 3, -13, 7, 10 + y, '#fff262')
        box(x - 3, -11, 5, 9 + y, '#fffce8')
        oval(x + 1, -3 + y, 6, 3, '#fffad2')
        box(x - 4, -2 + y, 11, 2, '#fff')
      }
      oval(0, -18, 13, 12, '#ff9f15')
      oval(0, -19, 11, 12, '#fff66e')
      oval(0, -17, 8, 10, '#ffffff')
      oval(0, -38, 18, 17, '#ffa917')
      oval(0, -39, 17, 16, '#fff05a')
      oval(1, -40, 15, 14, '#fffce9')
      oval(3, -41, 12, 11, '#ffffff')
      ctx.globalCompositeOperation = 'source-atop'
      for (let j = 0; j < 16; j++) {
        const t = j * 0.41 + a * 0.43
        box(-20, -9 - j * 3 + 2 * sin(t), 16 + 7 * sin(t), 1, '#ffd1338a')
        box(9 + 5 * cos(t), -10 - j * 3, 12, 1, '#ffffffcd')
      }
      ctx.globalCompositeOperation = 'source-over'
      for (const d of [-1, 1]) {
        ctx.save()
        ctx.translate(2, -36)
        ctx.scale(d, 1)
        poly('#e5811b', 2, 0, 13, -5, 10, 2, 5, 3)
        if (!blink) {
          poly('#55362e', 3, 0, 12, -4, 10, 1, 6, 2)
          box(6, 0, 4, 1, '#fff990')
        }
        ctx.restore()
      }
      poly('#ffbd17', 2, -51, 5, -46, 2, -40, -1, -46)
      box(1, -48, 2, 5, white)
      star(-10, -46, 3, '#fff')
      star(1, -15, 5, '#ffbd17')
      star(1, -15, 3, '#fff')
    },
    '#694227',
  )
}
function lightAura(x, y, s, t) {
  const f = floor(t * 20) % 60
  const art = (lightFrames[f] ??= make(188, 148, () => {
    ctx.translate(94, 101)
    const a = (TAU * f) / 60
    glow(0, -25, 69, '#ffb900c0')
    const r = 39 + sin(a * 2) * 2
    ring(0, -29, r, '#fff8ad', 1, 2)
    ring(0, -29, r + 5, '#ffe339b0')
    for (let i = 0; i < 16; i++) {
      ctx.save()
      ctx.translate(0, -29)
      ctx.rotate((i * TAU) / 16 + a * 0.5)
      const h = i % 2 ? 12 : 22
      poly('#ffd631', r - 2, 0, r + 6, -4, r + h + 5, 0, r + 6, 4)
      poly('#fffef5', r + 1, 0, r + 6, -2, r + h, 0, r + 6, 2)
      ctx.restore()
    }
    for (let i = 0; i < 14; i++) {
      let u = a + (i * TAU) / 14
      star(63 * cos(u), -28 + sin(u) * 42, 2 + (i % 3), i % 2 ? white : sun)
    }
    ring(0, -1, 33, '#fffde1', 0.23, 2)
  }))
  blit(art, x - 94 * s, y - 101 * s, s)
}
function daybreakArt(q, t) {
  const x = q.x,
    y = q.y,
    d = hypot(W, H),
    a = rayClock(min(7, t), q.powerDir)
  ctx.save()
  ctx.translate(x, y)
  if (t < 7) {
    const opening = min(1, 0.15 + t * 2.7),
      width = opening * (1 + 0.23 * sin(t * 6))
    glow(0, 0, 145, '#ffd5269e')
    for (let i = 0; i < 8; i++) {
      ctx.save()
      ctx.rotate(a + (i * TAU) / 8)
      // A feathered outer blade, a gold edge and a bright white core.
      for (const [w, c] of [
        [17, '#ffae0036'],
        [8, '#ffdf55c2'],
        [3, '#fffde7'],
      ]) {
        ctx.fillStyle = c
        ctx.beginPath()
        ctx.moveTo(0, -w * width)
        ctx.lineTo(d, -w * width * (1 + d / 530))
        ctx.lineTo(d, w * width * (1 + d / 530))
        ctx.lineTo(0, w * width)
        ctx.fill()
      }
      if (!reducedFX && !busyScreen)
        for (let j = 0; j < 7; j++) {
          const k = 32 + ((t * 160 + i * 71 + j * 76) % 530)
          star(k, ((i + j) % 2 ? 1 : -1) * 14, 3, white)
        }
      ctx.restore()
    }
    largeRing(0, 0, 41 + sin(t * 5) * 3, '#fffef6', 3)
    largeRing(0, 0, 59, '#ffde6c', 2)
    for (let i = 0; i < 8; i++) {
      const r = (i * TAU) / 8 + a
      star(cos(r) * 59, sin(r) * 59, 6, white)
    }
  } else {
    const u = clamp((t - 7) / 1.5, 0, 1)
    ctx.globalAlpha *= 1 - u
    glow(0, 0, 185, '#ffe05be0')
    for (let j = 0; j < 4; j++)
      largeRing(0, 0, d * (sqrt(u) - 0.05 * j), j % 2 ? '#fffdd3' : '#ffc521', j % 2 ? 3 : 8)
    for (let j = 0; j < (reducedFX ? 12 : 32); j++) {
      const r = (TAU * j) / (reducedFX ? 12 : 32)
      const l = (0.12 + u) * d * (0.3 + (j % 4) * 0.15)
      star(cos(r) * l, sin(r) * l, 7, white)
    }
  }
  ctx.restore()
}

// A floating pose shared by the body, weapon, and equipped accessories.
function lightLift() {
  return reducedFX ? 6 : 8 + sin(time * 3.2) * 2.6 + sin(time * 1.6) * 1.3
}
function lightFlight(x, y, s, dir, moving) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s * dir, s)
  const t = time * 3.2
  const lift = lightLift()
  const a = sin(t) * 0.23
  // Three tapered, hinged rays on each side fan back as the player glides.
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.translate(side * 9, -20)
    ctx.scale(side, 1)
    ctx.rotate(a + 0.06 + side * (moving ? 0.21 : 0))
    for (let j = 0; j < 3; j++) {
      const reach = 42 - j * 6 - (moving ? side * 8 : 0)
      const y = -27 + j * 16
      poly('#fcaa25', 1, -4 + j * 3, reach, y, reach - 10, y + 11, 10, 6 + j * 3)
      poly('#fffca5', 1, -4 + j * 3, reach, y, reach - 14, y + 10, 7, 4 + j * 3)
      poly('#fff', 2, -3 + j * 3, reach - 3, y + 2, 13, 2 + j * 3)
    }
    ctx.restore()
  }
  ring(0, lift, 18 + sin(t) * 2, '#fffbb2', 0.22, 1)
  for (let i = 0; i < 10; i++) {
    const age = (time * 1.35 + 0.37 * i) % 1
    const tx = (i % 2 ? 1 : -1) * (6 + 17 * age) - (moving ? age * 30 : 0)
    const ty = lift - 3 - age * (19 + i * 2)
    star(tx, ty, age < 0.44 ? 2 : 1, i % 2 ? '#ffdb42' : '#fffcec')
  }
  if (moving) {
    for (let i = 0; i < 3; i++) {
      const tail = 33 + sin(t * 2 + i) * 6 + i * 10
      line(-8, -5 - i * 7, -tail, 5 - i * 5, '#ffdf5782', 3)
      line(-8, -5 - i * 7, -tail, 5 - i * 5, '#ffffddf0')
    }
  }
  ctx.restore()
}
// A single exposure layer regardless of the number of active Light players.
// Draw after the other sky filters, before telegraphs, actors and floating labels.
function daybreakSky(players, slots) {
  let exposure = 0
  for (const q of players) {
    const state = slots[q.slot ?? 0]
    if (q.id !== 25 || state?.id !== 25) continue
    const t = state.visualAge ?? state.powerAge ?? 0
    const strength = clamp(t * 2.1, 0, 1) * clamp(state.powerT * 2, 0, 1) * (1 - (state.progress || 0))
    const nova = clamp(1 - abs(t - 7.18) * 1.85, 0, 1)
    exposure = max(exposure, strength * (0.45 + nova * 0.19))
  }
  if (exposure <= 0) return
  ctx.save()
  ctx.globalAlpha *= exposure * (reducedFX ? 0.52 : 1)
  box(-9, -9, W + 18, H + 18, '#fffef6')
  ctx.restore()
}

// Keep cosmetic motion separate from movement, damage and targeting.
function flightLift(id) {
  if (id >= 27) return reducedFX ? 3 : 4 + sin(time * 3.55) * 2.7
  if (id === 26) return reducedFX ? 5 : 8 + sin(time * 3.3) * 4
  if (id === 25) return lightLift()
  if (reducedFX) return 0
  if (id === 21) return 6 + 3 * sin(time * 2.5)
  if (id === 24) return 2 + 4 * (0.5 - 0.5 * cos(time * 4)) ** 2
  if (id === 22) return 2 + 1.5 * sin(time * 3.3)
  return 0
}
function eliteMovement(id, x, y, s, dir, run, f) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s * dir, s)
  if (id === 21) {
    // Two tiny satellites curve around Solar, stretching into comet tails.
    for (let side of [-1, 1]) {
      const t = time * 2.5 + side * 1.57
      for (let j = 7; j >= 0; j--) {
        const a = t - j * 0.106,
          u = cos(a) * 41 - (run ? 3 * j : 0),
          v = -24 + sin(a) * 17 + cos(a) * 18
        if (j) box(u, v, 4 - j * 0.32, 4 - j * 0.32, side > 0 ? '#c483ffb3' : '#75f3ffcf')
        else {
          oval(u, v, 5, 5, side > 0 ? '#9764fb' : '#5cc6ff')
          star(u, v, 6, white)
        }
      }
    }
  } else if (id === 22) {
    // White-edged silhouettes fall behind each stride, then melt into the shadow.
    const opacity = ctx.globalAlpha
    const ghost = shadeBody(f, run, false)
    for (let i = 2; i > 0; i--) {
      ctx.globalAlpha = (opacity * (run ? 0.32 : 0.18)) / i
      const tx = run ? -i * 14 : (i === 2 ? -1 : 1) * (7 + sin(time * 3) * 5)
      stamp(ghost, tx, run ? -i * 2 : sin(time * 3 + i) * 4, 0.98)
    }
    ctx.globalAlpha = opacity
    for (let j = 0; j < 9; j++) {
      const u = (j * 0.35 + time * 1.15) % 1
      const tx = (j % 2 ? -1 : 1) * (24 + 8 * sin(u * 5 + j)) - (run ? u * 30 : 0)
      const v = 2 - u * (35 + 2 * j)
      box(tx, v, 4, 6, '#060410')
      box(tx, v, 2, 1, '#f7f0ff')
    }
  } else {
    // Refracting steps. The facets fold flat, then rise to catch the next step.
    for (let j = 0; j < 6; j++) {
      const u = (time * 0.87 + j / 6) % 1
      const a = sin(Math.PI * u),
        tx = run ? 12 - u * 61 : (j % 2 ? -1 : 1) * (20 + 12 * a)
      const v = 6 - a * (run ? 9 : 22)
      const w = 2 + 3 * a,
        h = 2 + a * 10
      ctx.beginPath()
      ctx.moveTo(tx - w, v)
      ctx.lineTo(tx, v - h)
      ctx.lineTo(tx + w, v)
      ctx.lineTo(tx, v + h * 0.5)
      ctx.fillStyle = j % 2 ? '#62e4fd' : '#a282ff'
      ctx.fill()
      line(tx, v - h, tx - w, v, '#f5ffff', 2)
      if (u > 0.39 && u < 0.62) star(tx, v - h, 3, '#fff')
    }
  }
  ctx.restore()
}
