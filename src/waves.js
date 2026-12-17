// All enemy sources share one wave budget, including splitters and reinforcements.
/* SIM START */
function prepareWave() {
  const w = ++G.wave
  for (const q of [p, ...G.friends]) q.ghost = !!q.observer
  G.night = nightWave(G, w)
  if (!G.mutationBag.length) G.mutationBag = shuffled(mutations)
  G.mutation = G.mutationBag.pop()
  if (!G.patterns?.length) {
    G.patterns = shuffled(rushPlans.map((_, i) => i))
    if (G.patterns.at(-1) === G.lastPattern) G.patterns.unshift(G.patterns.pop())
  }
  const pattern = G.patterns.pop(),
    boss = w % 5 === 0
  G.lastPattern = pattern
  let surge = !G.night && !boss && (w === 3 || w % 4 === 3 || (w > 4 && Math.random() < 0.22))
  const size = round(
    (32 + 6 * w + max(0, w - 4) * 3 + (surge ? 54 + 3 * w : 0)) *
      (1 + 0.23 * G.friends.filter((q) => !q.observer).length) *
      difficulty().count,
  )
  G.mission = null
  G.missionDone = false
  G.gift = null
  G.giftTaken = false
  G.giftAt = rand(0.23, 0.54)
  G.drops = []
  G.doubleUntil = 0
  G.quickUntil = 0
  G.place = 0
  G.startScore = G.score
  G.waveStart = G.earned
  G.chainTime = 0
  G.streak = 0
  G.lastMessage = ''
  G.rot = false
  G.cursor = null
  G.left = 0
  G.mapChanged = false

  Object.assign(G, {
    m: 'clear',
    need: size,
    done: 0,
    t: 0,
    intro: 2,
    spawnT: 0.3,
    spawned: 0,
    boss: null,
    eventT: rand(6, 9),
    zs: [],
    danger: [],
    fields: [],
    shots: [],
    orbs: [],
    nodes: [],
    bits: [],
    toastT: 0,
    shake: 0,
    red: 0,
    won: false,
    pattern,
    batch: 0,
    surge,
    rushAlert: 0,
  })
  p.inv = 1.35
  p.dashWait = 0
  p.gun = 0
  p.dash = 0
  p.x = W / 2
  p.y = H / 2 + 8
  if (G.friends.length) {
    const gap = min(W * 0.21, 76)
    if (G.friends.some((q) => !q.observer)) p.y = H / 2 - 14
    for (let q of G.friends) {
      q.x = q.observer ? p.x + 32 : p.x + (q.slot - 2) * gap
      q.y = p.y + 61
      q.gun = 0
      q.dash = 0
      q.inv = 1
      q.rx = {}
    }
  }
  if (boss) {
    G.boss = spawn(6 + ((w / 5 - 1) % 4), W > 0.98 * H ? W * 0.78 : W * 0.5, W > 0.98 * H ? H * 0.53 : 133)
    G.boss.timer = 1.5
  }
  G.inferno = false
  for (const q of [p, ...G.friends])
    if (q.sovereign && !q.observer) {
      q.energy = 100
      if (q.id === 29 && q.gateUntil >= w && !marathon()) openGate(q)
    }
  if (surge) for (let q of [p, ...G.friends]) chargeSpecial(q, 100)
  G.title = boss
    ? kinds[G.boss.id][0]
    : surge
      ? 'HORDE • ' + rushPlans[pattern][0]
      : w > 9
        ? G.mutation[0]
        : 'Wave ' + w
  G.hint = surge
    ? rushPlans[pattern][1]
    : 'Defeat all ' + size + ' zombies' + (boss ? ', including the boss.' : '.')
  if (G.night) {
    G.title = G.night === 'blackout' ? 'Blackout' : 'Bloodmoon'
    G.hint =
      G.night === 'blackout'
        ? 'Look for zombies in the flashlight beams.'
        : 'Zombies have more health, speed and damage.'
    G.intro = 2.8
  }
  if (w === 1)
    G.hint = touch ? 'Drag left to move. Drag FIRE to shoot.' : 'Move with WASD. Hold left click to fire.'
  if (marathon()) {
    G.title = 'Endless'
    G.hint = 'Survive • Bigger rewards every 10 seconds'
    G.need = 1000000
    G.spawnT = 0.08
  }
  if (!isGuest()) {
    if (w === 20) G.hint = 'Hard mode unlocked!'
    if (w === 50) G.hint = 'Impossible mode unlocked!'
    recordWave(w)
    save()
    publishTotals()
  }
  G.hudTime = -1
  fx('start')
  updateHUD(true)
}
function spawnGroup() {
  let { wave: w, spawned, need, surge } = G
  const endless = marathon()
  if (endless) {
    w = threat()
    // Keep a rolling reserve for splitters and summoned enemies.
    G.need = need = spawned + 1000000
  }
  if (spawned >= need) {
    G.spawnT = Infinity
    return
  }
  const crowd = endless || surge || (w > 3 && G.batch % 5 === 3)
  const cap = endless
    ? min(132, 100 + floor(G.t / 2) + G.friends.length * 6)
    : crowd
      ? 145
      : min(112, 43 + 4 * w)
  let count = min(
    need - spawned,
    cap - G.zs.length,
    endless
      ? G.batch === 0
        ? 40
        : min(37, 16 + w + G.friends.length * 2 + (G.batch % 5 === 0 ? 11 : 0))
      : crowd
        ? min(51, 22 + 2 * w)
        : G.batch === 0
          ? 9
          : 3 + floor(rand(1, 3 + min(11, w * 0.45))),
  )
  if (count <= 0) {
    G.spawnT = 0.25
    return
  }
  let j = G.batch++,
    pattern = crowd ? G.pattern : floor(rand(w < 3 ? 4 : rushPlans.length))
  if (count > 16 && (!endless || j % 6 === 0)) {
    G.rushAlert = 1
  }
  let ids = w <= groups.length ? groups[w - 1] : G.mutation[1]
  for (let k = 0; k < count; k++) {
    let x,
      y,
      f = (k + rand(0.15, 0.85)) / count,
      a = f * TAU + j
    if (!j && !surge) {
      x = W / 2 + cos(a) * min(W * 0.39, 214)
      y = H / 2 + 10 + sin(a) * min(H * 0.32, 197)
    } else if (pattern === 0) {
      x = k % 2 ? W + 10 : -10
      y = 54 + (H - 65) * f
    } else if (pattern === 1) {
      x = W / 2 + cos(a) * W * 0.53
      y = H / 2 + 14 + sin(a) * H * 0.51
    } else if (pattern === 2) {
      x = 17 + f * (W - 34)
      y = j % 2 ? H + 10 : 19
    } else if (pattern === 4) {
      const corner = (k + j) % 4
      x = corner % 2 ? W + 7 : -7
      y = corner < 2 ? 48 + f * H * 0.24 : H - 9 - f * H * 0.24
    } else if (pattern === 5) {
      const side = j % 4
      x = side === 1 ? W + 8 : side === 3 ? -8 : f * W
      y = side === 0 ? 18 : side === 2 ? H + 8 : 48 + f * (H - 56)
    } else if (pattern === 6) {
      const lane = k % 2 ? 1 : -1
      y = lane > 0 ? H + 8 : 22
      x = W * (0.5 + 0.29 * lane * cos(j * 1.6) + 0.21 * (f - 0.5))
    } else {
      x = j % 2 ? (k % 2 ? W + 6 : -6) : f * W
      y = j % 2 ? 45 + f * (H - 58) : k % 2 ? H + 9 : 20
    }
    let swarm = crowd && rand() < (endless ? max(0.16, 0.45 - 0.025 * w) : max(0.45, 0.85 - 0.019 * w))
    let id = swarm
      ? one([0, 0, 0, 1, 10])
      : w > 9 && rand() < 0.24
        ? one([0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 14, 15, 16, 17])
        : one(ids)
    if (w === 1) id = (k + j) % 5 === 3 ? 1 : 0
    // Start introducing mixed packs early, even when the current
    // pattern would otherwise send one type of zombie down a single lane.
    if (endless && !swarm && k % 5 === 0)
      id = one(w < 4 ? [1, 3, 10] : w < 7 ? [1, 3, 5, 11, 13] : [2, 5, 10, 11, 13, 14, 17])
    spawn(
      id,
      clamp(x, -14, W + 14),
      clamp(y, 17, H + 19),
      !swarm && (endless ? rand() < min(0.43, 0.058 + 0.019 * w) : w >= 4 && rand() < min(0.17, w * 0.009)),
      swarm,
      swarm,
    )
  }
  G.spawnT = endless
    ? max(0.29, 0.57 - w * 0.025)
    : crowd
      ? rand(1.45, 2.15)
      : rand(0.95, 1.5) / min(1.6, 1 + w * 0.026)
}
function waveEvents(dt) {
  if (G.bits.length > 720) G.bits = G.bits.slice(-570)
  G.rushAlert -= dt
  if (G.wave < 3 || (G.eventT -= dt) > 0) return
  G.eventT = rand(7, 11) / min(1.7, 1 + G.wave * 0.029)
  if (stage === 4) {
    for (let j = 0; j < 6; j++)
      hazard(
        clamp(p.x + 83 * cos((j * TAU) / 6), 12, W - 12),
        clamp(p.y + 83 * sin((j * TAU) / 6), 53, H - 10),
        25,
        1.05 + 0.06 * j,
        15,
      )
  }
  if (stage === 2) hazard(W / 2, p.y, 19, 1.45, 15, 'rail')
  if (stage === 1) for (let j = -1; j < 2; j++) hazard(clamp(p.x + j * 59, 10, W - 10), p.y, 30, 1.3, 14)
  if (stage === 3) for (let j = 0; j < 4; j++) hazard(rand(30, W - 32), rand(62, H - 20), 36, 1.52, 16)
  if (stage === 5)
    for (let j = -1; j < 2; j++) hazard(p.x, clamp(p.y + 67 * j, 55, H - 20), 22, 1.35 + 0.17 * j, 16)
}
/* SIM END */
