// Apply every ordered patch to a private wire image. Rendering may skip
// intermediate frames, but never mutates this baseline or replays a stale tick.
function receiveState(s, data) {
  let f = data.state
  const prior = s.baseFrame
  if (!f) {
    if (prior && data.delta.serial <= prior.serial) return
    if (!prior || data.base !== prior.serial) {
      if (!s.resync) {
        s.resync = true
        s.flush?.()
      }
      return
    }
    f = { ...prior, ...data.delta }
    f.people = data.delta.people.map((row, i) => ({ ...prior.people[i], ...row }))
    const zs = new Map(prior.zs.map((row) => [row[0], row]))
    for (const uid of data.gone) zs.delete(uid)
    for (const row of data.put) zs.set(row[0], row)
    if (data.steps)
      for (const step of data.steps) {
        const id = Math.floor(step / 16384),
          row = zs.get(id).slice()
        row[1] += ((step >> 7) & 127) - 64
        row[2] += (step & 127) - 64
        zs.set(id, row)
      }
    const moves = data.move
    for (let i = 0; i < moves.length; i += 4) {
      const uid = moves[i],
        row = zs.get(uid).slice()
      row[1] = moves[i + 1]
      row[2] = moves[i + 2]
      row[3] = moves[i + 3]
      zs.set(uid, row)
    }
    f.zs = Array.from(zs.values())
    const shots = new Map(prior.shots.map((row) => [row[8], row]))
    f.shots = data.flying.map((row) => {
      if (row.length > 3) return row
      const [id, x, y] = row,
        next = shots.get(id).slice()
      next[0] = x
      next[1] = y
      return next
    })
  }
  if (prior && f.serial <= prior.serial) return
  s.resync = false
  s.baseFrame = f
  s.arrived = performance.now()
  s.worldTime = s.arrived
  s.latest = { ...f, people: f.people.map((row) => ({ ...row })), bits: f.bits.map((b) => ({ ...b })) }
  s.last = Date.now()
}
// A silent WebSocket can appear open for seconds. Fetch an independent
// full state over HTTP while keeping its input and movement channels alive.
function checkStream(squad, now) {
  if (!squad.dedicated || !squad.started || scene !== 'play' || document.hidden) return
  const gap = now - (squad.worldTime ?? now)
  if (gap < 290 || squad.repair || now < (squad.refreshAfter || 0)) return
  squad.repair = true
  squad.refreshAfter = now + 510
  squad.resync = true
  squad.flush?.()
  callServer('refresh', { room: squad.room })
    .then((data) => {
      if (squad !== party || !data.state) return
      receiveState(squad, data)
    })
    .catch(() => {})
    .finally(() => {
      squad.repair = false
    })
}
function serverLeader() {
  return !!party?.dedicated && !party.duel && party.slot === 0
}
function canAdvance() {
  return !isGuest() || serverLeader()
}
function partyOptions() {
  const side = innerWidth / innerHeight < 1.18 ? 0 : round(min(innerHeight * 0.289, innerWidth * 0.215))
  const width = innerWidth - side
  const h = max(342, min(650, round((455 * innerHeight) / width)))
  return { w: round((width * h) / innerHeight), h, hard, dedicated: 1 }
}
function serverBreak(f, enter) {
  if (!serverLeader()) return
  if (f.phase !== 'rest') {
    if (party.nextWave && f.wave > party.nextWave) {
      party.nextWave = 0
      party.nextMap = null
    }
    return
  }
  if (enter) {
    G.left = 3
    wavePay()
    if (G.wave === 20) victoryDialog()
  }
  if (scene === 'rest') rest(0)
}
function receiveHorde(event) {
  if (event?.groups) {
    for (const group of event.groups) receiveHorde(group)
    return
  }
  if (
    !event ||
    !realMatch() ||
    (party && !party.visitHost) ||
    event.runKey !== G.runKey ||
    event.wave !== G.wave
  )
    return
  const count = extraHorde(event.kind, event.count)
  if (count) {
    matchAlert({ action: 'spawn', kind: event.kind, count })
    fx('start')
  }
}
