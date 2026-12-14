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
      '</button><button class="pixel" data-op="remove">Remove</button><button class="pixel" data-op="set">Set total</button></div><div class="row"><input class="pixel entry" id="reason" placeholder="Reason" aria-label="Reason" maxlength="140"><input class="pixel entry" id="minutes" placeholder="Minutes" type="number" min="1" max="525600" aria-label="Minutes"></div><div class="row"><button class="pixel" data-op="ban">Ban for time</button><button class="pixel" data-op="unban">Unban</button></div><div class="row"><button class="pixel" data-op="mute">Mute chat</button><button class="pixel" data-op="unmute">Unmute</button></div><div class="row"><button class="pixel" id="findOnline">Online players</button><button class="pixel" data-op="inspect">Player stats</button></div><div hidden id="playersOnline"></div><em id="adminResult" role="status"></em><button class="pixel gold" id="liveNow">SPECTATE</button></div>',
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
}
async function spectateMenu() {
  modal(
    '<h1>LIVE MATCHES</h1><p>Game view only</p><div id="liveList" class="stack"></div><div class="row"><button id="refreshLive" class="pixel">Refresh</button><button class="pixel" id="toPanel">Back</button></div>',
    adminPanel,
  )
  $('toPanel').onclick = adminPanel
  $('refreshLive').onclick = spectateMenu
  const el = $('liveList')
  try {
    const { live } = await adminCall('list')
    if (!live.length) el.textContent = 'Nobody is in a match right now.'
    for (const q of live) {
      const btn = document.createElement('button')
      btn.className = 'pixel'
      btn.textContent = 'Watch ' + q.name
      btn.onclick = () => watchGame(q.name)
      el.append(btn)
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
      if (!(await callServer('observe', { frame: JSON.stringify(data) })).watching) break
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
