// A lobby holds up to four players. Only the host advances the simulation.
// Guests send controls, render the same arena, and bank wave awards locally.
let party = null,
  chatTimer,
  chatOpen = false
const isGuest = () => !!(party?.playing && party.slot)
function identity() {
  saved.name = $('username').value = $('username').value.trim() || randomName()
  save()
  const { skin, pet, effect } = account()
  return { name: saved.name, hero: sel, stage, skin, pet, effect }
}
function partyMenu() {
  identity()
  modal(
    '<h1>PARTIES</h1><p>Join a squad or start a party for up to 4 players.</p><div class="roomTools"><button id="connectHelp" class="pixel">Invite friends</button><button class="pixel" id="reload">Refresh</button><button id="create" class="pixel gold">Create party</button></div><div class="stack" id="rooms"><small>Checking for parties…</small></div><div class="warn" id="roomWarn"></div><small>Playing as <em>' +
      escapeText(saved.name) +
      '</em> • ' +
      heroes[sel].name +
      '<br>Use a nickname. Other players can see it.</small>',
    closeModal,
  )
  $('connectHelp').onclick = connectionHelp
  const rooms = $('rooms')
  $('create').disabled = true
  let running = false
  async function refresh() {
    if (!rooms.isConnected || !backAction || running) return
    running = true
    try {
      const { list } = await callServer('list')
      if (!rooms.isConnected) return
      $('create').disabled = false
      let key = JSON.stringify(list)
      if (rooms.dataset.key !== key) {
        rooms.dataset.key = key
        rooms.innerHTML = list.length
          ? list
              .map(
                (r) =>
                  '<div class="stat room"><div><b>' +
                  escapeText(r.title) +
                  '</b><small>' +
                  stages[r.stage] +
                  ' • ' +
                  escapeText(r.host) +
                  '</small></div><div class="access ' +
                  (r.locked ? 'private' : '') +
                  '">' +
                  (r.locked ? 'Private' : 'Public') +
                  '<small>' +
                  r.size +
                  ' / 4</small></div><button data-room="' +
                  r.code +
                  '" ' +
                  (r.size >= 4 ? 'disabled' : '') +
                  ' class="pixel">' +
                  (r.size >= 4 ? 'Full' : 'Join') +
                  '</button></div>',
              )
              .join('')
          : '<p>No parties open yet.<br>Be the first to create one!</p>'
        rooms.querySelectorAll('[data-room]').forEach(
          (b) =>
            (b.onclick = () => {
              let room = list.find((r) => r.code === b.dataset.room)
              if (room.locked) passwordDialog(room)
              else tryJoin(room.code, '', b)
            }),
        )
      }
    } catch {
      if (rooms.isConnected) {
        rooms.innerHTML =
          '<p>Online parties need the game server.<br>Select Invite friends for setup steps.</p>'
        rooms.dataset.key = ''
        $('create').disabled = true
        online = false
      }
    } finally {
      running = false
    }
  }
  $('reload').onclick = refresh
  $('create').onclick = createDialog
  refresh()
  const loop = setInterval(() => {
    if (!rooms.isConnected || $('veil').hidden) clearInterval(loop)
    else refresh()
  }, 2600)
}
function createDialog() {
  modal(
    '<h1>CREATE PARTY</h1><form id="newRoom" class="stack" autocomplete="off"><label>Party name<input class="pixel entry" aria-label="Party name" id="roomName" maxlength="22" required></label><div class="modes" id="access"><button type="button" class="mode active pixel">Public</button><button type="button" class="mode pixel">Private</button></div><small id="visibility">Anyone here can join.</small><input class="pixel entry" id="password" aria-label="Party password" type="password" placeholder="Party password" maxlength="48" autocomplete="new-password" hidden><div class="stat">Starting map <em>' +
      stages[stage] +
      '</em></div><small>Change the map in the main lobby before creating a party.</small><div id="roomWarn" class="warn"></div><button id="hostRoom" class="gold pixel">Create party</button></form>',
    partyMenu,
  )
  $('roomName').value = (saved.name + "'s squad").slice(0, 22)
  const buttons = [...$('access').children]
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        buttons.forEach((x) => x.classList.toggle('active', b === x))
        $('password').hidden = !i
        $('password').required = !!i
        $('visibility').textContent = i
          ? 'Use a new 4–48 character password just for this party.'
          : 'Anyone here can join.'
      }),
  )
  $('newRoom').onsubmit = async (e) => {
    e.preventDefault()
    let btn = $('hostRoom')
    btn.disabled = true
    try {
      let info = await callServer('create', {
        ...identity(),
        title: $('roomName').value,
        locked: !$('password').hidden,
        password: $('password').value,
      })
      receiveRoom(info, btn)
    } catch (e) {
      if (btn.isConnected) {
        btn.disabled = false
        $('roomWarn').textContent = e.message
      }
    }
  }
}
function passwordDialog(room) {
  modal(
    '<h1>PRIVATE PARTY</h1><p>' +
      escapeText(room.title) +
      '</p><form class="stack" id="passForm"><input id="joinPass" class="pixel entry" type="password" maxlength="48" placeholder="Party password" aria-label="Party password" required autocomplete="off"><div id="roomWarn" class="warn"></div><button class="gold pixel" id="joinPrivate">Join party</button></form>',
    partyMenu,
  )
  $('passForm').onsubmit = (e) => {
    e.preventDefault()
    tryJoin(room.code, $('joinPass').value, $('joinPrivate'))
  }
  $('joinPass').focus()
}
async function tryJoin(room, password, btn) {
  btn.disabled = true
  try {
    receiveRoom(await callServer('join', { ...identity(), room, password }), btn)
  } catch (e) {
    if (btn.isConnected) {
      btn.disabled = false
      $('roomWarn').textContent = e.message
    }
  }
}
function receiveRoom(info, btn) {
  if (!btn.isConnected || $('veil').hidden) {
    callServer('leave', info).catch(() => {})
    return
  }
  let squad = (party = {
    ...info,
    players: [],
    input: { dash: 0, cast: 0, tap: 0 },
    after: 0,
    playing: false,
    last: Date.now(),
    oldStage: stage,
    oldHard: hard,
  })
  function leave() {
    dropParty()
    partyMenu()
  }
  modal(
    '<h1 id="lobbyTitle">PARTY</h1><p id="partyMeta">Connecting…</p><div id="members" class="stack"></div><p>Share health, coins and upgrades. The host shops and chooses maps.</p><small>Press / for party chat. Keep personal details private.</small><button class="pixel" id="copyLobby">Copy game link</button><div id="roomWarn" class="warn"></div><div class="row"><button class="pixel" id="exitParty">Leave</button>' +
      (info.slot
        ? '<em>Waiting for host…</em>'
        : '<button class="pixel gold" id="launchRoom" disabled>Start run</button>') +
      '</div>',
    leave,
  )
  setupCopy('copyLobby')
  $('exitParty').onclick = leave
  if (!info.slot)
    $('launchRoom').onclick = async () => {
      $('launchRoom').disabled = true
      try {
        const r = await callServer('launch', { room: squad.room })
        if (party !== squad) return
        squad.players = r.players
        squad.playing = true
        start()
        networkLoop(squad)
      } catch (e) {
        if (squad === party) {
          $('roomWarn').textContent = e.message
          $('launchRoom').disabled = false
        }
      }
    }
  syncChat()
  chatLoop(squad)
  async function lobby() {
    if (party !== squad || squad.playing) return
    try {
      const data = await callServer('lobby', { room: squad.room })
      if (party !== squad || squad.playing) return
      squad.last = Date.now()
      $('lobbyTitle').textContent = data.title
      $('partyMeta').textContent =
        (data.locked ? 'Private' : 'Public') +
        ' • ' +
        stages[data.stage] +
        ' • ' +
        data.players.length +
        ' / 4'
      if (JSON.stringify(squad.players) !== JSON.stringify(data.players)) {
        squad.players = data.players
        $('members').replaceChildren()
        for (let q of squad.players) {
          let row = document.createElement('div')
          row.className = 'stat'
          row.append(
            portrait(q.hero, 0.57),
            document.createTextNode(q.name + (q.slot === squad.slot ? ' (you)' : '')),
          )
          let em = document.createElement('em')
          em.textContent = (q.slot === 0 ? 'Host • ' : '') + heroes[q.hero].name
          row.append(em)
          $('members').append(row)
        }
      }
      if (!squad.slot) $('launchRoom').disabled = squad.players.length < 2
      if (squad.slot && data.mode !== 'lobby') {
        squad.playing = true
        networkLoop(squad)
        return
      }
    } catch (e) {
      if (party !== squad || squad.playing) return
      $('roomWarn').textContent = e.message
      if (Date.now() - squad.last > 7500) {
        dropParty()
        partyMenu()
        return
      }
    }
    setTimeout(lobby, 1150)
  }
  lobby()
}
function syncChat() {
  $('chat').hidden = !party
  $('chatMute').textContent = 'Mute'
  $('chats').replaceChildren()
  $('words').value = ''
  chatClose(true)
}
function chatClose(hide = false) {
  clearTimeout(chatTimer)
  $('words').blur()
  $('typing').hidden = true
  chatOpen = false
  $('chat').classList.remove('writing')
  if (hide) $('chats').hidden = true
  else
    chatTimer = setTimeout(() => {
      $('chats').hidden = true
    }, 6200)
}
function openChat() {
  if (!party) return
  resetInput()
  clearTimeout(chatTimer)
  chatOpen = true
  $('chat').classList.add('writing')
  $('typing').hidden = $('chats').hidden = false
  $('chats').scrollTop = $('chats').scrollHeight
  $('words').focus()
}
function chatKey(e) {
  if (!party) return false
  if (chatOpen) {
    if (e.code === 'Escape') {
      e.preventDefault()
      chatClose(true)
    }
    e.stopPropagation()
    return true
  }
  if (e.key === '/' || e.code === 'Slash') {
    e.preventDefault()
    openChat()
    return true
  }
  return false
}
$('chatMute').onclick = () => {
  if (!party) return
  party.muted = !party.muted
  $('chatMute').textContent = party.muted ? 'Unmute' : 'Mute'
  if (party.muted) {
    $('chats').replaceChildren()
    chatClose(true)
  }
}
$('chatHead').onclick = () => (chatOpen ? chatClose(true) : openChat())
$('typing').onsubmit = async (e) => {
  e.preventDefault()
  let text = $('words').value.trim()
  if (!text) {
    chatClose()
    return
  }
  let squad = party
  $('words').value = ''
  chatClose()
  try {
    await chats(squad, text)
  } catch (e) {
    if (squad === party) {
      chatLine('Game', e.message, -1)
      $('words').value = text
    }
  }
}
function chatLine(name, message, slot) {
  let el = document.createElement('div'),
    who = document.createElement('b')
  who.style.color = ['#ffdc57', '#82fdd4', '#b9a2ff', '#ffafce'][slot] || '#fdb692'
  who.textContent = name + '  '
  el.append(who, document.createTextNode(message))
  const log = $('chats')
  log.append(el)
  if (log.children.length > 30) log.firstChild.remove()
  log.hidden = false
  log.scrollTop = log.scrollHeight
  if (!chatOpen) chatClose()
}
async function chats(squad, text = '') {
  const data = await callServer('chat', { room: squad.room, after: squad.after, text })
  if (squad !== party) return
  for (let m of data.messages)
    if (m.seq > squad.after) {
      squad.after = m.seq
      if (!squad.muted || m.slot === squad.slot) chatLine(m.name, m.message, m.slot)
    }
}
async function chatLoop(squad) {
  if (squad !== party) return
  try {
    await chats(squad)
  } catch {}
  if (squad === party) setTimeout(() => chatLoop(squad), 1150)
}
document.addEventListener(
  'pointerdown',
  (e) => {
    if (chatOpen && !$('chat').contains(e.target)) chatClose(true)
  },
  true,
)
function dropParty(send = true) {
  if (!party) return
  const { room, slot, oldStage, oldHard } = party
  party = null
  syncChat()
  if (slot) {
    stage = oldStage
    hard = oldHard
  }
  if (send) callServer('leave', { room }).catch(() => {})
}
function setupPlayers() {
  Object.assign(p, {
    name: saved.name,
    slot: party?.slot || 0,
    id: sel,
    human: true,
    skin: account().skin,
    pet: account().pet,
    effect: account().effect,
  })
  document.body.classList.toggle('guest', isGuest())
  if (!party) return
  G.coop = true
  G.host = p
  if (isGuest()) return
  for (let q of party.players)
    if (q.slot) {
      G.friends.push({
        ...p,
        ...q,
        id: q.hero,
        damage: 1 + heroes[q.hero].bonus / 100 + 0.05 * (saved.gear?.[0] || 0),
        rx: {},
        lastTap: 0,
        lastCast: 0,
        lastDash: 0,
      })
      p.maxhp += 16 + floor(heroes[q.hero].bonus * 0.4)
    }
  p.hp = p.maxhp
}
function guestMenu() {
  if (!$('veil').hidden) {
    closeModal()
    return
  }
  resetInput()
  modal(
    '<h1>PARTY RUN</h1><p>The host controls the shop and pause. The run continues while this panel is open.</p><div class="stack"><button class="gold pixel" id="stayParty">Back to run</button><button class="pixel" id="guestSound">Settings</button><button class="pixel" id="leaveParty">Leave run</button></div>',
    closeModal,
  )
  $('guestSound').onclick = () =>
    soundSettings(() => {
      closeModal()
      guestMenu()
    })
  $('stayParty').onclick = closeModal
  $('leaveParty').onclick = () => finish(false, true)
}
function stepFriends(dt) {
  let host = p,
    original = sel
  for (let q of G.friends) {
    let i = q.rx
    let x = i.x || 0,
      y = i.y || 0,
      d = max(1, hypot(x, y))
    x /= d
    y /= d
    q.tier = host.tier
    q.maxhp = host.maxhp
    q.hp = host.hp
    q.gun -= dt
    q.dashWait -= dt
    q.inv -= dt
    q.dash -= dt
    q.kick = max(0, q.kick - 9 * dt)
    if (i.dash > q.lastDash) {
      q.lastDash = i.dash
      if (q.dashWait <= 0) {
        q.dash = 0.17
        q.inv = 0.31
        q.dx = x || (!y ? q.dir : 0)
        q.dy = y
        q.dashWait = 2.45
        circleFX(q.x, q.y, 24, heroes[q.id].color)
      }
    }
    let speed = host.speed * (q.id === 3 && q.powerT > 0 ? 2 : 1)
    if (q.dash > 0) {
      x = q.dx
      y = q.dy
      speed = 423
    }
    q.x = clamp(q.x + x * speed * dt, 22, W - 22)
    q.y = clamp(q.y + y * speed * dt, 68, H - 23)
    q.move = !!(x || y)
    q.step += dt
    faceDir(q, i.a || 0)
    try {
      p = q
      sel = q.id
      if (i.cast > q.lastCast) {
        q.lastCast = i.cast
        castSpecial()
      }
      if (q.gun <= 0 && (i.fire || i.tap > q.lastTap)) {
        q.lastTap = i.tap
        shoot(i.a || 0)
      }
      pulseSpecial(dt)
    } finally {
      p = host
      sel = original
      host.hp = q.hp
    }
  }
}
// Compact world snapshots omit collision references and local storage.
const syncFields =
  'wave t total kills score bestChain chainTime streak earned waveStart startScore coins cleared need spawned done won intro title hint toast toastT red shake rushAlert'.split(
    ' ',
  )
