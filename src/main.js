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
    'v8.9.5 · ' +
    (inRoom && party.dedicated ? 'Server match · ' : '') +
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
function specialClock() {
  return performance.now()
}
function frame(ts) {
  let dt = min(0.06, (ts - prev) / 1000)
  prev = ts
  time += dt
  if (party?.latest) consumeArena(party)
  lobbyScore()
  frames++
  if (ts - measuredAt > 1000) {
    fps = round((1000 * frames) / (ts - measuredAt))
    if (fps < 38) busyScreen = true
    if (measuredAt > 0 && viewScale === 2 && fps < 54 && !document.hidden && ts - measuredAt < 1350) {
      preferNative = true
      fitView()
    }
    if (fps > 49) busyScreen = false
    if (reducedFX) busyScreen = true
    frames = 0
    measuredAt = ts
    if ($('netStatus') && !$('veil').hidden) $('netStatus').textContent = netStatus()
  }
  if (scene === 'home') {
    if (town.mode) drawTown(dt)
    else drawHome()
  } else {
    if (G && p && !isGuest()) {
      const now = specialClock()
      tickSpecialClock(p, now)
      for (const q of G.friends) tickSpecialClock(q, now)
    }
    const visible = $('transit').hidden
    if (visible) {
      if (isGuest()) tweenParty(dt)
      else if (scene === 'play') {
        update(dt / 2)
        if (scene === 'play') update(dt / 2)
      } else if (scene === 'rest') rest(dt)
    }
    // Get input on the wire before the expensive part of a crowded frame.
    if (party?.playing) {
      updateMotion(dt)
      if ((party.slot || party.dedicated) && party.started) partyCamera()
      if (!party.slot && party.urgent) {
        party.urgent = false
        party.reply?.()
      }
    }
    if (visible) {
      zombieVoices()
      render()
    }
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
