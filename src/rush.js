const rushPlans = [
  ['Pincer', 'Hordes are closing in from both sides.'],
  ['Spiral', 'Follow the gap in the circle.'],
  ['Stampede', 'Cut through the wall of runners.'],
  ['Crossroads', 'Keep moving. The horde changes direction.'],
]
function castSpecial() {
  if (G.won) return
  if (p.energy < 100) {
    notice('Fight to charge ' + heroes[sel].power)
    return
  }
  p.energy = 0
  let h = heroes[sel]
  fx('power')
  G.shake = 3
  circleFX(p.x, p.y, min(W, H) * 0.75, h.color, 0.72)
  notice(h.power + '!')
  if (sel === 0) {
    for (let z of G.zs) {
      z.freeze = 4
      damage(z, 31 * p.damage + G.wave * 3)
    }
  } else if (sel === 3) {
    p.powerT = 5
    p.inv = 5
  } else if (sel === 4) {
    p.powerT = 6
  } else if (sel === 5) {
    p.powerT = 3.5
    p.cx = clamp(p.x, 85, W - 85)
    p.cy = clamp(p.y, 95, H - 85)
  } else if (sel === 6) {
    heal(60)
    p.powerT = 5.9
  } else if (sel === 7) {
    p.powerT = 6
    for (let z of G.zs) z.freeze = 6
  } else if (sel === 8) {
    heal(p.maxhp)
    p.powerT = 6.25
    p.inv = 6.25
  } else p.powerT = sel === 1 ? 6 : 3.3
  p.pulse = 0
}
function pulseSpecial(dt) {
  if (p.powerT <= 0) return
  p.powerT -= dt
  p.pulse -= dt
  let c = heroes[sel].color,
    d = p.damage * (1 + 0.055 * G.wave)
  if (sel === 5) {
    for (let z of G.zs)
      if (!z.nest && !z.boss) {
        z.x += (p.cx - z.x) * dt * 1.5
        z.y += (p.cy - z.y) * dt * 1.5
        z.slow = 0.6
      }
    if (p.powerT <= 0) {
      explode(p.cx, p.cy, 185, 225 * d, c)
      shock(p.cx, p.cy, 115, c)
      fx('boom')
    }
  }
  if (p.pulse > 0) return
  if (sel === 1 || sel === 6) {
    let n = sel === 6 ? 30 : 14
    for (let i = 0; i < n; i++) {
      let a = (i * TAU) / n + G.t
      G.shots.push({
        x: p.x,
        y: p.y,
        vx: cos(a) * 279,
        vy: sin(a) * 279,
        n: (sel === 6 ? 47 : 15) * d,
        c,
        life: 1.4,
        pierce: sel === 6 ? 6 : 2,
        hit: [],
        aux: true,
      })
    }
    p.pulse = sel === 6 ? 1 : 0.4
  }
  if (sel === 2 || sel === 7) {
    let z = sel === 7 ? G.zs.reduce((best, z) => (!best || best.hp < z.hp ? z : best), null) : one(G.zs)
    if (z) {
      ray({ x: z.x + rand(-25, 25), y: 0 }, z, c, 'bolt')
      explode(z.x, z.y, sel === 7 ? 74 : 54, (sel === 7 ? 112 : 48) * d, c)
    }
    p.pulse = sel === 7 ? 0.17 : 0.22
  }
  if (sel === 3) {
    explode(p.x, p.y, 53, 37 * d, c)
    G.bits.push({ type: 'ghost', x: p.x, y: p.y, l: 0.16, f: p.dir })
    p.pulse = 0.16
  }
  if (sel === 4) {
    for (let z of G.zs) {
      damage(z, 8 * d)
      burst(z.x, z.y - 12, c, 3, 28)
    }
    p.pulse = 0.55
  }
  if (sel === 5) {
    circleFX(p.cx, p.cy, 75, c)
    p.pulse = 0.31
  }
  if (sel === 8) {
    for (let z of G.zs) damage(z, 122 * d)
    shock(p.x, p.y, 134, c)
    p.pulse = 0.72
  }
}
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
