let G,
  p,
  keys = {},
  stick = null,
  aim = null,
  hitNoise = 0
/* SIM START */
function dist(a, b) {
  return hypot(a.x - b.x, a.y - b.y)
}
function angle(a, b) {
  return atan2(b.y - a.y, b.x - a.x)
}
function near(a, b, r) {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < r * r
}
function closest(me, exclude = [], within = Infinity) {
  let d = within,
    t = null
  for (let z of G.zs)
    if (z.hp > 0 && !exclude.includes(z) && z.x > 4 && z.x < W - 4 && z.y > 38 && z.y < H + 7) {
      let dd = dist(me, z)
      if (z.nest) {
        if (dd > 105) continue
        dd *= 0.3
      }
      if (me === p && z.target && dd < 175) dd *= 0.4
      if (dd < d) {
        t = z
        d = dd
      }
    }
  return t
}
function shuffled(arr) {
  let pool = arr.slice(),
    a = []
  while (pool.length) a.push(pool.splice(floor(rand(pool.length)), 1)[0])
  return a
}
function initialRun(best, coins) {
  return {
    drops: [],
    friends: [],
    bankWave: 0,
    winCoins: 0,
    startBest: best,
    coins,
    earned: 0,
    buys: Array(8).fill(0),
    builds: [],
    streak: 0,
    bestChain: 0,
    chainTime: 0,
    place: 0,
    mutationBag: [],
    cleared: 0,
    wave: 0,
    t: 0,
    total: 0,
    kills: 0,
    bossKills: 0,
    timeBonus: 0,
    collected: 0,
    stars: 0,
    score: 0,
    zs: [],
    bits: [],
    orbs: [],
    shots: [],
    danger: [],
    nodes: [],
    shake: 0,
    red: 0,
    toast: '',
    toastT: 0,
    paused: false,
  }
}
function initialPlayer() {
  return {
    tier: 0,
    x: W / 2,
    y: H / 2 + 9,
    vx: 0,
    vy: 0,
    dir: 1,
    face: 0,
    hp: 100,
    maxhp: 100,
    move: false,
    step: 0,
    gun: 0,
    kick: 0,
    dash: 0,
    inv: 1,
    dashWait: 0,
    energy: 0,
    powerT: 0,
    pulse: 0,
    speed: 105,
    damage: 1,
    radius: 63,
    armor: 1,
  }
}
/* SIM END */
function start(training = false, duration = 1000) {
  if (sel === 29 && !owns(29)) sel = 1
  transit(party?.duel ? '1V1' : training ? 'TRAINING' : stages[stage].toUpperCase(), duration)
  departTown()
  resetInput()
  closeModal()
  $('home').hidden = true
  $('hud').hidden = false
  scene = 'play'
  resize()
  hitNoise = 0
  G = initialRun(stats().wave, 10 * (saved.gear?.[2] || 0))
  G.runKey = crypto.getRandomValues(new Uint32Array(3)).join('-')
  p = initialPlayer()
  p.damage += heroes[sel].bonus / 100
  p.maxhp += heroes[sel].bonus
  p.damage += 0.05 * (saved.gear?.[0] || 0)
  p.maxhp += 5 * (saved.gear?.[1] || 0)
  p.hp = p.maxhp
  p.speed += drills[0] * 4.2
  setupPlayers()
  // Assign after setup so no teammate inherits the host's training.
  if (!party?.duel) p.skills = runSkills()
  hud()
  if (party?.duel) {
    duelHud()
    return
  }
  if (training === true && !party) beginPractice()
  else beginWave()
}
function beginWave() {
  resetInput(true)
  closeModal()
  scene = 'play'
  $('intermission').hidden = true
  $('hud').classList.remove('shopping')
  prepareWave()
}
/* SIM START */
function spawn(id, x, y, elite = false, small = false, swarm = false) {
  if (G.spawned >= G.need || G.zs.length >= 145) return null
  G.spawned++
  let edge = floor(rand(4))
  if (x == null) {
    if (edge < 2) {
      x = rand(W - 24, 24)
      y = edge === 0 ? 18 : H + 20
    } else {
      x = edge === 2 ? -15 : W + 15
      y = rand(H - 18, 64)
    }
    if (hypot(x - p.x, y - p.y) < 88) {
      x = W - x
      y = H - y + 39
    }
  }
  let [name, hp, v, r, d] = kinds[id],
    w = threat(),
    boss = isBoss(id)
  let scale = boss
    ? 1.48
    : small
      ? 0.66
      : elite
        ? 1.18
        : [1, 10, 14].includes(id)
          ? 0.84
          : id === 16
            ? 1.09
            : 1
  let multiplier = boss
    ? w > 20
      ? (14500 + 1080 * (w - 20)) / hp
      : [3.05, 4.8, 6.1, 8.5][id - 6]
    : 1 + 0.142 * (w - 1) + max(0, w - 5) * 0.245 + max(0, w - 15) * 0.44
  hp = round(
    hp *
      multiplier *
      difficulty().hp *
      (1 + G.friends.filter((q) => !q.observer).length * 0.29) *
      (elite ? 3 : 1) *
      (boss ? 1.45 : [3, 11, 13, 16].includes(id) ? 1.8 : 1) *
      (small ? 0.44 : 1),
  )
  let z = {
    uid: G.spawned,
    x,
    y,
    id,
    boss,
    bite: 0,
    hp,
    maxhp: hp,
    r: r * scale,
    scale,
    dir: x < p.x ? 1 : -1,
    speed: v * rand(1.04, 1.27) * (1 + min(w - 1, 33) * 0.041) * difficulty().speed,
    d: (d + floor(w * 0.3)) * difficulty().hit,
    timer: rand(1.2, 2.8),
    flash: 0,
    lunge: 0,
    freeze: 0,
    slow: 0,
    walk: rand(8),
    target: elite,
    small,
    attack: 0,
    wind: 0,
    vx: 0,
    vy: 0,
    dash: 0,
  }
  if (swarm) {
    z.swarm = true
    z.speed = min(84, rand(36, 52) + w * 0.93) * difficulty().speed
    z.hp = z.maxhp = ceil((9 + w * 2.2) * difficulty().hp)
    z.d = min(19, 6 + floor(w / 3)) * difficulty().hit
  }
  if (marathon()) {
    // Tougher swarms over time without increasing the concurrent entity cap.
    const phase = G.t / 60
    if (swarm) z.hp = z.maxhp = ceil(z.hp * (1.2 + 0.55 * phase))
    z.speed *= 1 + min(0.52, 0.115 * phase)
    z.d = ceil(z.d * (1 + 0.19 * phase))
  }
  // Visible plating absorbs a full hit even from a high-tier weapon.
  // It never gates area specials or deaths from a zombie's own fuse.
  if (!small && (elite || id === 3 || id === 13 || boss)) z.plates = boss ? 3 : elite ? 2 : 1
  if (G.night === 'bloodmoon') moonBoost(z)
  G.zs.push(z)
  return z
}
// Extra arrivals are part of the same quota, even after regular spawns finish.
function extraHorde(kind, count, ownPaused = false) {
  if (
    (scene !== 'play' && !(ownPaused && scene === 'paused' && G.resumeScene === 'play')) ||
    G.won ||
    G.practice ||
    G.cleared >= G.wave ||
    !Number.isInteger(kind) ||
    !kinds[kind] ||
    (isBoss(kind) && count !== 1 && count !== 50) ||
    !Number.isInteger(count) ||
    count < 1 ||
    (count > 20 && count !== 50)
  )
    return 0
  const n = min(count, 145 - G.zs.length)
  if (n <= 0) return 0
  G.need += n
  for (let i = 0; i < n; i++) {
    const unit = spawn(kind)
    if (unit?.boss) {
      unit.timer = n === 1 ? 1.5 : 1.2 + i * 0.065
      if (!G.boss || G.boss.hp <= 0) G.boss = unit
    }
  }
  G.rushAlert = 1.45
  notice('Reinforcements! +' + n + ' ' + kinds[kind][0] + (n === 1 ? '' : 's'))
  return n
}
/* SIM END */
function burst(x, y, c, count = 7, v = 50) {
  if (reducedFX) count = min(2, floor(count / 5))
  for (let i = 0; i < count; i++) {
    let t = rand(TAU),
      s = v * rand(0.4, 1.2)
    G.bits.push({
      type: 'spark',
      x,
      y,
      dx: cos(t) * s,
      dy: sin(t) * s - 20,
      c,
      l: rand(0.17, 0.46),
      size: rand(1, 3.3),
    })
  }
}
/* SIM START */
function textPop(x, y, str, c = white) {
  G.bits.push({ type: 'txt', x, y, str, c, l: 0.7, dy: -25 })
}
function circleFX(x, y, r, c, l = 0.35) {
  G.bits.push({ type: 'ring', x, y, r, c, l, life: l })
}
function ray(a, b, c, type = 'ray') {
  G.bits.push({ type, x: a.x, y: a.y, u: b.x, v: b.y - 9, c, l: 0.135 })
}
function heal(n, q = p) {
  if (q.hp <= 0) return
  let old = q.hp
  q.hp = min(q.hp + n, q.maxhp)
  if (q.hp > old) textPop(q.x, q.y - 41, '+' + round(q.hp - old), '#aeff76')
}
function notice(t) {
  G.toast = t
  G.toastT = 1.85
  updateHUD(true)
}
function hurt(d, q = p) {
  if (q.inv > 0 || q.dash > 0 || q.hp <= 0 || q.decoy) return
  q.inv = 0.66
  q.hp = max(0, q.hp - ceil(d * q.armor))
  if (q === p) {
    G.shake = 4
    G.red = 0.35
    fx('hurt')
  }
  if (q.hp === 0) {
    q.move = false
    if (q.powerT > 0) endSpecial(q, specialClock())
    if (q === p) {
      G.place = 0
      resetInput()
    }
  }
  burst(q.x, q.y - 12, '#ff5047')
  textPop(q.x, q.y - 35, '-' + ceil(d * q.armor), '#ff7a7a')
}
function damage(z, n, crit = false, piercesArmor = false) {
  if (!z || z.hp <= 0) return
  if (z.plates && n > 0 && Number.isFinite(n) && !piercesArmor) {
    z.plates--
    z.flash = 0.09
    burst(z.x, z.y - 18, '#8beeff', 5, 42)
    if (!z.plates) circleFX(z.x, z.y - 11, z.r + 5, '#b5faff', 0.15)
    return
  }
  z.hp -= n
  z.flash = 0.085
  if (crit) textPop(z.x, z.y - 28, round(n) + '!', '#ffec5b')
  if (z.hp > 0) {
    burst(z.x, z.y - 10, '#ffe690', 2, 25)
    return
  }
  let { id, x, y } = z
  G.bits.push({ type: 'poof', x, y, id, dir: z.dir, s: z.scale, l: 0.19 })
  G.kills++
  if (z.boss) G.bossKills++
  award(z)
  G.done++
  let effect = G.hitEffect ?? p.effect ?? account().effect
  if (effect) G.bits.push({ type: 'finish', x, y: y - 10, i: effect, l: 0.49 })
  streakBurst(z)
  if (z.target) textPop(x, y - 36, 'ELITE!', '#ffed69')
  burst(x, y - 10, kinds[id][5], z.boss ? 49 : 13, z.boss ? 132 : 70)
  if (z.boss) {
    if (G.boss === z) G.boss = G.zs.find((b) => b.boss && b.hp > 0) || null
    shock(x, y, 91, '#ff9823')
    G.shake = 7
    circleFX(x, y, 80, sun, 0.68)
    fx('boom')
  }
  if (id === 4) for (let f of [-1, 1]) spawn(1, x + f * 8, y, false, true)
  if (rand() < 0.022 && p.hp < p.maxhp)
    G.orbs.push({ x: clamp(x, 23, W - 23), y: clamp(y, 69, H - 32), born: G.t, value: 1, med: true })
  for (let q of [G.host || p, ...G.friends])
    if (q.hp > 0) chargeSpecial(q, 1.55 * (1 + 0.05 * (q.skills || drills)[1]))
  if (G.total > hitNoise) {
    fx('pop')
    hitNoise = G.total + 0.09
  }
}
function explode(x, y, r, n, c) {
  circleFX(x, y, r, c)
  burst(x, y, c, 16, 85)
  for (let z of G.zs) if (z.hp > 0 && near(z, { x, y }, r + z.r)) damage(z, n)
}
/* SIM END */
function moveDir() {
  let x = 0,
    y = 0
  if (stick) {
    x = stick.dx
    y = stick.dy
  } else {
    x = +(keys.KeyD || keys.ArrowRight || 0) - (keys.KeyA || keys.ArrowLeft || 0)
    y = +(keys.KeyS || keys.ArrowDown || 0) - (keys.KeyW || keys.ArrowUp || 0)
  }
  let d = hypot(x, y) || 1
  return [x / d, y / d]
}
function dash() {
  if (G?.practice && G.practice.step !== 4) return
  if (scene !== 'play' || p.dashWait > 0 || p.hp <= 0) return
  if (party?.motion) party.motion.dash++
  if (isGuest()) {
    let [x, y] = moveDir()
    if (!x && !y) x = p.x < 55 ? 1 : p.x > W - 55 ? -1 : p.dir
    party.input.dash++
    party.dashedAt = performance.now()
    party.dashX = x
    party.dashY = y
    party.flush?.()
    party.localDash = 0.17
    party.correctX = undefined
    p.dashWait = party.duel ? 2.45 : 2.45 - 0.15 * drills[4]
    fx('dash')
    return
  }
  let [x, y] = moveDir()
  if (!x && !y) {
    x = p.dir
    if (p.x < 55 || p.x > W - 55) x = p.x < W / 2 ? 1 : -1
  }
  p.dx = x
  p.dy = y
  p.dash = 0.17
  p.inv = max(p.inv, 0.31)
  p.dashWait = 2.45 - 0.15 * drills[4]
  fx('dash')
  circleFX(p.x, p.y, 24, heroes[sel].color)
}
function power() {
  if (party?.duel) return
  if (G?.practice && G.practice.step !== 5) return
  if (scene !== 'play' || G.won || p.hp <= 0) return
  if (sel === 29) {
    if (isGuest()) party.flush?.()
    else channelGate(holdingGate())
    return
  }
  if (isGuest()) {
    party.input.cast++
    party.flush?.()
    return
  }
  castSpecial()
}
function updateHero(dt) {
  if (p.hp <= 0) {
    if (party && G.coop) {
      const [x, y] = moveDir()
      trackInput(dt, x * 115, y * 115, false)
      p.x = clamp(p.x + x * 115 * dt, 22, W - 22)
      p.y = clamp(p.y + y * 115 * dt, 68, H - 23)
      if (x) p.dir = x > 0 ? 1 : -1
    }
    stepFriends(dt)
    stepBuilds(dt)
    assistPets(dt)
    return
  }
  let [x, y] = moveDir(),
    s = p.speed * (G.quickUntil > G.total ? 1.42 : 1) * (sel === 3 && p.powerT > 0 ? 2 : 1)
  p.inv -= dt
  p.dashWait -= dt
  p.dash -= dt
  p.gun -= dt
  p.kick = max(0, p.kick - dt * 9)
  if (p.dash > 0) {
    x = p.dx
    y = p.dy
    s = 423
    G.bits.push({ type: 'ghost', x: p.x, y: p.y, l: 0.16, f: p.dir })
  }
  p.move = x !== 0 || y !== 0
  p.step += dt * (p.move ? 1.04 : 0.88)
  p.vx = x * s
  p.vy = y * s
  if (party) trackInput(dt, p.vx, p.vy, p.dash > 0)
  p.x = clamp(p.x + x * s * dt, 22, W - 22)
  p.y = clamp(p.y + y * s * dt, 68, H - 23)
  let aiming = trigger || aim || look || keys.KeyF
  if (aiming) faceDir(p, aimAngle())
  else if (G.night === 'blackout') aimLamp(p, x, y)
  else {
    if (x) p.dir = x < 0 ? -1 : 1
    p.face = 0.15
  }
  if (pending && (pending.life -= dt) < 0) pending = null
  if (!G.place && p.gun <= 0 && (trigger || keys.KeyF || pending)) {
    shoot(trigger || keys.KeyF ? aimAngle() : pending.a)
    pending = null
  }
  if (sel === 29) channelGate(holdingGate())
  pulseSpecial(dt)
  stepFriends(dt)
  stepBuilds(dt)
  assistPets(dt)
}
/* SIM START */
function hazard(x, y, r, wait, d, type = 'blast', extra = {}) {
  G.danger.push({ x, y, r, t: wait, life: wait, d, type, ...extra })
}
function bossMove(z) {
  let target = angle(z, p),
    id = z.id,
    t = z.attack++ % 3
  z.timer =
    max(1.18, 2.65 - (id - 6) * 0.3 - max(0, G.wave - 20) * 0.13) - (z.hp < z.maxhp * 0.45 ? 0.36 : 0)
  if (id === 7 && t === 0) {
    for (let k of [-1, 0, 1]) hazard(p.x, clamp(p.y + k * 85, 50, H - 20), 14, 1.45, z.d, 'rail')
  } else if (id === 8 && t === 0) {
    z.wind = 0.72
    z.tx = cos(target)
    z.ty = sin(target)
    hazard(z.x, z.y, z.r, 0.72, z.d, 'charge', { z, tx: z.tx, ty: z.ty })
  } else if (t === 0) {
    let n = id === 6 ? 3 : id === 7 ? 5 : 7
    for (let i = 0; i < n; i++) {
      let a = (TAU * i) / n
      hazard(
        clamp(p.x + (i ? cos(a) * 65 : 0), 16, W - 16),
        clamp(p.y + (i ? sin(a) * 61 : 0), 55, H - 20),
        id === 9 ? 37 : 29,
        1 + i * 0.074,
        z.d,
      )
    }
  } else if (t === 1) {
    z.wind = 0.87
    z.tx = cos(target)
    z.ty = sin(target)
    hazard(z.x, z.y, z.r, 0.86, z.d, 'charge', { z, tx: z.tx, ty: z.ty })
  } else {
    let n = 7 + (id - 6) * 3
    for (let i = 0; i < n; i++) spit(z, target + (TAU * i) / n, 89 + (id - 6) * 9)
    if (id >= 8) hazard(p.x, p.y, 41, 1.5, z.d)
  }
}
function spit(z, t, v = 97) {
  G.shots.push({
    x: z.x,
    y: z.y - 6,
    vx: cos(t) * v,
    vy: sin(t) * v,
    enemy: true,
    n: z.d,
    life: 5,
    c: z.boss ? '#ff426a' : '#bafa47',
  })
}
function preyFor(z) {
  let target = p
  for (let q of G.friends) if (q.hp > 0 && (target.hp <= 0 || near(q, z, dist(target, z)))) target = q
  return target
}
function stepFoes(dt) {
  for (let i = 0; i < G.zs.length; i++) {
    let z = G.zs[i]
    if (z.hp <= 0) continue
    z.bite -= dt
    z.flash -= dt
    z.slow -= dt
    z.freeze -= dt
    z.lunge -= dt
    if (z.freeze > 0) continue
    let prey = preyFor(z)
    if (!z.boss)
      for (let q of [p, ...G.friends])
        if (q.id === 12 && q.powerT > 0)
          for (let decoy of q.trail) if (dist(z, decoy) < dist(z, prey) + 115) prey = decoy
    let a = angle(z, prey),
      d = dist(prey, z),
      s = z.speed * (z.slow > 0 ? 0.44 : 1)
    z.dir = z.x < prey.x ? 1 : -1
    z.timer -= dt
    z.wind -= dt
    if (z.nest) {
      if (z.timer < 0) {
        z.timer = 3.7
        if (G.zs.length < 39) spawn(1, z.x + one([-12, 12]), z.y)
      }
      if (near(prey, z, 19)) hurt(10, prey)
      continue
    }
    if (z.boss && z.timer < 0) bossMove(z)
    if (z.boss && !z.enraged && z.hp < z.maxhp * 0.29) {
      z.enraged = true
      z.speed *= 1.35
      G.voices?.delete(z.uid)
      for (let i = 0; i < 13; i++) spit(z, a + (TAU * i) / 13, 115)
    }
    if (z.boss && z.hp < z.maxhp * 0.57 && !z.phase) {
      z.phase = 1
      let lines = [
        'King Rot called his guards!',
        'Warden locked onto you!',
        'Hellhound is charging!',
        'Nightfall split the sky!',
      ]
      notice(lines[z.id - 6])
      fx('boom')
      G.shake = 3
      if (G.wave > 20) {
        for (let k = 0; k < 5; k++) spawn(one([10, 11, 13, 14, 17]))
      }
      if (z.id === 6) {
        for (let i of [-1, 1]) spawn(3, clamp(z.x + 45 * i, 20, W - 20), z.y)
      }
      if (z.id === 7) {
        for (let i = 0; i < 3; i++)
          hazard(clamp(p.x + (i - 1) * 48, 20, W - 20), p.y, 35, 1 + i * 0.38, z.d)
      }
      if (z.id === 8) {
        z.timer = 0.2
        z.attack = 1
      }
      if (z.id === 9) {
        for (let i = 0; i < 18; i++) spit(z, (i * TAU) / 18, 105)
        spawn(4)
        spawn(4)
      }
    }
    if (z.id === 2 && d < 155) {
      s = d < 72 ? -s * 0.54 : 0
      if (z.timer <= 0) {
        spit(z, a)
        z.timer = rand(2.05, 3.2)
        z.lunge = 0.23
      }
    }
    if (z.id === 5 && d < 51 && !z.fuse) {
      z.fuse = 1
      hazard(z.x, z.y, 44, 0.94, z.d, 'blast', { fuse: z })
    }
    if (z.id === 1 && d < 116 && z.timer < 0) {
      z.timer = 2.3
      z.lunge = 0.37
    }
    if (z.lunge > 0 && z.id === 1) s *= 1.58
    if (z.id > 9) [a, s] = specialMove(z, a, d, s, dt)
    if (z.wind > 0 || z.fuse) s = 0
    let vx = cos(a) * s,
      vy = sin(a) * s
    if (z.dash > 0) {
      z.dash -= dt
      vx = z.tx * 307
      vy = z.ty * 307
      z.dir = z.tx > 0 ? 1 : -1
    }
    for (let j = 0; j < i; j++) {
      let o = G.zs[j],
        q = (o.r + z.r) * 0.83
      if (near(z, o, q)) {
        let v = dist(z, o) || 0.01,
          f = ((q - v) * 0.38) / v,
          xx = (z.x - o.x) * f,
          yy = (z.y - o.y) * f
        if (!z.boss && !z.fuse) {
          z.x += xx
          z.y += yy
        }
        if (!o.boss && !o.fuse && !o.nest) {
          o.x -= xx
          o.y -= yy
        }
      }
    }
    z.walk += dt * max(2, abs(s) * 0.28)
    z.x = clamp(z.x + vx * dt, -16, W + 16)
    z.y = clamp(z.y + vy * dt, 18, H + 20)
    if ((z.id === 2 || z.id === 15) && s <= 0) {
      z.x = clamp(z.x, 13, W - 13)
      z.y = clamp(z.y, 54, H - 18)
    }
    if (z.boss) {
      z.x = clamp(z.x, 25, W - 25)
      z.y = clamp(z.y, 66, H - 23)
    }
    if (blockZombie(z)) continue
    if (near(prey, z, 8 + z.r) && prey.inv <= 0) {
      z.lunge = 0.18
      hurt(z.d, prey)
    }
  }
  for (let h of G.danger) {
    if (h.fuse && h.fuse.hp <= 0) {
      h.t = 0
      continue
    }
    if (h.z && h.z.freeze > 0) continue
    h.t -= dt
    if (h.t > 0) continue
    if (h.type === 'charge') {
      h.z.dash = 0.59
      fx('dash')
      continue
    }
    if (h.type === 'rail') {
      for (let b of G.builds) if (abs(b.y - h.y) < h.r + b.h) hitBuild(b, h.d)
      for (let q of [p, ...G.friends]) if (abs(q.y - h.y) < h.r) hurt(h.d, q)
      G.bits.push({ type: 'train', x: W, y: h.y, l: 0.45 })
    } else {
      for (let b of G.builds) if (near(h, b, h.r + b.w)) hitBuild(b, h.d)
      for (let q of [p, ...G.friends]) if (near(h, q, h.r)) hurt(h.d, q)
      burst(h.x, h.y, '#ff652b', 20, 106)
      circleFX(h.x, h.y, h.r, '#ffdd66')
      fx('boom')
      if (h.fuse) damage(h.fuse, Infinity)
    }
  }
  G.danger = G.danger.filter((h) => h.t > 0)
}
function stepItems(dt) {
  stepFields(dt)
  for (let s of G.shots) {
    if (s.tier === -3) weave(s, dt)
    if (s.returnAt > 0 && (s.returnAt -= dt) <= 0) {
      s.vx *= -1
      s.vy *= -1
      s.hit = []
      s.pierce = 5
      circleFX(s.x, s.y, 24, s.c)
    }
    if (s.seek) {
      const z = closest(s, s.hit, 156)
      if (z) {
        const a = angle(s, z),
          mix = 1 - Math.exp(-dt * 9)
        s.vx += (cos(a) * 428 - s.vx) * mix
        s.vy += (sin(a) * 428 - s.vy) * mix
      }
    }
    if (s.life <= 0) continue
    s.life -= dt
    s.x += s.vx * dt
    s.y += s.vy * dt
    if (s.bounces > 0 && (s.x < 0 || s.x > W || s.y < 30 || s.y > H)) {
      if (s.x < 0 || s.x > W) s.vx *= -1
      if (s.y < 30 || s.y > H) s.vy *= -1
      s.x = clamp(s.x, 0, W)
      s.y = clamp(s.y, 30, H)
      s.bounces--
      s.hit = []
      circleFX(s.x, s.y, 15, s.c)
    }
    if (s.enemy && !s.vx && !s.vy) continue
    if (s.enemy) {
      let hit = G.builds.find((b) => b.hp > 0 && inside(b, s, 3))
      if (hit) {
        hitBuild(hit, s.n)
        s.life = 0
      } else if (near(s, preyFor(s), 12)) {
        hurt(s.n, preyFor(s))
        s.life = 0
      }
    } else
      for (let z of G.zs)
        if (z.hp > 0 && near(z, s, z.r + (s.tier === -8 ? 20 : 4)) && !s.hit.includes(z)) {
          G.hitEffect = s.effect
          impact(z, s)
          s.hit.push(z)
          G.hitEffect = undefined

          if (--s.pierce < 0) {
            s.life = 0
            break
          }
        }
  }
  G.shots = G.shots.filter((s) => s.life > 0 && s.x > -10 && s.x < W + 10 && s.y > -10 && s.y < H + 15)
  for (let o of G.orbs) {
    let target = preyFor(o)
    if (near(o, target, p.radius) || o.drag || G.won) {
      o.drag = true
      let a = angle(o, target)
      o.x += cos(a) * dt * 252
      o.y += sin(a) * dt * 252
      if (near(o, target, 13)) {
        o.taken = true
        pickup(o, target)
        fx('gem')
        if (!o.med) textPop(p.x + 12, p.y - 22, '+5', '#80faff')
      }
    }
  }
  G.orbs = G.orbs.filter((o) => !o.taken).slice(-160)
}
function pickup(o, q = p) {
  if (o.med) heal(14, q)
  else {
    G.coins = cashAdd(G.coins, 5)
    G.earned += 5
    G.collected++
    gainScore(5)
  }
}
function animateParticles(dt) {
  tickDrops(dt)
  let remaining = 0
  for (let a of G.bits) {
    a.l -= dt
    if (a.l <= 0) continue
    if (a.dx) a.x += a.dx * dt
    if (a.dy) a.y += a.dy * dt
    if (a.type === 'spark') a.dy += 140 * dt
    G.bits[remaining++] = a
  }
  G.bits.length = remaining
}
function update(dt) {
  G.total += dt
  G.chainTime -= dt
  G.t += dt
  G.intro -= dt
  G.toastT -= dt
  G.shake = max(0, G.shake - dt * 16)
  G.red = max(0, G.red - dt)
  animateParticles(dt)
  if (G.practice) return practiceTick(dt)
  if (G.won) {
    G.won -= dt
    stepItems(dt)
    if (G.won <= 0) endWave()
    return
  }
  if (marathon()) survivalClock()
  if ((G.spawnT -= dt) <= 0) {
    spawnGroup()
    if (G.inferno && G.spawned < G.need) G.spawnT = min(G.spawnT, 0.18)
  }
  updateHero(dt)
  stepFoes(dt)
  stepItems(dt)
  waveEvents(dt)
  runMission(dt)
  if (!G.mission) giftEvent(dt)
  bankTrophies()
  G.zs = G.zs.filter((z) => z.hp > 0)
  updateHUD()
  if (p.hp <= 0 && !G.friends.some((q) => q.hp > 0)) {
    finish(false)
    return
  }
  if (!marathon() && G.done === G.need && G.spawned === G.need && !G.zs.length) {
    G.place = 0
    G.gift = G.mission = null
    resetInput(true)
    G.won = 0.79
    G.fields = []
    G.danger = []
    G.shots = []
    for (let z of G.zs) burst(z.x, z.y - 10, kinds[z.id][5], 6)
    G.zs = []
    circleFX(p.x, p.y, 120, '#fffad2', 0.75)
    fx('goal')
  }
}
/* SIM END */
