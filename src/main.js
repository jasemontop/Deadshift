let prev = 0,
  frames = 0,
  measuredAt = 0,
  fps = 0,
  busyScreen = false
function netStatus() {
  const inRoom = party?.playing,
    src = inRoom ? party : town
  const connected = (inRoom ? party.socket : town.stream)?.readyState === 1
  const transport = localGame
    ? 'Offline'
    : !inRoom && (!inTown() || party)
      ? 'Online'
      : connected
        ? 'WebSocket'
        : 'HTTP'
  const ms = connected ? src.ping : src.httpTime
  const ping = !localGame && (inRoom || (inTown() && !party)) && ms ? ' · ' + round(ms) + ' ms' : ''
  return (
    'v7.4 · ' +
    transport +
    ping +
    (fps ? ' · ' + fps + ' FPS' : '') +
    (inRoom && G
      ? liveMovement()
        ? party.motion.ws?.readyState === 1
          ? ' · Live movement'
          : ' · Movement via HTTP'
        : ' · Standard movement'
      : '')
  )
}
function frame(ts) {
  let dt = min(0.06, (ts - prev) / 1000)
  prev = ts
  time += dt
  lobbyScore()
  frames++
  if (ts - measuredAt > 1000) {
    fps = round((1000 * frames) / (ts - measuredAt))
    if (fps < 38) busyScreen = true
    if (fps > 49) busyScreen = false
    frames = 0
    measuredAt = ts
    if ($('netStatus') && !$('veil').hidden) $('netStatus').textContent = netStatus()
  }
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
  if (party?.playing) updateMotion(dt)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
