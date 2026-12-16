/* SIM START */
const modes = [
  { name: 'Normal', wave: 0, hp: 1, count: 1, speed: 1, pay: 1, hit: 1 },
  { name: 'Hard', wave: 20, hp: 1.42, count: 1.27, speed: 1.16, pay: 1.3, hit: 1.16 },
  { name: 'Impossible', wave: 50, hp: 1.88, count: 1.68, speed: 1.34, pay: 1.75, hit: 1.33 },
  { name: 'Endless', wave: 0, hp: 1, count: 1, speed: 1, pay: 1, hit: 1 },
]
const difficulty = () => modes[Number(hard)] || modes[0]
function gainScore(points) {
  G.rawScore = (G.rawScore || 0) + points
  G.score = round(G.rawScore * difficulty().pay)
}
/* SIM END */
function chooseMode(next, back = closeModal) {
  const best = stats().wave
  modal(
    '<h1>CHOOSE A MODE</h1><p>' +
      tag(saved.name) +
      ' • Best wave ' +
      best +
      '</p><div class="stack" id="difficulties">' +
      modes
        .map((m, i) => {
          const locked = best < m.wave && !((i === 1 && saved.hard) || (i === 2 && saved.impossible))
          return (
            '<button class="pixel modeCard" data-mode="' +
            i +
            '" ' +
            (locked ? 'disabled' : '') +
            '><span>' +
            m.name +
            '<small>' +
            (locked
              ? 'Reach wave ' + m.wave
              : i === 3
                ? 'One nonstop wave • Survive as long as you can'
                : i === 0
                  ? 'Start here'
                  : '+' + round((m.count - 1) * 100) + '% zombies • faster and tougher') +
            '</small></span><em>' +
            (i === 3 ? 'Time bonus' : ticket(3.3) + ' ×' + m.pay) +
            '</em></button>'
          )
        })
        .join('') +
      '</div><p>Endless pays more trophies every 10 seconds. Harder modes give a star every 5 waves.</p><small>Scores appear under your name. The game owner can watch or join live survival waves.</small>',
    back,
  )
  document.querySelectorAll('[data-mode]').forEach(
    (b) =>
      (b.onclick = () => {
        hard = +b.dataset.mode
        fx('pick')
        next()
      }),
  )
}
function rest(dt) {
  if (!serverLeader()) {
    animateParticles(dt)
    G.toastT -= dt
    G.total += dt
  }
  if (!G.place && !G.sideShop && $('veil').hidden && saved.autoStart) G.left -= dt
  $('next').textContent =
    'START WAVE ' + (G.wave + 1) + (saved.autoStart ? ' • ' + max(0, ceil(G.left)) : '')
  $('autoNext').textContent = 'Auto-start ' + (saved.autoStart ? 'ON' : 'OFF')
  $('autoNext').classList.toggle('active', !!saved.autoStart)
  $('swapMap').hidden = G.wave % 5 !== 0
  updateHUD()
  if (saved.autoStart && G.left <= 0) advance()
}
function advance() {
  if (scene !== 'rest' || G.place || !canAdvance()) return
  if (serverLeader()) {
    if (party.nextWave || party.order) return
    party.nextWave = G.wave
    party.flush?.()
    return
  }
  $('intermission').hidden = true
  beginWave()
}
function toLobby() {
  if (party?.duel) return duelLeave()
  if (party?.visitor) return leaveVisit()
  if (!G || scene === 'ended') return
  if (G.practice) {
    leavePractice(false)
    return
  }
  if (scene === 'shopping') closeShop()
  if (!isGuest()) pause()
  resetInput()
  modal(
    '<h1>BACK TO LOBBY?</h1><p>' +
      (party && canAdvance() ? 'This ends the match for the whole party. ' : '') +
      'You keep your trophies and records.</p><div class="row"><button class="pixel" id="cancelHome">Stay</button><button class="pixel gold" id="yesHome">LOBBY</button></div>',
    isGuest() ? closeModal : resume,
  )
  $('cancelHome').onclick = isGuest() ? closeModal : resume
  $('yesHome').onclick = () => {
    finish(false, true)
    home()
  }
}
