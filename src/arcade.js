// Price order and attack patterns are separate. The negative pattern IDs
// travel in the existing shot tuple, so guests see the same shot as the host.
/* SIM START */
const specials = [
  null,
  {
    name: 'Bubblegum',
    cost: 105,
    cd: 0.24,
    power: 36,
    color: '#ff79bb',
    sound: 'bubble',
    desc: 'Pops into sticky gum that slows a group.',
  },
  {
    name: 'Bloom',
    cost: 235,
    cd: 0.29,
    power: 57,
    color: '#a5ff71',
    sound: 'bloom',
    desc: 'Sprouts eight flying petals on the first hit.',
  },
  {
    name: 'Helix',
    cost: 740,
    cd: 0.195,
    power: 39,
    color: '#4deafa',
    sound: 'helix',
    desc: 'Two twisting streams pierce a line of zombies.',
  },
  {
    name: 'Light Fence',
    cost: 1850,
    cd: 0.37,
    power: 268,
    color: '#9affde',
    sound: 'fence',
    desc: 'A glowing fence shocks zombies crossing the hit spot.',
  },
  {
    name: 'Fault Line',
    cost: 4000,
    cd: 0.43,
    power: 666,
    color: '#ff8a43',
    sound: 'fault',
    desc: 'Seven crystal eruptions race across the ground.',
  },
  {
    name: 'Star Loom',
    cost: 24000,
    cd: 0.48,
    power: 1944,
    color: '#ffcf54',
    sound: 'loom',
    desc: 'Three stars trap and burn a crowd in a spinning triangle.',
  },
]
const upgradePath = [0, 1, -1, 2, -2, 3, 4, -3, 5, 6, -4, 7, 8, -5, 9, 10, 11, 12, 13, 14, 15, -6]
function shotPattern(level) {
  return upgradePath[level] ?? level - (specials.length - 1)
}
function shotSound(level, id) {
  const t = shotPattern(level)
  if (t < 0) return specials[-t].sound
  return t ? 'tier' + (t > 8 ? [3, 5, 7][(t - 9) % 3] : t) : 'shot' + heroes[id].base
}
function launchArcade(t, a, bolt, c, n, element) {
  if (t === -3) {
    for (const sign of [-1, 1]) {
      bolt(a, 1, 0, 5)
      const s = G.shots.at(-1)
      s.axis = a
      s.sign = sign
      s.phase = 0
    }
  } else if (t === -5) {
    field(t, p.x, p.y, a, c, n, p.effect, element)
  } else if (t === -6) {
    // Choose the first crowd on the aimed line. A miss still casts ahead.
    let distance = Infinity
    const dx = cos(a),
      dy = sin(a)
    for (const z of G.zs) {
      const x = z.x - p.x,
        y = z.y - p.y,
        d = x * dx + y * dy
      if (z.hp > 0 && d > 0 && abs(x * dy - y * dx) < z.r + 13) distance = min(d, distance)
    }
    distance = Number.isFinite(distance) ? distance : 148
    const x = clamp(p.x + distance * dx, 16, W - 16),
      y = clamp(p.y + distance * dy, 43, H - 13)
    ray({ x: p.x, y: p.y - 9 }, { x, y }, c)
    field(t, x, y, a, c, n, p.effect, element)
  } else {
    bolt(a)
    const s = G.shots.at(-1)
    if (t === -1 || t === -2 || t === -4) s.pierce = 0
  }
}
function weave(s, dt) {
  const next = s.phase + dt * 29
  const bend = ((sin(next) - sin(s.phase)) * 10 * s.sign) / max(0.00001, dt)
  s.phase = next
  s.vx = cos(s.axis) * 429 - sin(s.axis) * bend
  s.vy = sin(s.axis) * 429 + cos(s.axis) * bend
}
function arcadeImpact(z, s) {
  const { n, c, x, y, element, effect } = s
  if (s.tier === -1) {
    for (const other of G.zs) {
      if (!near(z, other, 32 + other.r)) continue
      if (z !== other) damage(other, n * 0.43)
      other.slow = max(other.slow, other.boss ? 0.35 : 1.45)
    }
    circleFX(x, y - 9, 34, c, 0.22)
    burst(x, y - 9, c, 9, 94)
  } else if (s.tier === -2) {
    const baseAngle = atan2(s.vy, s.vx)
    for (let i = 0; i < 8; i++) {
      const a = baseAngle + (i * TAU) / 8
      G.shots.push({
        tier: -7,
        x: z.x,
        y: z.y,
        vx: cos(a) * 256,
        vy: sin(a) * 256,
        life: 0.42,
        n: n * 0.53,
        element,
        effect,
        skin: s.skin,
        c,
        hit: [z],
        base: s.base,
        pierce: 0,
      })
    }
    circleFX(z.x, z.y - 9, 25, c, 0.19)
  } else if (s.tier === -4) {
    field(-4, z.x, z.y, atan2(s.vy, s.vx), c, n, effect, element)
  }
}
// Persistent effects are simulated only by the host. Each holds just one
// timed action, regardless of how many zombies stand in its path.
function field(t, x, y, a, c, n, effect, element) {
  const f = {
    t,
    x,
    y,
    a,
    c,
    n,
    effect,
    element,
    age: 0,
    pulses: 0,
    life: t === -5 ? 0.68 : t === -4 ? 0.82 : 0.76,
  }
  ;(G.fields ??= []).push(f)
}
function fieldArt(f) {
  return { type: 'field', kind: f.t, x: f.x, y: f.y, a: f.a, c: f.c, l: f.life - f.age, life: f.life }
}
function inStars(x, y, angle, r) {
  // A point lies inside the triangle when it clears all three edges.
  for (let j = 0; j < 3; j++) {
    const a = angle + (j * TAU) / 3
    if (x * cos(a) + y * sin(a) < -r) return false
  }
  return true
}
function stepFields(dt) {
  if (!G.fields?.length) return
  for (const f of G.fields) {
    f.age += dt
    const fault = f.t === -5,
      stars = f.t === -6
    const period = fault ? 0.069 : stars ? 0.152 : 0.18
    while (f.pulses < (fault ? 7 : 5) && f.age >= f.pulses * period) {
      const k = f.pulses++,
        u = cos(f.a),
        v = sin(f.a)
      const x = f.x + (fault ? u * (26 + k * 41) : 0),
        y = f.y + (fault ? v * (26 + k * 41) : 0)
      if (fault) {
        if (x < -18 || x > W + 18 || y < 0 || y > H + 20) continue
        burst(x, y - 7, f.c, busyScreen ? 3 : 8, 80)
        circleFX(x, y, 29, f.c, 0.25)
      }
      G.hitEffect = f.effect
      for (const z of G.zs) {
        if (z.hp <= 0) continue
        const dx = z.x - x,
          dy = z.y - y
        if (fault) {
          if (hypot(dx, dy) > 30 + z.r) continue
          // A single target can catch two adjacent eruptions.
          if (z.lastFault === f) damage(z, f.n * 0.32)
          else {
            damage(z, f.n)
            z.lastFault = f
          }
        } else if (stars) {
          if (!inStars(dx, dy, f.a + k * period * 2.7, 54 + z.r)) continue
          z.slow = max(z.slow, 0.44)
          damage(z, f.n * 0.2)
        } else {
          if (abs(dx * u + dy * v) > 9 + z.r || abs(dy * u - dx * v) > 63 + z.r) continue
          z.slow = max(z.slow, 0.27)
          damage(z, f.n * 0.135)
        }
        if (f.element === 18) z.slow = max(z.slow, 0.7)
      }
      G.hitEffect = undefined
    }
  }
  G.fields = G.fields.filter((f) => f.age < f.life)
}
/* SIM END */
function arcadeSprite(t, c) {
  const deep = '#32234d',
    gold = '#ffb43c'
  if (t === -1) {
    box(8, -8, 15, 8, '#9a336c')
    box(9, -8, 10, 5, c)
    for (const [x, y, r] of [
      [11, -10, 5],
      [17, -8, 3],
      [24, -5, 3],
    ]) {
      oval(x, y, r, r, c)
      box(x - 2, y - 2, 2, 2, white)
    }
    box(19, -9, 3, 9, white)
    box(19, -4, 3, 3, '#f39bcc')
  }
  if (t === -2) {
    for (const y of [-11, -3]) poly('#52b37c', 6, -5, 14, y - 2, 21, y - 1, 15, -5)
    for (let i = 0; i < 6; i++)
      oval(17 + cos((i * TAU) / 6) * 5, -6 + sin((i * TAU) / 6) * 5, 3, 3, i % 2 ? c : '#f7ffc1')
    oval(17, -6, 4, 4, '#df672e')
    star(17, -6, 2, sun)
  }
  if (t === -3) {
    for (let i = 0; i < 16; i++) {
      const y = sin(i * 0.48) * 3
      box(8 + i, -6 + y, 3, 3, i < 8 ? c : '#ff59bc')
      box(8 + i, -6 - y, 3, 3, i < 8 ? '#ff59bc' : c)
    }
    for (const x of [9, 21]) {
      box(x, -10, 3, 11, '#67619e')
      box(x, -9, 2, 7, white)
    }
  }
  if (t === -4) {
    box(9, -11, 5, 13, '#4daba9')
    for (const y of [-11, -2]) {
      box(10, y, 13, 4, '#39718d')
      box(13, y, 10, 2, c)
      box(22, y - 1, 3, 5, white)
    }
    line(23, -9, 23, -2, c, 1)
    star(17, -5, 3, c)
  }
  if (t === -5) {
    for (let i = 0; i < 3; i++) {
      const x = 7 + i * 6,
        y = -12 - i * 2
      poly(i === 1 ? gold : c, x, -3, x + 3, y, x + 7, -4, x + 4, 1)
      line(x + 3, y + 2, x + 5, -5, white)
      box(x, -3, 6, 4, '#9c3e45')
    }
    box(7, -6, 18, 3, deep)
    box(11, -5, 10, 1, sun)
  }
  if (t === -6) {
    poly(gold, 6, -5, 14, -13, 25, -12, 21, -5, 25, 1, 14, 1)
    poly(deep, 10, -5, 15, -11, 23, -10, 20, -5, 23, 0, 15, -1)
    for (const [x, y] of [
      [14, -5],
      [22, -10],
      [22, -1],
    ])
      star(x, y, 3, white)
    line(14, -5, 22, -10, c)
    line(14, -5, 22, -1, c)
    line(22, -1, 22, -10, c)
    star(26, -5, 2, c)
  }
}
function drawArcadeShot(s, x, y) {
  const c = s.skin && !s.element ? chroma(s.skin) : s.c,
    t = s.tier
  if (t === -1) {
    oval(x, y, 7, 7, c + '62')
    ring(x, y, 6, c, 1, 2)
    box(x - 3, y - 4, 3, 2, white)
    box(x + 3, y + 2, 2, 2, white)
  } else if (t === -2) {
    for (let i = 0; i < 5; i++)
      oval(x + 4 * cos(time * 14 + (i * TAU) / 5), y + 4 * sin(time * 14 + (i * TAU) / 5), 3, 3, c)
    star(x, y, 4, sun)
  } else if (t === -7) {
    const u = s.vx / 48,
      v = s.vy / 48
    poly(c, x + u, y + v, x - v * 0.5, y + u * 0.5, x - u, y - v, x + v * 0.5, y - u * 0.5)
    line(x - u, y - v, x - u * 2, y - v * 2, c + '85', 2)
    star(x, y, 2, white)
  } else if (t === -3) {
    const tint = s.element || s.skin || s.sign !== -1 ? c : '#ff59bc'
    let X = x,
      Y = y
    for (let i = 1; i <= 7 && s.sign; i++) {
      const d = min(s.phase, i * 0.39),
        bend = (sin(s.phase - d) - sin(s.phase)) * s.sign * 10
      const U = x - (cos(s.axis) * d * 429) / 29 - sin(s.axis) * bend
      const V = y - (sin(s.axis) * d * 429) / 29 + cos(s.axis) * bend
      line(X - 1, Y - 1, U - 1, V - 1, tint + (i < 5 ? '70' : '44'), 4)
      line(X, Y, U, V, tint, i < 5 ? 2 : 1)
      X = U
      Y = V
      if (d >= s.phase) break
    }
    star(x, y, 3, white)
  } else if (t === -4) {
    ring(x, y, 6, c)
    ring(x, y, 3, white)
    star(x, y, 7, c)
  }
}
function drawField(b) {
  const { x, y, c, a, kind } = b,
    age = b.life - b.l
  ctx.save()
  ctx.globalAlpha *= clamp(b.l * 7, 0, 1)
  if (kind === -4) {
    const u = -sin(a),
      v = cos(a)
    for (let sign of [-1, 1]) {
      const dx = x + sign * u * 63,
        dy = y + sign * v * 63 - 9
      oval(dx, dy + 9, 7, 3, ink)
      box(dx - 3, dy - 9, 6, 16, '#436984')
      box(dx - 1, dy - 9, 2, 16, c)
      star(dx, dy - 7, 5, white)
    }
    for (let i = -63; i < 63; i += 9) {
      const d = sin(age * 35 + i * 0.5) * 4,
        e = sin(age * 35 + (i + 9) * 0.5) * 4
      const X = x + i * u + d * v,
        Y = y + i * v - d * u - 9
      const U = x + (i + 9) * u + e * v,
        V = y + (i + 9) * v - e * u - 9
      line(X - 2, Y - 2, U - 2, V - 2, c + '80', 5)
      line(X, Y, U, V, c, 2)
      line(X, Y, U, V, white)
    }
  } else if (kind === -5) {
    for (let k = 0; k < 7; k++) {
      const progress = (age - 0.069 * k) / 0.265
      if (progress < 0 || progress >= 1) continue
      const X = x + cos(a) * (26 + 41 * k),
        Y = y + sin(a) * (26 + 41 * k)
      const rise = sin(progress * Math.PI)
      oval(X, Y, 20 * rise, 5, '#51243eca')
      for (let j = -1; j <= 1; j++) {
        const left = X + j * 11,
          top = Y - rise * (j ? 24 : 42)
        poly(c, left - 9, Y, left + j * 7, top, left + 8, Y)
        poly('#fff095', left, Y, left + j * 7, top, left + 7, Y)
        line(left - 4, Y - 7, left + j * 7, top, white, 2)
      }
    }
  } else if (kind === -6) {
    const angle = a + age * 2.7
    let pts = []
    for (let i = 0; i < 3; i++) {
      const q = angle + (i * TAU) / 3
      pts.push(x + 108 * cos(q), y + 108 * sin(q))
    }
    poly(c + '28', ...pts)
    for (let i = 0; i < 6; i += 2) {
      const X = pts[i],
        Y = pts[i + 1],
        U = pts[(i + 2) % 6],
        V = pts[(i + 3) % 6]
      line(X - 2, Y - 2, U - 2, V - 2, c + '83', 5)
      line(X, Y, U, V, c, 2)
      line(X, Y, U, V, white)
      line(X, Y, x, y, c + '9a')
      glow(X, Y, 22, c + 'aa')
      star(X, Y, 11, c)
      star(X, Y, 6, white)
    }
    star(x, y, 7 + sin(age * 28) * 3, white)
    ring(x, y, 17 + 3 * sin(age * 36), c, 0.75)
  }
  ctx.restore()
}
