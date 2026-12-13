// Only the Node server offers the independent movement connection.
// The web copy and clients without sockets still support the older room API.
function arenaState() {
  return {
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
    ]),
  }
}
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
function openMotion(squad) {
  if (!squad.realtime || squad !== party || !squad.playing) return
  const m = (squad.motion ??= {
    seq: 0,
    steps: [],
    dash: 0,
    peers: new Map(),
    history: new Map(),
    retry: 0,
  })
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
    if (scene !== 'play' || p.hp <= 0) {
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
    if (hypot(m.adjustX, m.adjustY) < 0.04) m.adjustX = m.adjustY = 0
  } else {
    const old = m.peers.get(slot)
    if (old && old.seq >= seq) return
    const sample = { slot, seq, x, y, vx, vy, dir, face, stamp, dashLeft }
    timePose(sample, old, now, t)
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
  return !!m && m.world === worldTag() && m.echo > 0 && performance.now() - m.echo < 1050
}
function updateMotion(dt) {
  const squad = party
  if (!squad?.playing || !squad.realtime || !G || (squad.slot && !squad.started)) return
  const m = squad.motion,
    now = performance.now()
  if (!m?.ws) openMotion(squad)
  if (!m) return
  const live = m.ws?.readyState === 1
  if (m.ws && !live && now - m.started > 4100) m.ws.close()
  if (m.world !== worldTag()) resetTrack(m)
  if (live && now - max(m.echo || 0, m.started, m.changedAt) > 3600) {
    m.ws.close()
    return
  }
  if (scene === 'play' && p.hp > 0 && liveMovement()) {
    const f = hypot(m.adjustX, m.adjustY) > 95 ? 1 : 1 - Math.exp(-dt * 16)
    p.x = clamp(p.x + f * m.adjustX, 22, W - 22)
    p.y = clamp(p.y + f * m.adjustY, 68, H - 23)
    m.adjustX *= 1 - f
    m.adjustY *= 1 - f
  }
  const moving = scene === 'play' && p.hp > 0 && !G.won
  const last = moving ? m.steps.at(-1) : null
  const vx = last?.[1] || 0,
    vy = last?.[2] || 0
  const changed = m.vx !== vx || m.vy !== vy || m.play !== moving
  const wait = changed ? 13 : vx || vy || m.dir !== p.dir || abs(m.face - p.face) > 0.05 ? 31 : 320
  if (live ? now - m.sent < wait || m.ws.bufferedAmount > 4200 : m.request || now - m.sent < 48) return
  const seq = ++m.seq,
    steps = moving ? m.steps : []
  m.history.set(seq, steps)
  if (m.history.size > 96) {
    m.history.clear()
    m.ws?.close()
    return
  }
  m.steps = []
  const data = { room: squad.room, seq, world: m.world, t: now, steps, dir: p.dir, face: p.face }
  if (live) m.ws.send(JSON.stringify({ op: 'move', key: device, ...data }))
  else {
    m.request = true
    callServer('move', data)
      .then(({ moves }) => {
        if (squad === party && m.world === worldTag()) for (const row of moves) receiveMotion(squad, m, row)
      })
      .catch(() => {})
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
  s.late = clamp(excess - s.average, -18, 36)
  s.at = now
}
function followPose(q, s, dt, lead, x0, x1, y0, y1) {
  const elapsed = max(0, performance.now() - s.at)
  const speed = hypot(s.vx, s.vy)
  const horizon = speed > 315 ? min(145, s.dashLeft ?? 110) : 125
  const ahead = clamp(elapsed + s.late + min(lead * 0.21, 13), 0, horizon)
  const tx = clamp(s.x + (s.vx * ahead) / 1000, x0, x1)
  const ty = clamp(s.y + (s.vy * ahead) / 1000, y0, y1)
  // Maintain velocity between reports. Blend only the error, so a stream
  // of regular updates doesn't stop and start the remote walk animation.
  const coast = min(dt, max(0, (horizon - ahead) / 1000))
  const dx = q.x + s.vx * coast,
    dy = q.y + s.vy * coast
  const f = hypot(tx - dx, ty - dy) > 105 ? 1 : 1 - Math.exp(-dt * (speed ? 24 : 31))
  q.x = clamp(dx + (tx - dx) * f, x0, x1)
  q.y = clamp(dy + (ty - dy) * f, y0, y1)
  q.dir = s.dir
  return speed > 0.1 && elapsed < 200
}
function teammatePose(slot) {
  const m = party?.motion,
    s = m?.peers.get(slot)
  if (s && m.world === worldTag() && performance.now() - s.at < 850) return s
}
function followTeammate(q, dt) {
  const pose = teammatePose(q.slot)
  if (!pose || q.hp <= 0) return false
  q.move = followPose(q, pose, dt, (party.motion.ping || 0) * 0.48, 22, W - 22, 68, H - 23)
  q.face = pose.face
  return true
}
