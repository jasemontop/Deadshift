// One optional goal at a time. It never changes the wave quota or gates progress.
/* SIM START */
const jobs = [
  ['Touch 3 stars', '#ffe269', 'Star run'],
  ['Stand in the ring for 2s', '#7fffea', 'Power station'],
  ['Reach the stranded medic', '#ff9eae', 'Rescue'],
  ['Dash through the gate', '#a5c5ff', 'Warp gate'],
  ['Lead 4 zombies into the circle', '#ffb95e', 'Bait zone'],
  ['Defeat the marked zombie', '#eda7ff', 'Bounty'],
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
      G.jobBag = shuffled([0, 1, 2, 3, 4, 5])
      if (G.jobBag.at(-1) === G.lastJob) G.jobBag.unshift(G.jobBag.pop())
    }
    let kind = (G.lastJob = G.jobBag.pop())
    const m = (G.mission = { kind, step: 0, angle: rand(TAU), hold: 0, timer: 17 })
    nextJobPoint(m)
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
  if (!good && m.timer > 0) return
  G.mission = null
  G.missionDone = true
  if (!good) return
  const amount = 30 + G.wave * 6
  G.coins += amount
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
  const boost = [
    coolSeconds() ? 'Still cooling down' : 'Special ready',
    'Frost pulse',
    'Medic shield',
    'Speed boost',
    'Crowd blast',
    'Double coins',
  ][n]
  notice(boost + '!  +' + amount + ' run coins')
  fx('level')
  burst(m.x, m.y - 10, c, 26, 142)
  circleFX(m.x, m.y, 97, c, 0.53)
}
function jobText(m) {
  const progress = m.kind === 0 ? ' ' + m.step + '/3' : m.kind === 4 ? ' ' + m.step + '/4' : ''
  return jobs[m.kind][0] + progress + ' • ' + ceil(m.timer) + 's'
}
/* SIM END */
function drawJob(m) {
  const { kind: n, x, y } = m,
    c = jobs[n][1],
    bob = 2 * sin(time * 5)
  const r = [19, 44, 22, 36, 67, 21][n]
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
