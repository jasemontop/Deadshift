let prev = 0
function frame(ts) {
  let dt = min(0.06, (ts - prev) / 1000)
  prev = ts
  time += dt
  lobbyScore()
  if (scene === 'home') town.mode ? drawTown(dt) : drawHome()
  else if ($('transit').hidden) {
    if (isGuest()) tweenParty(dt)
    else if (scene === 'play') {
      update(dt / 2)
      if (scene === 'play') update(dt / 2)
    } else if (scene === 'rest') rest(dt)
    zombieVoices()
    render()
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
