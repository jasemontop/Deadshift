// One optional goal at a time. It never changes the wave quota or gates progress.
/* SIM START */
const jobs = [
  ['Touch 3 stars', '#ffe269', 'Star run'],
  ['Stand in the ring for 2s', '#7fffea', 'Power station'],
  ['Reach the stranded medic', '#ff9eae', 'Rescue'],
  ['Dash through the gate', '#a5c5ff', 'Warp gate'],
  ['Lead 4 zombies into the circle', '#ffb95e', 'Bait zone'],
  ['Defeat the marked zombie', '#eda7ff', 'Bounty'],
  ['Follow the drone for 3s', '#78dfff', 'Escort'],
  ['Get 3 kills from inside the ring', '#ffb768', 'Hold the line'],
  ['Touch a pad • Heal or freeze', '#fff6ae', 'Split signal'],
  ['Keep zombies out of the ring for 3s', '#adf58c', 'Signal tower'],
]
function nextJobPoint(m) {
  const a = m.angle + m.step * 2.3
  m.x = round(clamp(W / 2 + cos(a) * W * 0.315, 37, W - 37))
  m.y = round(clamp(H / 2 + 19 + sin(a) * H * 0.282, 95, H - 48))
}
function runMission(dt) {
  if (G.night || G.wave < 2 || G.wave % 5 === 0 || G.missionDone || G.done >= G.need) return
  if (!G.mission) {
    if (G.t < 3.1 || !G.zs.length) return
    if (!G.jobBag?.length) {
      G.jobBag = shuffled(jobs.map((_, i) => i))
      if (G.jobBag.at(-1) === G.lastJob) G.jobBag.unshift(G.jobBag.pop())
    }
    let kind = (G.lastJob = G.jobBag.pop())
    const m = (G.mission = { kind, step: 0, angle: rand(TAU), hold: 0, timer: 17 })
    nextJobPoint(m)
    if (kind === 8) {
      m.x = W * 0.29
      m.y = H * 0.53
    }
    if (kind === 7) {
      m.done = G.done
      m.need = min(3, G.need - G.done)
    }
    if (kind === 5) {
      const target = G.zs.reduce((a, b) => (b.hp > a.hp ? b : a))
      m.uid = target.uid
      target.hp = target.maxhp = ceil(target.maxhp * 1.6)
      target.target = true
    }
    circleFX(m.x, m.y, 46, jobs[kind][1])
  }
  const m = G.mission,
    group = [p, ...G.friends].filter((q) => q.hp > 0),
    n = m.kind,
    c = jobs[n][1]
  m.timer -= dt
  let good = false
  if (n === 0 && group.some((q) => near(q, m, 24))) {
    m.step++
    circleFX(m.x, m.y, 40, c)
    burst(m.x, m.y, c, 15)
    fx('gem')
    if (m.step === 3) good = true
    else nextJobPoint(m)
  }
  if (n === 1) {
    if (group.some((q) => near(q, m, 44))) m.hold += dt
    good = m.hold >= 2
  }
  if (n === 2) good = group.some((q) => near(q, m, 30))
  if (n === 3) good = group.some((q) => q.dash > 0 && near(q, m, 36))
  if (n === 4) {
    m.step = G.zs.filter((z) => z.hp > 0 && near(z, m, 67)).length
    good = m.step >= 4
  }
  if (n === 5) {
    const z = G.zs.find((z) => z.uid === m.uid)
    if (z) {
      m.x = z.x
      m.y = z.y
    }
    good = !z || z.hp <= 0
  }
  if (n === 6) {
    const theta = m.angle + (17 - m.timer) * 0.34
    m.x = W / 2 + cos(theta) * min(156, W * 0.29)
    m.y = H / 2 + 14 + sin(theta) * min(94, H * 0.25)
    if (group.some((q) => near(q, m, 48))) m.hold += dt
    good = m.hold >= 3
  }
  if (n === 7) {
    if (group.some((q) => near(q, m, 61))) m.step += max(0, G.done - m.done)
    m.done = G.done
    good = m.step >= m.need
  }
  if (n === 8) {
    const right = { x: W - m.x, y: m.y }
    for (const q of group) {
      if (near(q, m, 33)) {
        good = true
        break
      }
      if (near(q, right, 33)) {
        m.step = 1
        good = true
        m.x = right.x
        break
      }
    }
  }
  if (n === 9) {
    m.hold = G.zs.some((z) => z.hp > 0 && near(z, m, 60)) ? 0 : m.hold + dt
    good = m.hold >= 3
  }
  if (!good && m.timer > 0) return
  G.mission = null
  G.missionDone = true
  if (!good) return
  const amount = 30 + G.wave * 6
  G.coins = cashAdd(G.coins, amount)
  G.earned += amount
  gainScore(amount * 3)
  for (let q of group) {
    if (n === 0) chargeSpecial(q, 100)
    if (n === 2) q.inv = max(q.inv, 3)
    if (n === 3) q.dashWait = 0
  }
  if (n === 1) {
    for (let z of G.zs) {
      z.freeze = 2
      damage(z, 26 + 3 * G.wave)
    }
  }
  if (n === 2) for (let q of group) heal(45, q)
  if (n === 3) G.quickUntil = G.total + 8
  if (n === 4) {
    explode(m.x, m.y, 123, 150 + 12 * G.wave, c)
    shock(m.x, m.y, 118, c)
  }
  if (n === 5) G.doubleUntil = G.total + 7
  if (n === 6) for (const q of group) q.inv = max(q.inv, 3)
  if (n === 7) G.doubleUntil = G.total + 10
  if (n === 8) {
    if (m.step) {
      for (const z of G.zs) z.freeze = max(z.freeze || 0, z.boss ? 0.5 : 3)
    } else for (const q of group) heal(35, q)
  }
  if (n === 9) for (const b of G.builds) if (b.hp > 0) b.hp = b.maxhp
  const boost = [
    coolSeconds() ? 'Still cooling down' : 'Special ready',
    'Frost pulse',
    'Medic shield',
    'Speed boost',
    'Crowd blast',
    'Double coins',
    'Team shield',
    'Double coins',
    m.step ? 'Frozen horde' : 'Team heal',
    G.builds.length ? 'Defenses repaired' : 'Signal restored',
  ][n]
  notice(boost + '!  +' + amount + ' run coins')
  fx('level')
  burst(m.x, m.y - 10, c, 26, 142)
  circleFX(m.x, m.y, 97, c, 0.53)
}
function jobText(m) {
  const progress = m.kind === 0 ? ' ' + m.step + '/3' : m.kind === 4 ? ' ' + m.step + '/4' : ''
  if (m.kind === 7) return 'Ring kills • ' + m.step + '/' + m.need + ' • ' + ceil(m.timer) + 's'
  return jobs[m.kind][0] + progress + ' • ' + ceil(m.timer) + 's'
}
/* SIM END */
function drawJob(m) {
  const { kind: n, x, y } = m,
    c = jobs[n][1],
    bob = 2 * sin(time * 5)
  const r = [19, 44, 22, 36, 67, 21, 48, 61, 33, 60][n]
  if (n === 8) {
    for (let i = 0; i < 2; i++) {
      const cx = i ? W - x : x,
        col = i ? '#83eaff' : '#81ffac'
      oval(cx, y, r, r, col + '38')
      ring(cx, y, r, col, 1, 2)
      if (i) {
        for (let j = 0; j < 3; j++) {
          const a = (j * Math.PI) / 3
          line(cx - 10 * cos(a), y - 10 * sin(a), cx + 10 * cos(a), y + 10 * sin(a), col, 2)
        }
      } else {
        box(cx - 3, y - 10, 6, 21, col)
        box(cx - 10, y - 3, 21, 6, col)
      }
      label(i ? 'FREEZE' : 'HEAL', cx, y - 38, 14, col)
    }
    return
  }
  if (n === 6 || n === 9) {
    const up = n === 6 ? bob - 7 : 0
    if (n === 6) {
      for (let d of [-1, 1]) {
        box(x + 13 * d - 7, y + up - 9, 14, 3, c)
        box(x + 13 * d - 2, y + up - 8, 4, 9, ink)
      }
      box(x - 12, y + up - 4, 24, 12, ink)
      box(x - 9, y + up - 2, 18, 7, c)
      box(x - 3, y + up - 1, 7, 5, ink)
    } else {
      line(x, y - 13, x, y + 6, c, 3)
      ring(x, y - 15, 6, c)
      star(x, y - 15, 2, white)
    }
    box(x - 20, y + 11, 40, 6, ink)
    box(x - 19, y + 12, (38 * m.hold) / 3, 4, c)
    label(n === 6 ? 'FOLLOW' : 'KEEP CLEAR', x, y - r - 4, 13, c)
  }
  if (n === 7) label('KILLS ' + m.step + '/' + m.need, x, y + 4, 14, c)
  oval(x, y, r, r, c + '26')
  ring(x, y, r, c, 1, 2)
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8 + time
    star(x + r * cos(a), y + r * sin(a), 2, white)
  }
  if (n === 0) {
    star(x, y - 5 + bob, 10, sun)
    star(x, y - 5 + bob, 5, white)
    label(m.step + 1 + '/3', x, y - 25, 13, c)
  }
  if (n === 1) {
    box(x - 22, y - 23, 44, 7, ink)
    box(x - 21, y - 22, 42 * clamp(m.hold / 2, 0, 1), 5, c)
    label('STAND HERE', x, y + 6, 12, c)
  }
  if (n === 2) {
    stamp(person(0, 2, false, false), x, y, 0.88, -1)
    blit(hearts, x - 5, y - 49 + bob)
    label('HELP', x, y + 13, 12, c)
  }
  if (n === 3) {
    for (let k = 0; k < 3; k++) {
      let u = x - 16 + 12 * k
      line(u, y - 9, u + 8, y, c, 3)
      line(u + 8, y, u, y + 9, c, 3)
    }
    label('DASH', x, y - 17, 13, c)
  }
  if (n === 4) label(m.step + ' / 4', x, y + 5, 17, c)
  if (n === 5) {
    poly(c, x - 9, y - 55 + bob, x + 9, y - 55 + bob, x, y - 45 + bob)
    label('BOUNTY', clamp(x, 28, W - 28), max(48, y - 60 + bob), 13, c)
  }
}
