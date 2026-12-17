/* SIM START */
// Endless uses one wave ID for the entire match. Escalation, time awards,
// and the active crowd limit live in the same simulation for parties and solo.
function marathon() {
  return hard === 3 && !G.practice
}
function threat() {
  return marathon() ? 3 + floor(G.t / 6) : G.wave
}
function survivalClock() {
  const seconds = floor(G.t)
  if (seconds === G.timedSecond) return
  G.timedSecond = seconds
  if (seconds && seconds % 10 === 0) {
    const extra = 100 + seconds * 5
    gainScore(extra)
    G.timeBonus = (G.timeBonus || 0) + extra
    notice('Survived ' + seconds + 's  •  +' + extra + ' trophies')
    G.pattern = (G.pattern + 1) % rushPlans.length
    if (seconds % 30 === 0) G.mutation = one(mutations)
  }
  if (seconds && seconds % 30 === 0) G.reinforce = true
  if (G.reinforce && !G.boss && G.zs.length < 139) {
    G.boss = spawn(6 + ((floor(seconds / 30) - 1) % 4))
    if (G.boss) {
      G.reinforce = false
      G.boss.timer = 1.6
      G.rushAlert = 1
    }
  }
}
/* SIM END */
function survivalTime(seconds) {
  const s = floor(seconds || 0)
  return (
    (s >= 3600 ? floor(s / 3600) + ':' : '') +
    String(floor(s / 60) % 60).padStart(2, '0') +
    ':' +
    String(s % 60).padStart(2, '0')
  )
}
