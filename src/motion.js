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
    const gap = hypot(m.adjustX, m.adjustY)
    const f = min(1 - Math.exp(-dt * 14), (dt * (54 + min(350, gap * 3))) / max(0.01, gap))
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
  const wait = changed ? 14 : vx || vy || m.dir !== p.dir || abs(m.face - p.face) > 0.05 ? 25 : 220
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
  const data = { room: squad.room, seq, world: m.world, t: prev || now, steps, dir: p.dir, face: p.face }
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
// Save samples on the sender's timeline. A burst can contain a whole turn.
// The history follows the slot, independently of the host's world frames.
function rememberPose(s, old, now, clock) {
  if (old && (clock <= old.clock || clock - old.clock > 1800 || now - old.at > 1800)) old = null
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
  s.jitter = old ? old.jitter * 0.87 + 0.13 * min(150, abs(now - old.at - (clock - old.clock))) : 0
}
function followPose(q, s, dt, lead, x0, x1, y0, y1) {
  const now = prev || performance.now(),
    ms = dt * 1000
  // Play a little more history on uneven connections, and lead steady
  // motion on a clean link. Never wind the playback clock backwards.
  const margin = clamp((s.jitter - 8) * 0.8, 0, 52)
  const target = now - s.base + min(lead * 0.42, 34) - margin
  if (s.cursor == null || abs(target - s.cursor) > 600) s.cursor = target
  else s.cursor += ms + clamp((target - s.cursor - ms) * dt * 6, -ms * 0.19, ms * 0.29)
  const a = s.path
  let i = a.length - 1
  while (i > 0 && a[i].t > s.cursor) i--
  const l = a[i],
    r = a[i + 1]
  let tx, ty
  if (r) {
    const f = clamp((s.cursor - l.t) / (r.t - l.t), 0, 1)
    tx = l.x + (r.x - l.x) * f
    ty = l.y + (r.y - l.y) * f
  } else {
    const maxTime = hypot(l.vx, l.vy) > 315 ? min(s.dashLeft ?? 100, 155) : clamp(123 + s.jitter, 130, 195)
    const ahead = clamp(s.cursor - l.t, 0, maxTime) / 1000
    tx = l.x + l.vx * ahead
    ty = l.y + l.vy * ahead
  }
  tx = clamp(tx, x0, x1)
  ty = clamp(ty, y0, y1)
  const dx = tx - q.x,
    dy = ty - q.y,
    d = hypot(dx, dy)
  // Limit travel per rendered frame, even after a stall. Only actual
  // dashes get the higher speed budget, including the last step of a dash.
  const pace = max(105, q.speed || 0, hypot(l.vx, l.vy), r ? hypot(r.vx, r.vy) : 0)
  const cap = pace * 1.16 + min(172, d * 3.4)
  // Keep a steady stride during straight runs. Correct small timing errors
  // over several frames instead of changing speed with each packet.
  const ex = s.cursor - l.t,
    coast = !r && ex > 0 && ex < 110
  let mx = dx,
    my = dy
  if (coast && d > 0 && (l.vx || l.vy) && dx * l.vx + dy * l.vy > 0) {
    const blend = 1 - Math.exp(-dt * 18)
    mx = l.vx * dt * (1 - blend) + dx * blend
    my = l.vy * dt * (1 - blend) + dy * blend
  }
  const travel = hypot(mx, my)
  const f = min(1, (cap * dt) / max(0.00001, travel))
  q.x = clamp(q.x + mx * f, x0, x1)
  q.y = clamp(q.y + my * f, y0, y1)
  q.dir = l.dir
  return travel * f > 0.04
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
