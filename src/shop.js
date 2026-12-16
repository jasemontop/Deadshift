// Each tier replaces the previous one. The hero supplies a secondary effect.
/* SIM START */
const arsenal = [
  null,
  {
    name: 'Twin Pulse',
    cost: 65,
    cd: 0.215,
    power: 14,
    color: '#54f1ff',
    desc: 'Two parallel shots per pulse.',
  },
  {
    name: 'Scatter',
    cost: 160,
    cd: 0.32,
    power: 52,
    color: '#ff9a36',
    desc: 'One heavy shot and four wide shards.',
  },
  {
    name: 'Arc Driver',
    cost: 315,
    cd: 0.245,
    power: 55,
    color: '#caa0ff',
    desc: 'Lightning jumps to three more enemies.',
  },
  {
    name: 'Railgun',
    cost: 560,
    cd: 0.42,
    power: 131,
    color: '#68ffe2',
    desc: 'A piercing beam cuts across the arena.',
  },
  {
    name: 'Flare Cannon',
    cost: 950,
    cd: 0.29,
    power: 82,
    color: '#ff5839',
    desc: 'Blasts clusters on impact.',
  },
  {
    name: 'Prism',
    cost: 1500,
    cd: 0.235,
    power: 126,
    color: '#ff92ee',
    desc: 'Three piercing beams with a wide spread.',
  },
  {
    name: 'Cyclone',
    cost: 2250,
    cd: 0.083,
    power: 64,
    color: '#ffde40',
    desc: 'Rapid shots ricochet to a second enemy.',
  },
  {
    name: 'Singularity',
    cost: 3400,
    cd: 0.26,
    power: 218,
    color: '#b38cff',
    desc: 'Pulls zombies into a plasma blast.',
  },
]
const items = ['Upgrade', 'Landmine', 'Turret', 'Barricade', 'Snare pad', 'Health', 'Speed', 'Armor']
const helpText = [
  '',
  'Detonates when a zombie steps on it.',
  'Shoots nearby zombies until destroyed.',
  'Blocks zombies and enemy shots.',
  'Holds nearby zombies in place.',
  'Gain 30 max HP and restore 50 HP.',
  'Move 12% faster.',
  'Take 12% less damage per level.',
]
const limits = [Infinity, Infinity, Infinity, Infinity, Infinity, 14, 10, 12]
function weapon(level = p.tier) {
  const tier = shotPattern(level)
  if (tier < 0) return specials[-tier]
  return classicWeapon(tier)
}
function classicWeapon(tier) {
  if (tier > 8) {
    let k = tier - 9,
      index = k % 7,
      rank = floor(k / 7) + 1
    let next = [
      { name: 'Vortex', desc: 'Plasma pulls targets in, then arcs between them.', color: '#72f6fe' },
      { name: 'Solar Flare', desc: 'A central blast flanked by two smaller blasts.', color: '#ffaa49' },
      { name: 'Pulsar', desc: 'Rapid plasma bursts pierce a second target.', color: '#ff65ca' },
      {
        name: 'Afterimage',
        desc: 'Three slowing discs sweep out and cut back through the same crowd.',
        color: '#76ffc3',
      },
      { name: 'Fireflies', desc: 'A fan of five lights curves toward nearby zombies.', color: '#fff26c' },
      {
        name: 'Pinball',
        desc: 'Three bright orbs bounce twice off the edges of the arena.',
        color: '#ff836b',
      },
      { name: 'Polar Star', desc: 'Eight freezing rays flash around you at once.', color: '#89edff' },
    ][index]
    let cd = [0.23, 0.26, 0.145, 0.36, 0.31, 0.27, 0.46][index]
    return {
      ...next,
      name: next.name + ' ' + rank,
      cd,
      power: round(((1650 + 310 * k) * cd) / (index < 3 ? 1.68 : 1)),
      cost: 4600 + 1700 * k + 200 * k * k,
    }
  }
  let hero = heroes[sel]
  return (
    arsenal[tier] || {
      name: hero.gun,
      cd: hero.cd,
      power: hero.atk,
      color: hero.color,
      desc: 'Starting weapon',
    }
  )
}
function price(i) {
  return quote(i, G.buys, p.tier, defense(i)?.kind)
}
function quote(i, buys, tier, kind) {
  if (buys[i] >= limits[i]) return Infinity
  if (!i) return weapon(tier + 1).cost
  let n = buys[i]
  if (i <= 4) i = kind
  return ceil(
    [0, 18, 65, 28, 42, 75, 65, 90][i] +
      [0, 7, 38, 10, 18, 55, 50, 60][i] * n +
      max(0, n - 1) ** 2 * (i >= 5 ? 20 : 1),
  )
}
/* SIM END */
function spend(i) {
  let cost = price(i)
  if (!Number.isFinite(cost) || G.coins < cost) return false
  G.buys[i]++
  G.coins = cashSub(G.coins, cost)
  fx('pick')
  return true
}
function buy(i) {
  if (party?.duel) return
  if (G?.practice && !(i === 0 && G.practice.step === 3 && p.tier === 0)) return
  if (!inShop() || G.won || p.hp <= 0) return
  if (isGuest() && party.orders?.length >= 8) {
    personalNotice('Waiting for the server…')
    return
  }
  if (G.place === i && i) {
    cancelPlace()
    return
  }
  let cost = price(i)
  if (cost === Infinity) {
    notice('Fully upgraded')
    return
  }
  if (G.coins < cost) {
    notice('Need ' + (cost - G.coins) + ' more coins')
    fx('deny')
    return
  }
  G.place = 0
  G.rot = false
  G.cursor = null
  if (i > 0 && i <= 4) {
    G.place = i
    fx('pick')
    closeShop()
  } else {
    if (isGuest()) {
      orderGear(i)
      closeShop()
      return
    }
    if (!spend(i)) return
    switch (i) {
      case 0:
        if (G.practice) closeShop()
        p.tier++
        p.gun = 0
        notice(weapon().name + '  •  ' + weapon().desc)
        fx('level')
        break
      case 5:
        p.maxhp += 30
        heal(50)
        notice('+30 max HP')
        break
      case 6:
        p.speed += 12
        notice('Speed +12%')
        break
      case 7:
        p.armor *= 0.88
        notice('Damage taken −12%')
        break
    }
    burst(
      p.x,
      p.y - 10,
      i ? ['', '', '', '', '#48f1ff', '#ff7b92', '#36f4ff', '#b0a3ff'][i] : weapon().color,
      19,
      88,
    )
    circleFX(p.x, p.y, 43, sun)
  }
  updateHUD(true)
}
function cancelPlace() {
  G.place = 0
  G.cursor = null
  updateHUD(true)
}
function proposed(o) {
  return structure(o, defense(G.place), G.rot, drills[3])
}
/* SIM START */
function structure(o, { kind: i, mod }, rot, training) {
  let wall = i === 3,
    h = wall ? (rot ? 27 : 6) : i === 1 ? 7 : 10,
    w = wall ? (rot ? 6 : 27) : i === 1 ? 8 : 11
  let x = clamp(o.x, w + 12, W - 12 - w),
    y = clamp(o.y, 51 + h, H - h - 18)
  let hp = round([0, 22, 112, 210][i] * (1 + 0.08 * training) * (wall && mod === 3 ? 2 : 1))
  return {
    x,
    y,
    w,
    h,
    hp,
    maxhp: hp,
    kind: i,
    mod,
    dir: 1,
    face: 0,
    gun: 0,
    flash: 0,
    rot,
    valid: !G.builds.some((b) => abs(b.x - x) < w + b.w + 3 && abs(b.y - y) < h + b.h + 2),
  }
}
/* SIM END */
function placeAt(o) {
  if (!G.place || G.won || !inShop()) return
  let b = proposed(o)
  if (!b.valid) {
    notice('Choose a clear spot')
    fx('deny')
    return
  }
  const cost = price(G.place)
  if (G.coins < cost) {
    notice('Need ' + fmt(cost - G.coins) + ' more coins')
    fx('deny')
    return
  }
  if (isGuest()) {
    orderGear(G.place, b)
    G.cursor = null
    updateHUD(true)
    return
  }
  if (!spend(G.place)) return
  b.owner = 0
  G.builds.push(b)
  circleFX(b.x, b.y, 24, '#b5ff97')
  burst(b.x, b.y, sun)
  G.cursor = null
  updateHUD(true)
}
/* SIM START */
function inside(b, o, r) {
  return abs(b.x - o.x) < b.w + r && abs(b.y - o.y) < b.h + r
}
function hitBuild(b, d) {
  if (b.hp <= 0) return
  if (b.kind === 3 && b.mod === 9 && (b.guards ?? 3) > 0) {
    b.guards = (b.guards ?? 3) - 1
    circleFX(b.x, b.y, 28, '#6bbdff')
    return
  }
  b.hp -= d
  if (b.kind === 3 && b.mod === 8) b.gun = 2
  b.flash = 0.13
  burst(b.x, b.y - 5, '#ff9844', 5, 52)
  if (b.hp <= 0) {
    if (b.kind === 3 && b.mod === 5) explode(b.x, b.y, 96, 185 + G.wave * 10, '#ff7559')
    burst(b.x, b.y - 7, '#b2b5ca', 15, 72)
    circleFX(b.x, b.y, 22, '#ffbe66')
    fx('pop')
  }
}
function blockZombie(z) {
  let contact = false
  for (let b of G.builds) {
    if (b.hp <= 0 || !inside(b, z, z.r * 0.77)) continue
    if (b.kind === 1) {
      if (b.pulses) continue
      b.hp = 0
      triggerTrap(b)
      fx('boom')
      if (z.hp <= 0) return true
      continue
    }
    let dx = z.x - b.x,
      dy = z.y - b.y,
      x = b.w + z.r * 0.77,
      y = b.h + z.r * 0.77
    if (x - abs(dx) < y - abs(dy)) z.x = b.x + (dx >= 0 ? x : -x)
    else z.y = b.y + (dy >= 0 ? y : -y)
    if (z.bite <= 0) {
      if (b.kind === 3) wallHit(b, z)
      hitBuild(b, z.d * (z.id === 13 ? 3 : 1))
      z.bite = 0.66
      z.lunge = 0.16
    }
    contact = true
  }
  return contact
}
function stepBuilds(dt) {
  for (let b of G.builds) {
    b.flash -= dt
    if (b.pulses > 0 && b.hp > 0 && (b.gun -= dt) <= 0) {
      b.gun = 0.36
      b.pulses--
      explode(b.x, b.y, b.pulses ? 77 : 95, 95 + 4 * G.wave, '#ff73df')
      if (!b.pulses) b.hp = 0
    }
    if (b.kind === 3 && b.mod === 2 && b.hp > 0 && (b.gun -= dt) <= 0) {
      b.gun = 2.8
      for (let o of G.builds)
        if (o.kind !== 1 && o.hp > 0 && o.hp < o.maxhp && near(o, b, 70)) {
          o.hp = min(o.maxhp, o.hp + 8)
          textPop(o.x, o.y - 10, '+', '#66ffbc')
        }
    }
    if (b.kind === 3 && b.mod === 8 && b.hp > 0 && b.hp < b.maxhp && (b.gun -= dt) <= 0) {
      b.hp = min(b.maxhp, b.hp + ceil(0.12 * b.maxhp))
      b.gun = 1
      circleFX(b.x, b.y, 20, '#84ffba')
    }
    if (b.kind === 3 && b.hp > 0 && (b.mod === 10 || b.mod === 12)) wallPulse(b, dt)
    if (b.kind !== 2 || b.hp <= 0) continue
    if (b.mod === 8 && (b.guard = (b.guard || 0) - dt) <= 0) {
      const shot = G.shots.find((o) => o.enemy && o.life > 0 && near(b, o, 92))
      if (shot) {
        shot.life = 0
        b.guard = 0.65
        ray(b, shot, '#b0ffdd')
        circleFX(shot.x, shot.y, 17, '#74ffbc')
        const q = [G.host || p, ...G.friends]
          .filter((q) => q.hp > 0)
          .sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp)[0]
        if (q) heal(4, q)
      }
    }
    b.gun -= dt
    if (b.gun > 0) continue
    let z = closest(b, [], 173)
    if (!z) {
      b.gun = 0.075
      continue
    }
    if (b.mod) {
      specialTower(b, z)
      continue
    }
    supportShot(b, z, 1, 1 + 0.05 * G.wave)
    b.gun = 0.22
  }
  G.builds = G.builds.filter((b) => b.hp > 0)
}
/* SIM END */
function inShop() {
  return scene === 'play' || scene === 'shopping' || scene === 'rest'
}
function openShop() {
  if (party?.duel) return
  if (G?.practice && G.practice.step !== 3) return
  if (!inShop() || G.won) return
  if (isGuest()) {
    if (G.sideShop) return closeShop()
    resetInput()
    G.sideShop = true
    $('hud').classList.add('shopping')
    return
  }
  if (scene === 'shopping') {
    closeShop()
    return
  }
  resetInput()
  G.beforeShop = scene
  scene = 'shopping'
  $('hud').classList.add('shopping')
  updateHUD(true)
}
function closeShop() {
  if (G?.sideShop) {
    G.sideShop = false
    $('hud').classList.remove('shopping')
    $('itemTip').hidden = true
    resetInput()
    return
  }
  if (scene !== 'shopping') return
  scene = G.beforeShop
  $('hud').classList.remove('shopping')
  $('itemTip').hidden = true
  updateHUD(true)
}
function drawBuild(b, preview = false) {
  let { x, y, kind: i } = b
  ctx.save()
  ctx.translate(round(x), round(y))
  if (preview) {
    ctx.globalAlpha = 0.75
    let c = b.valid ? '#98ffaf' : '#ff4155'
    if (i === 3) {
      box(-b.w - 2, -b.h - 2, 2 * b.w + 4, 2 * b.h + 4, c)
    } else ring(0, 0, i === 1 ? 72 : 173, c, 1, 2)
  }
  oval(0, 2, b.w + 2, b.h * 0.65, '#17112f88')
  if (i === 1) {
    oval(0, -2, 9, 5, ink)
    oval(0, -3, 8, 4, '#607082')
    box(-6, -5, 12, 4, '#283645')
    box(-6, -3, 12, 1, '#bf563c')
    box(-3, -7, 6, 4, '#fc4136')
    if (sin(time * 7) > 0.15) {
      glow(0, -5, 13, '#ff4226c0')
      box(-2, -7, 4, 2, '#fff391')
    }
  } else if (i === 2) {
    box(-10, -6, 21, 8, ink)
    box(-8, -6, 17, 5, '#607893')
    for (let d of [-1, 1]) box(d * 8 - 2, -8, 4, 9, '#26304a')
    oval(0, -10, 9, 8, ink)
    oval(0, -11, 7, 6, '#437fac')
    box(-5, -16, 10, 3, '#82dfec')
    if (!(b.mod >= 9)) stamp(caster(1), 0, -7, 1, b.dir, b.face)
  } else {
    ctx.save()
    if (b.rot) ctx.rotate(Math.PI / 2)
    box(-28, -9, 56, 15, ink)
    box(-26, -7, 52, 11, '#945637')
    box(-25, -7, 50, 2, '#ffc67d')
    box(-25, -1, 50, 2, '#452835')
    stripes(-26, -5, 52, 4)
    for (let d of [-1, 1]) {
      box(d * 20 - 3, -11, 7, 18, ink)
      box(d * 20 - 2, -10, 5, 15, '#808197')
      box(d * 20 - 2, -10, 5, 2, white)
      box(d * 20, -7, 2, 2, ink)
      box(d * 20, 1, 2, 2, ink)
    }
    ctx.restore()
  }
  modArt(b)
  if (!preview) {
    if (b.flash > 0) glow(0, -5, b.w + 10, '#ff6f50c9')
    if (b.hp < b.maxhp) {
      box(-10, -b.h - 14, 21, 4, ink)
      box(-9, -b.h - 13, (19 * b.hp) / b.maxhp, 2, b.hp > b.maxhp * 0.35 ? '#6cffa0' : '#ff685f')
    }
  }
  ctx.restore()
}
/* SIM START */
function shock(x, y, r, c) {
  G.shake = max(G.shake, min(4, r / 18))
  G.bits.push({ type: 'shock', x, y, r, c, l: 0.32 })
  circleFX(x, y, r, '#fff1a9', 0.27)
  for (let i = 0; i < 10; i++) {
    let a = (TAU * i) / 10
    G.bits.push({ type: 'streak', x, y, vx: cos(a) * r, vy: sin(a) * r, c, l: 0.25 })
  }
}
/* SIM END */
function gunSprite(level, bare = false) {
  if (!level) return caster(sel)
  const tier = shotPattern(level)
  return sprite((bare ? 'heldGun' : 'gun') + level, 60, 23, () => {
    let c = weapon(level).color,
      d = '#31344e',
      l = '#939bb8',
      m = '#616487'
    box(-6, -5, 12, 4, m)
    box(-2, -7, 12, 8, d)
    box(0, -7, 10, 3, l)
    box(2, -1, 4, 4, m)
    box(1, -5, 6, 2, c)
    box(2, -6, 4, 1, white)
    if (tier < 0) arcadeSprite(tier, c)
    if (tier === 1) {
      for (let y of [-8, -3]) {
        box(9, y, 12, 3, d)
        box(10, y, 9, 1, c)
        box(18, y, 2, 3, l)
      }
    }
    if (tier === 2) {
      box(8, -8, 11, 7, m)
      box(8, -3, 8, 3, c)
      box(18, -9, 4, 9, d)
      box(19, -8, 2, 6, '#ff8142')
      box(10, -8, 8, 1, white)
    }
    if (tier === 3 || tier === 6) {
      box(9, -6, 12, 4, c)
      for (let x of [9, 13, 17]) {
        box(x, -9, 2, 10, m)
        box(x, -9, 2, 2, white)
      }
      oval(21, -4, 3, 3, c)
      star(21, -4, 2, white)
    }
    if (tier === 4 || tier === 7) {
      box(6, -9, 10, 4, m)
      for (let y of [-7, -3]) {
        box(12, y, 14, 3, d)
        box(12, y, 12, 1, c)
      }
      box(6, -10, 7, 2, c)
      box(21, -8, 3, 8, l)
      if (tier === 7) oval(8, -2, 5, 5, c)
    }
    if (tier > 8 && (tier - 9) % 7 >= 3) {
      const n = (tier - 9) % 7
      box(6, -8, 14, 7, m)
      box(8, -7, 12, 2, c)
      if (n === 3) {
        for (const x of [14, 21]) {
          oval(x, -5, 6, 6, c)
          oval(x, -5, 4, 4, d)
          star(x, -5, 2, l)
        }
      }
      if (n === 4) {
        for (const y of [-10, -5, 0]) {
          box(11, y, 13, 3, d)
          oval(22, y, 3, 2, c)
          box(22, y - 1, 2, 1, white)
        }
      }
      if (n === 5) {
        for (const x of [12, 18, 24]) {
          oval(x, -5, 4, 4, d)
          oval(x, -5, 3, 3, c)
          box(x - 1, -7, 2, 2, white)
        }
      }
      if (n === 6) {
        poly(c, 10, -5, 16, -12, 26, -5, 16, 2)
        star(17, -5, 5, white)
        star(23, -5, 3, sun)
      }
    } else if (tier === 5 || tier >= 8) {
      box(8, -9, 16, 10, d)
      box(8, -9, 16, 3, l)
      box(12, -6, 12, 5, c)
      for (let x of [11, 16, 21]) box(x, -10, 2, 12, m)
      if (tier >= 8) {
        oval(13, -5, 6, 6, c)
        oval(13, -5, 4, 4, ink)
        star(13, -5, 3, white)
        if (tier > 8) for (let k = 0; k < 1 + ((tier - 9) % 3); k++) box(18 + k * 3, -12, 2, 4, c)
      }
    }
    if (bare) return
    box(-1, -2, 4, 3, '#fac181')
    box(8, -2, 3, 2, '#f3a777')
  })
}
function shopArt(i) {
  const button = i
  if (i >= 5) return perkArt(['health', 'speed', 'armor'][i - 5])
  return make(44, 34, () => {
    if (!i) {
      ctx.translate(9, 25)
      ctx.rotate(-0.46)
      stamp(gunSprite(min(p.tier + 1, limits[0])), 0, 0, 1.14)
    } else {
      let { kind: i, mod } = defense(button)
      ctx.translate(21, 25)
      ctx.scale(i === 3 ? 0.73 : 1.39, i === 3 ? 1.25 : 1.39)
      drawBuild({ x: 0, y: 0, kind: i, mod, w: 11, h: 9, hp: 1, maxhp: 1, face: -0.28, dir: 1 })
    }
  })
}
