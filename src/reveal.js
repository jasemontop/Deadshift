// Reusable backplate and independently moving case parts. Generate once per
// opening, so the animation loop only moves sprites and draws the prize.
function vaultBackdrop(c) {
  return make(344, 206, () => {
    const g = ctx.createLinearGradient(0, 0, 0, 166)
    g.addColorStop(0, '#0b0b22')
    g.addColorStop(0.58, '#423066')
    g.addColorStop(1, '#de625f')
    box(0, 0, 344, 206, g)
    for (let i = 0; i < 86; i++) box((97 * i) % 344, (41 * i) % 112, 1, 1, i % 3 ? '#a38fc7' : '#ece7fc')
    glow(172, 98, 148, c + '77')
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 21; i++) {
        const x = i * 18 - 6 + j * 7,
          y = 80 + j * 19 + round(17 * sin(i * 7 + j * 6)) + ((i * 7) % 19)
        const col = j ? '#1f1838' : '#573569'
        box(x, y, 19, 86, col)
        box(x + 3, y - 5, 8, 7, col)
        if (i % 3 === 0) {
          box(x + 9, y - 18, 1, 19, col)
          box(x + 9, y - 19, 1, 2, '#ff8d74')
        }
        for (let l = 0; l < 3; l++)
          for (let n = 0; n < 7; n++)
            if ((n * 7 + l * 3 + i) % 5 < 2)
              box(x + l * 5 + 2, y + 3 + 6 * n, 3, 3, (l + n + i) % 2 ? c + '78' : '#f8a67994')
      }
    }
    for (let y of [129, 141]) box(0, y, 344, 2, '#120f27')
    for (let x = 0; x < 360; x += 31) box(x, 127, 3, 28, '#120f27')
    box(0, 150, 344, 56, '#24203e')
    for (let y of [152, 160, 175, 198]) {
      box(0, y, 344, 1, '#413455')
      box(0, y + 1, 344, 2, '#100e26')
    }
    for (let i = -5; i <= 5; i++) line(172 + 33 * i, 151, 172 + 61 * i, 206, '#17112c', 2)
    oval(172, 165, 110, 13, '#14102b')
    oval(172, 163, 108, 11, c + 'b0')
    oval(172, 163, 101, 10, '#191734')
    for (const side of [-1, 1]) {
      const x = side < 0 ? 0 : 311
      box(x, 0, 34, 170, '#100e25')
      box(x + 5, 0, 24, 159, '#302648')
      box(x + 10, 0, 13, 158, '#17102d')
      for (let k = 0; k < 5; k++) box(x + 14, 66 + k * 17, 5, 12, c)
      for (let k = 0; k < 4; k++) {
        box(x - 2, k * 48, 38, 7, '#0e0d1f')
        box(x - 2, k * 48, 38, 2, '#59486c')
      }
    }
  })
}
function caseParts(index) {
  const [, , c, d] = sets[index]
  const part = (height, lid) =>
    make(112, height, () => {
      box(0, 3, 112, height - 6, ink)
      box(4, 0, 104, height, ink)
      box(4, 4, 104, height - 8, d)
      box(6, 4, 100, 3, c)
      box(8, 9, 96, height - 15, '#1c1835')
      box(10, 10, 92, height - 18, '#393055')
      if (!lid) {
        for (let i = 0; i < 10; i++) box(35 + 4 * i, 24, 2, 7, '#131327')
        for (let j = 0; j < 8; j++) box(28 + 7 * j, 36, 7, 3, index >= 5 ? chroma(index + 1, j, 0) : c)
      }
      for (const side of [0, 1]) {
        const x = side ? 84 : 9
        box(x, 0, 19, height, ink)
        box(x + 3, 3, 13, height - 6, d)
        box(x + 4, 3, 10, height - 10, c)
        box(x + 5, 4, 3, height - 14, '#ffffffbd')
        for (const y of [6, height - 11]) {
          box(x + 8, y, 4, 4, ink)
          box(x + 8, y, 3, 2, white)
        }
        for (let j = 0; j < 2; j++) box((side ? 74 : 31) + j * 4, 13, 2, 6, c)
      }
      if (lid) {
        for (let j = 0; j < 8; j++) box(32 + j * 6, 5, 6, 4, index >= 5 ? chroma(index + 1, j, 0) : c)
        box(46, 12, 20, 3, ink)
        box(49, 16, 14, 2, c)
      }
    })
  return [part(47, false), part(29, true)]
}
function rollCrate(index, piece) {
  const rank = piece.rarity,
    q = qualityColor[rank],
    c = sets[index][2]
  modal(
    '<div id="reveal"><div id="vaultName">' +
      boxes[index][0] +
      ' crate</div><button id="skipDrop" class="pixel">Skip</button></div>',
    closeModal,
  )
  const el = $('reveal'),
    screen = surface(688, 412),
    sample = surface(90, 70)
  const sky = vaultBackdrop(c),
    [base, lid] = caseParts(index)
  const quiet = reducedFX || matchMedia('(prefers-reduced-motion:reduce)').matches
  const start = performance.now(),
    snap = quiet ? 0.08 : 1.12 + 0.072 * rank,
    duration = quiet ? 0.62 : snap + 1.58 + rank * 0.115
  const spray = Array.from({ length: 32 + rank * 10 }, (_, i) => ({
    vx: sin(i * 81 + 1) * (0.25 + ((i * 23) % 67) / 73) * 170,
    vy: -105 - ((i * 59) % 160),
    delay: (i % 14) * 0.018,
    tone: i % 4 === 0 ? '#ffffff' : rank === 6 ? chroma(7, i, 0) : q,
  }))
  el.prepend(screen)
  let opened = false,
    clicked = false,
    landed = false,
    lock = false
  const finish = () => {
    if (clicked || !el.isConnected || $('veil').hidden) return
    clicked = true
    itemDetails(piece, () => vault(index), true)
  }
  el.onclick = finish
  const ease = (v) => 1 - (1 - clamp(v, 0, 1)) ** 3
  function animate(now) {
    if (clicked || !el.isConnected || $('veil').hidden) return
    const t = max(0, (now - start) * 0.001),
      age = t - snap
    if (t >= duration) return finish()
    const old = ctx
    target(screen)
    ctx.save()
    ctx.scale(2, 2)
    ctx.drawImage(sky, 0, 0)
    const charge = quiet ? 1 : clamp((t - 0.49) / (snap - 0.49), 0, 1)
    const open = quiet ? 1 : ease(age / 0.43),
      rise = quiet ? 1 : ease((age - 0.1) / 0.58)
    if (t > 0.31 && !landed) {
      landed = true
      if (!quiet) fx('pick')
    }
    if (t > snap - 0.29 && !lock) {
      lock = true
      if (!quiet) fx('coin')
    }
    if (age >= 0 && !opened) {
      opened = true
      fx(rank >= 4 ? 'level' : 'goal')
      $('vaultName').textContent = 'Unlocked'
    }
    const hit = max(0, t - 0.32)
    const bounce = quiet ? 0 : sin(hit * 27) * Math.exp(-hit * 9)
    const y = quiet
      ? 178
      : 164 - 245 * (1 - min(1, t / 0.32) ** 2) + bounce * 12 + rise * 60 - 7 * charge ** 4
    const x = 172 + (quiet ? 0 : (1 - open) * charge ** 3 * 2.4 * sin(t * 68))
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(1 + bounce * 0.11, 1 - bounce * 0.16)
    glow(0, -40, 87 + 38 * charge, age > 0 ? q + 'a8' : c + '78')
    ctx.save()
    ctx.globalAlpha *= 1 - rise
    ctx.drawImage(lid, -56, -72 - 54 * open, 112, 29 * (1 - 0.65 * open))
    ctx.restore()
    if (age > 0) {
      ctx.save()
      ctx.globalAlpha *= 1 - rise * 0.58
      ctx.globalCompositeOperation = 'lighter'
      const beam = ctx.createLinearGradient(0, -45, 0, -222)
      beam.addColorStop(0, '#ffffff')
      beam.addColorStop(0.48, q + 'cc')
      beam.addColorStop(1, q + '00')
      const w = 30 + open * 65
      poly(beam, -49, -44, -w, -224, w, -224, 49, -44)
      glow(0, -48, 90, q + 'eb')
      ctx.restore()
    }
    ctx.drawImage(base, -56, -47)
    if (!quiet) {
      box(-51, -45, 102, 2, charge > 0.75 ? '#ffffff' : c)
      const lockShift = ease((t - snap + 0.3) / 0.3)
      for (const side of [-1, 1]) {
        const xx = (side > 0 ? 0 : -15) + side * 39 * lockShift
        box(xx, -57, 15, 26, ink)
        box(xx + 2, -55, 11, 21, c)
        box(xx + 4, -52, 7, 15, '#312145')
        for (let k = 0; k < 3; k++) box(xx + 5, -50 + 5 * k, 5, 3, charge * 3 > k ? white : '#756186')
      }
      if (age < 0) glow(0, -44, charge * 49 + 0.1, '#fffffff5')
    }
    ctx.restore()
    if (!quiet && age > 0) {
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      for (const s of spray) {
        const u = age - s.delay
        if (u <= 0) continue
        const px = 172 + s.vx * u,
          py = 112 + s.vy * u + 160 * u * u
        if (py > 208 || px < 0 || px > 344) continue
        ctx.globalAlpha = clamp(1.5 - u, 0, 1)
        line(px, py, px - s.vx * 0.02, py - (s.vy + 320 * u) * 0.02, s.tone, 2)
        if (u < 0.66) star(px, py, 2, s.tone)
      }
      ctx.restore()
    }
    if (rise > 0) {
      const size = rise * (1.57 + 0.28 * sin(rise * Math.PI))
      const yy = 154 - 55 * rise + (quiet ? 0 : sin(age * 4) * 3)
      glow(172, yy, 80, q + 'c7')
      if (!quiet) {
        const n = 5 + rank * 3
        for (let j = 0; j < n; j++) {
          const a = t * (j % 2 ? 1.1 : -0.77) + (j * TAU) / n
          const r = (1.5 - rise) * (115 + 21 * sin(j * 71 + t))
          const color = rank === 6 ? chroma(7, j + floor(6 * t)) : j % 2 ? q : white
          star(172 + cos(a) * r * 1.4, yy + 0.85 * sin(a) * r, round(2 + 1.7 * sin(t * 6 + j)), color)
        }
        if (rank >= 4) {
          for (const side of [-1, 1])
            for (let j = 0; j < 7; j++) {
              const px = 172 + side * (58 + j * 8),
                py = yy + 27 - j * 5 + sin(3 * t + j * 0.7) * 4
              const hue = rank === 6 ? chroma(7, j + floor(3 * t)) : q
              const len = 12 + 3.6 * j
              ctx.save()
              ctx.translate(px, py)
              ctx.rotate(side * 0.55)
              glow(0, -len * 0.5, 16, hue + '89')
              box(-2, -len, 4, len, hue)
              box(-1, -len + 2, 2, len * 0.55, white)
              ctx.restore()
            }
        }
      }
      drawSample(piece, sample, t)
      ctx.drawImage(sample, 172 - 45 * size, yy - 35 * size, 90 * size, 70 * size)
      ctx.globalAlpha = rise
      label(qualities[rank].toUpperCase(), 172, 31 - 5 * (1 - rise), rank >= 5 ? 28 : 25, q)
      label(piece.name, 172, 188 + 8 * (1 - rise), 22, white)
    }
    if (!quiet && age > 0 && age < 0.26) {
      ctx.globalAlpha = 0.7 * (1 - age / 0.26) ** 2
      box(0, 0, 344, 206, white)
    }
    ctx.restore()
    ctx = old
    requestAnimationFrame(animate)
  }
  requestAnimationFrame(animate)
}
