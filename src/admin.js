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
function closeControls() {
  if (scene === 'paused' && !party) resume()
  else closeModal()
}
function adminPanel() {
  if (!ownerHere && !helperHere) return
  if (chatOpen) chatClose(true)
  resetInput()
  if (realMatch() && !party && scene !== 'paused') {
    if (scene === 'shopping') closeShop()
    G.resumeScene = scene
    scene = 'paused'
    stopVoices()
  }
  const owner = ownerHere
  const banner = owner ? '👑 CONTROL ROOM' : 'HELPER DESK'
  const player =
    '<div class="row lookup"><input class="pixel entry" placeholder="Type a username" maxlength="14" aria-label="Target player" id="who" autocomplete="off" autocorrect="off" spellcheck="false" aria-controls="suggestList"><button class="pixel" id="findOnline">Online</button><button class="pixel" data-op="inspect">Stats</button></div><div id="suggestList" class="nameGrid" hidden></div><div hidden class="nameGrid" id="playersOnline"></div>'
  const tools = owner
    ? `<section class="controlBlock"><strong>Trophies</strong><div class="row"><input class="pixel entry" placeholder="Amount" type="number" min="0" step="1" aria-label="Amount" id="amount"><button class="pixel" data-op="pay">Give ${ticket()}</button><button class="pixel" data-op="remove">Remove</button><button class="pixel" data-op="set">Set total</button></div></section>`
    : ''
  const moderation = `<section class="controlBlock"><strong>${owner ? 'Moderation' : 'Chat · 5 minutes max'}</strong>
  <div class="row"><input class="pixel entry" id="minutes" placeholder="Minutes" type="number" min="1" max="${owner ? 525600 : 5}" aria-label="Minutes"><button class="pixel" data-op="mute">Mute chat</button><button class="pixel" data-op="unmute">${owner ? 'Unmute' : 'Undo my mute'}</button></div>
  ${owner ? '<div class="row"><input class="pixel entry" id="reason" placeholder="Ban reason" aria-label="Reason" maxlength="140"><button class="pixel" data-op="ban">Timed ban</button><button class="pixel" data-op="unban">Unban</button></div>' : '<small>Use short mutes for chat spam. You can undo your own mutes.</small>'}</section>`
  const roles = owner
    ? `<section class="controlBlock"><strong>Helpers</strong><small>Helpers can look up stats and mute chat for up to 5 minutes.</small>
    <div class="row"><button class="pixel" data-op="grantHelper">Add helper</button><button class="pixel" data-op="revokeHelper">Remove helper</button></div><div id="staffMembers" class="nameGrid"></div></section>`
    : ''
  const server = owner
    ? `<section class="controlBlock"><strong>Server</strong><button id="restartGames" class="pixel" type="button">Restart games</button><div class="row"><input class="pixel entry" maxlength="140" placeholder="Global message" aria-label="Global message" id="newsText"><button class="pixel" id="sendAll">Send all</button></div><div class="row"><button class="pixel" id="liveNow">${realMatch() ? 'Watch matches' : 'Join / Watch'}</button><button id="sendHorde" class="pixel">Spawn zombies</button></div></section>`
    : ''
  const liveTools = owner
    ? `<section class="controlBlock"><strong>Match coins</strong><small>For this survival run only. Pick a player above.</small><div class="row"><input id="coinValue" type="number" value="500" min="1" max="1000000" placeholder="Coins" class="pixel entry" aria-label="Match coins"><button class="pixel" id="giveMatch">Give coins</button></div><div class="row" id="coinQuick">${[100, 500, 2500, 10000].map((n) => '<button class="pixel" data-grant="' + n + '">' + fmt(n) + '</button>').join('')}</div></section>`
    : ''
  const tabs = owner
    ? `<div id="opsTabs" class="row">${['Match', 'Trophies', 'Moderation', 'Helpers'].map((x) => '<button class="pixel" type="button">' + x + '</button>').join('')}</div>`
    : ''
  const state =
    saveStorage === 'device'
      ? 'Browser saves only · Rankings and roles reset on restart.'
      : 'Shared saves connected'
  modal(
    `<h1>${banner}</h1><div id="ops"><small id="opsInfo">${party?.playing ? 'Your match is still live.' : owner ? state : 'Find a player by name.'}</small>${player}<div class="nameGrid" id="squadPicks" hidden></div><em id="adminResult" role="status">Select a player to get started</em>${tabs}<div id="opsGrid">${liveTools}${server}${tools}${moderation}${roles}</div></div>`,
    closeControls,
    owner,
  )
  const output = $('adminResult'),
    field = $('who'),
    box = $('playersOnline'),
    list = $('suggestList')
  let timer,
    seq = 0
  function names(el, items, empty) {
    el.replaceChildren()
    el.hidden = false
    if (!items.length) el.textContent = empty
    for (const item of items) {
      const name = item.name || item
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'pixel'
      btn.textContent = crownName(name) + (item.place ? ' · ' + item.place : '')
      btn.onclick = () => pick(name)
      el.append(btn)
    }
  }
  async function loadStaff() {
    if (!owner) return
    const el = $('staffMembers')
    try {
      const r = await adminCall('staff')
      if (el.isConnected) names(el, r.names, 'No helpers yet')
    } catch (e) {
      el.textContent = e.message
    }
  }
  function pick(name) {
    field.value = name
    ++seq
    list.hidden = box.hidden = true
    run('inspect', { target: name })
  }
  field.oninput = () => {
    const turn = ++seq,
      prefix = field.value.trim()
    clearTimeout(timer)
    list.hidden = box.hidden = true
    output.textContent = 'Select a player to get started'
    if (!prefix) return
    timer = setTimeout(async () => {
      try {
        const r = await adminCall('suggest', { prefix })
        if (turn === seq && list.isConnected) names(list, r.names, 'No matching players')
      } catch (e) {
        if (turn === seq) output.textContent = e.message
      }
    }, 105)
  }
  field.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (!list.hidden && list.querySelector('button')) list.querySelector('button').click()
      else if (field.value.trim()) pick(field.value.trim())
    }
    if (e.key === 'ArrowDown' && !list.hidden) {
      e.preventDefault()
      list.querySelector('button')?.focus()
    }
  }
  async function run(action, body) {
    const turn = ++seq
    list.hidden = box.hidden = true
    output.textContent = 'Checking…'
    try {
      const res = await adminCall(action, body)
      if (!output.isConnected) return
      if (['grantHelper', 'revokeHelper'].includes(action)) loadStaff()
      if (['pay', 'remove', 'set'].includes(action)) publishTotals()
      if (turn !== seq) return
      const target = body.target
      if (action === 'matchCoins') {
        output.textContent =
          target + ' · ' + fmt(res.coins) + ' match coins ' + (res.queued ? 'queued' : 'added')
      } else if (action === 'inspect') {
        output.textContent =
          target +
          ' · ' +
          res.role +
          ' · W' +
          res.wave +
          ' · ' +
          fmt(res.kills) +
          ' kills · 🏆 ' +
          fmt(res.balance) +
          (res.muted ? ' · Muted ' + res.muted + 'm' : '') +
          (res.banned ? ' · Banned ' + res.banned + 'm' : '')
      } else if (action === 'broadcast') {
        output.textContent = 'Message sent.'
        $('newsText').value = ''
      } else if (res.helper != null) {
        output.textContent = target + (res.helper ? ' is now a helper.' : ' is now a regular player.')
      } else if (res.balance != null) output.textContent = target + ' · 🏆 ' + fmt(res.balance)
      else
        output.textContent =
          target +
          ' · ' +
          {
            mute: 'Muted for ' + body.amount + ' min',
            unmute: 'Chat restored',
            ban: 'Banned for ' + body.amount + ' min',
            unban: 'Ban lifted',
          }[action]
    } catch (e) {
      if (turn === seq) output.textContent = e.message
    }
  }
  $('findOnline').onclick = async () => {
    const turn = ++seq
    list.hidden = true
    if (!box.hidden) {
      box.hidden = true
      return
    }
    try {
      const r = await adminCall('online')
      if (turn === seq) names(box, r.people, 'Nobody online')
    } catch (e) {
      output.textContent = e.message
    }
  }
  for (const btn of $('ops').querySelectorAll('[data-op]'))
    btn.onclick = () => {
      const action = btn.dataset.op,
        target = field.value.trim()
      const value = $(['ban', 'mute'].includes(action) ? 'minutes' : 'amount')
      if (!isTag(target)) {
        output.textContent = 'Choose a username first.'
        field.focus()
        return
      }
      if (['pay', 'remove', 'set', 'ban', 'mute'].includes(action) && !value.value) {
        output.textContent = 'Enter ' + value.placeholder.toLowerCase()
        value.focus()
        return
      }
      run(action, { target, amount: +value?.value || 0, text: $('reason')?.value || '' })
    }
  if (owner) {
    const tabs = [...$('opsTabs').children]
    function switchTools(i) {
      tabs.forEach((t, j) => t.setAttribute('aria-pressed', i === j))
      Array.from($('opsGrid').children).forEach((item, k) => (item.hidden = (k < 2 ? 0 : k - 1) !== i))
      $('opsGrid').classList.toggle('single', i > 0)
    }
    tabs.forEach((t, i) => (t.onclick = () => switchTools(i)))
    switchTools(0)
    if (realMatch() && !party?.duel) {
      const picks = [...new Set([saved.onlineName, ...G.friends.map((q) => q.name)].filter(isTag))]
      names($('squadPicks'), picks, '')
    }
    for (const b of $('coinQuick').children) b.onclick = () => ($('coinValue').value = b.dataset.grant)
    $('giveMatch').onclick = async () => {
      const target = field.value.trim(),
        amount = Number($('coinValue').value)
      if (!isTag(target)) {
        field.focus()
        output.textContent = 'Pick a player first.'
        return
      }
      const b = $('giveMatch')
      b.disabled = true
      try {
        await run('matchCoins', { target, amount })
        if (target === saved.onlineName) publishTotals()
      } finally {
        b.disabled = false
      }
    }
    $('restartGames').onclick = () => {
      modal(
        '<h1>RESTART GAMES?</h1><p>All players will see “Server restarting” for 10 seconds. Runs and parties will end.</p><small>Accounts, trophies and messages stay saved.</small><div class="row"><button class="pixel" id="cancelRestart">Cancel</button><button class="pixel" id="confirmRestart">Restart everyone</button></div><small role="alert" id="restartError"></small>',
        adminPanel,
      )
      $('cancelRestart').onclick = adminPanel
      $('confirmRestart').onclick = async () => {
        const b = $('confirmRestart')
        b.disabled = true
        try {
          await adminCall('restart', { confirm: true })
          if (b.isConnected) closeControls()
        } catch (e) {
          b.disabled = false
          if ($('restartError')) $('restartError').textContent = e.message
        }
      }
    }
    $('sendAll').onclick = () => run('broadcast', { text: $('newsText').value })
    $('liveNow').onclick = spectateMenu
    $('sendHorde').onclick = spawnMenu
    loadStaff()
  }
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
  const group = [1, 5, 10, 20, 50]
  modal(
    '<h1>SPAWN ZOMBIES</h1><p>' +
      tag(q.name) +
      ' • ' +
      (q.party ? 'Whole party' : 'Solo') +
      ' • Wave ' +
      q.wave +
      '</p><div id="enemyStrip" class="row"><button id="prevEnemy" class="pixel" aria-label="Previous zombie">‹</button><div id="foePreview"></div><button id="nextEnemy" class="pixel" aria-label="Next zombie">›</button></div><div class="row" id="packSize">' +
      group.map((n) => '<button class="pixel">' + n + '</button>').join('') +
      '</div><small>They enter from the edges and count toward the wave.</small><em id="sentPack" role="status"></em><div class="row"><button id="spawnNow" class="pixel gold">Spawn</button><button id="refreshWave" class="pixel">Refresh wave</button></div>',
    spawnMenu,
  )
  const types = kinds.map((_, i) => i).filter((i) => !isBoss(i))
  let index = 0,
    count = 5
  const btn = $('spawnNow'),
    status = $('sentPack')
  $('refreshWave').onclick = async () => {
    const el = $('refreshWave')
    el.disabled = true
    try {
      const data = await adminCall('list')
      if (!el.isConnected || $('veil').hidden) return
      const current = data.live.find((v) => v.name === q.name && v.runKey)
      if (!current) {
        spawnMenu()
        return
      }
      q = current
      $('modal').querySelector('p').textContent =
        q.name + ' · ' + (q.party ? 'Whole party' : 'Solo') + ' · Wave ' + q.wave
      status.textContent = 'Wave updated.'
    } catch (e) {
      status.textContent = e.message
    } finally {
      el.disabled = false
    }
  }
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
      const until = performance.now() + 1000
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
    '<h1>LIVE MATCHES</h1><p>' +
      (realMatch()
        ? 'Return to the lobby to join another match.'
        : 'Join a live survival wave or watch from the sidelines.') +
      '</p><div id="liveList" class="stack"></div><div class="row"><button id="refreshLive" class="pixel">Refresh</button><button class="pixel" id="toPanel">Back</button></div>',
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
      if (q.runKey && !realMatch() && !party) {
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
            if (hat) drawHat(hat, x, y, 1, time, i)
            if (pet) paintPet(pet, x - 18, y + 3, 0.8, time)
            label(crownName(String(n).slice(0, 14)), x, y - (i >= 21 ? 68 : 49), 11, sun)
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

let restartingGames = false
function restartBanner(event) {
  if (restartingGames || !event?.id || sessionStorage.getItem('lastRestart') === event.id) return
  restartingGames = true
  sessionStorage.setItem('lastRestart', event.id)
  const bar = document.createElement('div')
  bar.className = 'pixel'
  bar.id = 'restartBanner'
  bar.setAttribute('role', 'alert')
  document.body.append(bar)
  const end = performance.now() + clamp(event.ms, 0, 10000)
  const display = () => {
    bar.textContent = 'Server restarting · ' + ceil(max(0, end - performance.now()) / 1000) + 's'
  }
  display()
  const t = setInterval(display, 200)
  publishTotals()
  setTimeout(
    async () => {
      clearInterval(t)
      bar.textContent = 'Server restarting · Saving your progress…'
      resetInput()
      if (realMatch() && !party?.duel && !party?.visitor) {
        bankTrophies()
        saved.waveBest = max(saved.waveBest || 0, G.wave)
        saved.kills = (saved.kills || 0) + max(0, G.kills - (G.lastKills || 0))
        G.lastKills = G.kills
        save()
      }
      if (accountReady) await Promise.resolve(publishTotals()).catch(() => {})
      setTimeout(() => location.reload(), max(120, end - performance.now() + 350))
    },
    max(0, event.ms - 450),
  )
}
