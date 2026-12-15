// Duel invitations use the same nearby-player card as party invitations.
const duelCall = (action, fields) => callServer('duel', { action, ...fields })
const duelColors = ['#ffda58', '#63efff']
const duelRules = 'Win two rounds. Grab a shield or rapid fire. Watch for bouncing and split shots!'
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
      duelRules +
      '</small><button id="duelCancel" class="pixel">Cancel</button>',
    cancel,
  )
  const panel = $('duelWait')
  $('opponents').prepend(portrait(sel, 1.3))
  $('opponents').append(portrait(q.hero, 1.3))
  $('duelCancel').onclick = cancel
  const until = Date.now() + 33000
  async function check() {
    try {
      const result = code
        ? await duelCall('status', { code })
        : await duelCall('challenge', { target: q.name })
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
          result.status === 'declined'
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
      '</em> wants to 1v1 • First to 2</span><button class="gold pixel" id="accept">Accept</button><button class="pixel" id="decline">Deny</button>',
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
    modal('<h1>1V1</h1><p id="duelJoin">Joining ' + tag(inv.name) + '…</p>')
    try {
      const data = await duelCall('accept', { code: inv.code })
      if (!data.room) {
        duelNote('That challenge is no longer available.')
        return
      }
      beginDuel(data)
    } catch (e) {
      duelNote(e.message)
    }
  }
  fx('pick')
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
  for (const user of party.players) {
    const el = document.createElement('div')
    el.className = 'duelSide'
    el.style.setProperty('--team', duelColors[user.slot])
    el.innerHTML =
      '<div class="duelFace"></div><div class="duelStats"><div class="duelName"><span>' +
      tag(user.name) +
      '</span><b></b></div><div class="duelHP"><i></i></div></div><div class="duelPoints"><i></i><i></i></div>'
    el.id = 'fighter' + user.slot
    el.querySelector('.duelFace').append(portrait(user.hero, 0.64))
    if (user.slot) panel.append(el)
    else panel.prepend(el)
  }
  $('goHome').textContent = 'Leave'
  $('duelHint').textContent = touch
    ? 'Drag FIRE to aim • Tap Dash to dodge'
    : 'WASD to move • Hold click to shoot • Space to dash'
}
function updateDuelHud() {
  const d = G.duel
  if (!d) return
  for (const q of [p, ...G.friends]) {
    const row = $('fighter' + q.slot)
    setLabel(row.querySelector('b'), q.hp + ' HP')
    row.querySelector('.duelHP i').style.width = q.hp + '%'
    ;[...row.querySelectorAll('.duelPoints i')].forEach((dot, i) =>
      dot.classList.toggle('won', d.score[q.slot] > i),
    )
  }
  setLabel($('roundTitle'), 'ROUND ' + G.wave)
  setLabel($('roundClock'), d.status === 'fight' ? String(ceil(d.clock)).padStart(2, '0') : 'VS')
  $('roundClock').classList.toggle('urgent', d.status === 'fight' && d.clock <= 10)
  const dash = $('dash')
  setLabel(dash.querySelector('span'), p.dashWait > 0 ? p.dashWait.toFixed(1) + 's' : 'Dash')
  dash.lastChild.style.width = 94 * max(0, 1 - p.dashWait / 2.45) + '%'
  const banner = $('duelBanner')
  banner.hidden = d.status === 'fight' || d.status === 'ended'
  const hint = $('duelHint')
  hint.hidden = d.status !== 'ready' && !(d.status === 'fight' && (d.pickup || p.burstTime > 0))
  if (d.status === 'ready')
    setLabel(
      hint,
      touch ? 'Drag FIRE to aim • Tap Dash to dodge' : 'WASD to move • Hold click to shoot • Space to dash',
    )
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
        ? 'ROUND WON'
        : 'ROUND LOST'
  const info = ready
    ? d.modifier === 'split'
      ? 'Every third shot splits into three'
      : d.modifier === 'bounce'
        ? 'Shots bounce off walls once'
        : 'First to 2 • You’re ' + (p.slot ? 'blue' : 'gold')
    : d.score.join('  –  ')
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
    '<h1>LEAVE 1V1?</h1><p>The other player will win this match.</p><div class="row"><button id="stayDuel" class="pixel gold">Keep playing</button><button class="pixel" id="quitDuel">Leave</button></div>',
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
  oval(x, y, 50, 50, '#211d38')
  ring(x, y, 48, duelColors[0], 1, 2)
  ring(x, y, 45, duelColors[1], 1, 2)
  for (let i = 0; i < 8; i++) {
    const a = time * 0.82 + (i * TAU) / 8
    star(x + cos(a) * 45, y + sin(a) * 45, 2, i % 2 ? duelColors[1] : duelColors[0])
  }
  const boost = G.duel.pickup
  if (!boost || boost.y > y + 40 || boost.y < y - 40) label('VS', x, y + 11, 36, '#fff2ad')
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
