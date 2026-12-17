// Only the Node server offers the independent movement connection.
// The web copy and clients without sockets still support the older room API.
/* SIM START */
function arenaState() {
  return {
    serial: G.serial,
    w: W,
    h: H,
    wave: G.wave,
    play: scene === 'play' && !G.won,
    players: [p, ...G.friends].map((q) => [
      q.slot,
      q.x,
      q.y,
      q.hp,
      q.speed * (G.quickUntil > G.total ? 1.42 : 1) * (q.id === 3 && q.powerT > 0 ? 2 : 1),
      2450 - 150 * (q.skills || drills)[4],
      G.coop && q.hp <= 0 ? 1 : 0,
    ]),
  }
}
/* SIM END */
function worldTag() {
  return G.wave + '/' + W + '/' + H
}
function resetTrack(m) {
  m.world = worldTag()
  m.steps = []
  m.history.clear()
  m.peers.clear()
  m.sent = -1000
  m.echo = 0
  m.changedAt = performance.now()
  m.adjustX = m.adjustY = 0
}
function prepareMotion(squad) {
  return (squad.motion ??= { seq: 0, steps: [], dash: 0, peers: new Map(), history: new Map(), retry: 0 })
}
function openMotion(squad) {
  if (!squad.realtime || squad !== party || !squad.playing) return
  const m = prepareMotion(squad)
  if (m.ws || !window.WebSocket || performance.now() < m.retry) return
  const url = new URL('/live', location.href)
  url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
  let socket
  m.retry = performance.now() + 3800
  try {
    socket = m.ws = new WebSocket(url)
  } catch {
    return
  }
  m.started = performance.now()
  socket.onopen = () => {
    if (party !== squad) {
      socket.close()
      return
    }
    m.started = performance.now()
    m.sent = -1000
  }
  socket.onmessage = (e) => {
    if (squad !== party || m.ws !== socket || !squad.playing || !G) return
    receiveMotion(squad, m, JSON.parse(e.data).motion)
  }
  socket.onerror = () => socket.close()
  socket.onclose = () => {
    if (m.ws !== socket) return
    m.resend = true
    m.ws = null
    m.retry = performance.now() + 1800
    m.sent = -1000
  }
}
function receiveMotion(squad, m, row) {
  if (!row || row[1] !== m.world || m.world !== worldTag()) return
  const [slot, , seq, x, y, vx, vy, dir, face, stamp, t, dashLeft] = row
  const now = performance.now()
  if (slot === squad.slot) {
    if (seq <= (m.ack || 0)) return
    m.ack = seq
    m.echo = now
    m.ping = m.ping == null ? now - t : 0.8 * m.ping + 0.2 * (now - t)
    if (!m.history.has(seq)) return
    for (const n of m.history.keys()) if (n <= seq) m.history.delete(n)
    if (scene !== 'play' || (p.hp <= 0 && !G.coop)) {
      m.adjustX = m.adjustY = 0
      return
    }
    // Replay everything after the acknowledged input against the server
    // position. No previously applied input should drag this player backwards.
    let ax = x,
      ay = y
    function replay(steps) {
      for (const [ms, u, v] of steps) {
        ax = clamp(ax + (ms * u) / 1000, 22, W - 22)
        ay = clamp(ay + (ms * v) / 1000, 68, H - 23)
      }
    }
    for (const steps of m.history.values()) replay(steps)
    replay(m.steps)
    m.adjustX = ax - p.x
    m.adjustY = ay - p.y
    // Tiny errors are rounding noise, especially on diagonal steps.
    if (hypot(m.adjustX, m.adjustY) < 0.12) m.adjustX = m.adjustY = 0
  } else {
    const old = m.peers.get(slot)
    if (old && old.seq >= seq) return
    const sample = { slot, seq, x, y, vx, vy, dir, face, stamp, dashLeft }
    rememberPose(sample, old, now, t)
    m.peers.set(slot, sample)
  }
}
function trackInput(dt, vx, vy, dash) {
  const m = party?.motion
  if (!m) return
  if (m.world !== worldTag()) resetTrack(m)
  const list = m.steps,
    last = list.at(-1),
    id = dash ? m.dash : 0
  if (last && last[1] === vx && last[2] === vy && last[3] === id) last[0] += dt * 1000
  else list.push([dt * 1000, vx, vy, id])
  if (list.length > 22) list.shift()
}
function liveMovement() {
  const m = party?.motion
  return !!m && !!G && m.world === worldTag() && m.echo > 0 && performance.now() - m.echo < 1050
}
function updateMotion(dt) {
  const squad = party
  if (
    !squad?.playing ||
    (!squad.realtime && !squad.dedicated) ||
    !G ||
    ((squad.slot || squad.dedicated) && !squad.started)
  )
    return
  const m = squad.motion,
    now = performance.now()
  if (!m?.ws) openMotion(squad)
  if (!m) return
  const live = m.ws?.readyState === 1
  if (m.ws && !live && now - m.started > 4100) m.ws.close()
  if (m.world !== worldTag()) resetTrack(m)
  if (live && now - max(m.echo || 0, m.started, m.changedAt) > 1400) {
    m.ws.close()
    return
  }
  if (scene === 'play' && (p.hp > 0 || G.coop) && liveMovement()) {
    const gap = hypot(m.adjustX, m.adjustY)
    // A small correction should never turn a steady input into a stop.
    const pace = m.steps.at(-1)
    const steering = pace && hypot(pace[1], pace[2]) > 0
    const cap = steering ? min(280, 18 + gap * 2.7) : min(404, 68 + gap * 4)
    const f = min(1 - Math.exp(-dt * (steering ? 9 : 17)), (dt * cap) / max(0.01, gap))
    p.x = clamp(p.x + f * m.adjustX, 22, W - 22)
    p.y = clamp(p.y + f * m.adjustY, 68, H - 23)
    m.adjustX *= 1 - f
    m.adjustY *= 1 - f
  }
  const moving = scene === 'play' && (p.hp > 0 || G.coop) && !G.won
  const last = moving ? m.steps.at(-1) : null
  const vx = last?.[1] || 0,
    vy = last?.[2] || 0
  const changed = m.vx !== vx || m.vy !== vy || m.play !== moving
  const wait = changed ? 8 : vx || vy || m.dir !== p.dir || abs(m.face - p.face) > 0.05 ? 15 : 195
  if (
    live
      ? now - m.sent < wait || m.ws.bufferedAmount > 4200
      : m.request || now - m.sent < (changed ? 12 : 33)
  )
    return
  const seq = ++m.seq,
    steps = moving ? m.steps : []
  m.history.set(seq, steps)
  if (m.history.size > 96) {
    m.history.clear()
    m.ws?.close()
    return
  }
  m.steps = []
  const data = { room: squad.room, seq, world: m.world, t: prev || now, steps, dir: p.dir, face: p.face }
  // Bridge a transport switch with unacknowledged commands. Only send
  // recent history while there are delayed acks or a connection change.
  if (m.resend || live !== m.usedSocket || ((!live || !squad.duel) && m.history.size > 2)) {
    const backup = []
    for (const [n, batch] of Array.from(m.history).slice(-5, -1)) {
      if (batch.length && batch.length <= 4 && batch.some(([, x, y]) => x || y)) {
        const compact = batch.map((segment) => segment.map((v) => Math.round(v * 100) / 100))
        backup.push([n, compact])
      }
    }
    if (backup.length && JSON.stringify(backup).length < 900) data.backup = backup
    m.resend = false
  }
  m.usedSocket = live
  if (live) m.ws.send(JSON.stringify({ op: 'move', key: device, ...data }))
  else {
    m.request = true
    callServer('move', data)
      .then(({ moves }) => {
        if (squad === party && m.world === worldTag()) for (const row of moves) receiveMotion(squad, m, row)
      })
      .catch(() => {
        m.resend = true
      })
      .finally(() => {
        m.request = false
      })
  }
  Object.assign(m, { vx, vy, sent: now, dir: p.dir, face: p.face, play: moving })
}
// The remote monotonic clock need not have the same origin as ours. Track
// the fastest recent delivery to measure jitter without trusting wall clocks.
function timePose(s, old, now, clock) {
  const offset = now - clock
  s.base =
    old && abs(offset - old.base) < 1500 ? min(offset, old.base + max(0, now - old.at) * 0.012) : offset
  const excess = clamp(offset - s.base, 0, 85)
  s.average = old && abs(offset - old.base) < 1500 ? old.average * 0.85 + excess * 0.15 : 0
  // A recent late packet buys a little more interpolation time. Release
  // it gradually so a fast link stays responsive after a brief stall.
  s.late = old ? max(excess, (old.late || 0) * Math.exp(-max(0, now - old.at) / 640)) : 0
  s.at = now
}
// Save samples on the sender's timeline. A burst can contain a whole turn.
// The history follows the slot, independently of the host's world frames.
function rememberPose(s, old, now, clock) {
  if (old && clock === old.clock) {
    Object.assign(s, old)
    return
  }
  if (old && (clock < old.clock || clock - old.clock > 1800 || now - old.at > 1800)) old = null
  timePose(s, old, now, clock)
  s.clock = clock
  const a = (s.path = old?.path || [])
  while (a.length && (a.length >= 18 || clock - a[0].t > 540)) a.shift()
  // A heartbeat may be several hundred milliseconds behind a start.
  if (old && !old.vx && !old.vy && (s.vx || s.vy) && clock - old.clock > 55) {
    const travel = (hypot(s.x - old.x, s.y - old.y) * 1000) / max(1, hypot(s.vx, s.vy))
    a.push({
      t: clock - clamp(travel, 1, min(52, clock - old.clock)),
      x: old.x,
      y: old.y,
      vx: 0,
      vy: 0,
      dir: old.dir,
    })
  }
  a.push({ t: clock, x: s.x, y: s.y, vx: s.vx, vy: s.vy, dir: s.dir })
  s.cursor = old?.cursor
  s.stride = old?.stride || 0
  s.jitter = old ? old.jitter * 0.87 + 0.13 * min(150, abs(now - old.at - (clock - old.clock))) : 0
}
function followPose(q, s, dt, lead, x0, x1, y0, y1, duel = false) {
  const now = prev || performance.now(),
    ms = dt * 1000
  // Keep a little history at turns. When delivery gets uneven, absorb
  // the extra time gradually, independent of packet and display rates.
  const margin = clamp(4 + s.late * 0.34 + s.jitter * 0.4 - clamp(lead * 0.15, 0, 9), 2, 48)
  const target = now - s.base - margin
  advanceCursor(s, target, ms)
  const a = s.path
  let i = a.length - 1
  while (i > 0 && a[i].t > s.cursor) i--
  const l = a[i],
    r = a[i + 1]
  let tx,
    ty,
    vx = l.vx,
    vy = l.vy
  if (r) {
    const f = clamp((s.cursor - l.t) / (r.t - l.t), 0, 1)
    tx = l.x + (r.x - l.x) * f
    ty = l.y + (r.y - l.y) * f
    vx = ((r.x - l.x) * 1000) / (r.t - l.t)
    vy = ((r.y - l.y) * 1000) / (r.t - l.t)
  } else {
    const fast = hypot(l.vx, l.vy) > 315
    const limit = fast ? min(s.dashLeft ?? 100, 160) : clamp(94 + s.jitter * 1.4 + s.late * 0.35, 98, 170)
    // Recover some transit time during steady duel movement, never through a turn or dash.
    const prior = a[i - 1]
    const steady = duel && prior && !fast && hypot(prior.vx - l.vx, prior.vy - l.vy) < 6
    const age = max(0, s.cursor - l.t) + (steady ? clamp(lead - s.jitter * 0.5, 0, 52) : 0)
    const fade = fast ? 0 : clamp((age - limit) / 54, 0, 1)
    const ahead = (min(age, limit + (fast ? 0 : 54)) - 27 * fade * fade) / 1000
    tx = l.x + l.vx * ahead
    ty = l.y + l.vy * ahead
    if (fast && age >= limit) vx = vy = 0
    else {
      vx *= 1 - fade
      vy *= 1 - fade
    }
  }
  tx = clamp(tx, x0, x1)
  ty = clamp(ty, y0, y1)
  const dx = tx - q.x,
    dy = ty - q.y,
    d = hypot(dx, dy)
  // Limit travel per rendered frame, even after a stall. Only actual
  // dashes get the higher speed budget, including the last step of a dash.
  const pace = max(105, q.speed || 0, hypot(l.vx, l.vy), r ? hypot(r.vx, r.vy) : 0)
  const cap = pace * 1.22 + min(163, d * 3.8)
  // Velocity carries a straight stride. Filter positional error rather
  // than forcing the sprite to reach a new packet target each frame.
  let mx = dx,
    my = dy
  if ((vx || vy) && dx * vx + dy * vy > 0) {
    const blend = 1 - Math.exp(-dt * (d > 5 ? 32 : 17))
    mx = vx * dt * (1 - blend) + dx * blend
    my = vy * dt * (1 - blend) + dy * blend
  } else if (!(vx || vy) && d > 0.06) {
    const blend = 1 - Math.exp(-dt * 47)
    mx *= blend
    my *= blend
  }
  const travel = hypot(mx, my)
  const f = min(1, (cap * dt) / max(0.00001, travel))
  const x = q.x,
    y = q.y
  q.x = clamp(x + mx * f, x0, x1)
  q.y = clamp(y + my * f, y0, y1)
  q.dir = l.dir
  s.stride = hypot(q.x - x, q.y - y) > dt * 7 ? 0.054 : max(0, s.stride - dt)
  return s.stride > 0
}
function advanceCursor(s, target, ms) {
  if (s.cursor == null || abs(target - s.cursor) > 600) s.cursor = target
  else {
    const error = target - s.cursor - ms
    s.cursor += ms + clamp(error * ms * 0.004, -ms * 0.12, ms * 0.22)
  }
}
// Use a single simulation clock for the horde. The newest snapshot can repeat
// the previous simulation tick when a guest buys gear or presses a button.
function hordeClock(old, now, clock) {
  if (old && old.clock === clock) {
    old.continued = true
    return old
  }
  if (old && (clock < old.clock || clock - old.clock > 720 || now - old.at > 840)) old = null
  const s = { clock, cursor: old?.cursor, continued: !!old }
  timePose(s, old, now, clock)
  const delta = old ? clock - old.clock : 34
  s.period = old ? old.period * 0.88 + 0.12 * clamp(delta, 14, 100) : delta
  s.jitter = old ? old.jitter * 0.88 + 0.12 * min(105, abs(now - old.at - delta)) : 0
  return s
}
function trackFoe(z, old, timing) {
  const t = timing.clock
  let path = old?.trailFrames,
    tail = path?.at(-1)
  if (
    !timing.continued ||
    !tail ||
    old.id !== z.id ||
    hypot(z.x - tail.x, z.y - tail.y) > 68 ||
    (old.warp && !z.warp && hypot(z.x - tail.x, z.y - tail.y) > 19)
  ) {
    z.trailFrames = [{ x: z.x, y: z.y, vx: 0, vy: 0, t, dir: z.dir }]
    return
  }
  z.trailFrames = path
  if (t > tail.t) {
    const dx = z.x - tail.x,
      dy = z.y - tail.y,
      d = hypot(dx, dy)
    const cap = z.boss ? 330 : z.lunge ? 285 : 180
    const scale = z.freeze || z.nest ? 0 : min(1000 / (t - tail.t), cap / max(0.001, d))
    let vx = dx * scale,
      vy = dy * scale
    // Suppress quarter-pixel sampling noise without rounding off corners.
    const delta = hypot(vx - tail.vx, vy - tail.vy)
    const steady = delta < 11 && vx * tail.vx + vy * tail.vy > 0
    if (delta < 24 && vx * tail.vx + vy * tail.vy > 0) {
      const a = 1 - Math.exp(-(t - tail.t) / (steady ? 74 : 32))
      vx = tail.vx + (vx - tail.vx) * a
      vy = tail.vy + (vy - tail.vy) * a
    }
    if (path.length >= 8) path.shift()
    path.push({ x: z.x, y: z.y, t, vx, vy, steady, dir: z.dir })
  }
  z.x = old.x
  z.y = old.y
  z.walk = old.walk
  z.dir = old.dir
}
function playHorde(rows, s, now, dt) {
  if (!s) return
  // Coasting a few milliseconds on a steady link avoids adding a full
  // packet of latency. More history is useful for a busy or jittery host.
  const delay = clamp(4 + s.late * 0.26 + s.jitter * 0.48 + (s.period - 33) * 0.22, 4, 48)
  advanceCursor(s, now - s.base - delay, dt * 1000)
  const cursor = s.cursor,
    blend = 1 - Math.exp(-dt * 26)
  for (const z of rows) {
    const a = z.trailFrames
    if (!a || a.length < 2) continue
    let i = a.length - 1
    while (i > 0 && a[i].t > cursor) i--
    const l = a[i],
      r = a[i + 1]
    let x = l.x,
      y = l.y,
      vx = 0,
      vy = 0
    if (r) {
      const f = clamp((cursor - l.t) / (r.t - l.t), 0, 1)
      x += (r.x - x) * f
      y += (r.y - y) * f
      vx = r.vx
      vy = r.vy
    } else {
      // Coast for a missing update, then ease to rest. A disconnected host
      // must never leave the horde running indefinitely.
      // Only extend a predictable walk. Cap the lead for faster enemies.
      const steady = l.steady && !z.lunge && !z.freeze && !z.warp
      const coast = steady ? clamp(14300 / max(1, hypot(l.vx, l.vy)), 100, 235) : 106
      const ms = clamp(cursor - l.t, 0, coast + 62),
        fade = clamp((ms - coast) / 62, 0, 1)
      const ahead = (ms - 31 * fade * fade) / 1000
      x += l.vx * ahead
      y += l.vy * ahead
      vx = l.vx * (1 - fade)
      vy = l.vy * (1 - fade)
    }
    const dx = x - z.x,
      dy = y - z.y,
      d = hypot(dx, dy)
    let mx = dx,
      my = dy
    if (d > 0.018) {
      mx = dx * blend + vx * dt * (1 - blend)
      my = dy * blend + vy * dt * (1 - blend)
    }
    const span = hypot(mx, my)
    const travel = min(span, dt * (max(47, hypot(vx, vy) * 1.23) + min(220, 6 * d)))
    const f = travel / max(0.000001, span)
    z.x += mx * f
    z.y += my * f
    z.dir = l.dir
    if (!z.freeze && !z.nest && travel > 0.001) z.walk = (z.walk + max(2 * dt, 0.28 * travel)) % 8
  }
}
function teammatePose(slot) {
  const m = party?.motion,
    s = m?.peers.get(slot)
  if (s && m.world === worldTag() && performance.now() - s.at < 850) return s
}
function followTeammate(q, dt) {
  const pose = teammatePose(q.slot)
  if (!pose || (q.hp <= 0 && !G.coop)) return false
  q.move = followPose(q, pose, dt, (party.motion.ping || 0) * 0.48, 22, W - 22, 68, H - 23, party.duel)
  q.face = pose.face
  return true
}
