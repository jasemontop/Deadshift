// Duel invitations use the same nearby-player card as party invitations.
const duelCall = (action, fields) => callServer('duel', { action, ...fields })
// Keep the head and torso of oversized skins inside the same duel hit area.
function duelScale(id) {
  return id >= 27 ? 0.55 : id >= 25 ? 0.66 : id >= 21 ? 0.74 : id >= 18 ? 0.86 : 1
}
function duelSummary({ targetScore = 1, rounds = 3 } = {}) {
  return (
    targetScore +
    ' KO' +
    (targetScore === 1 ? '' : 's') +
    ' per round • ' +
    (rounds === 1 ? '1 round' : 'Best of ' + rounds)
  )
}
function duelSetup(q, inv = null) {
  const rules = { targetScore: 1, rounds: 3, stake: 0, ...inv?.rules }
  const cancel = () => {
    closeModal()
    if (inv) duelCall('decline', { code: inv.code }).catch(() => {})
  }
  const expires = performance.now() + (inv?.remaining || 30000)
  modal(
    `<div id="duelSetup">
 <h1>1V1 <em>VS ${tag(q.name)}</em></h1>
 ${
   inv
     ? '<div id="fixedRules">' + duelSummary(rules) + '</div>'
     : `<div class="duelSettings">
 <label>KOs to win a round<select id="koTarget">${Array.from({ length: 10 }, (_, i) => '<option>' + (i + 1) + '</option>').join('')}</select></label>
 <label>Rounds<select id="bestOf">${[1, 3, 5, 7, 9].map((n) => '<option value="' + n + '" ' + (n === 3 ? 'selected' : '') + '>' + (n === 1 ? '1 round' : 'Best of ' + n) + '</option>').join('')}</select></label></div>`
 }
 <div id="roundHelp"></div>
 <section id="bidPanel" aria-label="Trophy bid">
 <div id="bidRow"><label ${inv ? '' : 'for="duelBid"'}>${ticket(3.6)} ${inv ? (rules.stake ? 'TROPHY BID' : 'FRIENDLY') : 'TROPHY BID'}</label>
 ${inv ? '<strong>' + (rules.stake ? exactCash(rules.stake) + ' each' : 'No bid') + '</strong>' : '<input autocomplete="off" type="text" id="duelBid" aria-label="Optional trophy bid" maxlength="22" placeholder="Optional amount">'}
 </div>
 ${inv ? '' : '<div id="bidChoices">' + ['Free', '1K', '10K', '100K', '1M'].map((label, i) => '<button type="button" data-bid="' + (i ? label : '') + '">' + label + '</button>').join('') + '</div>'}
 <div id="stakeText" role="status"></div>
 <label id="confirmRow" hidden><input type="checkbox" id="confirmBid"><span></span></label></section>
 <div id="chooseBlaster">CHOOSE YOUR GUN</div>
 <div id="gunList"></div>
 <div id="rangePanel"><canvas id="testRange" width="330" height="62"></canvas><div id="gunTip"></div></div>
 <button class="pixel gold" id="sendDuel"></button></div>`,
    cancel,
    true,
  )
  const range = $('testRange'),
    pen = range.getContext('2d'),
    send = $('sendDuel')
  let gun = 0,
    startAt = 0
  const art = duelGuns.map((g) => gunSprite(g.tier))
  function choose(index) {
    gun = index
    startAt = performance.now()
    for (const [i, b] of [...$('gunList').children].entries()) b.setAttribute('aria-pressed', i === gun)
    const g = duelGuns[gun]
    $('gunTip').textContent = g.tip + ' • ' + g.power + (g.spread.length > 1 ? ' per pellet' : ' damage')
  }
  for (const [i, g] of duelGuns.entries()) {
    const b = document.createElement('button')
    const tile = make(39, 18, () => stamp(art[i], 9, 13, 1))
    b.append(tile, document.createTextNode(g.name))
    b.onclick = () => {
      choose(i)
      fx(shotSound(g.tier, 0))
    }
    $('gunList').append(b)
  }
  function update() {
    if (!inv) {
      rules.targetScore = +$('koTarget').value
      rules.rounds = +$('bestOf').value
      rules.stake = readCash($('duelBid').value.trim() || 0)
    }
    const n = rules.stake,
      needed = (rules.rounds + 1) / 2
    $('roundHelp').textContent =
      'Win ' + needed + (needed === 1 ? ' round' : ' rounds') + ' to take the match • 200 HP each'
    const valid = Number.isSafeInteger(n) && n >= 0 && n <= Math.floor(Number.MAX_SAFE_INTEGER / 2)
    const enough = valid && cashSub(account().balance, n) >= 0
    $('bidPanel').classList.toggle('risk', !!n)
    if (!inv)
      for (const el of $('bidChoices').children)
        el.setAttribute('aria-pressed', readCash(el.dataset.bid || 0) === n)
    $('stakeText').textContent = !valid
      ? 'Enter a whole number, like 1.5k.'
      : !enough
        ? 'Not enough trophies. You have ' + exactCash(account().balance)
        : n
          ? 'Win +' + exactCash(n) + '  /  Lose −' + exactCash(n) + ' • Leaving counts as a loss.'
          : inv
            ? 'No trophies at risk.'
            : 'Play for free or pick an amount. Both players must agree.'
    $('confirmRow').hidden = !enough || !n
    $('confirmRow').querySelector('span').textContent = n
      ? 'I agree to bid ' + exactCash(n) + ' trophies'
      : ''
    send.disabled = !enough || (!!n && !$('confirmBid').checked)
    send.textContent = inv ? 'Accept & play' : n && valid ? 'Send bid • ' + cashShort(n) : 'Send challenge'
  }
  if (!inv) {
    for (const el of $('bidChoices').children)
      el.onclick = () => {
        $('duelBid').value = el.dataset.bid
        $('duelBid').oninput()
      }
    $('duelBid').oninput = () => {
      $('confirmBid').checked = false
      update()
    }
    $('koTarget').onchange = $('bestOf').onchange = update
  }
  $('confirmBid').onchange = update
  send.onclick = () => {
    update()
    if (send.disabled) return
    const choice = { gun, ...rules, confirmStake: rules.stake }
    if (inv) acceptDuel(inv, choice)
    else sendChallenge(q, choice)
  }
  choose(0)
  update()
  function preview(now) {
    if (!range.isConnected || $('veil').hidden) return
    if (inv) {
      const secs = ceil((expires - now) / 1000)
      if (secs <= 0) return duelNote('The invitation expired.')
      setLabel(send, (rules.stake ? 'Accept bid' : 'Accept & play') + ' • ' + secs + 's')
    }
    const g = duelGuns[gun],
      col = weapon(g.tier).color
    pen.clearRect(0, 0, 330, 62)
    pen.fillStyle = '#24304c'
    for (let x = 0; x < 330; x += 15) for (let y = 0; y < 62; y += 15) pen.fillRect(x, y, 2, 2)
    const age = (now - startAt) / 1000
    pen.drawImage(art[gun], -34 + (age % g.delay < 0.07 ? -3 : 0), 2, 96, 37)
    pen.fillStyle = '#56648c'
    pen.fillRect(310, 4, 4, 54)
    for (let k = 0; k < 12; k++) {
      const distance = ((age % g.delay) + k * g.delay) * g.speed * 0.65
      if (distance > 245 && !g.banks) continue
      if (distance > 490) break
      for (const a of g.spread) {
        const x = 65 + (distance > 245 ? 490 - distance : distance),
          y = 30 + sin(a) * distance * 0.47
        pen.fillStyle = col
        pen.fillRect(x - 5, y - 2, g.tier === 7 ? 17 : 8, 5)
        pen.fillStyle = '#fff'
        pen.fillRect(x, y - 1, 3, 3)
      }
    }
    const impact = (age - 245 / (g.speed * 0.65)) % g.delay
    if (impact >= 0 && impact < 0.15) {
      pen.strokeStyle = col
      pen.lineWidth = 2
      pen.beginPath()
      pen.arc(309, 31, impact * (g.splash ? 190 : 65), 0, TAU)
      pen.stroke()
    }
    requestAnimationFrame(preview)
  }
  requestAnimationFrame(preview)
}
function duelNote(text) {
  modal(
    '<h1>1V1</h1><p id="duelNote">' +
      escapeText(text) +
      '</p><button class="pixel gold" id="duelOK">Back to lobby</button>',
    closeModal,
  )
  $('duelOK').onclick = closeModal
}
function challengePlayer(q) {
  if (town.duels === false) {
    duelNote('Open the Render game link to play 1v1.')
    return
  }
  duelSetup(q)
}
function sendChallenge(q, choice) {
  let code,
    stopped = false,
    alarm
  function cancel() {
    if (stopped) return
    stopped = true
    clearTimeout(alarm)
    closeModal()
    if (code)
      duelCall('cancel', { code })
        .then((r) => {
          if (r.room) callServer('leave', { room: r.room }).catch(() => {})
        })
        .catch(() => {})
  }
  modal(
    '<h1>1V1 CHALLENGE</h1><div class="versusPair" id="opponents"><em>VS</em></div><p id="duelWait">Waiting for ' +
      tag(q.name) +
      '…</p><small>' +
      duelSummary(choice) +
      ' • ' +
      duelGuns[choice.gun].name +
      '</small>' +
      (choice.stake
        ? '<div class="bidFlag">' + ticket() + ' BID • ' + exactCash(choice.stake) + ' each</div>'
        : '<div>Friendly duel</div>') +
      '<button id="duelCancel" class="pixel">Cancel</button>',
    cancel,
  )
  const panel = $('duelWait')
  $('opponents').prepend(portrait(sel, 1.3))
  $('opponents').append(portrait(q.hero, 1.3))
  $('duelCancel').onclick = cancel
  const until = Date.now() + 64000
  async function check() {
    try {
      const result = code
        ? await duelCall('status', { code })
        : await duelCall('challenge', { target: q.name, ...choice })
      if (stopped || !panel.isConnected || $('veil').hidden || party || !inTown()) {
        if (!code && result.code) duelCall('cancel', { code: result.code }).catch(() => {})
        return
      }
      code = code || result.code
      if (result.room) {
        beginDuel(result)
        return
      }
      if (!['waiting', 'starting'].includes(result.status)) {
        duelNote(
          result.status === 'funds'
            ? 'Both players need enough trophies.'
            : result.status === 'declined'
              ? q.name + ' declined your challenge.'
              : result.status === 'left'
                ? 'That player left the lobby.'
                : 'The challenge expired.',
        )
        return
      }
      if (Date.now() > until) {
        cancel()
        duelNote('The challenge expired.')
        return
      }
      alarm = setTimeout(check, 460)
    } catch (e) {
      if (stopped || !panel.isConnected || party) return
      if (code && Date.now() < until) {
        alarm = setTimeout(check, 900)
        return
      }
      duelNote(e.message)
    }
  }
  check()
}
function duelInvite(inv) {
  const el = $('invitation')
  html(
    el,
    '<span><em>' +
      tag(inv.name) +
      '</em> • 1v1<br>' +
      duelSummary(inv.rules) +
      (inv.rules?.stake
        ? '<b class="bidFlag">' + ticket() + ' BID • ' + exactCash(inv.rules.stake) + ' each</b>'
        : ' • Friendly') +
      '</span><button class="gold pixel" id="accept">' +
      (inv.rules?.stake ? 'Review bid' : 'Pick gun') +
      '</button><button class="pixel" id="decline">Deny</button>',
  )
  $('decline').onclick = () => {
    town.skip = inv.ts
    el.hidden = true
    duelCall('decline', { code: inv.code }).catch(() => {})
  }
  $('accept').onclick = async () => {
    el.hidden = true
    town.skip = inv.ts
    if (party || !inTown()) return
    duelSetup(inv, inv)
  }
  fx('pick')
}
async function acceptDuel(inv, choice) {
  modal('<h1>1V1</h1><p id="duelJoin">Joining ' + tag(inv.name) + '…</p>')
  try {
    const data = await duelCall('accept', { code: inv.code, ...choice })
    if (!data.room) {
      duelNote(
        data.status === 'funds'
          ? 'Both players need enough trophies.'
          : 'That challenge is no longer available.',
      )
      return
    }
    beginDuel(data)
  } catch (e) {
    duelNote(e.message)
  }
}
function beginDuel(data) {
  if (party || !inTown()) return
  departTown()
  const squad = (party = {
    ...data,
    duel: true,
    dedicated: true,
    realtime: town.realtime,
    playing: true,
    after: 0,
    oldStage: stage,
    oldHard: hard,
    input: { cast: 0, dash: 0, tap: 0 },
    last: Date.now(),
  })
  modal('<h1>1V1</h1><p>Connecting to the rooftop…</p>')
  syncChat()
  chatLoop(squad)
  networkLoop(squad)
}
function duelHud() {
  document.body.classList.add('versus')
  $('hud').insertAdjacentHTML(
    'beforeend',
    '<section id="duelBoard"><div id="duelCenter"><div id="roundTitle"></div><strong id="roundClock"></strong></div></section><div id="duelBanner" role="status"><strong></strong><span></span></div><div id="duelHint"></div>',
  )
  const panel = $('duelBoard')
  if (party.rules?.stake) {
    const bid = document.createElement('div')
    bid.id = 'liveBid'
    bid.title = exactCash(party.rules.stake) + ' trophies per player'
    html(bid, ticket(2.4) + ' BID ' + cashShort(party.rules.stake))
    panel.append(bid)
  }
  for (const user of party.players) {
    const el = document.createElement('div')
    el.className = 'duelSide'
    el.style.setProperty('--team', duelColors[user.slot])
    el.innerHTML =
      '<div class="duelFace"></div><div class="duelStats"><div class="duelName"><span>' +
      tag(user.name) +
      '</span><b></b></div><div class="duelHP"><i></i></div></div><div class="duelPoints"><strong></strong><div>' +
      '<i></i>'.repeat(((party.rules?.rounds || 3) + 1) / 2) +
      '</div></div>'
    el.id = 'fighter' + user.slot
    el.querySelector('.duelFace').append(portrait(user.hero, 0.64))
    if (user.slot) panel.insertBefore(el, $('liveBid'))
    else panel.prepend(el)
  }
  party.fighterStats = []
  $('goHome').textContent = 'Leave'
  $('duelHint').textContent = touch
    ? 'Drag FIRE to aim • Tap Dash to dodge'
    : 'WASD to move • Hold click to shoot • Space to dash'
}
function updateDuelHud() {
  const d = G.duel
  if (!d) return
  for (const q of [p, ...G.friends]) {
    const stats = q.hp + '/' + d.kos[q.slot] + '/' + d.score[q.slot]
    if (party.fighterStats[q.slot] === stats) continue
    party.fighterStats[q.slot] = stats
    const row = $('fighter' + q.slot)
    setLabel(row.querySelector('b'), q.hp + ' HP')
    row.querySelector('.duelHP i').style.width = (100 * q.hp) / q.maxhp + '%'
    setLabel(row.querySelector('.duelPoints strong'), d.kos[q.slot] + '/' + d.targetScore + ' KO')
    ;[...row.querySelectorAll('.duelPoints i')].forEach((dot, i) =>
      dot.classList.toggle('won', d.score[q.slot] > i),
    )
  }
  setLabel($('roundTitle'), 'R ' + d.round + '/' + d.rounds)
  setLabel($('roundClock'), d.status === 'fight' ? String(ceil(d.clock)).padStart(2, '0') : 'VS')
  $('roundClock').classList.toggle('urgent', d.status === 'fight' && d.clock <= 10)
  const dash = $('dash')
  setLabel(dash.querySelector('span'), p.dashWait > 0 ? p.dashWait.toFixed(1) + 's' : 'Dash')
  dash.lastChild.style.width = 94 * max(0, 1 - p.dashWait / 2.45) + '%'
  const banner = $('duelBanner')
  const hideBanner = d.status === 'fight' || d.status === 'ended'
  if (banner.hidden !== hideBanner) banner.hidden = hideBanner
  const hint = $('duelHint')
  const hideHint =
    d.status !== 'ready' && !(d.status === 'fight' && (d.pickup || p.burstTime > 0 || d.clock <= 10))
  if (hint.hidden !== hideHint) hint.hidden = hideHint
  if (d.status === 'ready') setLabel(hint, duelGuns[p.duelGun].name + ' • Dash into shots to reflect them!')
  else if (d.status === 'fight' && d.clock <= 10) setLabel(hint, 'FINAL 10 • Double damage!')
  else if (!hint.hidden)
    setLabel(
      hint,
      p.burstTime > 0
        ? 'Rapid fire • ' + ceil(p.burstTime) + 's'
        : d.pickup?.kind === 'guard'
          ? 'Grab the shield to block a hit'
          : 'Grab the bolt for 4s of rapid fire',
    )
  if (banner.hidden) return
  const ready = d.status === 'ready'
  const title = ready
    ? 'READY  ' + max(1, ceil(d.clock))
    : d.point < 0
      ? 'DRAW'
      : d.point === p.slot
        ? d.roundWon
          ? 'ROUND WON'
          : '+1 KO'
        : d.roundWon
          ? 'ROUND LOST'
          : 'KNOCKED OUT'
  const info = ready
    ? d.modifier === 'split'
      ? 'Every third shot splits into three'
      : d.modifier === 'bounce'
        ? 'Shots bounce off walls once'
        : duelSummary(d) + ' • You’re ' + (p.slot ? 'blue' : 'gold')
    : d.roundWon
      ? 'Rounds • ' + d.score.join(' – ')
      : 'KOs • ' + d.kos.join(' – ')
  if (banner.firstChild.textContent !== title) {
    setLabel(banner.firstChild, title)
    banner.firstChild.style.color = ready ? duelColors[p.slot] : d.point < 0 ? white : duelColors[d.point]
    banner.animate?.(
      [{ transform: 'translate(-50%,-50%) scale(.92)' }, { transform: 'translate(-50%,-50%) scale(1)' }],
      { duration: 170 },
    )
  }
  setLabel(banner.lastChild, info)
}
function duelFrame(f) {
  const last = G.duel
  G.duel = f.duel
  if (last?.status !== f.duel.status) {
    resetInput()
    party.localDash = 0
    party.flashAt = 0
    if (f.duel.status === 'fight') fx('start')
    if (f.duel.status === 'point') fx(f.duel.point === party.slot ? 'goal' : 'hurt')
  }
  if (f.phase === 'ended') {
    finishDuel(f.duel)
    return
  }
  scene = f.duel.status === 'fight' ? 'play' : 'waiting'
  updateDuelHud()
}
function duelLeave() {
  resetInput()
  modal(
    '<h1>LEAVE 1V1?</h1><p>The other player will win this match.</p>' +
      (party.rules?.stake
        ? '<div class="bidFlag">You lose ' + exactCash(party.rules.stake) + ' trophies.</div>'
        : '') +
      '<div class="row"><button id="stayDuel" class="pixel gold">Keep playing</button><button class="pixel" id="quitDuel">Leave</button></div>',
    closeModal,
  )
  $('stayDuel').onclick = closeModal
  $('quitDuel').onclick = () => {
    finishDuel()
    home()
  }
}
function finishDuel(result) {
  if (!party?.duel) return
  const won = result?.winner === party.slot
  const enemy = party.players.find((q) => q.slot !== party.slot)
  const title = !result ? 'DUEL ENDED' : won ? 'VICTORY!' : 'DEFEAT'
  const detail = !result
    ? 'Connection closed.'
    : result.reason === 'left'
      ? crownName(enemy.name) + ' left the match.'
      : result.score.join('  –  ')
  scene = 'ended'
  resetInput()
  stopVoices()
  fx(won ? 'goal' : 'end')
  dropParty()
  publishTotals()
  modal(
    '<h1 id="duelResult">' +
      title +
      '</h1><div class="versusPair" id="finalPair"><em>' +
      escapeText(detail) +
      '</em></div><p>1v1 against ' +
      tag(enemy.name) +
      (result?.stake
        ? '</p><div class="bidFlag">' +
          ticket() +
          ' BID • ' +
          exactCash(result.stake) +
          '</div><p>Check your bell for the result.'
        : '') +
      '</p><button id="duelHome" class="pixel gold">Back to lobby</button>',
    home,
  )
  if (result?.reason === 'score') {
    const rows = [p, ...G.friends].sort((a, b) => a.slot - b.slot)
    $('finalPair').prepend(portrait(rows[0].id, 1.3))
    $('finalPair').append(portrait(rows[1].id, 1.3))
  }
  $('duelHome').onclick = home
}
// Clamp predicted travel at contact until the authoritative hit, bounce or parry arrives.
// No client-side damage, score or wager is ever inferred from a preview.
function advanceDuelShot(s, foe, dx, dy) {
  const t = duelContact(s.x - foe.x, s.y - foe.y, dx, dy)
  const x = s.x + dx * min(t, 1),
    y = s.y + dy * min(t, 1)
  s.x = clamp(x, 0, W)
  s.y = clamp(y, 35, H)
  s.stopped = t <= 1 || s.x !== x || s.y !== y
}
// Fit the whole play area on both displays, including iPad portrait.
function duelCamera() {
  const key = innerWidth + 'x' + innerHeight
  if (party.viewport === key) return
  party.viewport = key
  const scale = min(innerWidth / W, innerHeight / H)
  Object.assign(cv.style, {
    width: W * scale + 'px',
    height: H * scale + 'px',
    left: '50%',
    top: '50%',
    transform: 'translate(-50%,-50%)',
  })
}
function duelCourt() {
  const x = W / 2,
    y = H / 2 + 4
  for (let j = 40; j < H - 14; j += 14) box(x - 1, j, 2, 7, '#fff3bb99')
  for (let i = 0; i < 2; i++) {
    const c = duelColors[i],
      s = i ? -1 : 1,
      edge = i ? W - 6 : 5
    box(edge - 2, 54, 4, H - 76, '#28243e')
    for (let j = 63; j < H - 30; j += 18) box(edge - 1, j, 2, 12, c)
    for (let j = 0; j < 3; j++) {
      const a = edge + s * (23 + 10 * j)
      line(a, y - 7, a + s * 6, y, c, 2)
      line(a + s * 6, y, a, y + 7, c, 2)
    }
  }
  if (!floorPreset.image) {
    oval(x, y, 50, 50, '#211d38')
    ring(x, y, 48, duelColors[0], 1, 2)
    ring(x, y, 45, duelColors[1], 1, 2)
    for (let i = 0; i < 8; i++) {
      const a = time * 0.82 + (i * TAU) / 8
      star(x + cos(a) * 45, y + sin(a) * 45, 2, i % 2 ? duelColors[1] : duelColors[0])
    }
  }
  const boost = G.duel.pickup
  if (!floorPreset.image && (!boost || boost.y > y + 40 || boost.y < y - 40))
    label('VS', x, y + 11, 36, '#fff2ad')
  if (boost) {
    const bx = boost.x,
      by = boost.y - 10 + round(2 * sin(time * 5)),
      guard = boost.kind === 'guard',
      color = guard ? '#64ffe2' : '#ffcc43'
    oval(bx, boost.y + 4, 11, 3, '#17132d88')
    oval(bx, by, 15, 15, '#161832')
    ring(bx, by, 14, color, 1, 2)
    if (guard) {
      for (let j = 0; j < 14; j++) {
        const w = j < 8 ? 7 : 14 - j
        box(bx - w, by - 7 + j, w * 2, 1, color)
        box(bx, by - 7 + j, w, 1, '#24aebb')
      }
      box(bx - 4, by - 5, 2, 6, '#ebffff')
    } else {
      line(bx + 3, by - 9, bx - 4, by + 1, color, 4)
      line(bx - 5, by + 1, bx + 5, by - 1, color, 4)
      line(bx + 4, by - 1, bx - 3, by + 9, color, 4)
    }
    for (let k = 0; k < 4; k++)
      star(bx + cos(2 * time + (k * TAU) / 4) * 19, by + sin(2 * time + (k * TAU) / 4) * 19, 2, color)
  }
  for (const q of [p, ...G.friends]) {
    if (q.barrier) ring(q.x, q.y - 12, 25, '#64ffe2', 0.85, 2)
    if (q.burstTime > 0) ring(q.x, q.y - 12, 23, '#ffcc43', 0.8, 2)
  }
}
