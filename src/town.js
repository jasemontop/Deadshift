const town = { mode: '', zone: 'lobby', x: 300, y: 262, dir: 1, camera: 0, crowd: [], lesson: 0, next: 0 }
const inTown = () => town.mode && scene === 'home' && !blocked
const townBounds = () =>
  town.zone === 'shop'
    ? { left: 48, right: 552, bottom: 303, edge: 0 }
    : { left: -375, right: 975, bottom: 397, edge: 420 }
const walking = () => inTown() && town.mode !== 'inventory' && $('veil').hidden && !party
const atStand = () =>
  town.zone === 'lobby' && near(town, keeperPlace(), 47)
    ? keeperPlace()
    : stands().find((s) => abs(s.x - town.x) < 56 && town.y < 231)
function initTown() {
  icons.house = [
    '.....y.....',
    '....yyy....',
    '...yyyyy...',
    '..yyyyyyy..',
    '.yyyyyyyyy.',
    'yyyyyyyyyyy',
    '.wwwwwwwww.',
    '.wwwdddwww.',
    '.wwwdddwww.',
    '.wwwdddwww.',
  ]
  icons.party = [
    '...ww..pp...',
    '..wwwwpppp..',
    '..wwwwpppp..',
    '...ww..pp...',
    '............',
    '.wwwwwwpppp.',
    'wwwwwwwwpppp',
    'wwwwwwwwpppp',
  ]
  html(
    'dock',
    '<button id="townTab" class="pixel">' +
      icon('house') +
      'Lobby</button><button id="mapsTab" class="pixel">' +
      icon('map') +
      'Maps</button><button id="squadTab" class="pixel">' +
      icon('party') +
      'Parties</button><button id="run" class="pixel gold">' +
      icon('play', 3.3) +
      ' PLAY</button>',
  )
  $('run').before($('adminDoor'))
  for (let [id, sym] of [
    ['board', 'ranks'],
    ['prefs', 'gear'],
    ['expand', 'full'],
  ])
    html(id, icon(sym, 3.3))
  $('expand').hidden = $('full').hidden
  $('townTab').onclick = () => setTab('lobby')
  html('exitMarket', icon('close', 2.75))
  $('exitMarket').onclick = exitTownScreen
  initDaily()
  const starLayout = matchMedia('(max-aspect-ratio: 1/1)')
  function arrangeStars() {
    const b = $('starShortcut')
    if (starLayout.matches) $('socialRow').prepend($('townCash'), b)
    else $('profileName').after($('townCash'), b)
  }
  starLayout.addEventListener('change', arrangeStars)
  arrangeStars()
  html('starShortcut', icon('star', 3.5) + '<span id="starAmount"></span>')
  refreshStars()
  $('starShortcut').onclick = () => trainingPage(true, closeModal)
  $('mapsTab').onclick = () => mapDialog()
  $('squadTab').onclick = partyMenu
  $('run').onclick = () => chooseMode(() => playFromLobby())
  $('guide').onclick = info
  $('indexBtn').onclick = () => showIndex()
  $('indexBtn').textContent = 'Index'
  $('guide').before($('indexBtn'))
  $('changeHero').onclick = survivorShop
  $('board').onclick = () => leaderboard()
  $('expand').onclick = () => $('full').click()
  $('online').onclick = nearbyPlayers
  $('townCash').onclick = () => vault()
  $('prefs').onclick = () => soundSettings()
  $('profileName').onclick = () => {
    if (!localGame) return playerAccount()
    departTown()
    town.mode = ''
    $('home').classList.remove('inTown')
    $('welcome').hidden = false
    $('hub').hidden = true
    resize()
    syncChat()
    $('username').focus()
    $('username').select()
  }
  $('townDash').onpointerdown = (e) => {
    e.preventDefault()
    townDash()
  }
  $('townDash').onclick = (e) => {
    if (!e.detail) townDash()
  }
  $('interact').onclick = () => atStand()?.open()
  if (!localGame && deviceName()) {
    $('username').value = deviceName()
    resumeAccount()
  } else if (!localGame) {
    let last
    try {
      last = sessionStorage.getItem('signedOutName')
      sessionStorage.removeItem('signedOutName')
    } catch {}
    if (isTag(last)) {
      $('username').value = last
      identify(enterTown, 'login', true)
    } else checkSaves()
  } else if (saved.name && saved.name.toLowerCase() !== 'jasem') enterTown()
  window.addEventListener('pagehide', () => {
    if (inTown() && accountReady)
      navigator.sendBeacon(
        networkURL,
        new Blob([JSON.stringify({ op: 'depart', key: device })], { type: 'application/json' }),
      )
  })
}
function enterTown() {
  $('username').blur()
  $('home').classList.add('inTown')
  $('welcome').hidden = true
  $('hub').hidden = false
  refreshProfile()
  setTab('lobby', true)
  if (!saved.visitedPlaza) tourStep(1)
}
function exitTownScreen() {
  setTab(town.mode === 'inventory' ? town.zone : 'lobby', false, town.mode === 'inventory')
}
function setTab(mode, fromHome = false, restore = false) {
  resetInput()
  town.path = null
  town.pointer = null
  town.dashLeft = 0
  $('townDash').hidden = mode !== 'lobby'
  if (!fromHome) fx('pick')
  town.mode = mode
  town.visit = (town.visit || 0) + 1
  if ((town.zone !== mode && mode !== 'inventory') || !town.seen) {
    town.speech = {}
    town.seen = new Map()
    town.after = 0
    town.last = 0
  }
  if (mode !== 'inventory' && !restore) {
    town.zone = mode
    town.x = 300
    town.y = mode === 'lobby' ? 310 : 267
    town.arriving = true
    town.dir = 1
    town.crowd = []
    town.next = 0
  }
  syncChat()
  $('bag').hidden = mode !== 'inventory'
  $('exitMarket').hidden = mode !== 'shop'
  $('rewardTools').hidden = mode !== 'lobby'
  if (mode === 'lobby') refreshDaily()
  if (mode === 'inventory') refreshBag()
  $('townTab').setAttribute('aria-pressed', mode === 'lobby')
  const standBar = $('vendorList')
  standBar.hidden = mode === 'inventory'
  if (!standBar.hidden) {
    html(
      standBar,
      stands()
        .map((s, i) => '<button class="pixel" style="color:' + s.col + '">' + s.title + '</button>')
        .join(''),
    )
    ;[...standBar.children].forEach((b, i) => (b.onclick = stands()[i].open))
  }
  $('hub').classList.toggle('market', town.zone === 'shop')
  if ((town.zone === 'shop' ? 360 : 460) !== H) resize()
  town.camera = townCamera()
  if (mode === 'shop' && town.lesson && town.lesson < 4) tourStep(3)
  else if (town.lesson === 3 && mode === 'lobby') tourStep(2)
  $('tour').hidden = !town.lesson || mode === 'inventory'
  $('interact').hidden = true
}
function tourStep(n) {
  const copy = [
    '',
    touch ? 'Drag to walk. Tap Dash to go faster.' : 'WASD to walk. Space to dash.',
    'Walk to SHOP or tap its sign.',
    'Open DEFENSES and try swapping two slots.',
    'Tap a player to invite them or challenge them to 1v1. Press PLAY for waves!',
  ]
  town.lesson = n
  $('tour').hidden = !n
  if (!n) {
    saved.visitedPlaza = true
    save()
    return
  }
  html(
    'tour',
    '<em>' +
      n +
      '/4</em><span>' +
      copy[n] +
      '</span><button id="skipTour">' +
      (n === 4 ? 'Got it' : 'Skip') +
      '</button>',
  )
  $('skipTour').onclick = () => tourStep(0)
}
function departTown() {
  town.visit++
  town.seen = null
  town.speech = {}
  town.after = 0
  town.stream?.close()
  town.stream = null
  town.streamAt = 0
  if (town.lesson) tourStep(0)
  town.crowd = []
  town.pointer = town.path = null
  town.next = 0
  if (!party) {
    chatClose(true)
    $('chat').hidden = true
  }
  $('invitation').hidden = true
  if (accountReady) callServer('depart').catch(() => {})
}
function townDash() {
  const u = town
  if (!walking() || chatOpen || u.zone !== 'lobby' || time < (u.readyAt || 0) || !$('transit').hidden)
    return
  let [x, y] = moveDir()
  if (!x && !y && u.path) {
    const d = dist(u, u.path)
    if (d > 3) {
      x = (u.path.x - u.x) / d
      y = (u.path.y - u.y) / d
    }
  }
  if (!x && !y) {
    const { left, right } = townBounds()
    x = u.x < left + 35 ? 1 : u.x > right - 35 ? -1 : u.dir
  }
  Object.assign(u, { dashX: x, dashY: y, dashLeft: 170, readyAt: time + 1.25, path: null, streamAt: 0 })
  fx('dash')
}
function townKey(e) {
  if (!walking() || chatOpen) return
  if (['Space', 'ShiftLeft', 'ShiftRight'].includes(e.code) && town.zone === 'lobby') {
    e.preventDefault()
    if (!e.repeat) townDash()
    return
  }
  if (e.code === 'KeyE' && !e.repeat) {
    atStand()?.open()
    return
  }
  if (/^Arrow|^Key[WASD]$/.test(e.code)) {
    keys[e.code] = true
    e.preventDefault()
  }
}
function townPoint(e) {
  const m = point(e)
  m.x += town.camera
  return m
}
function showSpeech(name, body, stamp, age = 0, preview = true) {
  if (!town.seen) town.seen = new Map()
  if (town.seen.get(name) >= stamp) return
  town.seen.set(name, stamp)
  const mine = name === saved.name
  if (!town.muted || mine) chatLine(name, body, mine ? 0 : 1, preview && age < 5500)
  if (age >= 5500 || (town.muted && !mine)) return
  const msg = String(body).slice(0, 72)
  let half, height
  const bubble = make(138, 62, () => {
    ctx.font = '11px Game, monospace'
    const lines = ['']
    for (const ch of msg) {
      if (ctx.measureText(lines.at(-1) + ch).width > 120) lines.push('')
      lines[lines.length - 1] += ch
    }
    const rows = lines.slice(0, 4)
    const w = min(134, ceil(max(...rows.map((s) => ctx.measureText(s).width))) + 12),
      h = 12 * rows.length + 6,
      x = 69 - floor(w / 2),
      y = 55 - h
    half = ceil(w / 2) + 3
    height = h + 9
    box(x - 2, y - 2, w + 4, h + 4, ink)
    box(x, y, w, h, '#fffcec')
    ctx.textAlign = 'center'
    ctx.fillStyle = ink
    rows.forEach((line, i) => ctx.fillText(line, 69, y + 12 + i * 12))
  })
  ;(town.speech ??= {})['@' + name] = { bubble, half, height, until: time + max(0.7, 5.5 - age / 1000) }
}
function drawSpeech(q, taken) {
  const s = town.speech?.['@' + q.name]
  const pos = q.x - town.camera
  if (!s || s.until < time || pos < 1 || pos >= W - 1) return
  const x = clamp(pos, s.half, W - s.half) + town.camera
  let y = q.nameY - 13
  // Keep nearby chatter readable and the tail pointed at the speaker.
  for (let r of taken) {
    if (abs(r.x - x) < s.half + r.half + 2 && y > r.top && y - s.height < r.bottom) y = r.top - 2
  }
  if (y - s.height < 32 || y < q.nameY - 85) return
  taken.push({ x, half: s.half, top: y - s.height, bottom: y })
  const tip = clamp(q.x, x - s.half + 9, x + s.half - 9)
  ctx.globalAlpha = min(1, (s.until - time) * 4)
  blit(s.bubble, x - 69, y - 62)
  poly(ink, tip - 5, y - 6, tip + 5, y - 6, tip, y)
  poly('#fffcec', tip - 4, y - 8, tip + 4, y - 8, tip, y - 3)
  ctx.globalAlpha = 1
}
function guestAt(m) {
  let winner = null,
    best = Infinity
  for (const q of town.crowd) {
    const dx = abs(m.x - q.x),
      dy = m.y - q.y
    const labelHit = dx <= 3.2 * q.name.length + 6 && abs(m.y - q.nameY + 5) <= 7
    if (!labelHit && (dx > 24 || dy < -46 || dy > 6)) continue
    const d = labelHit ? dx * 0.12 : hypot(dx, dy + 20)
    if (d < best) {
      best = d
      winner = q
    }
  }
  return winner
}
function boothAt(m) {
  if (keeperAt(m)) return keeperPlace()
  return stands().find((q) => abs(m.x - q.x) < (town.zone === 'shop' ? 57 : 73) && m.y >= 78 && m.y <= 216)
}
cv.addEventListener('pointerdown', (e) => {
  if (!walking() || e.button !== 0) return
  e.preventDefault()
  if (town.pointer && e.pointerType === 'touch') return
  const m = townPoint(e)
  const guest = guestAt(m)
  if (guest) {
    if (town.crowd.some((q) => q !== guest && near(q, guest, 12))) nearbyPlayers()
    else guestCard(guest)
    return
  }
  const sign = boothAt(m)
  if (sign) {
    sign.open()
    return
  }
  town.pointer = point(e)
  cv.setPointerCapture(e.pointerId)
  const { left, right, bottom } = townBounds()
  town.path = { x: clamp(m.x, left, right), y: clamp(m.y, 207, bottom) }
})
cv.addEventListener('pointermove', (e) => {
  if (!walking()) return
  const a = town.pointer,
    m = townPoint(e)
  cv.style.cursor = guestAt(m) || boothAt(m) ? 'pointer' : 'default'
  if (!a || a.id !== e.pointerId) return
  const b = point(e)
  let dx = b.x - a.x,
    dy = b.y - a.y
  if (hypot(dx, dy) > 5 || stick) {
    town.path = null
    if (e.pointerType === 'touch') {
      moveThumb(a, b, 19)
      stick = a
    } else stick = { ...a, dx, dy }
  }
})
for (let n of ['pointerup', 'pointercancel', 'lostpointercapture'])
  cv.addEventListener(n, (e) => {
    if (town.pointer?.id === e.pointerId) town.pointer = stick = null
  })
