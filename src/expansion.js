// IDs 9–12 extend each original equipment family without shifting any save keys.
/* SIM START */
function advancedTrap(b) {
  if (b.mod === 13) {
    // Find the nearest five once on trigger. The snare shares the standard immobilize timer.
    const hits = G.zs
      .filter((z) => z.hp > 0 && near(b, z, 77))
      .sort((a, z) => hypot(a.x - b.x, a.y - b.y) - hypot(z.x - b.x, z.y - b.y))
      .slice(0, 5)
    for (const z of hits) {
      z.freeze = max(z.freeze || 0, z.boss ? 0.45 : 2)
      ray(b, z, '#a6ff82', 'bolt')
      damage(z, 45 + 3 * G.wave)
    }
    circleFX(b.x, b.y, 77, '#a6ff82', 0.3)
    return
  }
  if (b.mod === 9) {
    for (const endpoint of [
      { x: 0, y: b.y + 9 },
      { x: W, y: b.y + 9 },
      { x: b.x, y: 0 },
      { x: b.x, y: H },
    ])
      ray(b, endpoint, '#ff875e')
    for (const z of G.zs)
      if (z.hp > 0 && min(abs(b.x - z.x), abs(b.y - z.y)) < z.r + 16) damage(z, 140 + G.wave * 6)
  } else if (b.mod === 10) {
    for (const q of [p, ...G.friends]) if (q.hp > 0 && !q.observer) heal(18, q)
    for (const z of G.zs) if (z.hp > 0 && near(b, z, 98)) launchBack(b, z)
    circleFX(b.x, b.y, 98, '#77ffba')
  } else if (b.mod === 11) {
    for (const z of G.zs) if (z.hp > 0) z.freeze = max(z.freeze || 0, z.boss ? 0.55 : 2)
    circleFX(b.x, b.y, 180, '#81e4ff', 0.46)
  } else {
    const targets = G.zs
      .filter((z) => z.hp > 0)
      .sort((a, b) => b.hp - a.hp)
      .slice(0, 4)
    for (const z of targets) {
      G.bits.push({ type: 'comet', x: z.x, y: z.y, l: 0.37 })
      explode(z.x, z.y, 57, 122 + 5 * G.wave, '#ffd877')
    }
  }
}
function advancedTower(b, z, d) {
  if (b.mod === 9) {
    for (const other of G.zs) if (other.hp > z.hp && near(b, other, 173)) z = other
    faceDir(b, angle(b, z))
    ray(b, z, '#ff9b72')
    damage(z, d * (z.boss ? 6 : 3))
    b.gun = 0.73
  } else if (b.mod === 10) {
    const targets = [z]
    while (targets.length < 3) {
      const other = closest(b, targets, 173)
      if (!other) break
      targets.push(other)
    }
    targets.forEach((o, i) => {
      ray(b, o, ['#7df9ff', '#ff8ae7', '#fff485'][i])
      damage(o, (d * 3.3) / targets.length)
    })
    b.gun = 0.62
  } else if (b.mod === 11) {
    const focus = { x: z.x, y: z.y }
    ray(b, focus, '#ba8dff')
    for (const other of G.zs)
      if (other.hp > 0 && near(other, focus, 69)) {
        other.slow = max(other.slow || 0, 1.15)
        if (other.boss) continue
        other.x += (focus.x - other.x) * 0.55
        other.y += (focus.y - other.y) * 0.55
      }
    explode(focus.x, focus.y, 46, d * 1.8, '#bd90ff')
    b.gun = 1.23
  } else {
    ray(b, z, '#bdb1ff')
    circleFX(z.x, z.y, 56, '#d590ff')
    for (const o of G.zs)
      if (o.hp > 0 && near(o, z, 56)) damage(o, !o.boss && o.hp <= o.maxhp * 0.25 ? o.hp : d * 2.15)
    b.gun = 0.87
  }
}
function wallPulse(b, dt) {
  b.gun -= dt
  if (b.gun > 0) return
  b.gun = 0.11
  if (b.mod === 10) {
    const shot = G.shots.find((o) => o.enemy && o.life > 0 && inside(b, o, 16))
    if (!shot) return
    shot.life = 0
    b.gun = 0.27
    const z = closest(b, [], 250)
    if (z) {
      ray(shot, z, '#a6f4ff')
      damage(z, 68 + G.wave * 4)
    }
    circleFX(shot.x, shot.y, 18, '#72c7ff')
    return
  }
  for (const q of [p, ...G.friends])
    if (q.hp > 0 && !q.observer && near(q, b, 75)) {
      heal(7, q)
      chargeSpecial(q, 6)
      ray(b, q, '#89ffd2')
      b.gun = 3
    }
  if (b.gun === 3) circleFX(b.x, b.y, 75, '#80ffd7')
}
/* SIM END */
function extraDefenseArt(b) {
  const i = b.kind,
    m = b.mod - 9
  const color = [
    ['#ff8356', '#69ffae', '#5ae1ff', '#ffd45e', '#9afa73'],
    ['#fc745d', '#8fefff', '#b370ff', '#ffc782'],
    ['#79bdfc', '#77f6ff', '#ff806a', '#76ffbc'],
  ][i - 1][m]
  ctx.save()
  if (i === 3 && b.rot) ctx.rotate(Math.PI / 2)
  const plus = () => {
    box(-2, -6, 5, 13, color)
    box(-6, -2, 13, 5, color)
    box(-1, -2, 3, 4, white)
  }
  if (i === 1) {
    oval(0, -4, 11, 6, ink)
    oval(0, -5, 10, 5, color)
    oval(0, -6, 8, 4, '#35274e')
    ctx.translate(0, -10)
    if (!m) {
      for (const d of [-1, 1]) {
        line(d * 12, 0, d * 5, 0, color, 3)
        line(0, d * 7, 0, d * 3, color, 3)
      }
      star(1, 1, 3, white)
    }
    if (m === 4) {
      for (const side of [-1, 1]) {
        box(side * 8 - 1, -3, 3, 6, ink)
        poly(color, side * 10, 2, side * 12, -8, side * 6, -4, side * 7, -2, side * 3, 1)
        box(side * 10 - 1, -6, 2, 3, white)
      }
      box(-3, 0, 7, 3, '#eeff86')
    }
    if (m === 1) plus()
    if (m === 2) {
      oval(0, -1, 7, 7, ink)
      ring(0, -1, 6, color, 1, 2)
      line(0, -1, 0, -5, white)
      line(0, -1, 4, 1, white)
    }
    if (m === 3) for (let k = -1; k < 2; k++) star(k * 8, k ? 0 : -5, k ? 4 : 7, k ? color : white)
  } else if (i === 2) {
    box(-11, -18, 22, 14, ink)
    box(-9, -17, 18, 11, '#413562')
    for (let x of [-8, 5]) box(x, -16, 3, 11, color)
    ctx.translate(0, -16)
    if (!m) {
      ring(0, 0, 9, color, 1, 2)
      for (let d of [-1, 1]) {
        box(d * 9, -1, 5, 2, white)
        box(0, d * 9, 2, 5, white)
      }
      star(0, 0, 2, white)
    }
    if (m === 1) {
      for (let j = -1; j <= 1; j++) {
        const x = j * 11
        line(0, 5, x, -5, color, 2)
        star(x, -6, 4, ['#ff8ae7', white, '#ffdf58'][j + 1])
      }
    }
    if (m === 2)
      for (let k = 0; k < 3; k++) ring(0, -9 + 4 * k, 11 - k * 3, k === 1 ? white : color, 0.43, 2)
    if (m === 3) {
      oval(0, -1, 10, 10, color)
      oval(3, -3, 9, 9, ink)
      ring(0, -1, 13, white, 0.31)
      star(4, -3, 3, color)
    }
  } else {
    box(-26, -8, 52, 12, ink)
    box(-25, -7, 50, 9, '#333d5b')
    for (let x of [-21, 18]) box(x, -11, 4, 14, color)
    ctx.translate(0, -5)
    if (!m)
      for (let k = 0; k < 3; k++) {
        let x = (k - 1) * 11
        box(x - 4, -4, 9, 8, ink)
        box(x - 3, -3, 7, 6, k < (b.guards ?? 3) ? color : '#514865')
        box(x - 2, -3, 4, 1, white)
      }
    if (m === 1)
      for (let x = -17; x < 17; x += 9) {
        line(x, -5, x + 4, 6, color, 3)
        line(x + 1, -4, x + 4, 4, white)
      }
    if (m === 2)
      for (let x of [-11, 0, 11])
        poly(color, x - 4, 1, x + 1, -8, x + 5, -8, x + 1, -1, x + 5, -1, x - 3, 7, x, 1)
    if (m === 3) {
      ring(0, 0, 10, color, 1, 2)
      plus()
      for (let x of [-15, 15]) star(x, 0, 3, white)
    }
  }
  ctx.restore()
}
