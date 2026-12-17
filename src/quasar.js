// Solar's two orbiting galaxies share one clock with the server. All the
// stars, dust, lens flares and beam trails are drawn locally.
/* SIM START */
function binaryOrbit(t, dir) {
  const a = (dir || 1) * (t * 1.27 + t * t * 0.09),
    r = clamp((6.25 - t) / 1.8, 0, 1)
  return { x: W * 0.405 * r * cos(a), y: H * 0.377 * r * sin(a) }
}
function galaxyPulse(d) {
  const t = p.powerAge,
    x = W / 2,
    y = H / 2
  p.pulse = 0.12
  if (t >= 6.25) {
    if (!p.nova) {
      p.nova = true
      for (const s of G.shots) if (s.enemy) s.life = 0
      explode(x, y, hypot(W, H) * 0.55, 390 * d, '#a977ff')
      shock(x, y, 130, '#77fcff')
      G.shake = 4
      fx('boom')
    }
    return
  }
  const v = binaryOrbit(t, p.powerDir),
    length = max(1, v.x * v.x + v.y * v.y)
  for (const z of G.zs) {
    if (z.hp <= 0) continue
    const dx = z.x - x,
      dy = z.y - y
    const k = clamp((dx * v.x + dy * v.y) / length, -1, 1)
    // A gentle pull toward the beam, with stronger gravity just before collision.
    if (!z.boss) {
      const pull = t > 4.45 ? 0.069 : 0.038
      z.x += clamp((v.x * k - dx) * pull, -6, 6)
      z.y += clamp((v.y * k - dy) * pull, -6, 6)
    }
    const core = min(hypot(dx - v.x, dy - v.y), hypot(dx + v.x, dy + v.y)) < z.r + 65
    if (!core && hypot(dx - v.x * k, dy - v.y * k) > z.r + 21) continue
    z.slow = max(z.slow || 0, 0.8)
    damage(z, (core ? 79 : 46) * d)
  }
}
/* SIM END */
function quasarBody(f, run, blink) {
  return sprite('quasar' + [f, run, blink], 58, 62, () => {
    const a = (f * TAU) / 8
    // One continuous star field, clipped to his silhouette.
    for (const side of [-1, 1]) {
      const step = run ? round(4 * sin(a) * side) : 0
      const x = side * 7 + step
      box(x - 5, -15, 10, 13 + min(0, step), '#393284')
      oval(x + 1, -4 + min(0, step), 6, 3, '#7562ee')
      box(x - 3, -11, 7, 8 + min(0, step), '#251868')
    }
    oval(0, -18, 13, 12, '#845afe')
    oval(0, -17, 12, 11, '#221454')
    oval(0, -36, 17, 16, '#93efff')
    oval(-1, -36, 16, 16, '#bb85ff')
    oval(1, -35, 15, 15, '#25144e')
    oval(2, -34, 14, 13, '#090b32')
    ctx.globalCompositeOperation = 'source-atop'
    glow(-10, -43, 20, '#8851ff')
    glow(13, -26, 14, '#236dff')
    glow(-7, -14, 13, '#fc49dd')
    for (let j = 0; j < 66; j++) {
      const x = ((j * 17) % 33) - 16,
        y = -3 - ((j * 29) % 49)
      if (y > -40 && y < -28) continue
      box(x, y, 1, 1, j % 3 ? '#8cb3ff' : '#fffaff')
    }
    for (let j = 0; j < 24; j++) {
      const x = j - 13,
        y = -42 - x * 0.44 + sin(a + j * 0.25)
      box(x, y, 2, 2, j % 4 ? '#9866f2' : '#f3abff')
    }
    ctx.globalCompositeOperation = 'source-over'
    star(-8, -43, 2, white)
    star(9, -46, 1, white)
    star(-4, -25, 1, '#83faff')
    for (const side of [-1, 1]) {
      const x = 2 + side * 7,
        c = side < 0 ? '#ff8dfa' : '#72ffff'
      glow(x, -34, 8, c + '88')
      if (blink) box(x - 3, -33, 7, 1, white)
      else {
        oval(x, -34, 3, 4, c)
        oval(x, -34, 2, 3, white)
        box(x - 4, -35, 9, 1, white)
      }
    }
  })
}
// Transform the two hand anchors with the weapon so they stay connected
// through vertical aim, facing changes and recoil. Draw sleeves behind it.
function quasarPose(x, y, s, dir, angle, kick, tier, skin, id) {
  const shadow = id === 22
  const a = angle - 0.024 * kick,
    c = cos(a),
    v = sin(a)
  const art = paintWeapon(tier ? gunSprite(tier, true) : caster(id), skin)
  const k = tier ? 1.08 : 1.16,
    ox = (id === 23 ? 9 : 2) + abs(v) * (id === 23 ? 10 : 17) - kick * c,
    oy = (id === 23 ? -9 : -14) - kick * v
  const element = id === 18 || id === 19 || id >= 23
  const trim = id === 23 ? '#5e2c25' : element ? heroes[id].light : shadow ? '#ffffff' : '#a68afe',
    fill = element ? heroes[id].dark : shadow ? '#000000' : '#2f236d'
  ctx.save()
  ctx.translate(screenPixel(x), screenPixel(y))
  ctx.scale(s * dir, s)
  // The number reads left to right even when the player turns.
  if (id === 23) {
    ctx.save()
    ctx.translate(-1, -24)
    ctx.scale(dir, 1)
    box(-3, -1, 6, 9, white)
    box(-4, 0, 8, 7, white)
    const violet = '#3b297d'
    box(-2, 0, 4, 1, violet)
    box(-3, 1, 2, 5, violet)
    box(-2, 3, 4, 1, violet)
    box(1, 4, 2, 2, violet)
    box(-2, 6, 4, 1, violet)
    ctx.restore()
  }
  const hands = []
  for (const side of [1, -1]) {
    const dx = (side === 1 ? 10.5 : 1.8) * k,
      dy = (side === 1 ? -0.3 : 0.8) * k
    const X = ox + c * dx - v * dy,
      Y = oy + v * dx + c * dy
    const ex = side === 1 ? max(14, X - 3) : min(-6, (X - 24) / 2)
    const ey = side === 1 ? clamp(Y + 4, -17, -9) : clamp(Y + 2, -13, -9)
    if (id === 23) {
      const sleeve = side < 0
      for (const [r, col] of [
        [4, '#432632'],
        [3, '#a15b3a'],
      ]) {
        const shoulder = side * 12
        line(shoulder - r, -22 - r, ex - r, ey - r, col, 2 * r + 1)
        oval(shoulder, -22, r, r, col)
        const fabric = sleeve ? (r === 4 ? '#aaaac1' : '#fcfcff') : col
        line(ex - r, ey - r, X - r, Y - r, fabric, 2 * r)
        oval(ex, ey, r, r, fabric)
      }
      box(side * 12 - 2, -23, 4, 1, '#e4a373')
      box(side * 12 - 2, -21, 3, 2, '#583338')
      box(side * 12, -20, 2, 3, '#744039')
      if (sleeve) line(ex - 2, ey - 3, X - 2, Y - 3, '#e4eaff', 2)
      else {
        box(ex - 1, ey - 2, 3, 1, '#5c3530')
        box(ex - 2, ey, 3, 2, '#75403a')
        box(X - 3, Y - 3, 2, 6, '#ffdc47')
      }
      hands.push([X, Y, side])
      continue
    }
    if (id === 27 || id === 28) {
      // Connect the wide upper arms to the moving grip, including vertical aim.
      const bone = id === 27,
        bend = side * (bone ? 28 : 26),
        joint = -20
      for (const [r, col] of bone
        ? [
            [3, '#211942'],
            [2, '#50e5d5'],
            [1, white],
          ]
        : [
            [4, '#c5540a'],
            [3, '#ffb616'],
            [1, '#fff592'],
          ]) {
        line(bend - r, joint - r, ex - r, ey - r, col, 2 * r + 1)
        line(ex - r, ey - r, X - r, Y - r, col, 2 * r + 1)
        oval(ex, ey, r, r, col)
      }
      hands.push([X, Y, side])
      continue
    }
    for (const [r, col] of [
      [4, trim],
      [3, fill],
    ]) {
      line(side * 11 - r, -18 - r, ex - r, ey - r, col, 2 * r + 1)
      line(ex - r, ey - r, X - r, Y - r, col, 2 * r + 1)
      oval(ex, ey, r, r, col)
      oval(side * 11, -18, r, r, col)
    }
    hands.push([X, Y, side])
  }
  ctx.save()
  ctx.translate(ox, oy)
  ctx.rotate(a)
  ctx.scale(k, k)
  blit(art, -art.width / 2, 3 - art.height)
  if (skin && sets[skin - 1]) star(16, -6, 2, chroma(skin, 2))
  ctx.restore()
  for (const [u, w, side] of hands) {
    oval(u, w, 3.4, 3, trim)
    oval(u, w, 2.4, 2, id === 23 ? '#c47440' : element ? heroes[id].color : shadow ? '#000000' : '#7553e1')
    if (!shadow) box(u - 1, w - 1, 3, 1, element ? white : side === 1 ? '#85ffff' : '#ffb1fa')
  }
  ctx.restore()
}
const nebulaFrames = []
function quasarAura(x, y, s, t) {
  const f = floor(t * 24) % 96
  const disk = (nebulaFrames[f] ??= make(212, 136, () => {
    ctx.translate(106, 68)
    const a = (f * TAU) / 96
    glow(0, 0, 61, '#6839ffca')
    for (let arm = 0; arm < 3; arm++) {
      const c = ['#fc52eb', '#4eefff', '#997bff'][arm]
      for (let j = 0; j < 78; j++) {
        const r = 9 + j,
          u = (arm * TAU) / 3 + a + j * 0.044
        const X = r * cos(u),
          Y = r * 0.46 * sin(u) - X * 0.27
        box(X - 6, Y - 5, 13, 11, c + '15')
        box(X - 3, Y - 2, 7, 5, c + '4d')
        box(X, Y, 3, 2, j % 6 ? c : white)
        box(X + sin(j * 78) * 8, Y + cos(j * 123) * 9, 2, 2, c)
        if (j % 13 === 0) star(X, Y, 2, white)
      }
    }
    for (let i = 0; i < 36; i++) {
      const u = i * 2.4 - a,
        r = 45 + ((i * 17) % 43)
      const X = r * cos(u),
        Y = r * 0.5 * sin(u) - X * 0.22
      if (i % 7 === 0) {
        glow(X, Y, 13, i % 2 ? '#38faffba' : '#ff68ffca')
        star(X, Y, 5 + round(2 * sin(a * 3 + i)), white)
      } else star(X, Y, 1, i % 3 ? '#a8ffff' : '#f9cbff')
    }
  }))
  blit(disk, x - 106 * s, y - 68 * s, s)
}
const quasarAtlas = new Map()
function starDisk(x, y, s, t, style) {
  const f = floor(t * 18) % 40,
    key = style * 40 + f
  if (!quasarAtlas.has(key))
    quasarAtlas.set(
      key,
      make(150, 114, () => {
        const a = (f * TAU) / 40,
          hero = style === 0,
          c = style === 1 ? '#44efff' : '#ff53dd'
        ctx.translate(75, 57)
        glow(0, 0, 58, '#7633fad1')
        glow(0, 0, 39, c + 'ad')
        // Rotate three spiral arms around a tilted accretion disk.
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 39; j++) {
            const u = (i * TAU) / 3 + a + j * 0.082,
              r = 6 + j * 1.33
            const px = r * cos(u),
              py = r * sin(u) * 0.63 - px * 0.4
            const shade = [c, '#9776ff', '#69eaff'][i]
            box(px - 4, py - 3, 8, 7, shade + '32')
            box(px, py, 3, 2, j % 7 ? shade : white)
            if (j % 7 === 0) star(px, py + sin(i + j) * 7, j % 2 ? 2 : 3, white)
          }
        }
        for (const side of [-1, 1]) {
          ctx.save()
          ctx.rotate(side * 0.45)
          ring(0, 0, 56, side === 1 ? '#eb83ff' : '#77faff', 0.36)
          const u = a + side * 2,
            X = 56 * cos(u),
            Y = 20 * sin(u)
          oval(X, Y, 6, 6, '#371a64')
          oval(X, Y - 1, 5, 5, side === 1 ? '#ff60d2' : '#36bdff')
          line(X - 8, Y + 2, X + 8, Y - 2, '#ffeeaa', 2)
          star(X - 2, Y - 3, 2, white)
          ctx.restore()
        }
        if (!hero) {
          ring(0, 0, 16, c, 1, 3)
          oval(0, 0, 14, 14, '#10072e')
          ring(0, 0, 14, white, 1, 2)
          line(-24, 5, 24, -6, c, 3)
          star(0, 0, 8, white)
        }
      }),
    )
  blit(quasarAtlas.get(key), x - 75 * s, y - 57 * s, s)
}
function drawGalaxies(q, t) {
  const x = W / 2,
    y = H / 2
  if (t < 6.25) {
    const v = binaryOrbit(t, q.powerDir)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(atan2(v.y, v.x))
    const r = hypot(v.x, v.y)
    for (const [h, c] of [
      [29, '#7541ff35'],
      [13, '#f952ed69'],
      [5, '#73eaff'],
      [2, white],
    ])
      box(-r, -h / 2, 2 * r, h, c)
    for (let i = 0; i < 14; i++)
      star(r * (2 * ((i / 14 + t * 0.75) % 1) - 1), sin(i + t * 6) * 10, 2, white)
    ctx.restore()
    const s = min(reducedFX ? 1 : 1.3, t * 3) * (1 + 0.09 * sin(t * 6))
    starDisk(x + v.x, y + v.y, s, t, 1)
    starDisk(x - v.x, y - v.y, s, t, 2)
  } else {
    const r = clamp((t - 6.25) / 1.75, 0, 1),
      d = hypot(x, y)
    ctx.save()
    ctx.globalAlpha *= 1 - r
    glow(x, y, 180, '#b548ffdd')
    for (let i = 0; i < 28; i++) {
      const a = (i * TAU) / 28 + t * 0.37
      const l = (0.09 + r) * (i % 2 ? 0.67 : 1) * d
      line(
        x + cos(a) * l * 0.68,
        y + sin(a) * l * 0.68,
        x + cos(a) * l,
        y + sin(a) * l,
        i % 2 ? '#ff9bfd' : '#75faff',
        2,
      )
      star(x + cos(a) * l, y + sin(a) * l, 4, white)
    }
    ring(x, y, (0.08 + r) * d, '#cd94ff', 1, 3)
    ring(x, y, (0.1 + r) * d, '#90fffe', 1, 2)
    starDisk(x, y, 1.5 + r, t, 2)
    ctx.restore()
  }
}