const foeFields = 'uid x y id boss hp maxhp r scale dir flash freeze lunge walk target warp'.split(' ')
function pickFields(obj, fields) {
  let out = {}
  for (let k of fields) out[k] = obj[k]
  return out
}
function snapshot(win = false, quit = false) {
  let frame = {
    ...pickFields(G, syncFields),
    stage,
    hard,
    W,
    H,
    phase: scene,
    win,
    quit,
    buys: G.buys,
    builds: G.builds,
    orbs: G.orbs,
    people: [p, ...G.friends].map((q) => ({ ...q, rx: undefined, hp: p.hp, maxhp: p.maxhp, tier: p.tier })),
    zs: G.zs.map((z) => pickFields(z, foeFields)),
    shots: G.shots.slice(-185).map(({ hit, ...s }) => s),
    danger: G.danger.map(({ z, fuse, ...h }) => h),
    bits: G.bits.slice(-90),
  }
  let json = JSON.stringify(frame, (k, v) => (typeof v === 'number' ? round(v * 100) / 100 : v))
  if (json.length > 91000) {
    frame.bits = []
    frame.shots = frame.shots.slice(-65)
    json = JSON.stringify(frame, (k, v) => (typeof v === 'number' ? round(v * 100) / 100 : v))
  }
  return json
}
function endParty(win, quit) {
  if (!party) return
  let squad = party
  if (!squad.slot) {
    let frame = snapshot(win, quit)
    squad.final = frame
    if (!squad.busy) sendEnd(squad)
  }
  dropParty(!!squad.slot)
}
function sendEnd(squad) {
  if (!squad.final) return
  let frame = squad.final
  squad.final = null
  callServer('push', { room: squad.room, frame, end: true }).catch(() => {})
}
async function networkLoop(squad) {
  if (squad !== party) return
  let then = performance.now()
  squad.busy = true
  try {
    if (!squad.slot) {
      let data = await callServer('push', { room: squad.room, frame: snapshot() })
      if (party !== squad) return
      let now = performance.now()
      for (let q of G.friends) {
        let row = data.inputs.find((x) => x.slot === q.slot)
        if (row) {
          if (row.ts !== q.lastStamp) {
            q.lastStamp = row.ts
            q.lastTime = now
          }
          q.rx = now - q.lastTime < 600 ? JSON.parse(row.input) : {}
        } else q.gone = true
      }
      G.friends = G.friends.filter((q) => !q.gone)
    } else {
      let control = { ...squad.input }
      if (squad.started && scene === 'play' && !chatOpen && $('veil').hidden) {
        let [x, y] = moveDir()
        Object.assign(control, { x, y, a: aimAngle(), fire: !!(trigger || keys.KeyF) })
      }
      let data = await callServer('pull', { room: squad.room, input: control })
      if (party !== squad) return
      if (data.frame) applyFrame(JSON.parse(data.frame))
    }
    squad.last = Date.now()
  } catch (e) {
    if (party !== squad) return
    if (Date.now() - squad.last > 11000) {
      if (!squad.started && squad.slot) {
        dropParty()
        partyMenu()
        return
      }
      if (!squad.slot) {
        dropParty()
        G.friends = []
        notice('Disconnected • Continuing solo')
        return
      }
      finish(false, true)
      return
    }
  } finally {
    squad.busy = false
    if (squad.final) sendEnd(squad)
  }
  if (squad === party) setTimeout(() => networkLoop(squad), max(12, 74 - (performance.now() - then)))
}
function applyFrame(f) {
  if (
    !Array.isArray(f.people) ||
    !Array.isArray(f.zs) ||
    f.zs.length > 190 ||
    !stages[f.stage] ||
    f.W < 100 ||
    f.W > 3600 ||
    f.H < 200 ||
    f.H > 1100
  )
    return
  let me = f.people.find((q) => q.slot === party.slot)
  if (!me || !heroes[me.id] || !Number.isInteger(f.cleared) || f.cleared < 0 || f.cleared > 5000) return
  if (!party.started) {
    party.started = true
    start()
  }
  party.frameW = f.W
  party.frameH = f.H
  if (stage !== f.stage || W !== f.W || H !== f.H) {
    stage = f.stage
    W = party.frameW = f.W
    H = party.frameH = f.H
    cv.width = W
    cv.height = H
    target(cv)
    buildMap()
  }
  hard = f.hard
  const oldWave = G.wave,
    oldKills = G.kills
  if (f.wave !== oldWave) {
    resetInput()
    fx('start')
  }
  const last = new Map(G.zs.map((z) => [z.uid, z]))
  let dt = clamp((performance.now() - (party.renderAt || 0)) / 1000, 0.05, 0.19)
  party.renderAt = performance.now()
  function smooth(o, prev) {
    if (prev && f.wave === oldWave && dist(o, prev) < 66) {
      o.tx = o.x
      o.ty = o.y
      o.x = prev.x
      o.y = prev.y
      o.blend = dt
    }
  }
  for (let z of f.zs) smooth(z, last.get(z.uid))
  for (let q of f.people) {
    let prev = q.slot === me.slot ? p : G.friends.find((r) => r.slot === q.slot)
    smooth(q, prev)
    if ((prev?.shotNo || 0) < q.shotNo)
      fx(q.tier ? 'tier' + (q.tier > 8 ? [3, 5, 7][(q.tier - 9) % 3] : q.tier) : 'shot' + heroes[q.id].base)
  }
  if (me.hp < p.hp) fx('hurt')
  if (f.kills > oldKills) fx('pop')
  Object.assign(G, pickFields(f, syncFields), {
    friends: f.people.filter((q) => q !== me),
    zs: f.zs,
    shots: f.shots,
    danger: f.danger,
    bits: f.bits,
    builds: f.builds,
    buys: f.buys,
    orbs: f.orbs,
    boss: f.zs.find((z) => z.boss),
    hudKey: '',
    hudTime: -1,
  })
  p = me
  bankTrophies()
  if (G.cleared > G.bankWave) {
    tally(G.kills - (G.lastKills || 0), true)
    creditWave(G.cleared)
    fx('goal')
  }
  if (f.phase === 'ended') {
    finish(!!f.win, !!f.quit)
    return
  }
  party.wait =
    {
      rest: 'Wave clear! Waiting for next wave…',
      paused: 'Host paused the run',
      shopping: 'Host is shopping',
      travel: 'Host is choosing the map',
      victory: 'City saved! Waiting for host…',
    }[f.phase] || ''
  scene = party.wait ? 'waiting' : 'play'
  if (party.wait) resetInput()
  partyCamera()
  updateHUD(true)
}
function partyCamera() {
  // Crop the arena on a guest device with a different display shape.
  const s = max(innerWidth / W, innerHeight / H)
  let w = W * s,
    h = H * s
  let x = clamp(innerWidth / 2 - p.x * s, innerWidth - w, 0)
  let y = clamp(innerHeight / 2 - p.y * s, innerHeight - h, 0)
  Object.assign(cv.style, { width: w + 'px', height: h + 'px', left: x + 'px', top: y + 'px' })
}
function tweenParty(dt) {
  if (!party.started) return
  partyCamera()
  for (let o of [p, ...G.friends, ...G.zs])
    if (o.blend > 0) {
      const f = min(1, dt / o.blend)
      o.x += (o.tx - o.x) * f
      o.y += (o.ty - o.y) * f
      o.blend -= dt
    }
  animateParticles(dt)
  for (let s of G.shots) {
    s.x += s.vx * dt
    s.y += s.vy * dt
  }
}

