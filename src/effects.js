const tags = new Map()
function playerLabel(str, x, y, s, c) {
  if (document.fonts.status !== 'loaded') return label(str, x, y, s, c)
  const key = c + '_' + s + '_' + str
  let plate = tags.get(key)
  if (!plate) {
    if (tags.size > 150) tags.clear()
    ctx.font = s + 'px Game,monospace'
    const width = ceil(ctx.measureText(str).width / 2) + 4
    plate = make(width * 2, s + 9, () => label(str, width, s + 2, s, c))
    tags.set(key, plate)
  }
  ctx.drawImage(plate, screenPixel(x - plate.width / 2), screenPixel(y - s - 2))
}
function label(str, x, y, s, c = white) {
  ctx.font = s + 'px Game,monospace'
  ctx.lineWidth = 2.7
  ctx.lineJoin = 'round'
  ctx.textAlign = 'center'
  ctx.strokeStyle = ink
  ctx.fillStyle = c
  ctx.strokeText(str, round(x), round(y))
  ctx.fillText(str, round(x), round(y))
}
const cashIcon = drawIcon('coin'),
  gems = drawIcon('gem'),
  hearts = drawIcon('heart')
function drawFX(a, weight = 1) {
  let { type, x, y, u, v, l, c } = a
  ctx.globalAlpha = min(1, l * (type === 'txt' ? 4 : 8))
  if (
    weight < 1 &&
    (type === 'streak' || type === 'spark' || type === 'ring' || type === 'shock' || type === 'finish')
  )
    ctx.globalAlpha *= weight
  if (type === 'tracer') {
    line(x - a.dx * 0.044, y - a.dy * 0.044, x, y, c, 3)
    line(x - a.dx * 0.027, y - a.dy * 0.027, x, y, white, 1)
    star(x, y, 2, white)
  }
  if (type === 'field') drawField(a)
  if (type === 'shade') {
    let r = (0.28 - l) * 80
    line(x - r, y - r - 10, x + r, y + r - 10, '#ae79ff', 4)
    line(x + r, y - r - 10, x - r, y + r - 10, white, 2)
  }
  if (type === 'finish') finisher(x, y, a.i, 1 - l / 0.49)
  if (type === 'comet' || type === 'leaf') extraFX(a)
  if (type === 'shock') {
    let z = l / 0.32
    glow(x, y, a.r, c + 'c0')
    if (z > 0.45) {
      oval(x, y, a.r * (z - 0.45), a.r * (z - 0.45), '#fff6a5ad')
      star(x, y, round(a.r * z * 0.56), white)
    }
  }
  if (type === 'streak') {
    let f = 1 - l / 0.25
    line(x + a.vx * f, y + a.vy * f, x + a.vx * (f + 0.22), y + a.vy * (f + 0.22), c, 2)
  }
  if (type === 'poof') {
    let r = 1 - l / 0.19
    ctx.globalAlpha = 0.82 - r * 0.78
    stamp(
      monster(a.id, 1),
      x - a.dir * r * 9,
      y - 10 * sin(r * 3.142),
      a.s * (1 - r * 0.56),
      a.dir,
      -0.76 * r,
    )
  }
  if (type === 'spark') box(x, y, a.size, a.size, c)
  if (type === 'txt') label(a.str, x, y, 13, c)
  if (type === 'ring') ring(x, y, a.r * sqrt(max(0, 1 - a.l / a.life)), c, 0.91, 2)
  if (type === 'heaven') heavenLight(x, y, l)
  if (type === 'siege') {
    ctx.save()
    ctx.globalAlpha *= min(1, l * 10)
    line(x - 5, y - 5, u - 5, v - 5, '#ff3542a8', 10)
    line(x - 3, y - 3, u - 3, v - 3, '#ff9e19', 6)
    line(x - 1, y - 1, u - 1, v - 1, '#fffbea', 3)
    ctx.restore()
  }
  if (type === 'ray') {
    if (a.element) {
      const d = hypot(x - u, y - v)
      for (let i = 18; i < d; i += 26) {
        const px = x + ((u - x) * i) / d,
          py = y + ((v - y) * i) / d
        if (px < 0 || py < 0 || px > W || py > H) break
        if (a.element === 19) flame(px, py, 11, 4, time * 7 + i)
        else star(px, py, 5, heroes[a.element].light)
      }
    }
    line(x - 2, y - 2, u - 2, v - 2, a.element ? c + '88' : '#168bff80', 5)
    line(x - 1, y - 1, u - 1, v - 1, c, 3)
    line(x, y, u, v, '#fff')
  }
  if (type === 'bolt') {
    for (let i = 1; i <= 7; i++) {
      let X = i === 7 ? u : a.x + ((u - a.x) * i) / 7 + rand(-4, 4),
        Y = i === 7 ? v : a.y + ((v - a.y) * i) / 7 + rand(-6, 6)
      line(x - 1, y - 1, X - 1, Y - 1, c, 3)
      line(x, y, X, Y, '#fff')
      x = X
      y = Y
    }
  }
  if (type === 'flash') {
    glow(x, y, 15, c + '88')
    x += cos(a.t) * 4
    y += sin(a.t) * 4
    star(x, y, 5, c)
    oval(x, y, 3, 3, '#ffb92d')
    star(x, y, 3, '#fffbb3')
  }
  if (type === 'train') {
    for (let i = 0; i < W / 76; i++) {
      let u = W * ((l / 0.45) * 2 - 1) + i * 78
      box(u, y - 27, 76, 44, '#252138')
      box(u + 2, y - 25, 72, 40, '#60637e')
      box(u + 3, y - 23, 70, 27, '#978fa1')
      stripes(u + 3, y + 6, 70, 5)
    }
  }
  ctx.globalAlpha = 1
}
// The wisp uses the same feet position and color on every screen.
function drawGhost(q, local) {
  const a = time * 3.9 + q.slot,
    x = q.x,
    y = q.y - 20 + sin(a) * 2,
    c = partyColors[q.slot] || '#80efff'
  ctx.save()
  oval(x, q.y + 1, 12, 3, '#14113c50')
  glow(x, y, 23, '#8afaff69')
  ring(x, y - 16, 7, c, 0.34, 1)
  for (let i = 0; i < 5; i++) {
    const f = (time * 0.7 + i * 0.2) % 1
    ctx.globalAlpha = 1 - f
    star(x + sin(f * 7 + i) * 12, y + 14 - 15 * f, 1, '#bdffff')
  }
  ctx.globalAlpha = 0.9
  for (let i = 0; i < 2; i++) {
    const fill = i ? '#bef8ff' : '#30295c',
      w = 10 - i * 2
    oval(x, y - 3, w, w, fill)
    box(x - w, y - 3, 2 * w, 10 - i * 2, fill)
    for (let j = 0; j < 3; j++)
      box(x - 10 + 7 * j + i * 2, y + 2, 6 - i * 3, 8 - i * 2 + round(2 * sin(a + j)), fill)
  }
  box(x - 7, y - 6, 14, 7, '#67c9ef')
  box(x - 5 + q.dir, y - 5, 3, 4, '#1e2144')
  box(x + 2 + q.dir, y - 5, 3, 4, '#1e2144')
  box(x - 6, y, 3, 1, '#ee9aba')
  box(x + 4, y, 3, 1, '#ee9aba')
  star(x + 7, y - 9, 2, '#fff')
  if (local) poly(c, x - 4, y + 14, x + 4, y + 14, x, y + 18)
  ctx.restore()
}
function render() {
  ctx.save()
  if (!reducedFX && G.shake > 0) {
    const amount = isGuest() ? min(1.3, G.shake * 0.5) : G.shake
    ctx.translate(round(rand(-amount, amount)), round(rand(-amount, amount)))
  }
  arena()
  if (G.duel) duelCourt()
  const dark = G.night === 'blackout'
  const lights = dark ? lamps() : null
  const mask = dark ? drawBlackout(lights) : null
  if (G.night === 'bloodmoon') drawBloodmoon()
  const players = [p, ...G.friends]
  if (!G.duel) trackCasts(players)
  for (let h of G.danger) {
    let { x, y, r, t } = h,
      q = 1 - t / h.life
    if (h.type === 'charge') {
      ctx.globalAlpha = 0.33
      line(x - r, y - r, x - r + h.tx * 186, y - r + h.ty * 186, '#ff374b', r * 2)
      ctx.globalAlpha = 1
    } else if (h.type === 'rail') {
      box(0, y - r, W, r * 2, '#ff233d80')
      box(0, y - r, W, 2, '#ff3245')
      box(0, y + r, W, 2, '#ff3245')
      label(G.boss?.id === 7 ? 'DODGE!' : 'TRAIN!', W / 2, y + 5, 16)
    } else {
      oval(x, y, r, r, '#f7154055')
      ring(x, y, r, '#d51828', 1, 2)
      ring(x, y, r * 0.97 * q, '#fff895', 1, 2)
      label('!', x, y + 6, 20, '#fff383')
    }
  }
  for (let o of G.orbs) {
    let j = sin(G.t * 5 + o.x) * 1.9
    oval(o.x, o.y + 2, 6, 2, '#291c3d44')
    glow(o.x, o.y - 5, 13, o.med ? '#ff657774' : '#39ecff77')
    blit(o.med ? hearts : gems, o.x - 5, o.y - 10 + j)
  }
  for (let a of G.bits)
    if (a.type === 'ghost') {
      ctx.globalAlpha = a.l * 2
      stamp(person(sel, 2, true, false), a.x, a.y, G.duel ? duelScale(sel) : 1, a.f)
      ctx.globalAlpha = 1
    }
  for (let b of G.builds) drawBuild(b)
  if (G.mission) drawJob(G.mission)
  for (const q of players) if (q.hp > 0 && !q.ghost) drawAura(q.aura, q.x, q.y, 0.83, time)
  let sorted = G.zs.concat(players).sort((a, b) => a.y - b.y)
  for (let z of sorted) {
    if (z === p || z.human || z.maxhp == null) {
      if (z.human && (z.hp <= 0 || z.ghost) && G.coop && !G.duel) {
        drawGhost(z, z === p)
        continue
      }
      if (z.human && z.hp <= 0) {
        oval(z.x, z.y, 14, 5, '#15122b99')
        blit(hearts, z.x - 6, z.y - 14)
        label('DOWN', z.x, z.y - 19, 11, '#ffafad')
        continue
      }
      let main = z === p,
        s = G.duel ? duelScale(main ? sel : z.id) : main || z.human ? 1 : 0.86
      oval(z.x, z.y + 1, G.duel ? 15 : 15 * s, G.duel ? 5 : 5 * s, '#180e2d75')
      if (main) {
        ring(p.x, p.y + 1, 15, G.duel ? duelColors[p.slot] : '#ffdc51', 0.33)
        if (p.inv > 0 && G.t > 1.32 && floor(p.inv * 14) % 2) ctx.globalAlpha = 0.58
      }
      hero(
        main ? sel : z.id,
        z.x,
        z.y,
        s,
        (z.step ?? p.step) + 1,
        z.dir,
        z.move ?? p.move,
        z.face,
        z.kick * 2,
        z.colossus ? -99 : z.human ? z.tier : 0,
        z.skin || 0,
      )
      ctx.globalAlpha = 1

      if (z.hat) drawHat(z.hat, z.x, z.y, s, time, main ? sel : z.id)
      if (z.pet) {
        const q = petPoint(z)
        paintPet(z.pet, q.x, q.y, 0.86, time)
      }
      if (main) {
        let x = clamp(p.x, 35, W - 35),
          y =
            p.y -
            s *
              (sel === 28
                ? 113
                : sel >= 27
                  ? 104
                  : sel >= 25
                    ? 88
                    : sel >= 21
                      ? 74
                      : p.hat || sel >= 18
                        ? 59
                        : 46)
        if (!party && y > 33 && G.intro < 0.1) leveledName(p.name || saved.name, x, y, 11, '#fffbd8')
        poly(
          G.duel ? duelColors[p.slot] : party ? partyColors[p.slot] : sun,
          p.x - 3,
          y + 1,
          p.x + 4,
          y + 1,
          p.x,
          y + 5,
        )
      }
    } else if (!mask || lights.some((lamp) => inLamp(lamp, z.x, z.y - 12 * z.scale))) {
      if (mask) {
        ctx.save()
        ctx.clip(mask)
      }
      zombie(z)
      if (mask) ctx.restore()
    }
  }
  drawLoot()
  for (const q of players) recallFlash(q)
  if (G.practice) practiceMarker()
  for (const f of G.fields || []) drawField(fieldArt(f))
  for (let s of G.shots) {
    let x = s.x,
      y = s.y - 9
    if (floorPreset.image && !s.enemy) {
      line(x, y, x - s.vx * 0.021, y - s.vy * 0.021, ink, 4)
      oval(x, y, 4, 4, ink)
    }
    if (s.enemy) {
      oval(x, y, 5, 5, '#461531')
      oval(x, y, 4, 4, s.c)
      oval(x - 1, y - 1, 2, 2, '#fffadc')
    } else if (reducedFX) {
      box(x - 3, y - 3, 6, 6, s.c || sun)
      box(x - 1, y - 1, 2, 2, white)
    } else if (s.tier < 0) {
      drawArcadeShot(s, x, y)
      if (s.element && heroes[s.element]) elementalShot(s, x, y)
    } else if (s.element && heroes[s.element]) elementalShot(s, x, y)
    else {
      let c = s.c || sun
      if (s.skin && sets[s.skin - 1]) {
        c = chroma(s.skin)
        for (let k = 1; k <= 4; k++) {
          let d = k * 0.012
          line(
            x - s.vx * d,
            y - s.vy * d,
            x - s.vx * (d - 0.013),
            y - s.vy * (d - 0.013),
            chroma(s.skin, k),
            2,
          )
        }
      }
      let sz = s.tier >= 8 ? 6 : s.tier === 5 ? 4 : 2
      line(x, y, x - s.vx * 0.041, y - s.vy * 0.041, c + '62', 4)
      line(x, y, x - s.vx * 0.029, y - s.vy * 0.029, c, 2)
      if (sz > 2) {
        glow(x, y, 19, c + 'b7')
        oval(x, y, sz, sz, c)
      }
      star(x, y, sz, white)
    }
  }
  // Fade only overlapping accents, keeping health, aim, warnings and projectiles crisp.
  const fxWeight = clamp(1 - (G.bits.length - 82) / 630, 0.62, 1)
  let sparks = reducedFX ? 12 : busyScreen ? 95 : 420
  for (let a of G.bits) {
    if (reducedFX && ['finish', 'poof', 'streak', 'ghost', 'flash'].includes(a.type)) continue
    if ((a.type === 'spark' || a.type === 'streak') && --sparks < 0) continue
    if (
      mask &&
      (a.type === 'poof' ||
        (a.type === 'txt' && (a.str === 'ELITE!' || a.str === '+' || a.str.endsWith('!'))))
    ) {
      ctx.save()
      ctx.clip(mask)
      drawFX(a, fxWeight)
      ctx.restore()
    } else drawFX(a, fxWeight)
  }
  if (party) partyLabels()
  if (G.place && G.cursor) drawBuild(proposed(G.cursor), true)
  else if ((aim || look) && !G.place && scene === 'play') {
    let a = aim || look
    ring(a.x, a.y, 7, ink, 1, 2)
    ring(a.x, a.y, 7, white)
    star(a.x, a.y, 2, '#ff5040')
  }
  if (trigger?.stick) {
    let x = p.x + cos(trigger.a) * 43,
      y = p.y - 10 + sin(trigger.a) * 43
    ring(x, y, 5, white)
    star(x, y, 2, sun)
  }
  if (stick && touch) {
    ctx.globalAlpha = 0.6
    oval(stick.x, stick.y, 24, 24, ink)
    ring(stick.x, stick.y, 24, white)
    let d = max(1, hypot(stick.dx, stick.dy) / 20)
    oval(stick.x + stick.dx / d, stick.y + stick.dy / d, 10, 10, white)
    ctx.globalAlpha = 1
  }
  if (G.red > 0) {
    let g = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, W / 2)
    g.addColorStop(0, '#ff183700')
    g.addColorStop(1, '#ff1837bb')
    ctx.globalAlpha = G.red
    box(0, 0, W, H, g)
  }
  ctx.restore()
}