function townCamera() {
  // Center the landing pad at spawn and leave room ahead of moving players.
  const { edge } = townBounds()
  const rest = town.zone === 'shop' ? W / 2 - min(54, W * 0.23) : min(105, W * 0.15)
  const center = clamp(300, town.x - rest, town.x + rest)
  return screenPixel(W >= 600 + 2 * edge ? (600 - W) / 2 : clamp(center - W / 2, -edge, 600 + edge - W))
}
function sendTownMotion(u) {
  if (party || !accountReady || document.hidden || blocked) return
  // A socket can be open and still have a stalled downstream. Restore
  // HTTP presence at its normal movement rate while the socket reconnects.
  if (u.stream && performance.now() - u.lastSignal > 3300) {
    const socket = u.stream
    u.stream = null
    u.retryAt = time + 2
    u.next = 0
    socket.close()
  }
  const change = u.wasMoving !== u.run || u.sentZone !== u.zone
  const turn = abs((u.wasX || 0) - u.vx) + abs((u.wasY || 0) - u.vy) > 38
  if (!u.pending && (time >= u.next || (change && u.stream?.readyState !== 1))) sendPose()
  if (
    u.stream?.readyState !== 1 ||
    u.stream.bufferedAmount >= 2048 ||
    !(change || (turn && time >= (u.turnAt || 0)) || time >= (u.streamAt || 0))
  )
    return
  const { zone, x, y, dir, run, hero, skin, hat, pet, vx, vy, aura } = u
  const probe = performance.now() - (u.probed || -2000) > 1100 ? (u.probed = performance.now()) : undefined
  u.stream.send(
    JSON.stringify({
      key: device,
      op: 'presence',
      stamp: floor(performance.timeOrigin + prev),
      probe,
      zone,
      x,
      y,
      dir,
      run,
      hero,
      skin,
      hat,
      pet,
      vx,
      vy,
      aura,
      dashLeft: u.dashLeft,
    }),
  )
  u.streamAt = time + (run ? 0.018 : 1.05)
  u.turnAt = time + 0.012
  u.wasX = vx
  u.wasY = vy
  u.wasMoving = run
  u.sentZone = zone
}
function drawTown(dt) {
  const u = town,
    { left, right, bottom } = townBounds()
  if (walking() && !chatOpen) {
    let [x, y] = moveDir()
    const dash = min(dt * 1000, u.dashLeft || 0)
    if (dash) {
      x = u.dashX
      y = u.dashY
      u.dashLeft = max(0, u.dashLeft - dash)
    }
    if (x || y) u.path = null
    const d = u.path ? dist(u, u.path) : 0,
      speed = dash ? dash * 0.423 : dt * 130
    const dx = u.path ? (u.path.x - u.x) / max(0.001, speed, d) : x,
      dy = u.path ? (u.path.y - u.y) / max(0.001, speed, d) : y
    u.run = !!(dx || dy)
    if (u.run) {
      u.arriving = false
      u.landed = 0
    }
    u.vx = dx * (dash ? 423 : 130)
    u.vy = dy * (dash ? 423 : 130)
    if ((u.x <= left && dx < 0) || (u.x >= right && dx > 0)) u.vx = 0
    if ((u.y <= 207 && dy < 0) || (u.y >= bottom && dy > 0)) u.vy = 0
    u.run = !!(u.vx || u.vy)
    if (u.run && u.lesson === 1) tourStep(2)
    u.x = clamp(u.x + dx * speed, left, right)
    u.y = clamp(u.y + dy * speed, 207, bottom)
    if (dx) u.dir = dx > 0 ? 1 : -1
    if (u.path && d <= speed) u.path = null
  } else {
    u.run = false
    u.path = null
    u.dashLeft = 0
    u.vx = u.vy = 0
  }
  if (u.mode === 'lobby') {
    const dashButton = $('townDash'),
      left = max(0, (u.readyAt || 0) - time)
    dashButton.disabled = left > 0 || chatOpen
    if (left > 0 || u.cooling) {
      dashButton.style.setProperty('--charge', (1 - left / 1.25) * 100 + '%')
      setLabel(dashButton.querySelector('span'), left > 0 ? ceil(left * 10) / 10 + 's' : 'Dash')
    }
    u.cooling = left > 0
  }
  if (u.name !== saved.name || u.hero !== sel) {
    $('changeHero').replaceChildren(portrait(sel, 0.52), document.createTextNode('Characters'))
  }
  Object.assign(u, {
    hero: sel,
    name: saved.name,
    pet: inventory.pet,
    skin: inventory.skin,
    hat: inventory.hat,
    aura: inventory.aura,
  })
  sendTownMotion(u)
  u.camera = townCamera()
  ctx.save()
  ctx.translate(-u.camera, 0)
  drawStreet(u.zone === 'shop')
  if (u.zone === 'lobby') {
    const k = keeperPlace()
    drawKeeper(k.x, k.y)
  }
  if (u.path) {
    ring(u.path.x, u.path.y, 9 + sin(time * 7) * 2, '#ffeab0', 0.5)
    star(u.path.x, u.path.y, 2, white)
  }
  for (let q of u.crowd) {
    q.run = followPose(
      q,
      q.sample,
      dt,
      (u.stream?.readyState === 1 ? u.ping || 0 : u.httpTime || 0) * 0.48,
      left,
      right,
      207,
      bottom,
    )
  }
  const players = [...u.crowd.filter((q) => q.x >= u.camera - 54 && q.x <= u.camera + W + 54), u].sort(
    (a, b) => a.y - b.y || a.name.localeCompare(b.name),
  )
  for (const q of players) drawAura(q.aura, q.x, q.y, q === u ? 1.04 : 0.93, time)
  for (let q of players) {
    const mine = q === u,
      x = q.x,
      y = q.y,
      s = mine ? 1.22 : 1.1
    oval(x, y, 21, 5, '#100b23a6')
    if (mine) ring(x, y, 20, sun, 0.28)
    if (q.run && hypot(q.vx, q.vy) > 310 && (mine || performance.now() - q.sample.at < 172)) {
      const trail = heroes[q.hero].color
      ctx.save()
      for (let j = 1; j <= 3; j++) {
        const px = x - q.vx * j * 0.025,
          py = y - q.vy * j * 0.025
        ctx.globalAlpha = 0.38 - 0.09 * j
        stamp(person(q.hero, 2, true, false), px, py, s, q.dir)
        ctx.globalAlpha = 0.95 - j * 0.17
        line(px, py - 5 - j * 4, px - q.vx * 0.026, py - 5 - j * 4 - q.vy * 0.026, trail, 2)
      }
      ctx.restore()
    }
    if (q.run && !reducedFX) {
      for (let i = 0; i < 3; i++) {
        const a = (time * 3 + i * 0.33) % 1
        box(x - q.dir * (12 + a * 12), y - 9 * a, 3, 2, '#efbf8c99')
      }
    }
    hero(q.hero, x, y, s, time, q.dir, q.run, 0.16, 0, 0, q.skin)
    if (q.hat) drawHat(q.hat, x, y, s, time, q.hero)
    if (q.pet) paintPet(q.pet, x - 30 * q.dir, y + 4, 0.94, time)
  }
  const labels = []
  for (const q of players) {
    let y =
        q.y -
        (q.hero === 28
          ? 135
          : q.hero >= 27
            ? 116
            : q.hero >= 25
              ? 97
              : q.hero >= 21
                ? 85
                : q.hat || q.hero >= 18
                  ? 68
                  : 51),
      n = 0
    while (
      n++ < 5 &&
      labels.some(
        (v) => abs(q.x - v.x) < 3.6 * (q.name.length + v.name.length) + 35 && abs(y - v.nameY) < 15,
      )
    )
      y -= 15
    q.nameY = y
    labels.push(q)
    leveledName(q.name, q.x, y, q === u ? 14 : 13, q === u ? '#ffe98d' : '#8dfbf6')
  }
  const bubbles = []
  for (let j = players.length - 1; j >= 0; j--) {
    const q = players[j]
    if (!u.muted || q === u) drawSpeech(q, bubbles)
  }
  ctx.restore()
  if (stick && walking()) {
    ring(stick.x, stick.y, 22, '#cfccf1', 1, 2)
    const f = 15 / max(15, hypot(stick.dx, stick.dy))
    oval(stick.x + stick.dx * f, stick.y + stick.dy * f, 9, 9, '#ffffffcc')
  }
  const s = walking() && atStand()
  const b = $('interact')
  if (s) {
    const t = (touch ? 'Tap' : 'E') + ' • ' + s.title
    if (b.textContent !== t) b.textContent = t
    b.style.left = clamp(((s.x - u.camera) / W) * 100, 22, 78) + '%'
  }
  b.hidden = !s
  const status = browserSaveFailed
    ? 'Save failed'
    : localGame
      ? 'Offline'
      : savePending
        ? 'Sync pending'
        : !u.last || time - u.last > 6
          ? 'Connecting…'
          : u.crowd.length + 1 + ' here'
  if ($('online').textContent !== status) {
    $('online').textContent = status
    $('online').classList.toggle('away', localGame || !u.last || time - u.last > 6)
  }
}
function liveTown() {
  if (!window.WebSocket || town.stream || time < (town.retryAt || 0)) return
  const endpoint = new URL('/live', location.href)
  endpoint.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
  let ws
  try {
    ws = town.stream = new WebSocket(endpoint)
  } catch {
    town.retryAt = time + 30
    return
  }
  town.lastSignal = performance.now()
  ws.onopen = () => {
    town.streamAt = 0
    town.lastSignal = performance.now()
  }
  ws.onmessage = (e) => {
    if (ws !== town.stream || !inTown() || party) return
    town.lastSignal = performance.now()
    const packet = JSON.parse(e.data)
    if (packet.inboxChanged) return publishTotals()
    if (packet.restart) return restartBanner(packet.restart)
    if (packet.pong != null) {
      town.ping = performance.now() - packet.pong
      return
    }
    if (packet.line) {
      if (packet.zone === town.zone) showSpeech(packet.line.name, packet.line.body, packet.line.ts)
      return
    }
    const peers = new Map(town.crowd.map((q) => [q.name, q]))
    for (const row of packet.poses || [packet]) {
      if (row.zone !== town.zone || row.name === saved.name) continue
      const old = peers.get(row.name)
      if (row.gone) {
        if (old && old.ts <= row.ts) peers.delete(row.name)
        continue
      }
      if (old || peers.size < 80) peers.set(row.name, remotePose(row, old))
    }
    town.crowd = Array.from(peers.values())
  }
  ws.onerror = () => ws.close()
  ws.onclose = () => {
    if (ws === town.stream) {
      town.stream = null
      town.retryAt = time + 5
      town.next = 0
    }
  }
}
function remotePose({ name, pose, ts, clock }, old) {
  if (
    old &&
    (old.ts > ts || (old.ts === ts && (!clock || old.sample.clock >= clock)) || clock === old.sample.clock)
  )
    return old
  const [toX, toY, dir, run, hero, skin, hat, pet, vx = 0, vy = 0, aura = 0, dashLeft = 0] =
    JSON.parse(pose)
  const sample = { dashLeft, x: toX, y: toY, dir, vx: run ? vx : 0, vy: run ? vy : 0 }
  rememberPose(sample, old?.sample, performance.now(), clock || ts)
  return {
    name,
    toX,
    toY,
    ts,
    x: old?.x ?? toX,
    y: old?.y ?? toY,
    dir,
    run,
    hero,
    skin,
    hat,
    pet,
    vx,
    vy,
    sample,
    aura,
  }
}
async function sendPose() {
  const u = town,
    { zone, x, y, dir, run, hero, skin, hat, pet, visit, after } = u
  u.pending = true
  if (u.stream?.readyState !== 1) {
    u.wasMoving = run
    u.sentZone = zone
  }
  const sentAt = performance.now()
  try {
    const data = await callServer('presence', {
      zone,
      x,
      y,
      dir,
      run,
      hero,
      skin,
      hat,
      pet,
      after,
      aura: u.aura,
      vx: u.vx,
      vy: u.vy,
      dashLeft: u.dashLeft,
      stamp: floor(performance.timeOrigin + prev),
    })
    if (!inTown() || party || visit !== u.visit || zone !== u.zone) return
    u.httpTime = performance.now() - sentAt
    if (data.waiting) {
      u.retryPresence = time + 0.32
      return
    }
    u.retryPresence = 0
    u.realtime = !!data.realtime
    u.duels = !!data.duels
    u.last = time
    if (data.realtime) liveTown()
    const last = new Map(u.crowd.map((q) => [q.name, q]))
    for (const line of data.lines || []) {
      if (line.seq <= (u.after || 0)) continue
      u.after = line.seq
      showSpeech(line.name, line.body, line.ts, data.now - line.ts, !!after || data.now - line.ts < 2400)
    }
    u.crowd = data.people.map((row) => {
      const prev = last.get(row.name)
      last.delete(row.name)
      return remotePose(row, prev)
    })
    for (const q of last.values()) if (q.ts > data.now && u.crowd.length < 80) u.crowd.push(q)
    if (u.arriving || (u.landed > time && !u.run)) {
      // Preserve the first visitor's position. New arrivals fan out across the pad.
      const standing = u.crowd.filter((q) => abs(q.toY - u.y) < 36)
      if (standing.some((q) => abs(q.toX - u.x) < 47 && (u.arriving || q.name < u.name))) {
        const { left, right } = townBounds()
        const free = [
          -105, 105, -210, 210, -315, 315, -420, 420, -53, 53, -158, 158, -263, 263, -368, 368, -473, 473,
        ].filter(
          (dx) =>
            300 + dx >= left && 300 + dx <= right && !standing.some((q) => abs(q.toX - 300 - dx) < 49),
        )
        if (free.length) {
          u.x = 300 + free[0]
          u.dir = u.x > 300 ? -1 : 1
          u.streamAt = 0
          u.next = 0
          u.wasMoving = null
        }
      }
      if (u.arriving) u.landed = time + 3.5
      u.arriving = false
    }
    incoming(data.invite)
  } catch {
    u.retryPresence = time + 1
    if (time - u.last > 6) u.crowd = []
  } finally {
    u.pending = false
    const wait = u.stream?.readyState === 1 ? 0.8 : run || u.run ? 0.078 : u.crowd.length ? 0.135 : 0.52
    u.next = visit !== u.visit ? time : max(u.retryPresence || 0, time + wait)
  }
}
function nearbyPlayers() {
  const list = town.crowd.slice()
  modal(
    '<h1>NEARBY PLAYERS</h1><p>' +
      (localGame
        ? 'Open the server version to play online.'
        : list.length
          ? 'Pick a player for co-op or 1v1.'
          : 'You’re the first one here. Other players will appear as they arrive.') +
      '</p><div class="stack" id="nearNames"></div>',
    closeModal,
  )
  for (let q of list) {
    const b = document.createElement('button')
    b.className = 'pixel'
    b.append(portrait(q.hero, 0.57), document.createTextNode(crownName(q.name) + '  ›'))
    b.onclick = () => guestCard(q)
    $('nearNames').append(b)
  }
}
function guestCard(q) {
  town.path = null
  modal(
    '<h1>' +
      tag(q.name) +
      '</h1><div id="guestFace"></div><p>' +
      heroes[q.hero].name +
      ' • ' +
      heroes[q.hero].power +
      '</p><div class="stack">' +
      (town.zone === 'lobby' && town.duels
        ? '<button class="gold pixel" id="duelGuest">Challenge to 1v1</button><small>First to 2 rounds • Equal gear</small>'
        : '') +
      '<button class="pixel" id="inviteGuest">Invite to party</button></div>',
    closeModal,
  )
  if ($('duelGuest')) $('duelGuest').onclick = () => challengePlayer(q)
  $('guestFace').append(portrait(q.hero, 1.8))
  $('inviteGuest').onclick = () =>
    chooseMode(
      () => invitePlayer(q.name),
      () => guestCard(q),
    )
}
async function invitePlayer(target) {
  modal(
    '<h1>PRIVATE PARTY</h1><p>Inviting ' + tag(target) + '…</p><div class="warn" id="inviteWarn"></div>',
    closeModal,
  )
  const button = $('inviteWarn')
  let info
  try {
    const password = Array.from(crypto.getRandomValues(new Uint8Array(12)), (v) => v.toString(16)).join('')
    info = await callServer('create', {
      ...identity(),
      title: saved.name + "'s squad",
      locked: true,
      password,
    })
    if (button.isConnected && !$('veil').hidden) await callServer('invite', { room: info.room, target })
    receiveRoom(info, button)
    if (party?.room === info.room)
      $('roomWarn').textContent = 'Invited ' + target + ' • expires in 30 seconds'
  } catch (e) {
    if (info) callServer('leave', { room: info.room }).catch(() => {})
    button.textContent = e.message
  }
}
function incoming(inv) {
  const el = $('invitation')
  if (!inv) {
    el.hidden = true
    return
  }
  if (inv.ts === town.skip) return
  if (!el.hidden && el.dataset.code === String(inv.ts)) return
  el.dataset.code = inv.ts
  el.hidden = false
  if (inv.duel) return duelInvite(inv)
  html(
    el,
    '<span><em>' +
      tag(inv.name) +
      '</em> invited you • ' +
      stages[inv.stage] +
      '</span><button id="accept" class="gold pixel">Accept</button><button id="decline" class="pixel">Deny</button>',
  )
  $('decline').onclick = () => {
    town.skip = inv.ts
    el.hidden = true
    callServer('decline', { room: inv.room }).catch(() => {})
  }
  $('accept').onclick = () => {
    el.hidden = true
    town.skip = inv.ts
    modal(
      '<h1>JOINING</h1><p>' +
        tag(inv.name) +
        ' • ' +
        stages[inv.stage] +
        '</p><div class="warn" id="roomWarn"></div><button class="pixel" id="cancelJoin">Cancel</button>',
      closeModal,
    )
    $('cancelJoin').onclick = closeModal
    tryJoin(inv.room, '', $('roomWarn'))
  }
  fx('pick')
}
let ride = 0,
  rideUntil = 0
function transit(text, duration = 750) {
  const id = ++ride,
    el = $('transit'),
    runner = surface(272, 176)
  rideUntil = performance.now() + duration
  if (duration < 120) {
    el.hidden = true
    return
  }
  el.style.setProperty('--ride', duration + 'ms')
  $('runner').replaceChildren(runner)
  $('route').textContent = text
  el.hidden = false
  el.style.animation = 'none'
  void el.offsetWidth
  el.style.animation = ''
  function go() {
    if (id !== ride) return
    if (performance.now() >= rideUntil) {
      el.hidden = true
      resetInput()
      return
    }
    const old = ctx
    target(runner)
    ctx.clearRect(0, 0, runner.width, runner.height)
    const outfit = account()
    const foot = sel >= 27 ? 136 : 124
    if (!reducedFX && outfit.aura) drawAura(outfit.aura, runner.width / 2, foot, 1.2, time)
    hero(sel, runner.width / 2, foot, 1.2, performance.now() / 620, 1, true, 0.14)
    if (outfit.hat) drawHat(outfit.hat, runner.width / 2, foot - 1, 1.2, time, sel)
    ctx = old
    requestAnimationFrame(go)
  }
  go()
}
