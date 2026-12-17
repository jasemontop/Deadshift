// World coordinates use feet for positioning and the torso for aiming.
let trigger = null,
  pending = null,
  look = null
function aimAngle() {
  if (trigger?.stick) return trigger.a
  let pt = aim || look
  if (!pt) return p.dir === 1 ? p.face : Math.PI - p.face
  // Aim the lamp directly at the pointer. Invisible enemies must not pull it off target.
  if (G.night === 'blackout') return atan2(pt.y - p.y + 11, pt.x - p.x)
  let nearest = null,
    dd = 1e6
  for (let z of G.zs) {
    if (z.hp <= 0) continue
    let offset = z.boss ? 36 : z.id === 3 ? 20 : 14 * z.scale
    let d = hypot(pt.x - z.x, pt.y - (z.y - offset))
    if (d < z.r + 6 && d < dd) {
      nearest = z
      dd = d
    }
  }
  return nearest ? angle(p, nearest) : atan2(pt.y - p.y + 10, pt.x - p.x)
}
/* SIM START */
function flashPoint(unit, a, id) {
  const c = cos(a),
    v = sin(a)
  if (id < 18 || id === 20) return { x: unit.x + c * 12, y: unit.y - 10 + v * 12 }
  const dir = c < 0 ? -1 : 1
  if (id === 23)
    return { x: unit.x + dir * (9 + 10 * abs(v) + 5 * v) + 24 * c, y: unit.y - 9 + 24 * v - 5 * abs(c) }
  return { x: unit.x + dir * (2 + 17 * abs(v) + 5 * v) + 24 * c, y: unit.y - 14 + 24 * v - 5 * abs(c) }
}
function faceDir(unit, a) {
  unit.dir = cos(a) < 0 ? -1 : 1
  unit.face = atan2(sin(a), abs(cos(a)))
}
function supportShot(from, to, id, mul) {
  let a = angle(from, to),
    c = heroes[id].color
  faceDir(from, a)
  from.kick = 1
  G.shots.push({
    x: from.x,
    y: from.y,
    vx: cos(a) * 346,
    vy: sin(a) * 346,
    n: heroes[id].atk * mul,
    pierce: 0,
    c,
    hit: [],
    life: 0.85,
    aux: true,
  })
  G.bits.push({ type: 'flash', x: from.x + cos(a) * 12, y: from.y - 9 + sin(a) * 12, t: a, l: 0.075, c })
}
function shoot(a) {
  if (p.sovereign && p.colossus) return siegeFire(a)
  const element = sel >= 18 ? sel : 0
  let w = weapon(),
    t = shotPattern(p.tier),
    c = element ? heroes[element].color : tint(p.skin) || w.color,
    n = w.power * p.damage * (p.powerT > 0 ? 1 + (p.skills?.[11] || 0) * 0.08 : 1)
  faceDir(p, a)
  p.kick = 1
  p.gun = w.cd / (heroes[sel].base === 1 && t ? 1.12 : 1)
  const boost = sel === 1 && p.powerT > 0
  if (boost) p.gun *= 0.46
  chargeSpecial(p, w.cd * 2.7)
  p.shotNo = (p.shotNo || 0) + 1
  let { x, y } = flashPoint(p, a, sel)
  G.bits.push({ type: 'flash', x, y, t: a, l: 0.08, c })
  fx(shotSound(p.tier, sel))
  function bolt(angle, mul = 1, offset = 0, through = 0) {
    let crit = rand() < 0.08
    G.shots.push({
      x: p.x + cos(angle) * 4 - sin(angle) * offset,
      y: p.y + sin(angle) * 4 + cos(angle) * offset,
      effect: p.effect,
      skin: p.skin,
      element,
      vx: cos(angle) * (t >= 3 ? 512 : 425),
      vy: sin(angle) * (t >= 3 ? 512 : 425),
      base: heroes[sel].base,
      n: n * mul * (crit ? 1.75 : 1),
      c,
      crit,
      tier: t,
      life: 2,
      hit: [],
      pierce: through + (boost ? 3 : 0),
    })
  }
  function beam(angle, mul = 1) {
    let end = { x: p.x + cos(angle) * 840, y: p.y + sin(angle) * 840 }
    ray({ x, y }, end, c)
    if (element) G.bits.at(-1).element = element
    for (let z of G.zs) {
      let dx = z.x - p.x,
        dy = z.y - p.y,
        f = dx * cos(angle) + dy * sin(angle)
      if (f >= -5 && f < 840 && abs(dx * sin(angle) - dy * cos(angle)) < z.r + 5) {
        impact(z, { n: n * mul, tier: t, c, crit: false, element })
        if (!t) z.slow = 1.4
      }
    }
  }
  if (t < 0) {
    launchArcade(t, a, bolt, c, n, element)
    return
  }
  if (t === 0) {
    if (heroes[sel].base === 0) beam(a)
    else bolt(a)
  }
  if (t === 1) {
    bolt(a, 1, -3)
    bolt(a, 1, 3)
  }
  if (t === 2) {
    bolt(a)
    for (let f of [-2, -1, 1, 2]) bolt(a + f * 0.145, 0.28)
  }
  if (t === 3) bolt(a)
  if (t === 4) {
    beam(a)
    G.shake = 1.3
  }
  if (t === 5) bolt(a)
  if (t === 6) {
    beam(a)
    beam(a + 0.175, 0.56)
    beam(a - 0.175, 0.56)
  }
  if (t === 7) bolt(a, 1, 0, 1)
  if (t === 8) bolt(a)
  if (t > 8) {
    const mode = (t - 9) % 7
    if (mode === 3) {
      for (const offset of [-0.12, 0, 0.12]) {
        bolt(a + offset, offset ? 0.47 : 1, 0, 5)
        G.shots.at(-1).returnAt = 0.31
      }
    } else if (mode === 4) {
      for (const offset of [-0.65, -0.24, 0, 0.24, 0.65]) {
        bolt(a + offset, 0.58)
        G.shots.at(-1).seek = true
      }
    } else if (mode === 5) {
      for (let i = -1; i <= 1; i++) {
        bolt(a + i * 0.4, i ? 0.6 : 1, 0, 7)
        G.shots.at(-1).bounces = 2
      }
    } else if (mode === 6) {
      for (let i = 0; i < 8; i++) beam(a + (i * TAU) / 8, i ? 0.55 : 1.25)
      circleFX(p.x, p.y, 90, c)
    } else {
      bolt(a, 1, 0, mode === 2 ? 1 : 0)
      if (mode === 1) {
        bolt(a - 0.24, 0.35)
        bolt(a + 0.24, 0.35)
      }
    }
  }
}
function impact(z, s) {
  let { tier: t, n, c, crit, base = heroes[sel].base } = s
  damage(z, n, crit)
  if (s.aux) return
  if (s.element) {
    if (s.element === 18) z.slow = max(z.slow, 0.7)
    burst(z.x, z.y - 9, c, busyScreen ? 2 : 4, 63)
  }
  if (t < 0) {
    if (base === 0) z.slow = max(z.slow, 1.05)
    arcadeImpact(z, s)
    return
  }
  if (t > 8 && (t - 9) % 7 >= 3) {
    if ((t - 9) % 7 === 3) z.slow = 1.4
    if ((t - 9) % 7 === 4) burst(z.x, z.y - 8, c, 6, 45)
    if ((t - 9) % 7 === 6) z.freeze = max(z.freeze, z.boss ? 0.12 : 0.6)
    return
  }
  if (base === 0) z.slow = 1.05
  let jumps =
    t === 3 || (t > 8 && (t - 9) % 3 === 0) ? 3 : t === 7 ? 1 : base === 2 && !t ? 2 : base === 2 ? 1 : 0
  let node = z,
    hit = [z]
  for (let i = 0; i < jumps; i++) {
    let next = closest(node, hit, 110)
    if (!next) break
    ray({ x: node.x, y: node.y - 9 }, next, c, 'bolt')
    hit.push(next)
    node = next
    damage(next, n * (t === 3 ? 0.78 : !t ? 0.72 : 0.44))
  }
  if (t === 5 || t >= 8) {
    let r = t >= 8 ? 70 : 37
    if (t >= 8)
      for (let m of G.zs)
        if (!m.boss && !m.nest && near(m, z, 100)) {
          m.x += (z.x - m.x) * 0.52
          m.y += (z.y - m.y) * 0.52
        }
    explode(z.x, z.y, r, n * 0.68, c)
    shock(z.x, z.y - 7, r, c)
  }
}
function bounty(z) {
  if (z.nest) return 82
  if (z.small) return 3
  return round(
    [6, 9, 15, 32, 17, 13, 160, 260, 400, 650, 11, 19, 24, 20, 28, 22, 32, 26][z.id] *
      (z.target ? 3 : 1) *
      (1 + 0.035 * (G.wave - 1)),
  )
}
function award(z) {
  let n = bounty(z) * (G.doubleUntil > G.total ? 2 : 1)
  G.coins = cashAdd(G.coins, n)
  G.earned += n
  gainScore(n * 5)
  G.streak = G.chainTime > 0 ? G.streak + 1 : 1
  G.chainTime = 1.7
  G.bestChain = max(G.bestChain, G.streak)
  coinDrop(z, n)
  if (G.streak % 5 === 0) {
    fx('coin')
    gainScore(G.streak * 5)
    circleFX(z.x, z.y, 31, '#ffc444')
  }
  if (G.t > 1.5 && G.chainTime && G.streak % 10 === 0) G.shake = max(G.shake, 2)
}
/* SIM END */