function setupCopy(id) {
  const btn = $(id)
  if (!btn) return
  let url = location.origin + location.pathname
  const local = ['localhost', '0.0.0.0', '127.0.0.1', '[::1]'].includes(location.hostname)
  if (local || location.protocol === 'file:') {
    btn.hidden = true
    return
  }
  btn.onclick = async () => {
    try {
      await navigator.clipboard.writeText(url)
      btn.textContent = 'Link copied!'
    } catch {
      let input = document.createElement('input')
      input.value = url
      input.className = 'pixel entry'
      input.readOnly = true
      btn.replaceWith(input)
      input.select()
    }
  }
}
function connectionHelp() {
  let local = ['localhost', '0.0.0.0', '127.0.0.1', '[::1]'].includes(location.hostname)
  let site = location.hostname.endsWith('.chatgpt.site')
  let details = site
    ? 'Open the site’s Share menu and invite friends if access is restricted. Copy the game link and send it to them.'
    : local
      ? 'Friends on the same Wi-Fi can open your computer’s local IP address with port ' +
        (location.port || '3000') +
        '. The localhost address only works on your computer.'
      : 'Give friends the link to this game server. Each person needs their own browser profile or device.'
  let steps =
    online || site || local
      ? '<p>' +
        details +
        '</p><button class="pixel" id="copyGame">Copy game link</button><div class="helpgrid"><em>1</em><div>Pick a nickname and survivor. Open Parties and create a named public or private party.</div><em>2</em><div>Friends open Parties and join that name. A private party needs the password you chose.</div><em>3</em><div>Start once everyone has joined. Keep the host tab active. Use / to chat.</div></div>'
      : '<p>This copy needs an online server for parties and shared scores.</p><div class="helpgrid"><em>1</em><div>Extract the game ZIP. Find server.mjs and README.md alongside index.html.</div><em>2</em><div>For home Wi-Fi, install Node.js 24, open a terminal in that folder and run <em>node server.mjs</em>.</div><em>3</em><div>For internet play, deploy the whole folder as a Node web service. Start with <em>node server.mjs</em> and give friends its HTTPS link. GitHub Pages runs the solo game only.</div></div>'
  modal(
    '<h1>INVITE FRIENDS</h1>' +
      steps +
      '<p>See the README in the ZIP for hosting steps.</p><button class="pixel gold" id="connectBack">BACK</button>',
    partyMenu,
  )
  $('connectBack').onclick = partyMenu
  setupCopy('copyGame')
}
