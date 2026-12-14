// The host chooses the event once, at the wave boundary. Guests receive
// the active event in the normal world snapshot. Never stack one with a boss.
/* SIM START */
function nightWave(run, w) {
  if (w !== (run.nextNight ?? 4)) return ''
  const next = [4, 5, 6].map((n) => n + w).filter((n) => n % 5)
  run.nextNight = one(next)
  run.lastNight =
    run.lastNight === 'blackout'
      ? 'bloodmoon'
      : run.lastNight === 'bloodmoon'
        ? 'blackout'
        : one(['blackout', 'bloodmoon'])
  return run.lastNight
}
function moonBoost(z) {
  z.hp = z.maxhp = ceil(z.maxhp * 1.35)
  z.d *= 1.25
  z.speed *= 1.2
}
/* SIM END */
function lampFor(q, w = W, h = H) {
  return {
    x: q.x,
    y: q.y - 11,
    a: q.dir < 0 ? Math.PI - q.face : q.face,
    r: clamp(min(w, h) * 0.345, 100, 138),
  }
}
const beamSpread = 0.7,
  spill = 29
function inLamp(light, x, y) {
  const dx = x - light.x,
    dy = y - light.y,
    d = dx * dx + dy * dy
  return (
    d <= spill * spill ||
    (d <= light.r * light.r && dx * cos(light.a) + dy * sin(light.a) >= sqrt(d) * cos(beamSpread))
  )
}
function lamps() {
  return [p, ...G.friends].filter((q) => q.hp > 0).map((q) => lampFor(q))
}
function beamPath(light) {
  const { x, y, a, r } = light,
    path = new Path2D()
  path.moveTo(x, y)
  path.arc(x, y, r, a - beamSpread, a + beamSpread)
  path.closePath()
  path.moveTo(x + spill, y)
  path.arc(x, y, spill, 0, TAU)
  path.closePath()
  return path
}
function drawBlackout(lights, w = W, h = H) {
  const mask = new Path2D()
  box(-8, -8, w + 16, h + 16, '#04051be8')
  for (let lamp of lights) {
    const { x, y, a, r } = lamp,
      path = beamPath(lamp)
    mask.addPath(path)
    ctx.save()
    ctx.clip(path)
    const cone = ctx.createRadialGradient(x, y, 0, x, y, r)
    cone.addColorStop(0, '#ffffcbbb')
    cone.addColorStop(0.2, '#fffcc582')
    cone.addColorStop(0.8, '#ffe69754')
    cone.addColorStop(1, '#f6cd7e1a')
    box(x - r, y - r, 2 * r, 2 * r, cone)
    for (const side of [-1, 1]) {
      const b = a + side * beamSpread
      line(x + cos(b) * spill, y + sin(b) * spill, x + r * cos(b), y + r * sin(b), '#ffe6a54a')
    }
    for (let j = 0; j < 19; j++) {
      const d = spill + ((j * 41 + time * 8) % (r - spill)),
        b = a + 0.62 * sin(j * 17.54 + time * 0.24)
      box(x + d * cos(b), y + d * sin(b), 1, 1, '#fffad2a6')
    }
    ctx.restore()
    const u = x + cos(a) * 16,
      v = y + sin(a) * 16
    glow(u, v, 18, '#fff399c9')
    star(u, v, 4, '#fffce5')
  }
  return mask
}
let redMoonArt
function drawBloodmoon(w = W, h = H) {
  if (!redMoonArt)
    redMoonArt = make(110, 110, () => {
      glow(55, 55, 54, '#ff2539dd')
      oval(55, 55, 30, 30, '#ff5c58')
      oval(55, 55, 28, 28, '#ffb668')
      oval(55, 54, 27, 27, '#ff5145')
      oval(51, 51, 24, 24, '#db1a39')
      const random = seeded(471)
      for (let i = 0; i < 47; i++) {
        let a = random() * TAU,
          r = random() * 22
        oval(
          53 + cos(a) * r,
          54 + sin(a) * r,
          1 + random() * 4,
          1 + random() * 3,
          i % 2 ? '#860d363a' : '#fc797038',
        )
      }
      for (const [u, v, len] of [
        [14, 38, 32],
        [58, 67, 43],
        [66, 70, 26],
        [20, 60, 12],
        [28, 63, 11],
      ])
        box(u, v, len, 2, '#66133eaf')
    })
  box(-8, -8, w + 16, h + 16, grad(0, h, '#6e021992', '#97092659', '#4108227c'))
  const x = w * 0.78
  blit(redMoonArt, x - 55, max(6, h * 0.23 - 55))
  for (let i = 0; i < 32; i++) {
    const f = (time * 0.12 + i * 0.311) % 1
    box(
      (i * 97 + 7 * sin(time + i)) % w,
      h * (1 - f),
      i % 4 ? 1 : 2,
      2 + (i % 2),
      i % 3 ? '#ff646885' : '#ffb189ce',
    )
  }
}
function aimLamp(q, x, y) {
  if (x || y) faceDir(q, atan2(y, x))
}
