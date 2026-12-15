// Per-room movement authority. This connection is independent of the large,
// compressed world frames. Only the party owner sets the map and movement limits.
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const finite = Number.isFinite
export function createMovement() {
  const actors = new Map()
  let world = '',
    playing = false
  function update(meta, now) {
    if (!meta || !Array.isArray(meta.players) || meta.players.length > 5) return
    const { wave, w, h } = meta
    if (
      !Number.isInteger(wave) ||
      wave < 1 ||
      !Number.isInteger(w) ||
      w < 100 ||
      w > 3600 ||
      !Number.isInteger(h) ||
      h < 100 ||
      h > 1100
    )
      return
    const key = wave + '/' + w + '/' + h
    const reset = key !== world
    if (reset) actors.clear()
    world = key
    playing = !!meta.play
    const live = new Set()
    for (const row of meta.players) {
      if (!Array.isArray(row) || !row.every(finite)) continue
      const [slot, x, y, hp, speed, cooldown, ghost] = row
      if (!Number.isInteger(slot) || slot < 0 || slot > 4) continue
      live.add(slot)
      let a = actors.get(slot)
      if (!a) {
        a = { w, h, seq: 0, last: 0, credit: 210, dashAt: -Infinity, dash: 0 }
        actors.set(slot, a)
      }
      // When there is no live stream, the ordinary match transport takes over.
      // Its last accepted position is the anchor for a returning player.
      if (!a.last || now - a.last > 1050 || a.alive !== hp > 0) {
        a.x = clamp(x, 22, w - 22)
        a.y = clamp(y, 68, h - 23)
        a.dash = 0
        a.pose = null
      }
      a.alive = hp > 0
      a.ghost = !a.alive && ghost === 1
      a.limit = a.ghost ? 115 : clamp(speed, 0, 510)
      a.cooldown = clamp(cooldown, 1900, 2450)
    }
    for (const slot of actors.keys()) if (!live.has(slot)) actors.delete(slot)
  }
  function input(slot, msg, now, link) {
    const a = actors.get(slot)
    if (!a || msg.world !== world || !Array.isArray(msg.steps) || msg.steps.length > 24) return
    if (!Number.isSafeInteger(msg.seq) || msg.seq <= a.seq || !finite(msg.t)) return
    if (a.link !== link) {
      a.link = link
      // Send stationary teammates too when joining or replacing the socket.
      if (link)
        for (const [other, q] of actors)
          if (other !== slot && q.pose && now - q.last < 950) link.send(q.pose)
    }
    // Recovery packets may contain a few commands lost on a closed
    // connection. Bound the work and charge all movement to the same credit.
    const steps = []
    let after = a.seq
    if (Array.isArray(msg.backup) && msg.backup.length <= 4) {
      for (const row of msg.backup) {
        if (!Array.isArray(row)) continue
        const [n, segments] = row
        if (
          !Number.isSafeInteger(n) ||
          n <= after ||
          n >= msg.seq ||
          !Array.isArray(segments) ||
          segments.length > 4
        )
          continue
        steps.push(...segments)
        after = n
      }
    }
    steps.push(...msg.steps)
    const gap = a.last ? now - a.last : 0
    a.credit = Math.min(300, a.credit + gap)
    a.last = now
    a.seq = msg.seq
    let vx = 0,
      vy = 0
    if ((a.alive || a.ghost) && playing) {
      for (const segment of steps) {
        if (!Array.isArray(segment) || segment.length !== 4 || !segment.every(finite)) continue
        // Each segment contains the time held and a requested velocity. Never
        // trust a player's absolute position, elapsed time, speed or dash length.
        let [ms, x, y, dash] = segment
        if (a.ghost) {
          dash = 0
          a.dash = 0
        }
        if (!x && !y) {
          vx = vy = 0
          continue
        }
        if (ms <= 0 || !Number.isFinite(Math.hypot(x, y))) continue
        ms = Math.min(ms, a.credit)
        a.credit -= ms
        if (dash && a.dashId !== dash && now - a.dashAt >= a.cooldown - 90) {
          a.dashAt = now
          a.dashId = dash
          a.dash = 170
        }
        const length = Math.hypot(x, y)
        const dashMs = dash && a.dashId === dash && now - a.dashAt < 480 ? Math.min(ms, a.dash) : 0
        a.dash -= dashMs
        const speed = Math.min(length, dashMs ? 423 : a.limit)
        const travel = (Math.min(423, length) * dashMs + Math.min(a.limit, length) * (ms - dashMs)) / 1000
        const nx = length ? x / length : 0,
          ny = length ? y / length : 0
        a.x = clamp(a.x + nx * travel, 22, a.w - 22)
        a.y = clamp(a.y + ny * travel, 68, a.h - 23)
        vx = nx * speed
        vy = ny * speed
      }
    }
    if ((a.x <= 22 && vx < 0) || (a.x >= a.w - 22 && vx > 0)) vx = 0
    if ((a.y <= 68 && vy < 0) || (a.y >= a.h - 23 && vy > 0)) vy = 0
    const dir = msg.dir === -1 ? -1 : 1
    const face = finite(msg.face) ? clamp(msg.face, -1.58, 1.58) : 0
    const round = (v) => Math.round(v * 100) / 100
    const packet = {
      motion: [
        slot,
        world,
        a.seq,
        round(a.x),
        round(a.y),
        round(vx),
        round(vy),
        dir,
        round(face),
        now,
        msg.t,
        a.dash,
      ],
    }
    a.pose = packet
    // The sender acknowledges its own command number and replays any later
    // moves on top. Other players see this pose without waiting for the host.
    for (const q of actors.values()) if (q.link?.open()) q.link.send(packet)
    // When WebSockets are unavailable, return the party poses in the same
    // response. Never fetch, parse or queue an arena to move a player.
    if (!link)
      return Array.from(actors.values())
        .filter((q) => q.pose && now - q.last < 950)
        .map((q) => q.pose.motion)
  }
  function remove(slot) {
    actors.delete(slot)
  }
  function read(slot, now) {
    const a = actors.get(slot)
    if (!a?.pose || now - a.last > 1000) return null
    const [, , , , , vx, vy, dir, face] = a.pose.motion
    return { x: a.x, y: a.y, vx, vy, dir, face }
  }
  return { update, input, remove, read }
}
