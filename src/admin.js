let blocked = false,
  newsTimer,
  casting = false
function announce(text) {
  clearTimeout(newsTimer)
  $('broadcast').hidden = false
  $('bulletin').textContent = text
  newsTimer = setTimeout(() => ($('broadcast').hidden = true), 9400)
}
$('hideNews').onclick = () => ($('broadcast').hidden = true)
function banScreen(data) {
  if (blocked) return
  blocked = true
  accountReady = false
  resetInput()
  stopVoices()
  if (party) dropParty(false)
  document.body.classList.remove('versus')
  scene = 'home'
  $('hud').hidden = true
  $('home').hidden = false
  resize()
  modal(
    '<h1>TIME OUT</h1><p>' +
      escapeText(data.reason) +
      '</p><small>You can return after ' +
      new Date(data.until).toLocaleString() +
      '.</small><button class="pixel" id="rejoin">Check again</button>',
  )
  $('rejoin').onclick = () => location.reload()
}
function adminCall(action, extra = {}) {
  return callServer('admin', { action, ...extra })
}
function adminPanel() {
  if (!ownerHere) return
  modal(
    '<h1>👑 CONTROL ROOM</h1><div id="ops" class="stack"><div class="row"><input class="pixel entry" maxlength="140" placeholder="Global message" aria-label="Global message" id="newsText"><button class="pixel" id="sendAll">Send all</button></div><div class="row"><input class="pixel entry" placeholder="Username" maxlength="14" aria-label="Target player" id="who"><input class="pixel entry" placeholder="Amount" type="number" min="0" step="1" aria-label="Amount" id="amount"></div><div class="row"><button class="pixel" data-op="pay">Give ' +
      ticket() +
      '</button><button class="pixel" data-op="remove">Remove</button><button class="pixel" data-op="set">Set total</button></div><div class="row"><input class="pixel entry" id="reason" placeholder="Reason" aria-label="Reason" maxlength="140"><input class="pixel entry" id="minutes" placeholder="Minutes" type="number" min="1" max="525600" aria-label="Minutes"></div><div class="row"><button class="pixel" data-op="ban">Ban for time</button><button class="pixel" data-op="unban">Unban</button></div><div class="row"><button class="pixel" data-op="mute">Mute chat</button><button class="pixel" data-op="unmute">Unmute</button></div><div class="row"><button class="pixel" id="findOnline">Online players</button><button class="pixel" data-op="inspect">Player stats</button></div><div hidden id="playersOnline"></div><em id="adminResult" role="status"></em><div class="row"><button class="pixel" id="liveNow">Join / Watch</button><button id="sendHorde" class="pixel gold">Spawn zombies</button></div></div>',
    closeModal,
    true,
  )
  const output = $('adminResult')
  async function run(action, body) {
    try {
      const res = await adminCall(action, body)
      if (action === 'inspect') {
        output.textContent =
          body.target +
          ' • Wave ' +
          res.wave +
          ' • ' +
          fmt(res.kills) +
          ' kills • 🏆 ' +
          fmt(res.balance) +
          (res.muted ? ' • Muted ' + res.muted + ' min' : '') +
          (res.banned ? ' • Banned ' + res.banned + ' min' : '')
        return
      }
      if (action === 'mute' || action === 'unmute') {
        output.textContent =
          body.target + (action === 'mute' ? ' muted for ' + body.amount + ' min' : ' can chat again')
        return
      }
      output.textContent =
        action === 'broadcast'
          ? 'Message sent.'
          : body.target +
            ' • ' +
            (res.balance !== undefined
              ? 'New balance ' + fmt(res.balance)
              : action === 'ban'
                ? 'Banned for ' + body.amount + ' min'
                : 'Ban lifted')
      publishTotals()
    } catch (e) {
      output.textContent = e.message
    }
  }
  $('findOnline').onclick = async () => {
    const box = $('playersOnline')
    if (!box.hidden) {
      box.hidden = true
      return
    }
    try {
      const { people } = await adminCall('online')
      box.replaceChildren()
      box.hidden = false
      for (const q of people) {
        const btn = document.createElement('button')
        btn.className = 'pixel'
        btn.textContent = crownName(q.name) + (q.playing ? ' • In game' : ' • Lobby')
        btn.onclick = () => {
          $('who').value = q.name
          box.hidden = true
          run('inspect', { target: q.name })
        }
        box.append(btn)
      }
    } catch (e) {
      output.textContent = e.message
    }
  }
  $('sendAll').onclick = () => run('broadcast', { text: $('newsText').value })
  for (const btn of document.querySelectorAll('[data-op]'))
    btn.onclick = () => {
      const op = btn.dataset.op
      const field = $(['ban', 'mute'].includes(op) ? 'minutes' : 'amount')
      if (!field.value && !['unban', 'unmute', 'inspect'].includes(op)) {
        output.textContent = 'Enter ' + field.placeholder.toLowerCase()
        return
      }
      run(op, { target: $('who').value, amount: +field.value, text: $('reason').value })
    }
  $('liveNow').onclick = spectateMenu
  $('sendHorde').onclick = spawnMenu
}
async function spawnMenu() {
  modal(
    '<h1>SPAWN ZOMBIES</h1><p>Choose a player in a live wave. Everyone in their match will see the extra zombies.</p><div class="stack" id="liveList"><small>Finding matches…</small></div><div class="row"><button id="refreshHorde" class="pixel">Refresh</button><button class="pixel" id="backHorde">Back</button></div>',
    adminPanel,
  )
  $('refreshHorde').onclick = spawnMenu
  $('backHorde').onclick = adminPanel
  const el = $('liveList')
  try {
    const { live } = await adminCall('list')
    if (!el.isConnected) return
    el.replaceChildren()
    if (!live.length) el.textContent = 'Nobody is playing right now.'
    for (const q of live) {
      const b = document.createElement('button')
      b.className = 'pixel'
      b.disabled = !q.runKey
      b.textContent =
        q.name +
        ' • ' +
        (q.runKey ? (q.party ? 'Party' : 'Solo') + ' • Wave ' + q.wave : 'Waiting for an active wave')
      b.onclick = () => chooseHorde(q)
      el.append(b)
    }
  } catch (error) {
    el.textContent = error.message
  }
}
function chooseHorde(q) {
  const group = [1, 5, 10, 20]
  modal(
    '<h1>SPAWN ZOMBIES</h1><p>' +
      tag(q.name) +
      ' • ' +
      (q.party ? 'Whole party' : 'Solo') +
      ' • Wave ' +
      q.wave +
      '</p><div id="enemyStrip" class="row"><button id="prevEnemy" class="pixel" aria-label="Previous zombie">‹</button><div id="foePreview"></div><button id="nextEnemy" class="pixel" aria-label="Next zombie">›</button></div><div class="row" id="packSize">' +
      group.map((n) => '<button class="pixel">' + n + '</button>').join('') +
      '</div><small>They enter from the edges and count toward the wave.</small><em id="sentPack" role="status"></em><button id="spawnNow" class="pixel gold">Spawn</button>',
    spawnMenu,
  )
  const types = kinds.map((_, i) => i).filter((i) => !isBoss(i))
  let index = 0,
    count = 5
  const btn = $('spawnNow'),
    status = $('sentPack')
  function show() {
    const id = types[index]
    const picture = make(64, 58, () => {
      oval(32, 52, 16, 4, '#100e21')
      stamp(monster(id, 2), 32, 51, 1.1, 1)
    })
    $('foePreview').replaceChildren(picture, document.createTextNode(kinds[id][0]))
    for (const item of $('packSize').children)
      item.setAttribute('aria-pressed', Number(item.textContent) === count)
    btn.textContent = 'Spawn ' + count + ' ' + kinds[id][0] + (count === 1 ? '' : 's')
  }
  $('prevEnemy').onclick = () => {
    index = (index + types.length - 1) % types.length
    show()
  }
  $('nextEnemy').onclick = () => {
    index = (index + 1) % types.length
    show()
  }
  for (const item of $('packSize').children)
    item.onclick = () => {
      count = Number(item.textContent)
      show()
    }
  show()
  btn.onclick = async () => {
    btn.disabled = true
    status.textContent = 'Sending…'
    const kind = types[index]
    try {
      const result = await adminCall('spawn', {
        target: q.name,
        runKey: q.runKey,
        wave: q.wave,
        count,
        kind,
      })
      status.textContent =
        (result.queued ? 'Queued ' : 'Sent ') +
        result.count +
        ' ' +
        kinds[kind][0] +
        (result.count === 1 ? '' : 's') +
        ' • ' +
        q.name
      const until = performance.now() + 5000
      function countdown() {
        if (!btn.isConnected) return
        const seconds = ceil((until - performance.now()) / 1000)
        if (seconds > 0) {
          btn.textContent = 'Ready in ' + seconds + 's'
          setTimeout(countdown, 250)
        } else {
          btn.disabled = false
          show()
        }
      }
      countdown()
    } catch (error) {
      btn.disabled = false
      status.textContent = error.message
    }
  }
}
async function spectateMenu() {
  modal(
    '<h1>LIVE MATCHES</h1><p>Join a live survival wave or watch from the sidelines.</p><div id="liveList" class="stack"></div><div class="row"><button id="refreshLive" class="pixel">Refresh</button><button class="pixel" id="toPanel">Back</button></div>',
    adminPanel,
  )
  $('toPanel').onclick = adminPanel
  $('refreshLive').onclick = spectateMenu
  const el = $('liveList')
  try {
    const { live } = await adminCall('list')
    if (!live.length) el.textContent = 'Nobody is in a match right now.'
    for (const q of live) {
      const row = document.createElement('div')
      row.className = 'stat visitorRow'
      const who = document.createElement('span')
      who.textContent = q.name
      const sub = document.createElement('small')
      sub.textContent = q.runKey ? (q.party ? 'Party' : 'Solo') + ' • Wave ' + q.wave : 'Watch only'
      who.append(sub)
      const btn = document.createElement('button')
      btn.className = 'pixel'
      btn.textContent = 'Watch'
      btn.onclick = () => watchGame(q.name)
      row.append(who, btn)
      if (q.runKey) {
        const join = document.createElement('button')
        join.className = 'pixel gold'
        join.textContent = 'Join'
        join.dataset.player = q.name
        join.onclick = () => joinMatch(q, join)
        row.append(join)
      }
      el.append(row)
    }
  } catch (e) {
    el.textContent = e.message
  }
}
// Spectators receive a compact game-only scene. No canvas captures, chats,
// device credentials, account information, or other screen content are sent.
async function shareView() {
  if (casting || !realMatch()) return
  casting = true
  $('watchIndicator').hidden = false
  try {
    while (realMatch() && !blocked) {
      const data = {
        stage,
        night: G.night,
        w: W,
        h: H,
        wave: G.wave,
        left: G.need - G.done,
        hp: p.hp,
        people: [p, ...G.friends].map((q) => [
          q.id,
          q.x,
          q.y,
          q.dir,
          q.face,
          q.name || '',
          q.skin || 0,
          q.hat || 0,
          q.pet || 0,
          q.aura || 0,
          q.hp,
        ]),
        enemies: G.zs.map((q) => [q.id, round(q.x), round(q.y), q.dir, q.scale]),
        shots: G.shots.slice(-100).map((s) => [round(s.x), round(s.y), s.enemy ? 1 : 0]),
        builds: G.builds.map((b) => [b.kind, round(b.x), round(b.y)]),
      }
      const response = await callServer('observe', { frame: JSON.stringify(data) })
      if (response.spawn) receiveHorde(response.spawn)
      if (!response.watching) break
      await new Promise((r) => setTimeout(r, 165))
    }
  } catch {
  } finally {
    casting = false
    $('watchIndicator').hidden = true
  }
}
function watchGame(name) {
  modal(
    '<h1>WATCHING ' +
      escapeText(name) +
      '</h1><div id="feed" class="stack"><small>Connecting…</small><canvas id="liveMap"></canvas></div><button id="stopWatch" class="pixel">Back to matches</button>',
    spectateMenu,
    true,
  )
  const canvas = $('liveMap'),
    note = $('feed').firstChild
  $('stopWatch').onclick = spectateMenu
  let map, mapId
  const poll = async () => {
    if (!canvas.isConnected || $('veil').hidden) return
    try {
      const { frame } = await adminCall('watch', { target: name })
      if (frame && canvas.isConnected) {
        const f = JSON.parse(frame)
        if (
          !Number.isInteger(f.w) ||
          !Number.isInteger(f.h) ||
          f.w > 3600 ||
          f.h > 1100 ||
          f.h < 100 ||
          f.w < 100 ||
          !stages[f.stage]
        )
          throw Error('Waiting for the arena')
        note.textContent =
          stages[f.stage] + ' • Wave ' + f.wave + ' • ' + f.left + ' left • ' + f.hp + ' HP'
        const original = ctx,
          previous = parts
        try {
          const key = [f.stage, f.w, f.h].join()
          if (key !== mapId) {
            map = makeArena(f.stage, f.w, f.h)
            mapId = key
            canvas.width = f.w
            canvas.height = f.h
          }
          target(canvas)
          blit(map, 0, 0)
          if (f.night === 'bloodmoon') drawBloodmoon(f.w, f.h)
          const mask =
            f.night === 'blackout'
              ? drawBlackout(
                  f.people
                    .slice(0, 4)
                    .filter((row) => row[10] > 0)
                    .map(([, x, y, dir, face]) => lampFor({ x, y, dir, face }, f.w, f.h)),
                  f.w,
                  f.h,
                )
              : null
          for (const [kind, x, y] of f.builds.slice(0, 300))
            drawBuild({ kind, x, y, dir: 1, face: 0, hp: 1, maxhp: 1 })
          if (mask) {
            ctx.save()
            ctx.clip(mask)
          }
          for (const [i, x, y, dir, s] of f.enemies.slice(0, 150))
            if (kinds[i]) stamp(monster(i, floor(time * 4) % 2), x, y, clamp(s, 0.4, 2), dir === 1 ? 1 : -1)
          if (mask) ctx.restore()
          for (const [i, x, y, d, a, n, skin, hat, pet, aura] of f.people.slice(0, 4)) {
            if (!heroes[i]) continue
            drawAura(aura, x, y, 0.85, time)
            hero(i, x, y, 1, time, d === 1 ? 1 : -1, true, a, 0, 0, skin)
            if (hat) drawHat(hat, x, y, 1, time)
            if (pet) paintPet(pet, x - 18, y + 3, 0.8, time)
            label(crownName(String(n).slice(0, 14)), x, y - 49, 11, sun)
          }
          for (const [x, y, e] of f.shots.slice(0, 110)) star(x, y - 10, 3, e ? '#ff696f' : sun)
        } finally {
          ctx = original
          parts = previous
        }
      }
    } catch (e) {
      note.textContent = e.message
      return
    }
    setTimeout(poll, 210)
  }
  poll()
}

