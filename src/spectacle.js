// Cosmetic layers run from the same power clock as damage. The client draws
// these locally, with a single backdrop even when four specials overlap.
const powerPlates = new Map()
function powerPlate(id) {
  if (!powerPlates.has(id))
    powerPlates.set(
      id,
      make(256, 256, () => {
        ctx.translate(128, 128)
        if (id === 20) {
          // Stained glass and gold arcs behind the moving wings.
          glow(0, -8, 112, '#ffe674cb')
          for (let i = 0; i < 32; i++) {
            const a = (i * TAU) / 32
            ctx.save()
            ctx.rotate(a)
            poly(i % 2 ? '#ffec9859' : '#fffdeca0', -2, -28, 0, -136, 4, -29)
            poly('#fd9c4270', 0, -39, 4, -47, 0, -55, -4, -47)
            star(0, -53, i % 2 ? 1 : 2, white)
            ctx.restore()
          }
          for (const r of [24, 30, 39, 41, 55, 67]) ring(0, 0, r, r % 2 ? '#fff8d6' : '#ef9237')
          for (let side of [-1, 1]) {
            for (let j = 0; j < 8; j++) {
              const x = side * (15 + 16 * j),
                y = -12 - j * 6
              poly('#fff4a37a', x - 8, y, x + 1, y - 10, x + 10, y, x + 5, 85, x - 5, 85)
              line(x, y, x, 63, '#fffae2a0', 1)
            }
          }
        } else if (id === 22) {
          glow(0, -4, 102, '#080519fe')
          ring(0, -8, 48, '#ffffffae', 1, 2)
          oval(0, -8, 47, 47, '#030206')
          // The eyes of the eclipse and serrated silhouette.
          for (const d of [-1, 1]) {
            ctx.save()
            ctx.scale(d, 1)
            poly('#000000', 8, -22, 42, -46, 60, -72, 51, -35, 36, -12, 19, 2)
            poly('#272335', 19, -28, 50, -54, 36, -28, 9, -20)
            poly('#ffffff', 4, -14, 33, -28, 26, -14, 16, -8, 9, -9)
            poly('#000000', 15, -18, 19, -19, 17, -11)
            line(8, -16, 31, -29, '#ffffff')
            for (let j = 0; j < 9; j++) {
              const y = j * 16 - 68
              const x = 87 + round(sin(j * 4) * 15)
              poly('#000000da', 128, y - 20, x, y, 39 + j * 3, y - 9, x + 8, y + 9, 128, y + 16)
              line(127, y - 11, x, y, '#635f71')
            }
            ctx.restore()
          }
        } else if (id === 21) {
          // Rotate this square of star dust as a texture.
          for (let j = 0; j < 5; j++) {
            const c = ['#7244ff', '#ff56f6', '#22ddff', '#ab71ff', '#86fffb'][j]
            for (let k = 0; k < 121; k++) {
              const r = 6 + k * 0.94,
                a = (j * TAU) / 5 + k * 0.039
              const x = r * cos(a),
                y = r * sin(a)
              box(x - 4, y - 4, 9, 9, c + '2a')
              box(x - 2, y - 2, 5, 4, c + '67')
              box(x + 5 * cos(k * 29), y + 7 * sin(k * 19), 2, 2, c)
              if (k % 7 === 0) star(x, y, k % 3 ? 1 : 2, '#fff4ff')
            }
          }
          glow(0, 0, 53, '#874dffea')
          ring(0, 0, 21, '#8ceaff', 1, 2)
          ring(0, 0, 26, '#ff7dff')
        } else if (id === 18) {
          for (let j = 0; j < 12; j++) {
            ctx.save()
            ctx.rotate((j * TAU) / 12)
            line(0, 0, 0, -83, '#ccffff', 2)
            for (const d of [-1, 1]) {
              line(0, -47, d * 14, -61, '#c7ffff', 2)
              line(0, -33, d * 8, -41, '#c7ffff', 2)
            }
            shard(0, -52, 27, 7)
            ctx.restore()
          }
          for (const r of [22, 31, 63]) ring(0, 0, r, '#8af9ff')
        } else {
          // Flame wreath.
          for (let i = 0; i < 36; i++) {
            ctx.save()
            ctx.rotate((i * TAU) / 36)
            flame(0, -49, 18 + (i % 3) * 6, 7, i * 7)
            ctx.restore()
          }
          ring(0, 0, 48, '#ffd257', 1, 3)
          ring(0, 0, 44, '#ff431a')
        }
      }),
    )
  return powerPlates.get(id)
}
function largeRing(x, y, r, c, weight = 2, aspect = 1) {
  if (!(r > 1)) return
  ctx.beginPath()
  ctx.ellipse(round(x), round(y), r, r * aspect, 0, 0, TAU)
  ctx.lineWidth = weight
  ctx.strokeStyle = c
  ctx.stroke()
}
function horizon(q) {
  if (!q || reducedFX) return
  const t = q.visualAge ?? q.powerAge ?? 0,
    id = q.id,
    enter = 1 - (1 - clamp(t * 1.6, 0, 1)) ** 3,
    alpha = enter * clamp(q.powerT * 1.65, 0, 1),
    x = W / 2,
    y = H / 2,
    d = hypot(x, y),
    plate = powerPlate(id)
  if (!alpha) return
  ctx.save()
  ctx.globalAlpha *= alpha
  const c = ['#1453a957', '#94221459', '#ffae3b4f', '#150a4fae', '#0a061380'][id - 18]
  box(0, 0, W, H, c)
  ctx.save()
  ctx.translate(x, y)
  if (id === 21) {
    const collapse = clamp((6.25 - t) / 1.85, 0, 1)
    const k = t < 6.25 ? 0.4 + collapse * 0.6 : 0.4 + (t - 6.25) * 1.6
    ctx.scale((W / 146) * k, (H / 132) * k)
    ctx.rotate((q.powerDir || 1) * (t * 0.39 + t * t * 0.065))
    ctx.globalAlpha *= 0.73
  } else if (id === 20 || id === 22) {
    ctx.scale(W / 254, H / 157)
    ctx.globalAlpha *= id === 20 ? 0.62 : 0.68
  } else {
    ctx.scale(max(W, H) / 152, max(W, H) / 152)
    ctx.rotate(id === 18 ? -t * 0.18 : t * 0.54)
    ctx.globalAlpha *= 0.33
  }
  blit(plate, -128, -128)
  ctx.restore()
  if (id === 20) {
    ctx.save()
    ctx.globalAlpha *= 0.62
    ctx.translate(x, y * 1.15)
    ctx.scale((W / 90) * enter, H / 78)
    pinions(0, 0, 1, t * 2.7)
    ctx.restore()
    largeRing(x, y * 0.49, W * 0.25, '#ffea67', 5, 0.15)
    largeRing(x, y * 0.49 - 2, W * 0.25, '#fff9ec', 2, 0.15)
    // Last second of Ascension is a full-map strike and heal.
    if (t > 6.45) {
      const r = clamp((t - 6.45) / 0.62, 0, 1)
      largeRing(x, y, d * r, '#fffead', 5)
      glow(x, y, d * r + 1, '#fff3be95')
    }
  } else if (id === 22) {
    for (const side of [-1, 1])
      for (let j = 0; j < 4; j++) {
        const s = j * 0.71,
          k = (0.5 + 0.5 * sin(t * 4 + s)) ** 2,
          a = (0.16 + 0.21 * j) * H
        ctx.save()
        ctx.translate(side < 0 ? 0 : W, a)
        ctx.scale(-side, 1)
        const l = W * (0.12 + 0.13 * k)
        ctx.fillStyle = '#000000af'
        ctx.beginPath()
        ctx.moveTo(0, -20)
        ctx.quadraticCurveTo(l * 0.5, 28, l, -25)
        ctx.quadraticCurveTo(l * 0.5, 49, 0, 19)
        ctx.fill()
        ctx.restore()
      }
    for (const hit of q.trail || []) {
      const phase = (t % 0.68) / 0.68
      ctx.save()
      ctx.globalAlpha *= 1 - phase
      ctx.translate(hit.x, hit.y)
      ctx.rotate(hit.x > x ? -0.62 : 0.62)
      for (let j = -1; j <= 1; j++) {
        box(j * 17 - 5, -H, 10, H + 32, '#000000bc')
        box(j * 17 - 5, -H, 1, H + 32, white)
      }
      ctx.restore()
    }
  } else if (id === 21) {
    const g = clamp((t - 4.45) / 1.8, 0, 1)
    const l = (1 - g) * d * 0.72
    for (let i = 0; i < 3 && t < 6.25; i++) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(t * 0.42 + (i * TAU) / 3)
      largeRing(0, 0, l, ['#ff6eeaa1', '#73faffa8', '#d3a4ffbb'][i], 2, 0.42)
      const a = i * 2 + t * 2.5
      star(l * cos(a), 0.42 * l * sin(a), 6, white)
      ctx.restore()
    }
    if (t >= 6.25) {
      const k = (t - 6.25) / 1.75
      for (let i = 0; i < 3; i++)
        largeRing(x, y, d * (k * 1.65 - 0.14 * i), i % 2 ? '#ff86f1' : '#53faff', 6 - i)
    }
  }
  if (!busyScreen)
    for (let i = 0; i < 45; i++) {
      const k = (t * 0.49 + i * 0.618) % 1,
        a = i * 3.81 + t * 0.28
      if (id === 21) {
        const r = (t > 6.25 ? k : 1 - k) * d
        star(x + cos(a) * r, y + sin(a) * r, 1 + (i % 4), i % 2 ? white : '#6ffaff')
      } else {
        const u = (i * 73.2 + cos(a + t) * 19 + W) % W
        const v = H * (id === 18 || id === 20 ? k : 1 - k)
        if (id === 20) box(u, v, 2, i % 2 ? 17 : 8, '#ffefa0ba')
        if (id === 22) box(u, v, 3, 8, '#000000cc')
        else star(u, v, 1 + (i % 3), id === 19 ? '#ffd559' : white)
      }
    }
  ctx.restore()
}
function castLight(q, t, c) {
  const x = q.cx ?? q.x,
    y = q.cy ?? q.y
  ctx.save()
  if (t < 0.72) {
    const u = t / 0.72,
      r = 92 * (1 - (1 - u) ** 3)
    ctx.globalAlpha *= 1 - u * u
    largeRing(x, y, r, c, 5)
    largeRing(x, y, r * 0.91, white)
    if (!reducedFX)
      for (let j = 0; j < 16; j++) {
        const a = (TAU * j) / 16 + t * 0.6
        const u = x + cos(a) * r,
          v = y + sin(a) * r
        star(u, v, 5, j % 2 ? white : c)
        box(u - 1, v - 13, 2, 11, c)
      }
  }
  ctx.restore()
  if (q.id >= 18 || reducedFX || busyScreen) return
  ctx.save()
  ctx.globalAlpha *= min(1, q.powerT * 2)
  // Give the starter powers different silhouettes even before any upgrades.
  if (q.id === 0) {
    for (let j = 0; j < 18; j++) {
      const a = (j * TAU) / 18 + t * 0.81,
        x = q.x + cos(a) * 99,
        y = q.y + sin(a) * 99
      const h = 12 + 8 * sin(t * 6 + j)
      shard(x, y, h, 4, cos(a) * 6)
      star(x + cos(a) * 6, y - h, 2, white)
    }
  } else if (q.id === 1 || q.id === 3) {
    for (let j = 0; j < 5; j++) {
      const f = (t * 2.8 + j * 0.2) % 1,
        x = q.x - q.dir * 90 * f
      const y = q.y - 17 + sin(t * 5 + j) * 19
      ctx.globalAlpha = 0.8 * (1 - f)
      for (let d of [-1, 1]) {
        line(x, y, x - 14 * q.dir, y + 10 * d, c, 3)
        line(x, y, x - 14 * q.dir, y + 10 * d, white)
      }
    }
    ctx.globalAlpha = 1
  } else if (q.id === 2) {
    const k = (t % 0.47) / 0.47
    ctx.globalAlpha = 0.9 * (1 - k)
    for (const d of [-1, 1]) {
      let x = q.x,
        y = q.y - 14
      for (let j = 1; j <= 6; j++) {
        const u = q.x + d * (7 * j + sin(t * 10 + j * 4) * 14),
          v = y - 18
        line(x - 1, y - 1, u - 1, v - 1, c, 4)
        line(x, y, u, v, white, 2)
        x = u
        y = v
      }
      star(x, y, 8, white)
    }
    ctx.globalAlpha = 1
  }
  const r = 31 + 3 * sin(t * 5)
  largeRing(q.x, q.y, r, c, 2, 0.41)
  for (let j = 0; j < 8; j++) {
    const a = (j * TAU) / 8 + t * 1.86,
      u = q.x + r * cos(a),
      v = q.y + 0.41 * r * sin(a)
    const h = 6 + 6 * sin(t * 6 + j)
    box(u - 1, v - h, 2, h, c + 'ab')
    star(u, v - h, j % 2 ? 2 : 3, white)
  }
  ctx.restore()
}
