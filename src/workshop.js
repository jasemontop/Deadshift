function modArt(b) {
  const i = b.kind,
    m = b.mod
  if (!m) return
  if (m >= 9) return extraDefenseArt(b)
  if (m >= 3) {
    const color = ['#8df58b', '#7ac9ff', '#ff7b62', '#ff84d5', '#ffdf68'][(m + i - 4) % 5]
    ctx.save()
    if (i === 3 && b.rot) ctx.rotate(Math.PI / 2)
    if (i === 1) {
      oval(0, -4, 10, 6, ink)
      oval(0, -5, 9, 5, color)
      oval(0, -5, 7, 4, '#3c3158')
    }
    if (i === 2) {
      box(-10, -20, 21, 15, ink)
      box(-8, -19, 17, 12, '#393559')
      box(-7, -20, 15, 2, color)
      for (let x of [-10, 8]) box(x, -14, 3, 6, color)
    }
    if (i === 3) {
      box(-26, -8, 52, 13, '#253058')
      box(-25, -7, 50, 2, color)
      for (let x of [-15, 15]) box(x, -6, 3, 10, color)
    }
    ctx.translate(0, [-1, -6, -13, -3][i])
    if (m === 8) {
      if (i === 1) {
        ring(0, 0, 8, '#e395ff', 0.53, 2)
        ring(0, -1, 5, '#72efff', 0.45)
        star(0, 0, 2, white)
      } else if (i === 2) {
        ring(0, -10, 10, '#ffe275', 0.36, 2)
        box(-1, -5, 3, 11, '#79ffc2')
        box(-5, -1, 11, 3, '#79ffc2')
      } else {
        for (let a = -21; a <= 21; a += 7) {
          line(a, -4, a + 3, -12, '#188554', 2)
          poly('#77ff9e', a - 1, -7, a - 6, -12, a, -10, a + 1, -6)
          poly('#cfffad', a, -6, a + 4, -13, a + 6, -11)
        }
      }
    }
    if (m === 3) {
      box(-5, -3, 11, 7, color)
      box(-3, -1, 7, 3, ink)
    }
    if (m === 4) {
      for (let x of [-5, 0, 5]) {
        line(x - 2, 1, x, -2, color, 2)
        line(x, -2, x + 2, 1, color, 2)
      }
    }
    if (m === 5) {
      for (let x of [-5, 5]) {
        oval(x, 0, 3, 3, color)
        star(x, 0, 1, white)
      }
    }
    if (m === 6) {
      ring(0, 0, 5, color)
      star(0, 0, 3, white)
    }
    if (m === 7) {
      poly(color, -4, -1, 1, -6, 5, -6, 1, -1, 5, -1, -3, 6, -1, 0)
    }
    glow(0, 0, 12, color + '45')
    ctx.restore()
    return
  }
  const color = [null, ['', '#6afaff', '#c584ff'], ['', '#77faff', '#ffd45d'], ['', '#81ff7d', '#64ffd4']][
    i
  ][m]
  if (i === 1) {
    oval(0, -4, 10, 5, '#282149')
    ring(0, -5, 8, color, 0.48, 2)
    if (m === 1) {
      star(0, -6, 5, white)
      line(-3, -9, 3, -3, color)
      line(3, -9, -3, -3, color)
    } else {
      ring(0, -6, 4, color)
      oval(0, -6, 3, 3, ink)
    }
  } else if (i === 2) {
    box(-7, -14, 15, 10, '#34234e')
    box(-6, -10, 13, 2, color)
    if (m === 1) {
      poly(color, -3, -10, -7, -16, -1, -24, 5, -16, 1, -10)
      star(0, -16, 3, white)
    } else {
      oval(0, -16, 8, 8, '#d77233')
      oval(0, -16, 6, 6, color)
      star(0, -16, 5, white)
    }
    glow(0, -16, 12, color + '66')
  } else {
    ctx.save()
    if (b.rot) ctx.rotate(Math.PI / 2)
    box(-25, -7, 50, 11, m === 1 ? '#275646' : '#23436a')
    box(-25, -6, 50, 2, color)
    if (m === 1) {
      for (let x = -22; x < 24; x += 6) poly(color, x, -7, x + 3, -14, x + 5, -7)
    } else for (let x of [-12, 0, 12]) star(x, -2, 4, color)
    ctx.restore()
  }
}
/* SIM START */
function launchBack(b, z) {
  if (z.boss) {
    z.slow = 1
    return
  }
  const a = angle(b, z)
  z.x = clamp(z.x + cos(a) * 68, 6, W - 6)
  z.y = clamp(z.y + sin(a) * 68, 45, H - 8)
  z.freeze = 0.48
  ray(b, z, '#ff8ecd')
}
function arcBurst(from, z, n, strength) {
  const hit = []
  while (z && hit.length < n) {
    ray(from, z, '#fff479', 'bolt')
    damage(z, strength)
    hit.push(z)
    from = z
    z = closest(from, hit, 89)
  }
}
function wallHit(b, z) {
  if (b.mod === 11) {
    b.bites = (b.bites || 0) + 1
    if (b.bites % 4 === 0) {
      for (const target of G.zs)
        if (target.hp > 0 && near(b, target, 96))
          target.freeze = max(target.freeze || 0, target.boss ? 0.3 : 1.35)
      explode(b.x, b.y, 96, 86 + G.wave * 3, '#ff9778')
    }
  }
  if (b.mod === 1) damage(z, 15 + G.wave * 2)
  if (b.mod === 4) z.freeze = z.boss ? 0.4 : 1.4
  if (b.mod === 6) launchBack(b, z)
  if (b.mod === 7) arcBurst(b, z, 4, 14 + G.wave * 1.5)
}
function triggerTrap(b) {
  if (b.mod >= 9) return advancedTrap(b)
  if (b.mod === 8) {
    shock(b.x, b.y, 108, '#c172ff')
    for (const z of G.zs) {
      if (z.hp <= 0 || !near(b, z, 108)) continue
      z.slow = max(z.slow || 0, 3)
      if (z.boss) continue
      const dx = z.x - W / 2,
        dy = z.y - H / 2
      if (abs(dx) * H > abs(dy) * W) z.x = dx > 0 ? W - 3 : 3
      else z.y = dy > 0 ? H - 4 : 44
      z.freeze = 0.65
      circleFX(z.x, z.y, 18, '#aa67ff')
    }
    return
  }
  if (b.mod === 3) {
    for (let z of G.zs) if (near(z, b, 140)) z.slow = 6
    shock(b.x, b.y, 140, '#81ffbf')
    return
  }
  if (b.mod === 4) {
    for (let z of G.zs) if (near(z, b, 88)) launchBack(b, z)
    shock(b.x, b.y, 88, '#67c9ff')
    return
  }
  if (b.mod === 5) {
    arcBurst(b, closest(b, [], 100), 10, 90 + G.wave * 6)
    return
  }
  if (b.mod === 6) {
    b.pulses = 3
    b.hp = b.maxhp
    return
  }
  if (b.mod === 7) {
    for (let z of G.zs) if (near(z, b, 100)) z.freeze = 1.5
    for (let q of [p, ...G.friends]) chargeSpecial(q, 15)
    shock(b.x, b.y, 96, '#fff085')
    return
  }
  if (b.mod === 1) {
    for (let z of G.zs) if (near(z, b, 92)) z.freeze = z.boss ? 1 : 3
    explode(b.x, b.y, 90, 71 + G.wave * 4, '#7cffff')
    shock(b.x, b.y, 84, '#52bbff')
  } else if (b.mod === 2) {
    for (let z of G.zs)
      if (!z.boss && near(z, b, 133)) {
        z.x += (b.x - z.x) * 0.81
        z.y += (b.y - z.y) * 0.81
      }
    explode(b.x, b.y, 67, 170 + G.wave * 6, '#cc8cff')
    shock(b.x, b.y, 112, '#9938ff')
  } else {
    explode(b.x, b.y, 72, 165 + G.wave * 7, '#ffb445')
    shock(b.x, b.y, 66, '#ff6626')
  }
}
function specialTower(b, z) {
  faceDir(b, angle(b, z))
  const strength = 14 + G.wave * 1.2
  if (b.mod >= 9) return advancedTower(b, z, strength)
  if (b.mod === 8) {
    b.gun = 0.55
    ray(b, z, '#ffd366', 'bolt')
    damage(z, strength * 1.65)
    return
  }
  if (b.mod === 3) {
    z.slow = 1.75
    ray(b, z, '#68e9ff')
    damage(z, strength)
    b.gun = 0.37
    return
  }
  if (b.mod === 4) {
    if (!near(b, z, 88)) return
    explode(b.x, b.y, 88, strength * 1.5, '#ff8575')
    b.gun = 0.88
    return
  }
  if (b.mod === 5) {
    const other = closest(b, [z], 173)
    for (const o of other ? [z, other] : [z]) {
      ray(b, o, '#ff80bf')
      damage(o, strength)
    }
    b.gun = 0.28
    return
  }
  if (b.mod === 6) {
    G.bits.push({ type: 'comet', x: z.x, y: z.y, l: 0.37 })
    explode(z.x, z.y, 46, strength * 2.9, '#ffa655')
    b.gun = 1.02
    return
  }
  if (b.mod === 7) {
    ray(b, z, '#72ffb6')
    damage(z, strength * 2)
    heal(2, G.friends.find((q) => q.slot === b.owner) || p)
    b.gun = 1.65
    return
  }
  if (b.mod === 1) {
    let from = b,
      hit = []
    while (z && hit.length < 3) {
      ray(from, z, '#71ecff', 'bolt')
      damage(z, 10 + G.wave * 1.1)
      hit.push(z)
      from = z
      z = closest(from, hit, 74)
    }
    b.gun = 0.51
  } else {
    const a = angle(b, z)
    ray(b, { x: b.x + cos(a) * 230, y: b.y + sin(a) * 230 }, '#ffcf4b')
    for (let o of G.zs) {
      const r = dist(b, o),
        t = angle(b, o) - a
      if (r < 230 && cos(t) > 0 && abs(sin(t) * r) < o.r + 6) damage(o, 25 + G.wave * 2)
    }
    b.gun = 0.79
  }
}
function petPoint(q) {
  const a = G.total * 2.1 + (q.slot || 0) * 1.3
  return { x: q.x + cos(a) * 23, y: q.y + 6 + sin(a) * 8 }
}
function assistPets(dt) {
  if (G.practice) return
  for (let q of [p, ...G.friends]) {
    if (!q.pet || q.hp <= 0) continue
    q.petWait = (q.petWait ?? 1.5) - dt
    if (q.petWait > 0) continue
    const from = petPoint(q),
      z = closest(from, [], 115)
    if (z) {
      ray(from, z, tint(q.pet))
      damage(z, 3 + floor(G.wave * 0.45))
      q.petWait = 2.3
      circleFX(from.x, from.y - 6, 10, tint(q.pet), 0.23)
    }
  }
}
/* SIM END */