// The owner joins as an extra player. No earlier wave, kill or trophy
// credit is transferred to the visiting account.
async function joinMatch(row, button) {
  if (party || !ownerHere || !inTown()) return
  for (const b of $('liveList').querySelectorAll('button')) b.disabled = true
  button.textContent = 'Joining…'
  try {
    const info = await adminCall('visit', { ...identity(), target: row.name, runKey: row.runKey })
    if (!button.isConnected || $('veil').hidden || party || !inTown()) {
      callServer('leave', { room: info.room }).catch(() => {})
      return
    }
    const oldStage = stage,
      oldHard = hard
    departTown()
    const squad = (party = {
      ...info,
      visitor: true,
      playing: true,
      oldStage,
      oldHard,
      input: { dash: 0, cast: 0, tap: 0 },
      last: Date.now(),
    })
    modal(
      '<h1>JOINING MATCH</h1><p>Connecting to ' +
        tag(row.name) +
        '…</p><button id="cancelVisit" class="pixel">Cancel</button>',
      leaveVisit,
    )
    $('cancelVisit').onclick = leaveVisit
    syncChat()
    chatLoop(squad)
    networkLoop(squad)
  } catch (e) {
    if (!button.isConnected) return
    for (const b of $('liveList').querySelectorAll('button')) b.disabled = false
    button.textContent = 'Join'
    button.parentElement.querySelector('small').textContent = e.message
  }
}
function leaveVisit() {
  if (!party?.visitor) return
  const started = party.started
  dropParty()
  if (started) {
    scene = 'ended'
    stopVoices()
    home()
  } else {
    closeModal()
    enterTown()
  }
}
// A solo run already has a running world. Keep that exact world on its
// original device and attach a temporary guest to the existing relay.
function welcomeOwner(event) {
  if (
    party ||
    scene !== 'play' ||
    !G ||
    G.practice ||
    G.won ||
    G.runKey !== event.key ||
    event.player?.slot !== 4
  )
    return
  const q = event.player
  const bonus = heroes[q.hero].bonus,
    hp = 100 + bonus
  const guest = {
    ...initialPlayer(),
    ...q,
    id: q.hero,
    human: true,
    hp,
    maxhp: hp,
    inv: 2.4,
    damage: 1 + bonus / 100,
    x: clamp(p.x + (p.x < W / 2 ? 42 : -42), 22, W - 22),
    y: p.y,
    spent: 0,
    starting: 0,
    buys: Array(8).fill(0),
    ack: 0,
    rx: {},
    lastTap: 0,
    lastCast: 0,
    lastDash: 0,
  }
  const squad = (party = {
    playing: true,
    visitHost: true,
    started: true,
    slot: 0,
    room: event.room,
    players: [{ ...identity(), slot: 0 }, q],
    realtime: town.realtime,
    after: 0,
    input: { dash: 0, tap: 0, cast: 0 },
    oldStage: stage,
    oldHard: hard,
    last: Date.now(),
  })
  G.host = p
  G.coop = true
  G.friends = [guest]
  syncChat()
  chatLoop(squad)
  networkLoop(squad)
  notice('jasem joined the match')
}
function resumeSolo() {
  if (!party?.visitHost) return
  dropParty()
  G.coop = false
  G.friends = []
  if (scene === 'play' || scene === 'rest') notice('jasem left • Continuing solo')
  publishTotals()
}
