// Awards are booked on defeat so a last-second kill still counts. Every
// screen draws its own share of the run coins flying to the local survivor.
/* SIM START */
function coinDrop(z, n) {
  const seed = G.kills
  G.drops.push({ x: clamp(z.x, 12, W - 12), y: clamp(z.y - 9, 48, H - 14), n, seed, age: 0 })
}
function tickDrops(dt) {
  let collected = 0
  for (const coin of G.drops) {
    coin.age += dt
    if (coin.age >= 0.7) collected += coin.n
  }
  if (collected) {
    G.drops = G.drops.filter((c) => c.age < 0.7)
    G.goldFlash = 0.18
    if (G.total > (G.nextJingle || 0)) {
      fx('coin')
      G.nextJingle = G.total + 0.38
    }
  }
  G.goldFlash = max(0, (G.goldFlash || 0) - dt)
}
/* SIM END */
function drawLoot() {
  for (const o of G.drops) {
    // Draw extra coins from the existing seed, without adding network entities.
    const count =
      reducedFX || G.drops.length > 38 ? 1 : busyScreen ? 2 : o.n >= 25 ? 7 : o.seed % 5 === 0 ? 5 : 3
    for (let i = 0; i < count; i++) {
      const a = o.seed * 2.33 + (i * TAU) / count,
        age = o.age,
        v = min(1, age / 0.23)
      const t = clamp((age - 0.21 - i * 0.013) / 0.41, 0, 1),
        f = t * t * (3 - 2 * t)
      const sx = o.x + cos(a) * v * (16 + i * 3),
        sy = o.y + sin(a) * v * 15 - 22 * sin(v * Math.PI)
      const x = sx + (p.x - sx) * f + sin(t * Math.PI) * cos(a) * 18
      const y = sy + (p.y - 9 - sy) * f - sin(t * Math.PI) * (16 + i * 3)
      const w = round((3 + 4 * abs(cos(age * 21 + i))) * (1 - 0.34 * f))
      if (t > 0 && t < 1 && G.drops.length < 24) {
        const dx = (sx - p.x) * 0.044,
          dy = (sy - p.y) * 0.044
        line(x, y, x + dx, y + dy, i % 2 ? '#ffe028ad' : '#ff962fbd', 2)
      }
      ctx.drawImage(cashIcon, round(x - w / 2), round(y - 3), w, 7)
      if (age < 0.14 || cos(age * 25 + i) > 0.77) star(x - 3, y - 4, 2, white)
    }
    if (!reducedFX && o.age < 0.22 && G.drops.length < 24) {
      const t = o.age / 0.22
      for (let j = 0; j < 7; j++) {
        const a = (TAU * j) / 7 + o.seed,
          d = 12 + 23 * t
        line(
          o.x + d * cos(a),
          o.y + d * sin(a),
          o.x + (d + 11 * (1 - t)) * cos(a),
          o.y + (d + 11 * (1 - t)) * sin(a),
          j % 2 ? '#fff8aa' : '#ff922e',
          2,
        )
      }
    }
    let b = min(1, o.age / 0.28),
      t = clamp((o.age - 0.28) / 0.42, 0, 1),
      f = t * t * (2 - t)
    let side = sin(o.seed * 17.3),
      x = o.x + side * 14 * b,
      y = o.y - 23 * sin(b * Math.PI) + b * 8
    let dx = p.x - x,
      dy = p.y - 10 - y,
      curve = sin(t * Math.PI) * side * 19
    x += dx * f + curve
    y += dy * f - abs(curve)
    if (t > 0) {
      line(x, y, x - dx * 0.06, y - dy * 0.06, '#ff9c25a8', 3)
      line(x, y, x - dx * 0.04, y - dy * 0.04, '#fff690', 1)
      if (o.seed % 2 === 0) star(x - dx * 0.12, y - dy * 0.12, 2, sun)
    }
    const w = round((4 + abs(cos(o.age * 15)) * 6) * (1 - f * 0.4))
    if (o.n >= 25) glow(x, y, 13, '#ffde6377')
    ctx.drawImage(cashIcon, round(x - w / 2), round(y - 5), w, 10)
    if (b < 1 || t < 0.25) label('+' + o.n, x, y - 9, 11, '#ffed86')
  }
  if (G.goldFlash > 0) {
    let f = G.goldFlash / 0.18
    ctx.globalAlpha = f
    ring(p.x, p.y, 9 + 9 * (1 - f), '#ffe269', 0.42, 2)
    for (let i of [-1, 1]) star(p.x + i * (16 - f * 5), p.y - 4 - (1 - f) * 19, 2, white)
    ctx.globalAlpha = 1
  }
  if (G.gift) {
    const { x, y, index } = G.gift
    const [, color] = gifts[index],
      v = y - 12 + sin(time * 5) * 2
    const img = giftIcons[index]
    glow(x, v, 25, color + '89')
    ring(x, y, 15 + sin(time * 5) * 1.8, color, 0.42, 2)
    oval(x, v, 10, 10, ink)
    oval(x, v, 9, 9, color)
    oval(x, v, 7, 7, '#30294a')
    blit(img, x - img.width / 2, v - img.height / 2)
    label(gifts[index][0], x, v - 14, 12, color)
  }
}
/* SIM START */
const gifts = [
  ['Freeze', '#76faff'],
  ['Double coins', '#ffde50'],
  ['Power up', '#cdbbff'],
  ['Heal', '#ff738a'],
  ['Speed up', '#92fa99'],
]
/* SIM END */
const giftIcons = ['gem', 'coin', 'star', 'heart', 'arrow'].map(drawIcon)
/* SIM START */
function giftEvent(dt) {
  if (G.wave < 2 || G.giftTaken || G.done >= G.need) return
  const everyone = [p, ...G.friends].filter((q) => q.hp > 0)
  if (!G.gift) {
    if (G.done < max(5, G.need * G.giftAt)) return
    if (!G.giftBag?.length) G.giftBag = shuffled([0, 1, 2, 3, 4])
    let index = G.giftBag.pop()
    if (index === 3 && p.hp >= p.maxhp && G.giftBag.length) {
      G.giftBag.unshift(index)
      index = G.giftBag.pop()
    }
    const x = clamp(p.x + (p.x > W * 0.5 ? -1 : 1) * min(118, W * 0.31), 45, W - 45)
    const y = clamp(p.y + (p.y > H / 2 ? -57 : 57), 105, H - 55)
    G.gift = { x, y, index }
    circleFX(x, y, 38, gifts[index][1])
    if (G.wave === 2) notice('Walk over the glowing prize!')
  }
  const gift = G.gift
  if (!everyone.some((q) => near(q, gift, 26))) return
  const [name, c] = gifts[gift.index]
  const lines = [
    'Zombies frozen for 4 seconds!',
    'Double run coins for 8 seconds!',
    coolSeconds() ? 'Still cooling down' : 'Special ready!',
    'Health restored!',
    'Faster moves for 7 seconds!',
  ]
  if (gift.index === 0) for (let z of G.zs) z.freeze = 4
  if (gift.index === 1) G.doubleUntil = G.total + 8
  if (gift.index === 2) for (let q of everyone) chargeSpecial(q, 100)
  if (gift.index === 3) for (let q of everyone) heal(60, q)
  if (gift.index === 4) G.quickUntil = G.total + 7
  G.gift = null
  G.giftTaken = true
  burst(gift.x, gift.y - 12, c, 24, 100)
  circleFX(gift.x, gift.y, 96, c)
  fx('level')
  notice(lines[gift.index])
}
/* SIM END */
function extraFX(a) {
  let { x, y, l } = a
  if (a.type === 'leaf') {
    let t = a.a + (1 - l / 0.15)
    line(x, y, x + cos(t) * 10, y + sin(t) * 10, '#b2ff51', 4)
    star(x, y, 4, '#edffc3')
  }
  if (a.type === 'comet') {
    let t = l / 0.37
    line(x - 34 * t, y - 95 * t, x, y, '#ad56ff', 4)
    line(x - 20 * t, y - 69 * t, x, y, '#ffccf1', 2)
    star(x, y, round(11 * t), '#ffdf6f')
    star(x, y, round(6 * t), white)
  }
}
