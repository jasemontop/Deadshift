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
  s.latest = { ...f, people: f.people.map((row) => ({ ...row })), bits: f.bits.map((b) => ({ ...b })) }
  s.last = Date.now()
}
function serverLeader() {
  return !!party?.dedicated && party.slot === 0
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
    G.left = 6
    wavePay()
    if (G.wave === 20) victoryDialog()
  }
  if (scene === 'rest') rest(0)
}
function receiveHorde(event) {
  if (!event || !realMatch() || party || event.runKey !== G.runKey || event.wave !== G.wave) return
  if (extraHorde(event.kind, event.count)) fx('start')
}
