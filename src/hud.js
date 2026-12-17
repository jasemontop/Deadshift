function hud() {
  $('hud').className = ''
  const bar = items
    .map(
      (name, i) =>
        (i === 0
          ? '<div class="group" id="equipped"></div>'
          : i === 1
            ? '<div class="group">DEFENSES</div>'
            : i === 5
              ? '<div class="group">PERKS</div>'
              : '') +
        '<button type="button" class="pixel item" id="item' +
        i +
        '"><i class="art"></i><div><span class="itemName">' +
        name +
        '</span><small>' +
        icon('coin', 2.35) +
        '<span class="cost"></span></small></div><kbd>' +
        (i + 1) +
        '</kbd></button>',
    )
    .join('')
  html(
    'hud',
    '<div id="curtain"></div><section id="shop"><button id="wallet" disabled>' +
      icon('coin', 4.7) +
      '<span id="coins">0</span><span class="runStars">' +
      icon('star', 3) +
      '<span id="starRun"></span></span></button>' +
      bar +
      '' +
      dismissButton('exitRunShop', 'Close shop') +
      '<button class="pixel" id="shopClose">BACK TO GAME</button></section><div id="itemTip" hidden></div><div id="life">' +
      icon('heart', 3.7) +
      '<div id="meter"><div id="hpBar"></div><span id="hp"></span></div></div><button id="shopToggle" class="pixel">' +
      icon('coin', 3.6) +
      '<span id="cash"></span> SHOP</button><div id="counter"><div id="round"></div><div id="goal"></div></div><div id="tally" title="Trophies">' +
      icon('cup', 3) +
      '<span id="score"></span></div><button class="pixel" id="goHome">Lobby</button><button class="pixel square" aria-label="Pause" id="pause">' +
      icon('pause', 3) +
      '</button><div id="message"></div><div id="bossbar"><span></span><div></div></div><div id="guidance"></div><div id="chain"></div><div id="actions">' +
      ['super', 'dash']
        .map(
          (id, i) =>
            '<button class="pixel" id="' +
            id +
            '"><kbd>' +
            ['E', 'SPACE'][i] +
            '</kbd><span></span><div class="fill"></div></button>',
        )
        .join('') +
      '</div><button id="firePad" class="pixel">FIRE</button><div id="placing" hidden><span id="where"></span><button class="pixel" id="rotate">Rotate</button><button class="pixel" id="cancel">Cancel</button></div><div id="intermission" hidden><div id="summary"></div><button class="pixel gold" id="next"></button><div class="row"><button class="pixel" id="autoNext"></button><button class="pixel" id="swapMap" hidden>Change map</button></div></div>',
  )
  $('pause').onclick = pause
  $('shopToggle').onclick = openShop
  const special = $('super')
  special.title = heroes[sel].power + ' • ' + heroes[sel].desc + ' (E)'
  special.setAttribute('aria-label', 'Special • ' + heroes[sel].power + ' (E)')
  special.querySelector('kbd').after(flameMark())
  $('exitRunShop').onclick = $('shopClose').onclick = $('curtain').onclick = closeShop
  $('next').onclick = advance
  $('goHome').onclick = toLobby
  $('autoNext').onclick = () => {
    saved.autoStart = !saved.autoStart
    save()
    G.left = 3
    rest(0)
  }
  $('swapMap').onclick = () => {
    if (scene === 'rest') {
      scene = 'travel'
      mapDialog(true)
    }
  }
  $('rotate').onclick = () => (G.rot = !G.rot)
  $('cancel').onclick = cancelPlace
  let pad = $('firePad')
  pad.onpointerdown = (e) => {
    if (trigger) return
    e.preventDefault()
    pad.setPointerCapture(e.pointerId)
    setTrigger(e, true)
  }
  pad.onpointermove = (e) => {
    if (trigger?.id === e.pointerId) steer(e)
  }
  pad.onlostpointercapture = pad.onpointerup = pad.onpointercancel = release
  for (let [id, fn] of [
    ['super', power],
    ['dash', dash],
  ]) {
    if (id === 'super' && sel === 29) {
      special.setAttribute('aria-label', 'Hold for Hellgate, release to stop')
      special.onpointerdown = (e) => {
        if (e.button !== 0) return
        e.preventDefault()
        special.setPointerCapture(e.pointerId)
        pressGate(e.pointerId)
      }
      special.onpointercancel =
        special.onpointerup =
        special.onlostpointercapture =
          (e) => releaseGate(e.pointerId)
      special.onkeydown = (e) => {
        if (['Space', 'Enter'].includes(e.code)) {
          e.preventDefault()
          e.stopPropagation()
          pressGate(e.code)
        }
      }
      special.onkeyup = (e) => releaseGate(e.code)
      special.onblur = () => {
        releaseGate('Space')
        releaseGate('Enter')
      }
      continue
    }
    $(id).onpointerdown = (e) => {
      e.preventDefault()
      fn()
    }
    $(id).onclick = (e) => {
      if (!e.detail) fn()
    }
  }
  for (let i = 0; i < 8; i++) {
    let b = $('item' + i)
    const press = () => {
      buy(i)
      b.blur()
      if (b.matches(':hover') && !touch) showTip(i)
    }
    // Scrolling the touch shop must never buy an item. Mouse activation
    // happens on press. Click still supports keyboard and assistive input.
    let pressed = false
    b.onpointerdown = (e) => {
      pressed = false
      if (e.pointerType === 'mouse' && e.button === 0 && !b.disabled) {
        e.preventDefault()
        pressed = true
        press()
      }
    }
    b.onclick = (e) => {
      if (!e.detail || !pressed) press()
      pressed = false
    }
    b.onpointerenter = (e) => {
      if (e.pointerType === 'mouse') showTip(i)
    }
    b.onpointerleave = () => {
      $('itemTip').hidden = true
    }
    b.onfocus = () => {
      if (!touch) showTip(i)
    }
    b.onblur = () => {
      $('itemTip').hidden = true
    }
  }
}
function showTip(i) {
  if (G?.practice) return
  let b = $('item' + i),
    maxed = price(i) === Infinity
  let name = i ? items[i] : weapon(p.tier + 1).name
  let detail = i ? helpText[i] : weapon(p.tier + (maxed ? 0 : 1)).desc
  let tip = $('itemTip')
  tip.innerHTML =
    '<em>' +
    name +
    '</em>' +
    detail +
    (maxed
      ? '<small>Fully upgraded</small>'
      : i >= 5
        ? '<small>Level ' + G.buys[i] + ' / ' + limits[i] + '</small>'
        : '')
  tip.hidden = false
  tip.style.top = clamp((b.getBoundingClientRect().top / innerHeight) * 100, 2, 78) + 'rem'
}
function setLabel(el, text) {
  if (el.textContent !== text) el.textContent = text
}
function refreshShop() {
  let key =
    (p.colossus ? 'colossus' : '') +
    p.tier +
    '|' +
    G.coins +
    '|' +
    G.buys.join() +
    '|' +
    G.place +
    '|' +
    scene
  if (G.hudKey === key) return
  G.hudKey = key
  $('coins').textContent = cashShort(G.coins)
  $('wallet').classList.toggle(
    'manyDigits',
    String(G.coins).length > 4 || String(saved.stars || 0).length > 3,
  )
  $('cash').textContent = touch ? cashShort(G.coins) : fmt(G.coins)
  $('shop').classList.toggle('siege', !!p.colossus)
  $('equipped').textContent = p.colossus
    ? '♛ COLOSSUS'
    : 'LV ' + (p.tier + 1) + '  •  ' + weapon().name.toUpperCase()
  for (let i = 0; i < 8; i++) {
    let b = $('item' + i),
      cost = price(i),
      ok = G.coins >= cost,
      maxed = cost === Infinity
    b.classList.toggle('can', ok)
    b.classList.toggle('armed', !!i && i === G.place)
    if (!b.firstChild.firstChild || (!i && b.dataset.tier !== String(p.tier))) {
      b.firstChild.replaceChildren(shopArt(i))
      b.dataset.tier = p.tier
    }
    let name = !i ? (maxed ? 'Max level' : 'Upgrade gun') : items[i]
    b.querySelector('.itemName').textContent = name + (i >= 5 && G.buys[i] ? ' ' + G.buys[i] : '')
    b.querySelector('.cost').textContent = maxed ? 'MAX' : fmt(cost)
    b.setAttribute(
      'aria-label',
      name + (!i ? ' to ' + weapon(p.tier + 1).name : '') + (maxed ? ' max' : ' for ' + cost + ' coins'),
    )
  }
  $('placing').hidden = !G.place
  $('intermission').hidden = !canAdvance() || G.cleared !== G.wave || !!G.place || scene === 'victory'
  $('where').textContent = G.place
    ? defense(G.place).name +
      ' • ' +
      fmt(price(G.place)) +
      ' next • ' +
      (touch ? 'Tap' : 'Click') +
      ' to place'
    : ''
  $('rotate').hidden = !isWall(G.place)
  $('item0')
    .querySelector('.itemName')
    .setAttribute('data-next', weapon(p.tier + 1).name)
  $('wallet').title = 'Run coins and stars'
}
function updateHUD(force = false) {
  if (party?.duel) return updateDuelHud()
  if (!force && G.total - G.hudTime < 0.045) return
  G.hudTime = G.total
  trackQuest()
  refreshShop()
  setLabel($('starRun'), cashShort(saved.stars || 0))
  setLabel($('hp'), p.hp + ' / ' + p.maxhp)
  $('hpBar').style.width = (p.hp / p.maxhp) * 100 + '%'
  const endless = marathon()
  const completion = endless
    ? floor((G.t % 10) * 10)
    : G.need
      ? round(clamp(G.done / G.need, 0, 1) * 100)
      : 0
  if (G.hudCompletion !== completion) {
    G.hudCompletion = completion
    $('counter').style.setProperty('--cleared', completion + '%')
  }
  if ($('counter').dataset.night !== (G.night || '')) $('counter').dataset.night = G.night || ''
  setLabel(
    $('round'),
    endless
      ? 'ENDLESS  ' + survivalTime(G.t)
      : (hard ? difficulty().name.toUpperCase() + ' ' : '') + 'WAVE ' + G.wave,
  )
  const score = $('score'),
    total = fmt(G.score)
  if (score.textContent !== total) {
    score.textContent = total
    $('tally').classList.toggle('big', G.score >= 100000)
    if (!reducedFX && G.score && $('tally').animate)
      $('tally').animate(
        [
          { color: '#fff', transform: 'scale(1.06)' },
          { color: '#ffda40', transform: 'scale(1)' },
        ],
        { duration: 170 },
      )
  }
  setLabel(
    $('goal'),
    endless
      ? G.kills + ' kills • +' + (150 + 50 * floor(G.t / 10)) + ' in ' + (10 - floor(G.t % 10)) + 's'
      : G.cleared === G.wave
        ? 'Wave clear!'
        : G.need - G.done + ' / ' + G.need + ' left',
  )
  $('bossbar').hidden = !G.boss || G.boss.hp <= 0 || !!G.won
  if (G.boss) {
    setLabel($('bossbar').firstChild, kinds[G.boss.id][0])
    $('bossbar').lastChild.style.width = max(0, (G.boss.hp / G.boss.maxhp) * 100) + '%'
  }
  function state(id, str, ready, percent) {
    let b = $(id)
    setLabel(b.querySelector('span'), str)
    b.classList.toggle('ready', ready)
    b.lastChild.style.width = percent * 0.94 + '%'
  }
  state(
    'dash',
    p.dashWait > 0 ? p.dashWait.toFixed(1) + 's' : 'Dash',
    false,
    100 * max(0, 1 - p.dashWait / 2.45),
  )
  const timed = sel !== 29 && p.powerT > 0
  state(
    'super',
    timed
      ? 'Active ' + ceil(p.powerT) + 's'
      : sel === 29
        ? holdingGate()
          ? 'Release to stop'
          : touch
            ? 'Hold for fire'
            : 'Hold E'
        : coolSeconds()
          ? 'Cooldown ' + coolSeconds() + 's'
          : p.energy >= 100
            ? heroes[sel].power
            : 'Special ' + floor(p.energy) + '%',
    !timed && p.energy >= 100 && !coolSeconds(),
    timed ? (100 * p.powerT) / (timedSpecial(sel) ? 10 : castTimeline[sel]) : p.energy,
  )
  let msg = G.won
    ? '<em>WAVE CLEAR!</em>'
    : isGuest() && party.wait
      ? party.wait
      : G.toastT > 0
        ? escapeText(G.toast)
        : G.intro > 0
          ? '<em>' + escapeText(G.title.toUpperCase()) + '</em>' + escapeText(G.hint)
          : ''
  // The normal match toast still covers players who missed a live alert.
  if (G.toastT > 0 && msg && !$('rewardDrop').hidden) {
    const kind = $('rewardDrop').dataset.kind
    if (
      (kind === 'danger' && msg.startsWith('Reinforcements!')) ||
      (kind === 'user' && (msg === 'jasem joined the match' || msg === 'jasem is spectating'))
    )
      msg = ''
  }
  if (G.localUntil > performance.now()) msg = escapeText(G.localNote)
  if (p.hp <= 0 && party)
    msg = p.observer
      ? 'Spectating • Move to explore • Lobby to leave'
      : 'Ghost • Float around until the next wave'
  $('message').style.opacity = msg ? 1 : 0
  if (msg !== G.lastMessage) {
    $('message').innerHTML = msg
    G.lastMessage = msg
  }
  let tip =
    G.night === 'blackout'
      ? touch
        ? 'Move to turn your light • Drag FIRE to aim'
        : 'Aim your flashlight with the mouse'
      : G.night === 'bloodmoon'
        ? '+35% health  •  +20% speed  •  +25% damage'
        : G.rushAlert > 0
          ? 'HORDE INCOMING!'
          : G.wave === 1
            ? touch
              ? 'Left thumb to move • Drag FIRE to aim'
              : 'WASD to move  •  Hold left click to fire'
            : ''
  if (G.doubleUntil > G.total || G.quickUntil > G.total)
    tip =
      (G.doubleUntil > G.total ? 'Double run coins • ' : 'Speed up • ') +
      ceil(max(G.doubleUntil, G.quickUntil) - G.total) +
      's'
  if (isGuest() && G.wave === 1) tip = 'Your coins • Buy your own upgrades • / to chat'
  if (G.wave === 1 && p.tier === 0 && G.coins >= price(0))
    tip = touch ? 'Open SHOP to upgrade your gun!' : 'Upgrade ready!  Press 1 or click Upgrade gun'
  if (G.mission) tip = jobText(G.mission)
  $('guidance').hidden =
    p.hp <= 0 ||
    !tip ||
    !!G.place ||
    !!G.won ||
    G.cleared === G.wave ||
    (touch && G.t > 6) ||
    (G.t > 30 && G.rushAlert <= 0 && !(G.quickUntil > G.total || G.doubleUntil > G.total))
  if (endless) tip = 'Keep moving • Boss every 30 seconds'
  if (!G.practice && G.t < 6 && G.zs.some((z) => z.plates > 0)) tip = 'Each blue bar blocks one hit'
  if (sel === 29 && holdingGate()) {
    tip = touch ? 'Release the flame to stop' : 'Release E to close Hellgate'
    $('guidance').hidden = false
  }
  if (tip !== G.lastTip) {
    $('guidance').textContent = tip
    G.lastTip = tip
  }
  $('chain').hidden = G.chainTime <= 0 || G.streak < 3 || G.cleared === G.wave
  setLabel($('chain'), G.streak + '× STREAK')
  $('chain').style.opacity = min(1, max(0, G.chainTime * 2))
  $('actions').hidden = $('firePad').hidden = p.hp <= 0 || !!G.place || G.cleared === G.wave
}
/* SIM START */
function settleWave() {
  for (let o of G.orbs) pickup(o)
  G.orbs = []
  gainScore(G.wave * 100)
  tally(G.kills - (G.lastKills || 0), true)
  G.night = ''
  G.cleared = G.wave
  creditWave(G.wave)
  G.won = false
  G.boss = null
  G.zs = []
  G.bits = []
  G.toastT = 0
  G.intro = 0
  G.chainTime = 0
  G.left = 3
  for (let q of [p, ...G.friends]) {
    q.ghost = q.hp <= 0
    if (q.observer) continue
    if (!q.specialEnd && q.powerT > 0) endSpecial(q, specialClock())
    q.hp = q.hp > 0 ? min(q.hp + 9 + 3 * (q.skills || drills)[2], q.maxhp) : ceil(q.maxhp * 0.5)
  }
}
/* SIM END */
function endWave() {
  settleWave()
  scene = 'rest'
  resetInput(true)
  updateHUD(true)
  if (G.wave === 20) {
    victoryDialog()
    return
  }
  $('intermission').hidden = false
  wavePay()
  rest(0)
}
function victoryDialog() {
  saved.hard = true
  save()
  modal(
    '<h1>CITY SAVED!</h1><p>Wave 20 cleared. Reach wave 50 for Impossible!</p><div class="stack"><em>' +
      ticket(3) +
      fmt(G.score) +
      ' saved</em><button class="pixel gold" id="endless">KEEP GOING</button><button class="pixel" id="bank">Finish run</button></div>',
    () => $('endless').click(),
  )
  scene = 'victory'
  $('endless').onclick = () => {
    scene = 'rest'
    closeModal()
    wavePay()
    rest(0)
    updateHUD(true)
  }
  $('bank').onclick = () => finish(true)
}
function finish(win, quit = false) {
  if (party?.duel) return finishDuel()
  if (party?.visitor) return leaveVisit()
  if (G?.practice) return leavePractice(false)
  if (scene === 'ended') return
  bankTrophies()
  stopVoices()
  scene = 'ended'
  resetInput()
  fx(win ? 'goal' : 'end')
  tally(G.kills - (G.lastKills || 0), false)
  let old = saved.best || [],
    high = max(saved.high || 0, ...old.map((v) => v.score)),
    topWave = max(saved.waveBest || 0, ...old.map((v) => v.wave))
  saved.high = max(high, G.score)
  recordWave(G.wave)
  if (!marathon())
    saved.best = [...old, { name: saved.name, id: sel, score: G.score, wave: G.wave }]
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
  save()
  publishTotals()
  endParty(win, quit)
  postRun(win, quit, high)
}
function flameMark() {
  const mark = make(19, 22, () => {
    const palette = { r: '#e83f2d', o: '#ff832d', y: '#ffe861', w: '#fffdeb' }
    const rows = [
      '        rr',
      '        rrr',
      '       rror',
      '       ryoor',
      '      royoor',
      '     royyoor  r',
      '    royyoorr rr',
      '  r royyyoorrorr',
      '  rroyyyyoooyoor',
      '  royyyoyyyoyyorr',
      ' rroyyoyyyyyyyyor',
      ' royyoyywwyyyyyor',
      ' royoyyywwwyyyyor',
      ' royoyywwwwwyyyyr',
      ' rooyyywwwwwyyyyr',
      '  royywwwwwwyyyor',
      '  rroywwwwwwyyorr',
      '   rroywwwwwyorr',
      '    rroyyyyyoor',
      '      rroooorr',
      '        rrr',
    ]
    rows.forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (palette[c]) box(x, y, 1, 1, palette[c])
      }),
    )
  })
  mark.setAttribute('aria-hidden', 'true')
  return mark
}