// Keep a single pre-rendered bubble per speaker. Only public match chat
// comes through receiveChat. The messages inbox never feeds this renderer.
function matchSpeechArt(body, c) {
  const maxWidth = 130
  const lines = ['']
  ctx.font = '12px Game,monospace'
  const fits = (s) => ctx.measureText(s).width <= maxWidth
  for (const word of body.trim().split(/\s+/u)) {
    const current = lines.at(-1)
    if (current && fits(current + ' ' + word)) {
      lines[lines.length - 1] += ' ' + word
      continue
    }
    if (current) lines.push('')
    for (const ch of word) {
      if (!fits(lines.at(-1) + ch)) lines.push('')
      lines[lines.length - 1] += ch
    }
  }
  if (lines.length > 4) {
    lines.length = 4
    let tail = Array.from(lines[3])
    while (tail.length && !fits(tail.join('') + '...')) tail.pop()
    lines[3] = tail.join('') + '...'
  }
  const w = 2 * ceil(max(25, ...lines.map((row) => ctx.measureText(row).width)) / 2) + 16,
    h = lines.length * 13 + 9
  return make(w, h + 5, () => {
    box(2, 0, w - 4, h, ink)
    box(0, 2, w, h - 4, ink)
    box(2, 2, w - 4, h - 4, '#fffbee')
    box(2, h - 4, w - 4, 2, c)
    poly(ink, w / 2 - 6, h - 1, w / 2 + 7, h - 1, w / 2, h + 5)
    poly(c, w / 2 - 5, h - 3, w / 2 + 6, h - 3, w / 2, h + 2)
    ctx.textAlign = 'center'
    ctx.fillStyle = ink
    ctx.font = '12px Game,monospace'
    lines.forEach((row, i) => ctx.fillText(row, w / 2, 14 + 13 * i))
  })
}
// Keep the name, message and health bar together. The camera may crop the
// arena on a tablet, so clamp to the current viewport as well as the map.
function speechObstacles(now, zoom) {
  const key = [
    G.lastMessage,
    chatOpen,
    $('peopleHead').getAttribute('aria-expanded'),
    party.viewport,
    scene,
    zoom,
  ].join('|')
  let saved = party.labelSpace
  if (saved?.key === key && now - saved.at < 500) return saved.boxes
  const boxes = []
  const viewX = party.zoom ? innerWidth - party.view : (innerWidth - W * zoom) / 2
  const viewY = party.zoom ? 0 : (innerHeight - H * zoom) / 2
  for (const id of [
    'peopleTools',
    'peopleList',
    'quickMail',
    'chatHead',
    'chats',
    'message',
    'intermission',
  ]) {
    if (id === 'message' && !G.lastMessage) continue
    const el = $(id)
    if (!el || el.hidden) continue
    const r = el.getBoundingClientRect()
    if (r.width && r.height)
      boxes.push({
        x: ((r.left + r.right) / 2 - viewX) / zoom,
        w: r.width / (2 * zoom),
        top: (r.top - viewY) / zoom,
        bottom: (r.bottom - viewY) / zoom,
      })
  }
  party.labelSpace = { key, at: now, boxes }
  return boxes
}
function partyLabels() {
  const used = [],
    speaking = party.speech,
    now = performance.now()
  const scale = party.zoom || 0
  const vw = scale ? min(W, party.view / scale) : W,
    vh = scale ? min(H, innerHeight / scale) : H
  const left = clamp(p.x - vw / 2, 0, W - vw),
    top = clamp(p.y - vh / 2, 0, H - vh)
  const players = [p, ...G.friends].sort((a, b) => a.slot - b.slot)
  const hud = speaking?.size ? speechObstacles(now, scale || min(innerWidth / W, innerHeight / H)) : []
  ctx.font = '11px Game,monospace'
  for (const q of players) {
    const c = G.duel ? duelColors[q.slot] : partyColors[q.slot],
      name = crownName(q.name || 'Player')
    let speech = speaking?.get(q.slot)
    if (
      speech &&
      (q.name !== speech.name || now - speech.start >= speech.life || (party.muted && q !== p))
    ) {
      speaking.delete(q.slot)
      speech = null
    }
    const art = speech ? (speech.art ??= matchSpeechArt(speech.text, c)) : null
    const w = max(16, ctx.measureText(name).width / 2 + 22, (art?.width || 0) / 2)
    const up = 13 + (art?.height || 0),
      bottom = top + vh - 9
    const ceiling = top + (art ? 34 : 15) + up
    const anchor =
      q.y -
      (G.duel ? duelScale(q.id) : 1) *
        (q.ghost
          ? 46
          : q.id === 28
            ? 113
            : q.id >= 27
              ? 104
              : q.id >= 25
                ? 88
                : q.id >= 21
                  ? 74
                  : q.hat || q.id >= 18
                    ? 59
                    : 46)
    let x = clamp(q.x, left + w + 2, left + vw - w - 2),
      y = anchor
    if (!art && y < ceiling) y = q.y + 17
    if (art && (q.x < left - 15 || q.x > left + vw + 15 || q.y < top || q.y > top + vh + 40)) continue
    const base = x
    // Look for a free spot above the speaker first. At the top edge,
    // move the entire stack beside them with a short pointer.
    let best = Infinity
    const trySpot = (cx, cy) => {
      const xx = clamp(cx, left + w + 2, left + vw - w - 2),
        yy = clamp(cy, ceiling, bottom)
      let cost = abs(xx - q.x) + abs(yy - anchor)
      // Prefer the side away from teammates so a shifted name never looks
      // like it belongs to the player standing next to the speaker.
      if (art)
        for (const other of players) {
          if (other !== q && abs(xx - other.x) < abs(xx - q.x) && abs(other.y - q.y) < 100) cost += 145
        }
      if (art)
        for (const r of hud)
          if (abs(xx - left - r.x) < w + r.w + 3 && yy - top + 8 > r.top && yy - top - up < r.bottom + 3)
            cost += 1000
      for (const r of used)
        if (abs(xx - r.x) < w + r.w + 3 && yy + 8 > r.top && yy - up < r.bottom) cost += 800
      if (art)
        for (const o of players)
          if (abs(xx - o.x) < w + 15 && yy + 6 > o.y - (o.id >= 18 ? 59 : 44) && yy - up < o.y + 4)
            cost += 210
      if (cost < best) {
        best = cost
        x = xx
        y = yy
      }
    }
    trySpot(x, y)
    if (best >= 200) {
      for (const other of used) trySpot(base, other.top - 9)
      for (const d of [-1, 1]) {
        trySpot(q.x + d * (w + 20), anchor)
        for (const r of used) trySpot(r.x + d * (w + r.w + 4), anchor)
      }
      if (art)
        for (const r of hud) {
          if (abs(base - left - r.x) > w + r.w + 10 || anchor - up > r.bottom + top + 3) continue
          for (const d of [-1, 1]) {
            trySpot(q.x + d * (w + 20), top + r.bottom + up + 4)
            trySpot(left + r.x + d * (w + r.w + 5), anchor)
          }
          trySpot(base, top + r.bottom + up + 4)
        }
      trySpot(base, q.y + up + 10)
    }
    if (abs(x - q.x) > 7 || abs(y - anchor) > 5)
      line(q.x + clamp(x - q.x, -15, 15), q.y - (q.ghost ? 30 : q.id >= 18 ? 49 : 35), x, y - 4, c)
    used.push({ x, w, top: y - up, bottom: y + 8 })
    leveledName(q.name || 'Player', x, y, 11, c)
    if (q !== p && q.maxhp) {
      box(x - 13, y + 2, 26, 4, ink)
      box(x - 12, y + 3, (24 * q.hp) / q.maxhp, 2, c)
    }
    if (art) {
      const elapsed = now - speech.start,
        m = min(1, elapsed / 130)
      ctx.save()
      ctx.globalAlpha = min(1, (speech.life - elapsed) / 325)
      blit(art, x - art.width / 2, y - 13 - art.height + 3 * (1 - m) ** 2)
      ctx.restore()
    }
  }
}
