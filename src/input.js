function downloadGame() {
  const blob = new Blob([initialPage], { type: 'text/html' }),
    a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'Deadshift.html'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
// Keep taps, aiming and movement responsive through a photo announcement.
window.addEventListener(
  'pointerdown',
  (e) => {
    const box = $('broadcast')
    if (!box.hidden && !box.contains(e.target) && box.matches('.picture,.bang')) hideBulletin()
  },
  { capture: true, passive: true },
)
const gateControls = new Set()
function holdingGate() {
  return (
    gateControls.size > 0 &&
    !document.hidden &&
    !chatOpen &&
    $('veil').hidden &&
    scene === 'play' &&
    !G?.won &&
    (!G?.practice || G.practice.step === 5)
  )
}
function pressGate(key) {
  if (
    sel !== 29 ||
    !ownerHere ||
    party?.duel ||
    p.hp <= 0 ||
    G.won ||
    scene !== 'play' ||
    gateControls.has(key)
  )
    return
  gateControls.add(key)
  power()
}
function releaseGate(key) {
  if (!gateControls.size) return
  if (key === undefined) gateControls.clear()
  else if (!gateControls.delete(key)) return
  if (gateControls.size || !p || !G || sel !== 29) return
  if (isGuest()) party.flush?.()
  else channelGate(false)
}
function resetInput(keepGate = false) {
  if (keepGate !== true) releaseGate()
  keys = {}
  stick = aim = look = trigger = pending = null
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && !$('broadcast').hidden && $('broadcast').matches('.picture,.bang')) {
    e.stopImmediatePropagation()
    hideBulletin()
    return
  }
  if (!$('transit').hidden) {
    e.preventDefault()
    return
  }
  if (!$('veil').hidden && ($('ops') || $('liveList') || $('enemyStrip') || $('liveMap'))) {
    if (e.code === 'Escape' && backAction) backAction()
    return
  }
  if (!$('veil').hidden && ($('letterForm') || $('mailSearch') || $('securityGate'))) {
    if (e.code === 'Escape' && backAction) backAction()
    return
  }
  if (chatKey(e)) return
  if (e.target.tagName === 'INPUT' && e.code !== 'Escape') return
  if (isGuest() && !$('veil').hidden && e.code !== 'Escape') return
  if (e.code === 'Escape') {
    if (backAction) backAction()
    else if ($('veil').hidden && scene === 'home' && town.mode && town.mode !== 'lobby') exitTownScreen()
    else if (scene === 'shopping' || G?.sideShop) closeShop()
    else if (G?.place && inShop()) cancelPlace()
    else if (scene === 'play' || scene === 'rest' || isGuest()) pause()
    return
  }
  if (scene === 'home') {
    if (town.mode) {
      townKey(e)
      return
    }
    if (e.target === $('username') || !$('veil').hidden) return
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault()
      const n = $('select').children.length
      const index = sel - pageIndex * 3
      const first = e.code === 'ArrowLeft' ? n - 1 : 0
      const next = index < 0 || index >= n ? first : (index + (e.code === 'ArrowLeft' ? n - 1 : 1)) % n
      select(pageIndex * 3 + next)
    }
    if (e.code === 'Enter' && e.target === document.body) $('join').requestSubmit()
    return
  }
  if (!inShop() || e.repeat) return
  if (e.code === 'KeyP') {
    pause()
    return
  }
  if (/^Digit[1-8]$/.test(e.code)) {
    buy(+e.code.slice(-1) - 1)
    return
  }
  if (e.code === 'KeyQ') {
    buy(2)
    return
  }
  if (isWall(G.place) && e.code === 'KeyR') {
    G.rot = !G.rot
    return
  }
  if (scene === 'rest' && e.code === 'Enter') {
    if (canAdvance()) advance()
    return
  }
  if (scene !== 'play') return
  keys[e.code] = true
  if (['Space', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault()
  if (e.code === 'Space' || e.code === 'ShiftLeft') dash()
  if (e.code === 'KeyE') sel === 29 ? pressGate('E') : power()
  if (e.code === 'KeyF' && !G.place) pending = { a: aimAngle(), life: 0.17 }
  if (e.code === 'KeyF' && isGuest() && !G.place) {
    party.input.tap++
    party.flush?.()
  }
})
window.addEventListener('keyup', (e) => {
  if (e.code === 'KeyE') releaseGate('E')
  delete keys[e.code]
  if (e.code === 'KeyF' && isGuest()) party.flush?.()
})
// Keep the virtual stick within a thumb's reach on a long drag. Once
// the thumb hits the rim, the origin follows so reversing takes one short slide.
function moveThumb(origin, point, radius) {
  let dx = point.x - origin.x,
    dy = point.y - origin.y
  const d = hypot(dx, dy)
  if (d > radius) {
    dx *= radius / d
    dy *= radius / d
    origin.x = point.x - dx
    origin.y = point.y - dy
  }
  origin.dx = d < 3 ? 0 : dx
  origin.dy = d < 3 ? 0 : dy
}
function point(e) {
  let rect = cv.getBoundingClientRect()
  return {
    x: ((e.clientX - rect.left) * W) / rect.width,
    y: ((e.clientY - rect.top) * H) / rect.height,
    id: e.pointerId,
  }
}
function setTrigger(e, fireStick = false) {
  if (scene !== 'play' || G.won || G.place || p.hp <= 0 || G.sideShop) return
  let m = point(e)
  if (fireStick) {
    let r = $('firePad').getBoundingClientRect()
    trigger = {
      id: e.pointerId,
      stick: true,
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
      a: p.dir > 0 ? p.face : Math.PI - p.face,
    }
    steer(e)
  } else {
    aim = m
    trigger = { id: e.pointerId }
  }
  pending = { a: aimAngle(), life: 0.17 }
  if (isGuest()) {
    party.input.tap++
    party.flush?.()
  }
}
function steer(e) {
  let x = e.clientX - trigger.x,
    y = e.clientY - trigger.y
  if (hypot(x, y) > 4) trigger.a = atan2(y, x)
}
cv.oncontextmenu = (e) => e.preventDefault()
cv.onpointerdown = (e) => {
  if (!inShop()) return
  if (scene === 'shopping' || G.sideShop) {
    closeShop()
    return
  }
  if (e.button === 2) {
    cancelPlace()
    return
  }
  e.preventDefault()
  if (G.place) {
    placeAt(point(e))
    return
  }
  if (scene !== 'play') return
  cv.setPointerCapture(e.pointerId)
  if (e.pointerType === 'touch') {
    if (!touch) {
      touch = true
      document.body.classList.add('touch')
      if (G?.practice) lessonCopy()
    }
    let m = point(e)
    if (e.clientX < innerWidth / 2 && !stick) stick = { ...m, dx: 0, dy: 0 }
    else if (!trigger) setTrigger(e)
  } else if (e.button === 0) setTrigger(e)
}
cv.onpointermove = (e) => {
  if (!inShop()) return
  let m = point(e)
  if (G.place) {
    G.cursor = m
    return
  }
  if (e.pointerType !== 'touch') look = m
  if (stick?.id === e.pointerId) {
    moveThumb(stick, m, 23)
  }
  if (trigger?.id === e.pointerId && !trigger.stick) aim = m
}
cv.onpointerleave = () => {
  if (G) G.cursor = null
  if (!trigger) look = null
}
function release(e) {
  if (stick?.id === e.pointerId) stick = null
  if (trigger?.id === e.pointerId) {
    trigger = null
    aim = null
    if (isGuest()) party.flush?.()
  }
}
cv.onpointercancel = cv.onpointerup = cv.onlostpointercapture = release
window.addEventListener('blur', () => {
  resetInput()
  if (!party && (scene === 'play' || scene === 'rest')) pause()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseGate()
  if (!party && document.hidden && (scene === 'play' || scene === 'rest')) pause()
})
