// A permanent sequence alongside the existing daily and weekly goals.
// All counters come from the current run. Only increments after the previous
// contract count and lobby, training, spectating and duels never award progress.
const contracts = [
  ['First watch', 'kills', 25, (n) => 'Defeat ' + n + ' zombies.'],
  ['On patrol', 'waves', 2, (n) => 'Clear ' + n + ' waves.'],
  ['Salvage', 'income', 650, (n) => 'Earn ' + n + ' match coins by playing.'],
  ['Fortify', 'build', 4, (n) => 'Place ' + n + ' defenses. Any kind counts.'],
  [
    'Head hunter',
    'boss',
    1,
    (n) => 'Clear ' + n + ' boss wave' + (n === 1 ? '' : 's') + '. Bosses arrive every 5 waves.',
  ],
  ['Overdrive', 'cast', 4, (n) => 'Use your special ' + n + ' times.'],
  ['Supply run', 'upgrades', 6, (n) => 'Buy ' + n + ' gun upgrades.'],
  ['Hold steady', 'healthy', 5, (n) => 'Finish ' + n + ' waves with at least half your health.'],
  ['Top scorer', 'score', 27500, (n) => 'Earn ' + n + ' trophies from survival matches.'],
  ['Field medic', 'perks', 12, (n) => 'Buy ' + n + ' health, speed or armor perks.'],
  ['High ground', 'late', 4, (n) => 'Clear ' + n + ' waves at wave 10 or higher.'],
  ['Endurance', 'elite', 5, (n) => 'Clear ' + n + ' waves at wave 15 or higher, or on Hard or Impossible.'],
]
function questPlan(done = 0) {
  const cycle = floor(done / contracts.length)
  // Each chapter has every objective exactly once in a different order.
  const index = ((done % contracts.length) * (cycle % 2 ? 5 : 1) + cycle * 3) % contracts.length
  const [name, key, base, describe] = contracts[index]
  const count = max(1, ceil(base * (1 + cycle * 1.4 + cycle * cycle * 0.47)))
  const n = done + 1
  const health = min(95, 50 + cycle * 5),
    late = min(50, 10 + 3 * cycle),
    elite = min(60, 15 + cycle * 4)
  // After the first chapter, some objectives need real progress in
  // a match. Purchase objectives stay available at the start of a run.
  const gate =
    cycle && ['waves', 'boss', 'healthy', 'kills', 'score', 'income', 'cast'].includes(key)
      ? min(35, 2 + cycle * 2)
      : 1
  const clearTask = ['waves', 'boss', 'healthy'].includes(key)
  const condition =
    gate > 1
      ? ' From wave ' +
        gate +
        '+' +
        (clearTask ? '.' : ' or ' + survivalTime((gate - 1) * 15) + ' in Endless.')
      : ''
  const detail =
    describe(exactCash(count))
      .replace('half your health', health + '% health')
      .replace('wave 10 or', 'wave ' + late + ' or')
      .replace('wave 15 or', 'wave ' + elite + ' or') + condition
  return {
    name,
    key,
    count,
    gate,
    health,
    late,
    elite,
    detail,
    stars: 3 + n + floor((n * n) / 9),
    pay: 500 + 500 * n + 225 * n * n,
  }
}
function questProgress() {
  return (saved.trail ??= { done: 0, value: 0 })
}
let rewardTimer = 0
function alertCard(title, detail, id = 'questPop') {
  const box = $(id)
  box.firstElementChild.textContent = title
  box.lastElementChild.textContent = detail
  box.hidden = false
  clearTimeout(box.timer)
  box.timer = setTimeout(() => (box.hidden = true), 6200)
}
function trackQuest(clear = false) {
  if (
    !G ||
    G.practice ||
    party?.duel ||
    party?.visitor ||
    p?.observer ||
    !G.wave ||
    !G.buys ||
    scene === 'home'
  )
    return
  earnXP(clear)
  const progress = questProgress()
  const rec = (G.questState ??= {
    kills: 0,
    income: 0,
    build: 0,
    cast: 0,
    upgrades: 0,
    perks: 0,
    score: 0,
    lastWave: 0,
  })
  if (rec.index !== progress.done) {
    rec.index = progress.done
    rec.plan = questPlan(progress.done)
  }
  const spec = rec.plan
  let plus = 0
  function diff(key, v) {
    if (!Number.isSafeInteger(v) || v <= rec[key]) return
    if (spec.key === key) plus += v - rec[key]
    rec[key] = v
  }
  diff('kills', G.kills)
  diff('income', G.earned)
  diff('score', G.score)
  if (!party?.orders?.length) {
    diff('build', G.buys[1] + G.buys[2] + G.buys[3] + G.buys[4])
    diff('upgrades', G.buys[0])
    diff('perks', G.buys[5] + G.buys[6] + G.buys[7])
  }
  if (p.nextPower > rec.cast && p.powerT > 0) {
    if (spec.key === 'cast') plus++
    rec.cast = p.nextPower
  }
  if (clear) {
    const w = isGuest() ? G.cleared : G.wave
    if (w > rec.lastWave) {
      rec.lastWave = w
      if (
        spec.key === 'waves' ||
        (spec.key === 'boss' && w % 5 === 0) ||
        (spec.key === 'healthy' && p.hp >= (p.maxhp * spec.health) / 100 && !p.ghost) ||
        (spec.key === 'late' && w >= spec.late) ||
        (spec.key === 'elite' && (w >= spec.elite || hard === 1 || hard === 2))
      )
        plus++
    }
  }
  if (!plus || (marathon() ? 1 + floor(G.t / 15) : G.wave) < spec.gate) return
  progress.value += plus
  if (progress.value < spec.count) return
  progress.done++
  progress.value = 0
  const c = account()
  c.earned = cashAdd(c.earned, spec.pay)
  c.balance = cashAdd(c.balance, spec.pay)
  saved.stars = (saved.stars || 0) + spec.stars
  G.stars = (G.stars || 0) + spec.stars
  refreshStars()
  const title = 'QUEST ' + progress.done + ' COMPLETE'
  const prize = '+' + fmt(spec.pay) + ' 🏆   +' + spec.stars + ' ★'
  const next = questPlan(progress.done)
  addAlert(title, prize + ' • Next quest • ' + next.detail)
  alertCard(title + '   ' + prize, 'Next • ' + next.detail)
  save()
  fx('goal')
  // Save on the existing sync path. Do not interrupt a frame with a network request.
  clearTimeout(rewardTimer)
  rewardTimer = setTimeout(publishTotals, 380)
}
function questDesk(back = closeModal) {
  const q = questProgress(),
    item = questPlan(q.done),
    next = questPlan(q.done + 1)
  modal(
    '<h1>QUESTS</h1><div id="questDesk"><div class="questHeader"><div id="keeperArt"></div><div><em>Rook • Quest keeper</em><small>Quests start automatically. Keep your progress between runs.</small></div></div>' +
      '<section><small>QUEST ' +
      (q.done + 1) +
      '  •  ' +
      item.name.toUpperCase() +
      '</small><strong>' +
      item.detail +
      '</strong>' +
      '<div class="questMeter"><b style="width:' +
      clamp((q.value / item.count) * 100, 0, 100) +
      '%"></b></div>' +
      '<div class="questTotals"><span>' +
      exactCash(q.value) +
      ' / ' +
      exactCash(item.count) +
      '</span><em>' +
      ticket(3.3) +
      fmt(item.pay) +
      ' ' +
      icon('star', 3.4) +
      fmt(item.stars) +
      '</em></div></section>' +
      '<small>Next • ' +
      next.detail +
      '</small><div class="row"><button id="questRank" class="pixel">Top quests</button><button class="pixel" id="questDailies">Daily & weekly</button></div>' +
      '<button class="pixel gold" id="questBack">GOT IT</button></div>',
    back,
  )
  $('keeperArt').append(make(76, 70, () => drawKeeper(38, 61, false)))
  $('questRank').onclick = () => leaderboard('quests')
  $('questDailies').onclick = records
  $('questBack').onclick = back
}
const keeperSprites = []
function keeperPlace() {
  return {
    x: round(max(48, 300 - W / 2 + 52)),
    y: min(355, H - 65),
    title: 'QUESTS',
    open: () => questDesk(),
  }
}
function keeperAt(point) {
  const k = keeperPlace()
  return town.zone === 'lobby' && abs(point.x - k.x) < 39 && point.y > k.y - 96 && point.y < k.y + 12
    ? k
    : null
}
function drawKeeper(x, y, sign = true) {
  const f = floor(time * 7) % 24
  const art = (keeperSprites[f] ??= make(82, 72, () => {
    ctx.translate(41, 63)
    oval(0, 0, 35, 6, '#130e2fa0')
    // A seated courier, a green supply crate and a folded route map.
    box(-23, -24, 46, 25, ink)
    box(-21, -21, 42, 20, '#587565')
    box(-23, -20, 46, 3, '#97a66a')
    box(-20, -11, 40, 8, '#344851')
    for (const side of [-1, 1]) {
      const k = side * 10,
        l = round(sin((f * TAU) / 12) * side * 2)
      box(k - 5, -21, 12, 16 + l, ink)
      box(k - 3, -20, 8, 11 + l, '#475481')
      box(k - 5, -9 + l, 13, 7, ink)
      box(k - 4, -8 + l, 10, 3, '#986355')
    }
    const bob = round(sin((f * TAU) / 24))
    ctx.translate(0, bob)
    oval(0, -28, 17, 12, ink)
    oval(0, -28, 15, 10, '#33666e')
    box(-16, -35, 32, 6, '#e65c37')
    box(-24, -31, 16, 5, '#f48332')
    oval(0, -41, 17, 15, ink)
    oval(0, -41, 15, 13, '#c5805e')
    oval(0, -35, 13, 8, '#c8b4a3')
    oval(0, -37, 12, 6, '#fbe5bf')
    box(-4, -37, 9, 3, '#673d3c')
    for (const side of [-1, 1]) {
      box(side * 7 - 3, -44, 6, f === 21 ? 1 : 5, ink)
      box(side * 7 - 4, -47, 9, 2, white)
      if (f !== 21) box(side * 7 - 1, -44, 2, 2, white)
    }
    oval(-2, -52, 17, 8, ink)
    oval(-2, -52, 15, 7, '#d36b2e')
    box(-17, -53, 36, 5, ink)
    box(-17, -53, 35, 3, '#ffb53e')
    star(0, -54, 4, '#ffeb85')
    box(-10, -27, 22, 10, ink)
    box(-9, -26, 20, 8, '#ffe1a3')
    box(-1, -26, 2, 8, '#cf9466')
    box(-7, -23, 5, 2, '#ae8e68')
    star(6, -22, 2, '#cb593e')
    for (const side of [-1, 1]) oval(side * 12, -23, 4, 4, '#eaa77f')
  }))
  blit(art, x - 41, y - 63)
  if (!sign) return
  const yy = y - 84 + round(sin(time * 3) * 1.5)
  box(x - 34, yy, 68, 19, ink)
  box(x - 32, yy + 2, 64, 15, '#f6ac3a')
  box(x - 31, yy + 3, 62, 13, '#402642')
  playerLabel('QUESTS', x + 4, yy + 14, 14, sun)
  box(x - 27, yy + 5, 3, 6, white)
  box(x - 27, yy + 12, 3, 2, white)
  poly(sun, x - 4, yy + 19, x + 5, yy + 19, x, yy + 23)
}
