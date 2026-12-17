// Timed specials keep drawing through the wave-clear banner and intermission.
// Its short visual tail lives in the renderer, independent of wave particles,
// network snapshot replacement and the paused world clock between waves.
const recallTime = 0.68
function trackCasts(players) {
  const slots = (G.castDisplay ??= [])
  let sky = null,
    fading = null
  for (const q of players) {
    const key = q.slot ?? 0
    let a = slots[key]
    if (a && (q.id !== a.id || q.name !== a.name || a.w !== W || a.h !== H || stage !== a.stage))
      a = slots[key] = null
    const activeWave = !G.won || timedSpecial(q.id)
    if (q.powerT > 0 && q.hp > 0 && !q.ghost) {
      if (!a || (activeWave && (a.end != null || a.cast !== q.nextPower))) {
        a = slots[key] = { id: q.id, name: q.name, cast: q.nextPower, w: W, h: H, stage }
      }
      if (a.end == null) {
        a.x = q.x
        a.y = q.y
        a.cx = q.cx
        a.cy = q.cy
        a.powerDir = q.powerDir
        a.dir = q.dir
        a.powerT = q.powerT
        a.trail = q.trail
        a.powerAge = q.powerAge
        a.visualAge = q.visualAge ?? q.powerAge
        if (activeWave) {
          if (!sky && q.id >= 18 && q.id <= 22) sky = q
          continue
        }
      }
    }
    if (!a) continue
    if (a.end == null) {
      a.end = time
      a.image = make(W, H, () => drawTalent(a))
    }
    a.progress = clamp((time - a.end) / recallTime, 0, 1)
    if (a.progress >= 1) {
      a.image = null
      if (!G.won || q.powerT <= 0) slots[key] = null
    } else if (!fading && a.id >= 18 && a.id <= 22) fading = a
  }
  if (sky) horizon(sky)
  else if (fading && fading.progress < 0.64) {
    ctx.save()
    ctx.globalAlpha *= (1 - fading.progress / 0.64) ** 2
    horizon(fading)
    ctx.restore()
  }
  daybreakSky(players, slots)
  for (const q of players) {
    const a = slots[q.slot ?? 0]
    if (a?.end != null) {
      if (a.image) drawRecall(q, a)
    } else if ((!G.won || timedSpecial(q.id)) && q.hp > 0 && !q.ghost) drawTalent(q)
  }
}
function drawRecall(q, a) {
  const x = q.x,
    y = q.y - (q.id >= 18 ? 22 : 16)
  const u = a.progress,
    sign = a.powerDir || 1
  const color = q.id === 22 ? '#b8b2df' : heroes[q.id].color
  const v = min(1, u / 0.86)
  const size = (1 - v * v) ** 2
  // Shrink the last actual spell artwork toward the moving caster. Capture it
  // only once so large spells need one textured draw per frame on the way in.
  if (size > 0.012) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(sign * 0.39 * v * v)
    ctx.scale(size, size)
    ctx.globalAlpha = 1 - v * v
    ctx.drawImage(a.image, -a.x, -(a.y - (q.id >= 18 ? 22 : 16)))
    ctx.restore()
  }
  const n = reducedFX ? 5 : busyScreen ? 9 : a.id === 23 ? 12 : 18
  const span = min(198, min(W, H) * 0.48)
  ctx.save()
  ctx.translate(x, y)
  for (let i = 0; i < n; i++) {
    const r = clamp((u - (i % 4) * 0.035) / 0.74, 0, 1)
    if (r <= 0 || r >= 1) continue
    const t = (TAU * i) / n + (a.visualAge || 0) * 0.3
    const reach = span * (0.6 + ((i * 7) % 11) * 0.043)
    let dx = cos(t) * reach,
      dy = sin(t) * reach * 0.78
    if (a.id === 23) {
      const b = ballAt(a, i, a.visualAge)
      dx = b.x - a.x
      dy = b.y - b.height - a.y + 4
    } else if (a.id === 24) {
      const angle = (i * TAU) / n
      dx = W * (0.5 + 0.44 * cos(angle)) - a.x
      dy = H * (0.5 + 0.4 * sin(angle)) - a.y
    }
    const spin = sign * (0.3 + 0.95 * r) * r
    const f = 1 - r * r,
      tail = min(1, f + 0.09 + 0.16 * r)
    const ac = cos(spin),
      as = sin(spin)
    const px = (dx * ac - dy * as) * f,
      py = (dy * ac + dx * as) * f
    const bx = (dx * (ac + 0.12 * as) - dy * (as - 0.12 * ac)) * tail,
      by = (dy * (ac + 0.12 * as) + dx * (as - 0.12 * ac)) * tail
    const c = q.id === 24 ? diamondColors[i % 6] : i % 3 ? color : white
    ctx.globalAlpha = min(1, r * 6, (1 - r) * 9)
    ctx.strokeStyle = c
    ctx.lineWidth = i % 3 ? 2 : 1
    ctx.beginPath()
    ctx.moveTo(round(bx), round(by))
    ctx.lineTo(round(px), round(py))
    ctx.stroke()
    if (!reducedFX && a.id === 24 && !(i % 3)) cutGem(px, py, 6 * f + 1)
    else star(px, py, (i % 3 ? 2 : 4) * (0.6 + f * 0.5), i % 2 ? white : c)
  }
  if (!reducedFX) glow(0, 0, 36 + 49 * (1 - u), color + '88')
  ctx.restore()
}
function recallFlash(q) {
  const a = G.castDisplay?.[q.slot ?? 0]
  if (!a?.image || a.progress < 0.46) return
  const u = (a.progress - 0.46) / 0.54,
    x = q.x,
    y = q.y - (q.id >= 18 ? 22 : 16)
  const c = q.id === 22 ? '#ddd3ff' : heroes[q.id].color
  ctx.save()
  ctx.globalAlpha = sin(Math.PI * u)
  if (!reducedFX) {
    largeRing(x, y, 41 * (1 - u) ** 2 + 1, c, 2)
    if (u > 0.48) largeRing(x, y, (u - 0.48) * 53, white, 1)
  }
  star(x, y, round(3 + 9 * sin(Math.PI * u)), c)
  star(x, y, round(1 + 5 * sin(Math.PI * u)), white)
  ctx.restore()
}
