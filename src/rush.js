/* SIM START */
const rushPlans = [
  ['Pincer', 'Hordes are closing in from both sides.'],
  ['Spiral', 'Follow the gap in the circle.'],
  ['Stampede', 'Cut through the wall of runners.'],
  ['Crossroads', 'Keep moving. The horde changes direction.'],
  ['Corner rush', 'Watch the corners. Move along the sides.'],
  ['High tide', 'The horde circles the map one side at a time.'],
  ['Twin streams', 'Two groups are closing in. Watch for a gap.'],
]
function coolSeconds(q = p) {
  return q.id === 29 ? 0 : ceil(q.cooldown || 0)
}
function chargeSpecial(q, amount) {
  if (q.powerT > 0 || coolSeconds(q) || q.hp <= 0) return
  q.energy = min(100, q.energy + amount)
}
function endSpecial(q, now) {
  q.specialEnd = 0
  q.powerT = 0
  if (q.id === 29) return
  q.energy = 0
  q.cooldown = 15
  q.coolEnd = now + 15000
}
function specialBoost(id) {
  if (id >= 27) return [2.65, 3.25, 6][id - 27]
  const price = heroes[id].price || 0
  if (price >= 500000000) return 2.15
  if (price >= 250000000) return 1.85
  if (price >= 100000000) return 1.65
  if (price >= 75000000) return 1.55
  if (price >= 50000000) return 1.48
  if (price >= 25000000) return 1.4
  if (price >= 10000000) return 1.32
  if (price >= 5000000) return 1.24
  if (price >= 500000) return 1.17
  return price >= 50000 ? 1.09 : 1
}
// Keep the choreography and damage on the same timeline, including final hits.
const castTimeline = [
  4, 6, 4, 5, 7, 3.5, 7, 5, 6, 6, 4.1, 6, 8, 6, 9, 8, 6, 7, 5.6, 6.4, 8, 8, 7, 7, 8, 8.5, 8.5, 9, 10, 10,
]
function timedSpecial(id) {
  return heroes[id]?.price > 25000000
}
// Read an absolute deadline even when combat is stopped between waves.
function tickSpecialClock(q, now) {
  if (q.coolEnd) {
    q.cooldown = max(0, (q.coolEnd - now) / 1000)
    if (!q.cooldown) q.coolEnd = 0
  }
  if (!q.specialEnd) return
  q.powerT = clamp((q.specialEnd - now) / 1000, 0, 10)
  q.powerAge = castTimeline[q.id] * (1 - q.powerT / 10)
  if (!q.powerT) {
    const end = q.specialEnd
    endSpecial(q, end)
    q.cooldown = max(0, (q.coolEnd - now) / 1000)
  }
}
function castSpecial() {
  if (G.won || p.powerT > 0) return
  if (coolSeconds()) {
    notice('Cooldown • ' + coolSeconds() + 's')
    return
  }
  if (p.energy < 100 && sel !== 29) {
    notice('Fight to charge ' + heroes[sel].power)
    return
  }
  p.energy = sel === 29 ? 100 : 0
  p.pulse = 0
  p.powerAge = 0
  if (timedSpecial(sel)) {
    p.specialEnd = specialClock() + 10000
    p.powerT = 10
  } else p.powerT = castTimeline[sel]
  // Stable cast identifier for hit tracking, quests and animation.
  p.nextPower = G.total + 15
  p.cx = p.x
  p.cy = p.y
  p.trail = []
  p.powerDir = p.dir
  fx('power')
  notice(heroes[sel].power + '!')
  if (sel >= 18) {
    p.nova = false
    beginSpiritPower()
  }
  if (sel === 15) {
    for (let b of G.builds)
      if (b.hp > 0) {
        b.hp = b.maxhp
        circleFX(b.x, b.y, 27, '#ffcd5b')
      }
  }
  if (sel === 1) p.gun = 0
  if (sel === 3 || sel === 8) p.inv = p.powerT
  if (sel === 6) heal(24)
  if (sel === 7 || sel === 0)
    for (const z of G.zs) {
      z.freeze = p.powerT
      if (sel === 0) damage(z, (26 * p.damage + G.wave * 3) * (1 + 0.08 * (p.skills?.[8] || 0)))
    }
  if (sel === 8) heal(p.maxhp)
  p.inv = max(0, p.inv || 0) + (p.skills?.[9] || 0) * 0.5
  if (p.skills?.[10]) heal(6 * p.skills[10])
  // Give support powers an offensive opening as well. One hit per cast.
  const force = specialBoost(sel) * (1 + 0.08 * (p.skills?.[8] || 0)) * p.damage
  for (const z of G.zs) {
    if (z.hp > 0 && near(p, z, z.r + 92)) damage(z, (28 + 2 * G.wave) * force)
  }
  if (sel === 12)
    for (let i = 0; i < 3; i++) {
      const a = (i * TAU) / 3
      p.trail.push({
        x: clamp(p.x + cos(a) * 85, 25, W - 25),
        y: clamp(p.y + sin(a) * 85, 75, H - 25),
        decoy: true,
        inv: 2,
      })
    }
}
function sunRay(q, a, c, dmg) {
  const end = { x: q.x + cos(a) * max(W, H), y: q.y + sin(a) * max(W, H) }
  ray({ x: q.x, y: q.y - 9 }, end, c)
  for (let z of G.zs)
    if (cos(angle(q, z) - a) > 0 && abs(sin(angle(q, z) - a) * dist(q, z)) < z.r + 7) damage(z, dmg)
}
function tide(q) {
  const t = (q.powerAge % 2) / 2,
    dir = (floor(q.powerAge / 2) % 2 ? -1 : 1) * q.powerDir
  return { dir, x: dir > 0 ? -22 + (W + 44) * t : W + 22 - (W + 44) * t }
}
function drone(q, i) {
  let a = q.powerAge * 2 + (i * TAU) / 3
  return { x: q.x + cos(a) * 49, y: q.y + sin(a) * 36 - 12 }
}
function pulseSpecial(dt) {
  if (p.powerT <= 0) return
  if (!p.specialEnd) {
    p.powerAge += dt
    p.powerT -= dt
    if (p.powerT <= 0) endSpecial(p, specialClock())
  }
  p.pulse -= dt
  let c = heroes[sel].color,
    d = specialBoost(sel) * p.damage * (1 + 0.055 * G.wave) * (1 + 0.08 * (p.skills?.[8] || 0))
  if (sel === 5) {
    for (let z of G.zs)
      if (!z.boss) {
        z.x += (p.cx - z.x) * dt * 1.45
        z.y += (p.cy - z.y) * dt * 1.45
        z.slow = 0.6
      }
    if (p.powerT <= 0) {
      explode(p.cx, p.cy, 185, 225 * d, c)
      shock(p.cx, p.cy, 115, c)
      fx('boom')
    }
  }
  if (sel === 17) {
    for (let z of G.zs) z.slow = max(z.slow, 0.42)
    for (let shot of G.shots)
      if (shot.enemy) {
        shot.vx = shot.vy = 0
        shot.life = 7
        if (p.powerT <= 0) {
          shot.life = 0
          let z = closest(shot)
          if (z) {
            ray(shot, z, c)
            damage(z, 125 * d)
          }
        }
      }
  }
  if (p.pulse > 0) return
  p.pulse = 0.24
  if (sel >= 18) return spiritPulse(d)
  if (sel === 15) {
    for (let b of G.builds)
      if (b.kind === 2 && b.hp > 0) {
        b.gun = max(0, b.gun - 0.16)
        starBurst(b, c)
      }
    p.pulse = 0.27
  }
  if (sel === 16) {
    let f = (p.powerAge % 2) / 2,
      xx = (W + 80) * f - 40
    for (let z of G.zs)
      if (abs(z.x - xx) < 30 + z.r) {
        damage(z, 43 * d)
        z.slow = 1.5
      }
    p.pulse = 0.1
  }
  if (sel === 0) {
    for (let z of G.zs)
      if (near(p, z, 100)) {
        z.freeze = max(z.freeze, 0.5)
        z.slow = 2
      }
  }
  if (sel === 1) {
    // The player controls every burst during overdrive.
    p.gun = min(p.gun, weapon().cd * 0.45)
  }
  if (sel === 2) {
    let from = p,
      hit = [],
      z = closest(p)
    while (z && hit.length < 7) {
      ray({ x: from.x, y: from.y - 10 }, z, c, 'bolt')
      damage(z, (40 - hit.length * 3) * d)
      hit.push(z)
      from = z
      z = closest(z, hit, 125)
    }
    p.pulse = 0.47
  }
  if (sel === 3) {
    for (let z of G.zs) if (near(z, p, z.r + 26)) damage(z, 40 * d)
    G.bits.push({ type: 'ghost', x: p.x, y: p.y, l: 0.16, f: p.dir })
    p.pulse = 0.08
  }
  if (sel === 4) {
    const x = clamp(p.x + cos(p.powerAge * 2) * 41, 12, W - 12),
      y = clamp(p.y + sin(p.powerAge * 2) * 41, 42, H - 12)
    p.trail.push({ x, y })
    if (p.trail.length > 13) p.trail.shift()
    for (let z of G.zs)
      if (p.trail.some((v) => near(v, z, z.r + 21))) {
        damage(z, 16 * d)
        z.slow = 0.5
      }
    p.pulse = 0.156
  }
  if (sel === 6) {
    heal(4)
    for (let z of G.zs)
      if (near(z, { x: p.cx, y: p.cy }, 107)) {
        z.slow = 1
        damage(z, 14 * d)
      }
    p.pulse = 0.44
  }
  if (sel === 7) {
    const z = G.zs.reduce((best, o) => (o.hp > 0 && (!best || o.hp > best.hp) ? o : best), null)
    if (z) {
      G.bits.push({ type: 'shade', x: z.x, y: z.y, l: 0.28 })
      damage(z, 150 * d)
      z.freeze = 1
    }
    p.pulse = 0.19
  }
  if (sel === 8) {
    for (let j = 0; j < 3; j++) sunRay(p, p.powerAge * 1.85 + (j * TAU) / 3, '#ffc757', 44 * d)
    p.pulse = 0.066
  }
  if (sel === 9) {
    for (let j = 0; j < 3; j++) {
      const a = p.powerAge * 4 + (j * TAU) / 3,
        r = 61 + 15 * sin(G.total * 4),
        x = p.x + cos(a) * r,
        y = p.y + sin(a) * r
      for (let z of G.zs) if (near(z, { x, y }, z.r + 22)) damage(z, 28 * d)
      G.bits.push({ type: 'leaf', x, y: y - 10, a, l: 0.15 })
    }
    p.pulse = 0.105
  }
  if (sel === 10) {
    const r = 74 + round(p.powerAge / 0.9) * 25
    circleFX(p.x, p.y, r, c, 0.45)
    circleFX(p.x, p.y, r * 0.85, '#ff68d3', 0.52)
    for (let z of G.zs)
      if (near(z, p, r)) {
        let a = angle(p, z)
        if (!z.boss) {
          z.x += cos(a) * 29
          z.y += sin(a) * 29
        }
        damage(z, 47 * d)
      }
    p.pulse = 0.9
  }
  if (sel === 11) {
    const z = one(G.zs.filter((o) => o.hp > 0))
    if (z) {
      G.bits.push({ type: 'comet', x: z.x, y: z.y - 10, l: 0.37 })
      explode(z.x, z.y, 64, 94 * d, c)
    }
    p.pulse = 0.235
  }
  if (sel === 12) {
    for (let v of p.trail) {
      let z = closest(v)
      if (z) {
        ray(v, z, c, 'bolt')
        damage(z, 46 * d)
      }
    }
    p.pulse = 0.27
  }
  if (sel === 13) {
    let { x, dir } = tide(p)
    for (let z of G.zs)
      if (abs(z.x - x) < 42 + z.r) {
        damage(z, 41 * d)
        z.slow = 1.2
        if (!z.boss) z.x = clamp(z.x + dir * 11, 9, W - 9)
      }
    p.pulse = 0.082
  }
  if (sel === 14) {
    for (let i = 0; i < 3; i++) {
      let v = drone(p, i),
        z = closest(v)
      if (z) {
        ray(v, z, ['#67f7ff', '#ff76df', '#ffd354'][i], 'bolt')
        damage(z, 75 * d)
      }
    }
    for (let s of G.shots) if (s.enemy && near(s, p, 82)) s.life = 0
    p.pulse = 0.155
  }
}
function starBurst(b, c) {
  burst(b.x, b.y - 12, c, 3, 38)
}
/* SIM END */
function drawTalent(q) {
  if (!(q.powerT > 0)) return
  let t = q.visualAge ?? q.powerAge ?? 0,
    c = heroes[q.id].color
  castLight(q, t, c)
  if (q.id >= 18) return spiritTalent(q, t)
  if (q.id === 15) {
    for (let b of G.builds)
      if (b.kind === 2) {
        ring(b.x, b.y - 7, 14, c, 0.56)
        star(b.x + cos(5 * t) * 14, b.y - 7 + sin(5 * t) * 8, 3, white)
      }
  }
  if (q.id === 16) {
    for (let i = 0; i < 12; i++) {
      const x = ((W + 80) * (t % 2)) / 2 - 40 - abs(i - 6) * 4,
        y = 53 + ((H - 69) * i) / 12,
        v = sin(t * 15 + i) * 8
      line(x - 17, y + v, x, y, ink, 4)
      line(x - 17, y + v, x, y, c, 2)
      line(x - 12, y - v, x, y, white, 2)
      star(x, y, 3, c)
    }
  }
  if (q.id === 17) {
    ring(q.x, q.y, 49, c, 0.78)
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12
      star(q.x + cos(a) * 49, q.y + sin(a) * 38, 2, c)
    }
    line(q.x, q.y, q.x + cos(t * 2) * 45, q.y + sin(t * 2) * 35, white, 2)
  }
  if (q.id === 0 || q.id === 6) {
    let x = q.id === 6 ? q.cx : q.x,
      y = q.id === 6 ? q.cy : q.y
    ring(x, y, 100, c)
    for (let i = 0; i < 16; i++)
      star(x + cos(t + i * 0.393) * 99, y + sin(t + i * 0.393) * 99, 3, i % 2 ? c : white)
  }
  if (q.id === 1 || q.id === 3)
    for (let i = 0; i < 5; i++) {
      let x = q.x - 14 * q.dir,
        y = q.y - 5 - i * 5
      line(x, y, x - q.dir * (9 + sin(t * 9 + i) * 6), y, c, 2)
    }
  if (q.id === 4)
    for (let f of q.trail || []) {
      const h = 14 + sin(time * 13 + f.x) * 5
      oval(f.x, f.y, 9, 3, '#ce4929')
      poly(c, f.x - 8, f.y, f.x + 3, f.y - h, f.x + 7, f.y)
      star(f.x, f.y - 5, 3, sun)
    }
  if (q.id === 5) {
    oval(q.cx, q.cy, 31, 14, '#231642c9')
    for (let j = 0; j < 6; j++) ring(q.cx, q.cy, 12 + ((t * 30 + j * 9) % 50), j % 2 ? c : '#9e6add', 0.53)
  }
  if (q.id === 7) {
    for (let k = 0; k < 12; k++) star(q.x + cos(t + k * 0.52) * 30, q.y - 15 + sin(t + k * 0.52) * 30, 2, c)
  }
  if (q.id === 8) glow(q.x, q.y, 51, '#ffdd3377')
  if (q.id === 12)
    for (let f of q.trail || []) {
      ctx.globalAlpha = 0.75
      stamp(person(12, floor(t * 6) % 8, false, false), f.x, f.y, 1)
      ctx.globalAlpha = 1
      ring(f.x, f.y, 15, c, 0.35)
    }
  if (q.id === 13) {
    let { x, dir } = tide(q)
    for (let y = 38; y < H; y += 3) {
      const u = x + sin(t * 10 + y * 0.1) * 8
      box(u - 17, y, 34, 3, '#38effc66')
      box(u + dir * 16, y, 3, 4, '#dcffff')
      if (y % 12 === 2) star(u, y, 3, white)
    }
  }
  if (q.id === 14) {
    ring(q.x, q.y, 74, '#85fbff88', 0.82)
    for (let i = 0; i < 3; i++) {
      const { x, y } = drone(q, i)
      oval(x, y, 12, 7, ink)
      box(x - 7, y - 4, 14, 8, '#55517c')
      star(x, y, 5, ['#61fbff', '#ff75cd', sun][i])
      box(x - 1, y - 1, 2, 2, white)
    }
  }
}
/* SIM START */
function streakBurst(z) {
  const k = G.streak
  if (k % 12 === 0 && !G.detonating) {
    G.detonating = true
    let c = heroes[sel].color
    circleFX(z.x, z.y - 8, 74, c)
    G.shake = max(G.shake, 2)
    fx('level')
    explode(z.x, z.y, 70, 25 + G.wave * 6, c)
    G.detonating = false
  }
}
/* SIM END */
