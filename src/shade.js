// One white pixel separates his limbs from the moving black aura.
function shadeBody(f, run, blink) {
  return sprite(
    'shade' + [f, run, blink],
    68,
    70,
    () => {
      const phase = (f * TAU) / 8
      for (const side of [-1, 1]) {
        const dx = run ? round(4 * sin(phase) * side) : 0,
          x = 8 * side + dx
        const lift = run ? min(0, round(5 * cos(phase) * side)) : 0
        box(x - 5, -16, 10, 13 + lift, '#000000')
        oval(x + 1, -4 + lift, 6, 3, '#000000')
      }
      oval(0, -21, 15, 13, '#ffffff')
      oval(0, -21, 15, 12, '#000000')
      oval(0, -38, 18, 16, '#ffffff')
      oval(0, -39, 18, 16, '#000000')
      for (const s of [-1, 1]) {
        ctx.save()
        ctx.translate(1, -36)
        ctx.scale(s, 1)
        if (blink) box(3, 0, 9, 1, '#bbbbbb')
        else {
          poly('#ffffff', 3, -1, 13, -5, 10, 1, 5, 2)
          box(7, -2, 2, 4, '#ffffff')
        }
        ctx.restore()
      }
    },
    '#ffffff',
  )
}
const smokeFrames = []
function shadeAura(x, y, s, t) {
  const f = floor(t * 18) % 48
  const image = (smokeFrames[f] ??= make(206, 146, () => {
    const a = (f * TAU) / 48
    ctx.translate(103, 101)
    glow(0, -25, 62, '#000000de')
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      for (let j = 0; j < 6; j++) {
        const lift = sin(a * 2 + j + 0.4 * side) * 6
        const len = 76 - 4 * j + 7 * cos(a + j)
        const tip = -76 + j * 13 + lift
        const root = -33 + j * 5
        poly(
          '#00000066',
          7,
          root - 5,
          46,
          root - 8,
          len + 11,
          tip - 6,
          len - 8,
          tip + 18,
          30,
          root + 14,
          7,
          root + 12,
        )
        poly(
          '#000000ee',
          8,
          root - 5,
          37,
          root - 10,
          len - 9,
          tip + 11,
          len,
          tip,
          len - 4,
          tip + 15,
          35,
          root + 7,
          16,
          root + 9,
        )
        line(25, root, 40, root - 6, '#232323')
      }
      for (let j = 0; j < 21; j++) {
        const k = (f / 48 + j * 0.326 + side + 1) % 1
        const xx = 17 + abs(cos(2.8 * j + a)) * (34 + k * 31),
          yy = 3 - 88 * k
        const r = 1 + (j % 3)
        box(xx, yy, r, r * 2, '#000000')
        if (j % 5 === 0) line(xx, yy, xx + 6, yy - 9, '#000000', 2)
      }
      ctx.restore()
    }
    oval(0, 0, 44, 8, '#000000a6')
    ring(0, 0, 49 + 5 * sin(a * 3), '#000000', 0.2, 2)
    ring(0, 0, 57 + 4 * sin(a * 2), '#00000099', 0.2)
  }))
  blit(image, x - 103 * s, y - 101 * s, s)
}
/* SIM START */
function shadePulse(d) {
  p.pulse = 0.55
  p.trail = []
  for (const z of G.zs) if (z.hp > 0) z.slow = max(z.slow || 0, 0.78)
  for (let i = 0; i < 3; i++) {
    let target
    for (const z of G.zs) {
      if (z.hp <= 0 || p.trail.some((q) => near(z, q, 78))) continue
      if (!target || z.hp > target.hp) target = z
    }
    if (!target) break
    const hit = { x: round(target.x), y: round(target.y) }
    p.trail.push(hit)
    for (const z of G.zs)
      if (z.hp > 0 && near(z, hit, z.r + 73)) {
        z.slow = max(z.slow || 0, 1.25)
        damage(z, 125 * d)
      }
    heal(2, p)
  }
}
/* SIM END */
function shadeStrike(q, t) {
  const a = (t % 0.68) / 0.68
  for (const hit of q.trail || []) {
    const x = hit.x,
      y = hit.y
    ctx.save()
    ctx.globalAlpha *= 1 - a * a
    oval(x, y, 56, 14, '#00000088')
    ring(x, y, 28 + 46 * a, '#000000', 0.36, 2)
    if (!reducedFX) {
      const side = hit.x > q.x ? 1 : -1
      stamp(shadeBody(1, false, false), x - 17 * side, y - 26 * a, 0.95, side)
      for (let j = 0; j < 3; j++) {
        const dx = j * 13 - 14
        poly(
          '#000000',
          x + dx - 26,
          y - 55 - a * 21,
          x + dx - 21,
          y - 31,
          x + dx + 27,
          y + 10,
          x + dx - 9,
          y - 13,
        )
      }
    }
    ctx.restore()
  }
}
