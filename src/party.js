// Node runs the party arena. Keep the legacy relay for portable HTTP copies.
// Guests send controls, render the same arena, and bank wave awards locally.
let party = null,
  chatTimer,
  chatOpen = false
const isGuest = () => !!(party?.playing && (party.slot || party.dedicated))
const partyColors = ['#ffdc57', '#82fdd4', '#c9b5ff', '#ffafce', '#fca5ff']
function identity() {
  saved.name = $('username').value =
    $('username')
      .value.trim()
      .replace(/[^\p{L}\p{N}_ .'-]/gu, '')
      .trim()
      .slice(0, 14) || randomName()
  save()
  const { skin, pet, effect, hat, aura } = account()
  return { name: saved.name, hero: sel, stage, skin, pet, effect, hat, aura }
}
function partyMenu() {
  identity()
  modal(
    '<h1>PARTIES</h1><p>Join a squad or start a party for up to 4 players.</p><div class="roomTools"><button class="pixel" id="reload">Refresh</button><button id="create" class="pixel gold">Create party</button></div><div class="stack" id="rooms"><small>Checking for parties…</small></div><div class="warn" id="roomWarn"></div><small>Playing as <em>' +
      tag(saved.name) +
      '</em> • ' +
      heroes[sel].name +
      '<br>Use a nickname. Other players can see it.</small>',
    closeModal,
  )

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
                  tag(r.host) +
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
          '<p>Online parties need the game server.<br>Open the hosted game and try again.</p>'
        rooms.dataset.key = ''
        $('create').disabled = true
        online = false
      }
    } finally {
      running = false
    }
  }
  $('reload').onclick = refresh
  $('create').onclick = () => chooseMode(createDialog, partyMenu)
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
      ' • ' +
      difficulty().name +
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
  departTown()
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
    '<h1 id="lobbyTitle">PARTY</h1><p id="partyMeta">Connecting…</p><div id="members" class="stack"></div><button id="friendsBtn" class="pixel">Invite a friend</button><div id="inviteMore" hidden></div><p>Each kill pays everyone. Spend your own coins on upgrades and defenses. Downed players return next wave.</p><small>Press / for party chat. Keep personal details private.</small><div id="roomWarn" class="warn"></div><div class="row"><button class="pixel" id="exitParty">Leave</button>' +
      (info.slot
        ? '<em>Waiting for host…</em>'
        : '<button class="pixel gold" id="launchRoom" disabled>Start run</button>') +
      '</div>',
    leave,
  )

  $('exitParty').onclick = leave
  $('friendsBtn').onclick = () => {
    const list = $('inviteMore')
    list.hidden = !list.hidden
    $('friendsBtn').textContent = list.hidden ? 'Invite a friend' : 'Hide players'
  }
  if (!info.slot)
    $('launchRoom').onclick = async () => {
      $('launchRoom').disabled = true
      try {
        const r = await callServer('launch', { room: squad.room, ...partyOptions() })
        if (party !== squad) return
        squad.players = r.players
        squad.playing = true
        squad.dedicated = r.dedicated
        if (!squad.dedicated) start()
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
          row.style.color = partyColors[q.slot]
          row.append(
            portrait(q.hero, 0.57),
            document.createTextNode(crownName(q.name) + (q.slot === squad.slot ? ' (you)' : '')),
          )
          let em = document.createElement('em')
          em.textContent = (q.slot === 0 ? 'Host • ' : '') + heroes[q.hero].name
          row.append(em)
          $('members').append(row)
        }
      }
      {
        if (!squad.slot) $('launchRoom').disabled = squad.players.length < 2
        $('friendsBtn').disabled = data.players.length >= 4
        const list = $('inviteMore'),
          rows = data.players.length < 4 ? data.nearby || [] : []
        const key = JSON.stringify(rows)
        if (list.dataset.key !== key) {
          list.dataset.key = key
          list.innerHTML = rows.length
            ? rows
                .map(
                  ({ name, zone }) =>
                    '<button class="pixel" data-greet="' +
                    escapeText(name) +
                    '">Invite ' +
                    tag(name) +
                    ' • ' +
                    (zone === 'shop' ? 'Shop' : 'Lobby') +
                    '</button>',
                )
                .join('')
            : '<small>' +
              (data.players.length >= 4 ? 'Party full' : 'No available players right now.') +
              '</small>'
          for (const b of list.querySelectorAll('button'))
            b.onclick = async () => {
              b.disabled = true
              try {
                await callServer('invite', { room: squad.room, target: b.dataset.greet })
                if (party === squad && b.isConnected) b.textContent = 'Sent to ' + b.dataset.greet
              } catch (e) {
                if (b.isConnected) $('roomWarn').textContent = e.message
              }
              setTimeout(() => {
                b.disabled = false
                b.textContent = '+ Invite ' + b.dataset.greet
              }, 10000)
            }
        }
      }
      if (squad.slot && data.mode !== 'lobby') {
        squad.dedicated = data.dedicated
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
    setTimeout(lobby, 425)
  }
  lobby()
}
function syncChat() {
  const publicRoom = !party && inTown() && town.mode !== 'inventory'
  $('chat').hidden = !party && !publicRoom
  $('chat').classList.toggle('lobbyTalk', !!publicRoom)
  $('channel').textContent = party
    ? party.duel
      ? 'Duel chat'
      : 'Party chat'
    : town.zone === 'shop'
      ? 'Shop chat'
      : 'Lobby chat'
  $('chatHead').title = localGame ? 'Chat is available online' : 'Press / to chat'
  $('chat').classList.toggle('offline', localGame)
  $('words').maxLength = party ? 120 : 72
  $('words').placeholder = party ? 'Message your party…' : 'Visible to everyone here…'
  $('chatMute').textContent = (party || town).muted ? 'Unmute' : 'Mute'
  const channel = party ? 'party-' + party.room : town.zone
  if ($('chats').dataset.channel !== channel || (!publicRoom && !party)) $('chats').replaceChildren()
  $('chats').dataset.channel = channel
  $('words').value = ''
  chatFolded = false
  chatCount(0)
  chatClose(true)
}
let chatFolded = false,
  chatUnread = 0
function chatCount(n) {
  chatUnread = n
  $('chatBadge').hidden = !n
  $('chatBadge').textContent = n > 99 ? '99+' : String(n || '')
}
function hideChatPreview() {
  $('chats').hidden = true
  $('chatFold').hidden = true
  $('latestChat').hidden = true
}
function followChat() {
  const log = $('chats')
  log.scrollTop = log.scrollHeight
  $('latestChat').hidden = true
  chatCount(0)
}
$('chatFold').onclick = () => {
  chatFolded = true
  chatClose(true)
}
$('latestChat').onclick = () => {
  followChat()
  $('words').focus()
}
$('chats').onscroll = () => {
  const el = $('chats')
  if (chatOpen && el.scrollHeight - el.scrollTop - el.clientHeight < 16) followChat()
}
function chatClose(hide = false) {
  clearTimeout(chatTimer)
  $('words').blur()
  $('typing').hidden = true
  chatOpen = false
  $('chat').classList.remove('writing')
  $('chatHead').setAttribute('aria-expanded', 'false')
  $('latestChat').hidden = true
  if (hide) hideChatPreview()
  else {
    $('chatFold').hidden = !$('chats').children.length
    chatTimer = setTimeout(hideChatPreview, 6200)
  }
}
function openChat() {
  if (!party && !walking()) return
  if (localGame) {
    modal(
      '<h1>LOBBY CHAT</h1><p>This copy is offline. Open the game on the same server as your friends to see them, chat and play together.</p><p>Use the Render game link in your browser.</p><button class="gold pixel" id="okChat">Got it</button>',
      closeModal,
    )
    $('okChat').onclick = closeModal
    return
  }
  $('chatHead').setAttribute('aria-expanded', 'true')
  resetInput()
  clearTimeout(chatTimer)
  chatOpen = true
  $('chat').classList.add('writing')
  $('typing').hidden = $('chats').hidden = false
  chatFolded = false
  $('chatFold').hidden = true
  followChat()
  $('words').focus()
}
function chatKey(e) {
  if (!party && !chatOpen && !walking()) return false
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
html('exitChat', icon('close', 2.45))
$('exitChat').onclick = () => chatClose(true)
$('chatMute').onclick = () => {
  const channel = party || town
  channel.muted = !channel.muted
  $('chatMute').textContent = channel.muted ? 'Unmute' : 'Mute'
  if (channel.muted) {
    chatCount(0)
    $('chats').replaceChildren()
    town.speech = {}
    party?.speech?.clear()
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
  chatClose(!!squad?.playing)
  try {
    if (squad) await chats(squad, text)
    else {
      const { zone, visit } = town
      const result = await callServer('say', { text, zone })
      if (!party && visit === town.visit && inTown()) showSpeech(saved.name, result.body, result.ts)
    }
  } catch (e) {
    if (squad === party) {
      chatFolded = false
      chatLine('Game', e.message, -1)
      if (!$('words').value) $('words').value = text
    }
  }
}
function chatLine(name, message, slot, preview = true) {
  let el = document.createElement('div'),
    who = document.createElement('b')
  who.style.color = partyColors[slot] || '#fdb692'
  who.textContent = crownName(name) + '  '
  el.append(who, document.createTextNode(message))
  const log = $('chats')
  const reading = chatOpen && log.scrollHeight - log.scrollTop - log.clientHeight > 24
  log.append(el)
  if (log.children.length > 30) log.firstChild.remove()
  if (!chatOpen && !preview) return
  if (!chatOpen && chatFolded) {
    chatCount(chatUnread + 1)
    return
  }
  log.hidden = false
  if (reading) {
    $('latestChat').hidden = false
    return
  }
  followChat()
  if (!chatOpen) {
    $('chatFold').hidden = false
    clearTimeout(chatTimer)
    chatTimer = setTimeout(hideChatPreview, party ? 6200 : 5000)
  }
}
async function chats(squad, text = '') {
  const data = await callServer('chat', { room: squad.room, after: squad.after, text })
  if (squad !== party) return
  receiveChat(squad, data.messages)
}
function receiveChat(squad, messages) {
  for (let m of messages)
    if (m.seq > squad.after) {
      squad.after = m.seq
      if (!squad.muted || m.slot === squad.slot) {
        const live = squad.playing && m.slot >= 0 && m.slot <= 4 && m.message && (m.age || 0) < 5500
        // The bubble is the in-game preview. Keep the full transcript behind
        // the chat button so it doesn't cover what the other player just said.
        chatLine(m.name, m.message, m.slot, !squad.playing)
        if (live) {
          if (!chatOpen && m.slot !== squad.slot) chatCount(chatUnread + 1)
          // Party snapshots replace character objects many times a second.
          // Keep the text on the channel, guarded by name as well as seat.
          const speech = (squad.speech ??= new Map())
          speech.set(m.slot, {
            name: m.name,
            text: m.message,
            start: performance.now(),
            life: 5500 - (m.age || 0),
          })
        }
      }
    }
}
async function chatLoop(squad) {
  if (squad !== party) return
  try {
    await chats(squad)
  } catch {}
  if (squad === party)
    setTimeout(() => chatLoop(squad), squad.playing && squad.socket?.readyState === 1 ? 4200 : 890)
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
  const { room, slot, oldStage, oldHard, duel } = party
  party.motion?.ws?.close()
  party.socket?.close()
  party.reconnecting?.close()
  party = null
  syncChat()
  if (slot || duel) {
    stage = oldStage
    hard = oldHard
  }
  if (send) callServer('leave', { room }).catch(() => {})
}
function personalNotice(msg) {
  G.localNote = msg
  G.localUntil = performance.now() + 1650
  updateHUD(true)
}
// Show a pending purchase immediately. The next server snapshot replaces
// this projection, then replays anything it has not acknowledged yet.
function previewOrder(order) {
  const [, i, kind, mod, x, y, rot] = order
  const cost = quote(i, G.buys, p.tier, kind)
  if (!Number.isFinite(cost) || G.coins < cost || p.hp <= 0 || G.won) return false
  if (i >= 1 && i <= 4) {
    const part = partFor(kind + '-' + mod)
    if (!part) return false
    const b = structure({ x, y }, part, rot, drills[3])
    if (!b.valid) return false
    b.owner = p.slot
    G.builds = [...G.builds, b]
  } else if (!i) p.tier++
  else if (i === 5) {
    p.maxhp += 30
    p.hp = min(p.maxhp, p.hp + 50)
  } else if (i === 6) p.speed += 12
  else if (i === 7) p.armor *= 0.88
  G.buys = G.buys.slice()
  G.buys[i]++
  G.coins = cashSub(G.coins, cost)
  return true
}
function orderGear(i, b) {
  if (p.hp <= 0 || party.duel) return
  const queue = (party.orders ??= [])
  if (queue.length >= 8) return personalNotice('Waiting for the server…')
  party.nextOrder = max(party.nextOrder || 0, p.ack || 0) + 1
  const order = [party.nextOrder, i, b?.kind || 1, b?.mod || 0, b?.x || 0, b?.y || 0, b?.rot || false]
  if (!previewOrder(order)) return
  queue.push(order)
  party.order = queue[0]
  if (!i) party.flashAt = time
  party.flush?.()
  fx(i ? 'pick' : 'level')
  G.bits.push({
    local: true,
    type: 'flash',
    x: b?.x ?? p.x,
    y: (b?.y ?? p.y) - 9,
    c: sun,
    t: -Math.PI / 2,
    l: 0.1,
  })
  personalNotice(
    i ? (b ? partFor(b.kind + '-' + b.mod)?.name : items[i]) : weapon().name + ' • ' + weapon().desc,
  )
}
function reconcileOrders(changed) {
  const items = party.orders
  if (!items?.length) return
  const acknowledged = p.ack || 0
  if (changed || p.hp <= 0) items.length = 0
  let receipt = false
  while (items.length && items[0][0] <= acknowledged) {
    items.shift()
    receipt = true
  }
  party.order = items[0] || null
  for (const order of items) previewOrder(order)
  if (receipt && !items.length) {
    G.localNote = p.receipt
    G.localUntil = performance.now() + 1400
  }
}
// The host validates price, limits and placement once per numbered request.
// Each player draws from the same earned amount, minus only their own spending.
/* SIM START */
function applyGear(q, input) {
  if (q.observer) return
  if (q.sovereign && typeof input.colossus === 'boolean') q.colossus = input.colossus
  if (!q.skills && input.skills && q.hp > 0) {
    const s = (q.skills = input.skills)
    q.speed = 105 + 4.2 * s[0]
    q.hp += s[6] * 5
    q.maxhp += s[6] * 5
    q.damage += 0.05 * s[5]
    q.starting = cashAdd(q.starting, 10 * s[7])
  }
  if (input.orders?.length) {
    for (const order of input.orders) applyGear(q, { order })
    return
  }
  if (!input.order || input.order[0] <= q.ack) return
  const [id, i, kind, mod, x, y, rot] = input.order
  q.ack = id
  q.receipt = 'Try again in a moment'
  if (!['rest', 'play'].includes(scene) || q.hp <= 0 || G.won) return
  const cost = quote(i, q.buys, q.tier, kind)
  if (cashSub(cashAdd(q.starting, G.earned), q.spent) < cost) {
    q.receipt = 'Not enough coins'
    return
  }
  if (i >= 1 && i <= 4) {
    const part = partFor(kind + '-' + mod)
    if (!part) return
    const b = structure({ x, y }, part, rot, q.skills?.[3] || 0)
    if (!b.valid) {
      q.receipt = 'Spot taken. Try another.'
      return
    }
    b.owner = q.slot
    G.builds.push(b)
    circleFX(b.x, b.y, 24, '#b5ff97')
    q.receipt = part.name + ' placed'
  } else if (i === 0) {
    q.tier++
    q.gun = 0
    q.receipt = weapon(q.tier).name + ' • ' + weapon(q.tier).desc
  } else if (i === 5) {
    q.maxhp += 30
    q.hp = min(q.maxhp, q.hp + 50)
    q.receipt = 'Health upgraded'
  } else if (i === 6) {
    q.speed += 12
    q.receipt = 'Speed upgraded'
  } else if (i === 7) {
    q.armor *= 0.88
    q.receipt = 'Armor upgraded'
  }
  q.spent = cashAdd(q.spent, cost)
  q.buys[i]++
  circleFX(q.x, q.y, 35, sun)
}
/* SIM END */
// The first three slots are unchanged for pre-8.6 accounts.
function starLevels() {
  return Array.from({ length: 7 }, (_, i) =>
    Number.isSafeInteger(saved.gear?.[i]) ? max(0, saved.gear[i]) : 0,
  )
}
function runSkills() {
  return [...drills.slice(0, 5), ...starLevels()]
}
function setupPlayers() {
  Object.assign(p, {
    name: saved.name,
    demon: sel === 29 && owns(29) && !party?.duel,
    sovereign: ownerHere && saved.name === 'jasem' && !party?.duel,
    slot: party?.slot || 0,
    id: sel,
    human: true,
    skin: account().skin,
    pet: account().pet,
    effect: account().effect,
    hat: account().hat,
    aura: account().aura,
  })
  document.body.classList.toggle('guest', isGuest())
  if (!party) return
  G.coop = true
  G.host = p
  const me = party.players.find((q) => q.slot === party.slot)
  if (me) {
    p.name = me.name
    p.id = me.hero
    sel = me.hero
    Object.assign(p, { skin: me.skin, pet: me.pet, effect: me.effect, hat: me.hat, aura: me.aura })
  }
  if (isGuest()) return
  for (let q of party.players)
    if (q.slot) {
      const hp = 100 + heroes[q.hero].bonus
      G.friends.push({
        ...p,
        ...q,
        demon: q.hero === 29 && q.demon === true,
        sovereign: q.sovereign === true,
        id: q.hero,
        damage: 1 + heroes[q.hero].bonus / 100,
        hp,
        maxhp: hp,
        speed: 105,
        spent: 0,
        starting: 0,
        buys: Array(8).fill(0),
        ack: 0,
        rx: {},
        lastTap: 0,
        lastCast: 0,
        lastDash: 0,
      })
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
    (party.duel
      ? '<h1>1V1</h1><p>' + duelSummary(party.rules) + ' • The duel continues while this menu is open.</p>'
      : '<h1>PARTY RUN</h1><p>Shop with your own coins. The run continues while this panel is open.</p>') +
      '<div class="stack"><button class="gold pixel" id="stayParty">Back to run</button><button class="pixel" id="guestSound">Settings</button><button class="pixel" id="leaveParty">Leave run</button></div>',
    closeModal,
  )
  $('guestSound').onclick = () =>
    soundSettings(() => {
      closeModal()
      guestMenu()
    })
  $('stayParty').onclick = closeModal
  if (serverLeader()) $('leaveParty').textContent = 'End run for everyone'
  if (party.duel) {
    $('stayParty').textContent = 'Back to duel'
    $('leaveParty').textContent = 'Leave duel'
  }
  $('leaveParty').onclick = () =>
    party?.duel ? duelLeave() : serverLeader() ? toLobby() : finish(false, true)
}
function stepFriends(dt) {
  let host = p,
    original = sel
  for (let q of G.friends) {
    let i = q.rx
    if (q.sovereign && typeof i.colossus === 'boolean') q.colossus = i.colossus
    let x = i.x || 0,
      y = i.y || 0,
      d = max(1, hypot(x, y))
    x /= d
    y /= d
    if (q.hp <= 0) {
      // Before the first snapshot a new observer sends zero coordinates.
      // Never turn that handshake into a move to the corner of the map.
      if (!followTeammate(q, dt) && q.observer && i.wave === G.wave && i.px > 0 && i.py > 0) {
        q.x = clamp(i.px, 22, W - 22)
        q.y = clamp(i.py, 68, H - 23)
      }
      continue
    }
    q.gun -= dt
    q.dashWait -= dt
    q.inv -= dt
    q.dash -= dt
    q.kick = max(0, q.kick - 9 * dt)
    if (i.dash > q.lastDash) {
      q.lastDash = i.dash
      if (q.dashWait <= 0) {
        q.dash = 0.17
        q.inv = max(q.inv, 0.31)
        q.dx = x || (!y ? q.dir : 0)
        q.dy = y
        q.dashWait = 2.45 - 0.15 * (q.skills?.[4] || 0)
        circleFX(q.x, q.y, 24, heroes[q.id].color)
      }
    }
    let speed = q.speed * (G.quickUntil > G.total ? 1.42 : 1) * (q.id === 3 && q.powerT > 0 ? 2 : 1)
    if (followTeammate(q, dt)) {
      q.goalX = q.x
      q.goalY = q.y
    } else {
      if (i.wave === G.wave && i.px && i.py) {
        q.goalX = i.px
        q.goalY = i.py
        const u = i.px - q.x,
          v = i.py - q.y,
          r = hypot(u, v)
        speed = min(r / dt, q.dash > 0 ? 445 : speed * (r > 14 ? 1.28 : 1.06))
        x = r ? u / r : 0
        y = r ? v / r : 0
      } else if (i.wave && i.wave !== G.wave) {
        x = 0
        y = 0
      } else if (q.dash > 0) {
        x = q.dx
        y = q.dy
        speed = 423
      }
      q.x = clamp(q.x + x * speed * dt, 22, W - 22)
      q.y = clamp(q.y + y * speed * dt, 68, H - 23)
      q.move = !!(x || y)
      faceDir(q, i.a || 0)
    }
    q.step += dt * (q.move ? 1.04 : 0.88)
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
    }
  }
}
// Compact world snapshots omit collision references and local storage.
/* SIM START */
const syncFields =
  'wave night t total mission gift quickUntil doubleUntil kills bossKills timeBonus score bestChain chainTime streak earned waveStart startScore coins cleared need spawned done won intro title hint toast toastT red shake rushAlert'.split(
    ' ',
  )
// Each packet stands alone, so slow connections can skip straight to the newest one.
function packFoe(z) {
  const flags =
    z.id |
    ((floor(z.walk) & 7) << 5) |
    (z.dir < 0 ? 256 : 0) |
    (z.flash > 0 ? 512 : 0) |
    (z.freeze > 0 ? 1024 : 0) |
    (z.lunge > 0 ? 2048 : 0) |
    (z.target ? 4096 : 0) |
    (z.boss ? 8192 : 0) |
    (z.nest ? 16384 : 0) |
    ((z.plates || 0) << 15) |
    (z.gilded ? 131072 : 0)
  const row = [z.uid, round(z.x * 4), round(z.y * 4), flags, round(z.scale * 100), ceil(z.maxhp)]
  if (z.warp || z.hp !== z.maxhp) row.push(ceil(z.hp))
  if (z.warp) row.push(z.warp)
  return row
}
function unpackFoe([uid, x, y, b, s, maxhp, hp = maxhp, warp]) {
  const id = b & 31,
    scale = s / 100
  return {
    uid,
    x: x / 4,
    y: y / 4,
    id,
    scale,
    r: kinds[id][3] * scale,
    maxhp,
    hp,
    warp,
    walk: (b >> 5) & 7,
    dir: b & 256 ? -1 : 1,
    flash: b & 512,
    freeze: b & 1024,
    lunge: b & 2048,
    target: !!(b & 4096),
    boss: !!(b & 8192),
    nest: !!(b & 16384),
    plates: (b >> 15) & 3,
    gilded: !!(b & 131072),
  }
}
const personFields =
  'name slot id skin hat aura pet effect human ghost observer colossus hp maxhp tier x y dir move step face kick gun dashWait inv energy speed armor powerT powerAge cooldown nextPower cx cy trail powerDir shotNo lastDash goalX goalY buys ack receipt'.split(
    ' ',
  )
function pickFields(obj, fields) {
  let out = {}
  for (let k of fields) out[k] = obj[k]
  return out
}
function worldFrame(win = false, quit = false, loading = 0) {
  const bits = []
  for (const f of G.fields || []) bits.push(fieldArt(f))
  // Decorative sparks are rebuilt on each screen from the death effect.
  for (let j = G.bits.length - 1; j >= 0 && bits.length < 44; j--) {
    const a = G.bits[j]
    if (a.type !== 'spark' && a.type !== 'streak') bits.push(a)
  }
  // Keep serial first so a stalled guest can discard old frames cheaply.
  G.serial = (G.serial || 0) + 1
  let frame = {
    serial: G.serial,
    ...pickFields(G, syncFields),
    tick: round(G.total * 1000),
    stage,
    hard,
    W,
    H,
    phase: scene,
    win,
    quit,
    loading,
    buys: G.buys,
    builds: G.builds,
    orbs: G.orbs,
    drops: G.drops.map((v) => [v.x, v.y, v.n, v.seed, v.age]),
    people: [p, ...G.friends].map((q) => ({
      ...pickFields(q, personFields),
      coins: q === p ? G.coins : cashSub(cashAdd(q.starting, G.earned), q.spent),
    })),
    packed: 2,
    zs: G.zs.map(packFoe),
    shots: G.shots
      .slice(-185)
      .map((s) => [
        round(s.x),
        round(s.y),
        round(s.vx),
        round(s.vy),
        s.c,
        s.tier || 0,
        s.skin || 0,
        s.enemy ? 1 : 0,
        (s.netId ??= G.netId = (G.netId || 0) + 1),
        s.element || 0,
        ...(s.tier === -3 ? [s.axis, s.phase, s.sign] : []),
      ]),
    danger: G.danger.map(({ z, fuse, ...h }) => h),
    bits: bits.reverse(),
  }
  return frame
}
/* SIM END */
function snapshot(win = false, quit = false) {
  const frame = worldFrame(win, quit, max(0, rideUntil - performance.now()))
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
  if (!squad.slot && !squad.dedicated) {
    let frame = snapshot(win, quit)
    squad.final = frame
    if (!squad.busy) sendEnd(squad)
  }
  dropParty(!!squad.slot || squad.dedicated)
}
function sendEnd(squad) {
  if (!squad.final) return
  let frame = squad.final
  squad.final = null
  callServer('push', { room: squad.room, frame, end: true }).catch(() => {})
}
function partyPacket(squad) {
  const room = squad.room
  if (!squad.slot && !squad.dedicated) return { op: 'push', room, frame: snapshot(), arena: arenaState() }
  const input = {
    ...squad.input,
    colossus: squad.colossus,
    order: squad.order,
    orders: squad.orders?.length > 1 ? squad.orders : undefined,
    skills: squad.duel ? undefined : (squad.training ??= runSkills()),
  }
  if (squad.dedicated) {
    input.codec = 1
    input.wave = squad.started ? G.wave : 0
    input.resync = !!squad.resync
    if (!squad.slot) {
      input.advance = !!squad.nextWave
      input.map = squad.nextMap
    }
  }
  if (squad.started && scene === 'play' && $('transit').hidden) {
    if (!squad.dedicated) Object.assign(input, { wave: G.wave, px: p.x, py: p.y })
    if (!chatOpen && $('veil').hidden && !G.sideShop && !G.place && p.hp > 0) {
      const firing = !!(trigger || keys.KeyF)
      // Movement travels over its own socket. Continually sample live aim while firing.
      if (squad.duel)
        Object.assign(input, { a: firing ? aimAngle() : (pending?.a ?? aimAngle()), fire: firing })
      else {
        const [x, y] = moveDir()
        Object.assign(input, { x, y, a: pending?.a ?? aimAngle(), fire: firing })
      }
    }
  }
  if (squad.dedicated && !squad.socket) input.seq = squad.outSeq = (squad.outSeq || 0) + 1
  return { op: 'pull', room, input }
}
function takeControl(q, row, now) {
  if (q.lastStamp > row.ts) return
  if (row.ts !== q.lastStamp) {
    q.lastStamp = row.ts
    q.lastTime = now
    q.rx = JSON.parse(row.input)
    const i = q.rx
    if (i.tap > q.lastTap || i.cast > q.lastCast || i.dash > q.lastDash || i.order?.[0] > q.ack)
      party.urgent = true
    applyGear(q, i)
  }
  if (now - q.lastTime > 600) q.rx = {}
}
function queueArena(squad, frame, arrived) {
  if (!frame || frame === squad.previous) return
  // Read only the prefix before coalescing. Reconnects, transport changes
  // and delayed callbacks can otherwise rewind a run, even across waves.
  const serial = Number(/^\{"serial":(\d+),/.exec(frame)?.[1])
  if (Number.isSafeInteger(serial)) {
    if (serial <= (squad.receivedSerial || 0)) return
    squad.receivedSerial = serial
  }
  squad.previous = frame
  squad.arrived = arrived
  squad.latest = frame
}
function consumeArena(squad) {
  const frame = squad.latest
  squad.latest = null
  if (squad === party && squad.playing && (squad.slot || squad.dedicated))
    applyFrame(typeof frame === 'string' ? JSON.parse(frame) : frame, squad.arrived)
}
function partyResult(squad, data) {
  if (party !== squad) return
  if (data.inboxChanged) return publishTotals()
  if (data.matchNotices) return matchReceipts(data.matchNotices)
  if (data.partyChat) return receiveChat(squad, data.partyChat)
  if (squad.visitor && (data.closed || data.error)) return leaveVisit()
  if (data.closed || (data.error && squad.dedicated)) {
    if (squad.started) finish(false, true)
    else if (squad.duel) {
      dropParty()
      duelNote('The match closed before it started.')
    } else {
      dropParty()
      partyMenu()
    }
    return
  }
  if (data.error) {
    if (squad.visitHost) resumeSolo()
    return
  }
  if (squad.dedicated && (data.state || data.delta)) return receiveState(squad, data)
  if (data.pong != null) {
    squad.ping = performance.now() - data.pong
    return
  }
  if (squad.visitor && data.mode === 'end' && !data.frame) return leaveVisit()
  if (squad.slot) {
    queueArena(squad, data.frame, performance.now())
  } else if (data.control) {
    const q = G.friends.find((q) => q.slot === data.control.slot)
    if (q) takeControl(q, data.control, performance.now())
  } else if (data.inputs) {
    let now = performance.now()
    if (data.received) squad.ping = squad.rtt = now - data.received
    for (let q of G.friends) {
      let row = data.inputs.find((x) => x.slot === q.slot)
      if (row) takeControl(q, row, now)
      else q.gone = true
    }
    if (G.friends.some((q) => q.gone)) G.friends = G.friends.filter((q) => !q.gone)
    if (squad.visitHost && !G.friends.length) resumeSolo()
  }
  squad.last = Date.now()
}
function networkLoop(squad, readySocket = null) {
  if (!squad.realtime || !window.WebSocket) {
    if (squad.dedicated) prepareMotion(squad)
    return pollParty(squad)
  }
  openMotion(squad)
  let ws
  try {
    const url = new URL('/live', location.href)
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    ws = squad.socket = readySocket || new WebSocket(url)
  } catch {
    return pollParty(squad)
  }
  let timer,
    closed = false
  function fallback() {
    if (closed) return
    closed = true
    clearTimeout(timer)
    ws.close()
    if (squad !== party) return
    squad.socket = null
    squad.retryAt = performance.now() + 5500
    pollParty(squad)
  }
  ws.onmessage = (e) => {
    if (closed || squad !== party) return
    try {
      const data = JSON.parse(e.data)
      if (data.restart) return restartBanner(data.restart)
      if (data.state || data.delta) squad.socketFrame = performance.now()
      partyResult(squad, data)
    } catch {
      fallback()
    }
  }
  ws.onerror = ws.onclose = fallback
  let sent = -1000,
    prevInput = '',
    lastScene = '',
    next = 0
  function send(urgentInput = false) {
    if (closed || squad !== party || ws.readyState !== 1 || ws.bufferedAmount > 13000) return
    const now = performance.now()
    if (squad.slot || squad.dedicated) {
      // An idle controller only sends a heartbeat.
      if (now - sent < (urgentInput ? 8 : squad.duel ? 14 : 16)) return
      const packet = partyPacket(squad)
      const { px, py, ...buttons } = packet.input
      // Live movement is already delivered on its own channel. Keep a
      // position heartbeat for fallback without a second stream of every step.
      if (buttons.a != null)
        buttons.a = squad.duel && !buttons.fire ? 0 : round(buttons.a * (squad.duel ? 240 : 90))
      const value = JSON.stringify(liveMovement() ? buttons : packet.input)
      if (value === prevInput && now - sent < 145) return
      prevInput = value
      const probe = now - (squad.probed || -2000) > 1100 ? (squad.probed = now) : undefined
      if (squad.dedicated) packet.input.seq = squad.outSeq = (squad.outSeq || 0) + 1
      ws.send(JSON.stringify({ ...packet, key: device, probe }))
    } else {
      if (scene === lastScene && now < next - 1) return
      if (scene !== lastScene) next = 0
      lastScene = scene
      const slow = (squad.rtt || 0) > 300 || ws.bufferedAmount > 6500
      const busy = G.zs.length + G.shots.length > 80
      const delay = scene !== 'play' && scene !== 'rest' ? 200 : slow ? 80 : busy ? 50 : 1000 / 30
      next = max(next, now - delay * 0.22) + delay
      ws.send(JSON.stringify({ key: device, stamp: now, ...partyPacket(squad) }))
    }
    sent = now
  }
  function pump() {
    if (closed || squad !== party) return
    checkStream(squad, performance.now())
    if (squad.dedicated && squad.started && scene === 'play' && performance.now() - squad.socketFrame > 650)
      return fallback()
    const timeout = squad.dedicated && squad.started && scene === 'play' ? 1300 : 3500
    if (Date.now() - squad.last > timeout) return fallback()
    send()
    timer = setTimeout(
      pump,
      squad.slot || squad.dedicated ? 20 : clamp(ceil(next - performance.now()), 6, 240),
    )
  }
  squad.last = Date.now()
  squad.reply = () => {
    if (!closed && performance.now() - sent >= 19 && ws.bufferedAmount < 3500) {
      next = 0
      send()
    }
  }
  let urgent
  squad.flush = () => {
    if (closed || (!squad.slot && !squad.dedicated)) return
    clearTimeout(urgent)
    const wait = 9 - (performance.now() - sent)
    if (wait <= 0) send(true)
    else urgent = setTimeout(() => send(true), ceil(wait))
  }
  // Send changed aim on the render frame instead of waiting for the network timer.
  if (squad.duel) squad.sendAim = send
  squad.socketFrame = performance.now()
  ws.onopen = () => {
    clearTimeout(timer)
    pump()
  }
  if (readySocket) pump()
  else timer = setTimeout(pump, 700)
}
// Keep playing over HTTP while the replacement WebSocket connects.
function reconnect(squad) {
  if (!squad.realtime || !window.WebSocket || squad.reconnecting || squad.retryAt > performance.now())
    return
  squad.retryAt = performance.now() + 11000
  try {
    const url = new URL('/live', location.href)
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    const ws = (squad.reconnecting = new WebSocket(url))
    ws.onopen = () => {
      if (party !== squad || squad.socket) {
        ws.close()
        return
      }
      squad.reconnecting = null
      networkLoop(squad, ws)
    }
    ws.onerror = () => ws.close()
    ws.onclose = () => {
      if (squad.reconnecting === ws) squad.reconnecting = null
    }
  } catch {}
}
async function pollParty(squad) {
  if (squad !== party || squad.socket) return
  reconnect(squad)
  let then = performance.now()
  squad.busy = true
  try {
    const { op, ...data } = partyPacket(squad)
    const result = await callServer(op, data)
    squad.httpTime = performance.now() - then
    if (!squad.socket) partyResult(squad, result)
  } catch (e) {
    if (party !== squad || squad.socket) return
    if (Date.now() - squad.last > 11000) {
      if (!squad.started && (squad.slot || squad.dedicated)) {
        if (squad.visitor) return leaveVisit()
        dropParty()
        if (squad.duel) duelNote('The match ended before it could connect.')
        else partyMenu()
        return
      }
      if (squad.visitHost) {
        resumeSolo()
        return
      }
      if (!squad.slot && !squad.dedicated) {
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
  if (squad === party && !squad.socket)
    setTimeout(() => pollParty(squad), max(6, 48 - (performance.now() - then)))
}
// Predict the local player immediately, even between world updates.
function moveGuest(dt) {
  if (scene !== 'play' || G.won) return
  const active =
    !chatOpen && $('veil').hidden && !G.sideShop && (p.hp > 0 || (G.coop && !party.duel)) && !G.won
  let [x, y] = active ? moveDir() : [0, 0]
  let speed =
    p.hp <= 0 ? 115 : p.speed * (G.quickUntil > G.total ? 1.42 : 1) * (p.id === 3 && p.powerT > 0 ? 2 : 1)
  const dashing = party.localDash > 0 && p.hp > 0 && dt > 0
  if (dashing) {
    x = party.dashX
    y = party.dashY
    speed = 423 * min(1, party.localDash / dt)
    party.localDash -= dt
    G.bits.push({ type: 'ghost', local: true, x: p.x, y: p.y, l: 0.16, f: p.dir })
  }
  p.dashWait = max(0, p.dashWait - dt)
  trackInput(dt, x * speed, y * speed, dashing)
  p.x = clamp(p.x + x * speed * dt, 22, W - 22)
  p.y = clamp(p.y + y * speed * dt, 68, H - 23)
  if (x || y) party.movedAt = performance.now()
  if (liveMovement()) party.correctX = undefined
  if (party.correctX !== undefined && !x && !y) {
    const f = min(
      1 - Math.exp(-dt * 14),
      (dt * 170) / max(0.01, hypot(party.correctX - p.x, party.correctY - p.y)),
    )
    p.x += (party.correctX - p.x) * f
    p.y += (party.correctY - p.y) * f
  } else if (x || y) party.correctX = undefined
  p.move = !!(x || y)
  p.step += dt * (p.move ? 1.04 : 0.88)
  if (look || aim || trigger || keys.KeyF) faceDir(p, aimAngle())
  else if (G.night === 'blackout') aimLamp(p, x, y)
  else if (x) {
    p.dir = x > 0 ? 1 : -1
    p.face = 0.15
  }
}
// Preserve the locally rendered pose until the host has had time to acknowledge it.
function reconcileGuest(me) {
  const error = dist(me, p),
    now = performance.now()
  // Never feed an in-flight correction back as a fresh movement command.
  // Wait for the host to echo and reach the latest destination.
  const settled = now - (party.movedAt || 0)
  const acknowledged = abs(me.goalX - p.x) < 0.1 && abs(me.goalY - p.y) < 0.1
  const correcting =
    !party.dedicated &&
    !liveMovement() &&
    ((settled > 160 && acknowledged && error < 0.5) ||
      (settled > 2300 && error > 4) ||
      error > max(149, p.speed * 1.5))
  party.correctX = correcting ? me.x : undefined
  party.correctY = me.y
  Object.assign(me, { x: p.x, y: p.y, step: p.step, move: p.move, dir: p.dir, face: p.face })
  if (party.input.dash > me.lastDash && now - party.dashedAt < 600) me.dashWait = p.dashWait
}

function applyFrame(f, arrived = performance.now()) {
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
  if (f.packed === 2) {
    f.zs = f.zs.map(unpackFoe)
    f.shots = f.shots.map(([x, y, vx, vy, c, tier, skin, enemy, netId, element, axis, phase, sign]) => ({
      x,
      y,
      vx,
      vy,
      c,
      tier,
      skin,
      enemy,
      netId,
      element,
      axis,
      phase,
      sign,
    }))
  }
  let me = f.people.find((q) => q.slot === party.slot)
  if (!me || !heroes[me.id] || !Number.isInteger(f.cleared) || f.cleared < 0 || f.cleared > 5000) return
  const sameArena = party.started && G.wave === f.wave && W === f.W && H === f.H && stage === f.stage
  const predict =
    sameArena && scene === 'play' && f.phase === 'play' && (!f.duel || f.duel.status === 'fight')
  if (predict && f.tick != null && f.tick < party.frameTiming?.clock) return
  if (!predict) {
    party.localDash = 0
    party.correctX = undefined
  }
  const first = !party.started
  if (first) {
    party.frameW = f.W
    party.frameH = f.H
    party.started = true
    stage = f.stage
    hard = f.hard
    start(false, clamp(f.loading ?? 0, 0, 1900))
  }
  party.frameW = f.W
  party.frameH = f.H
  if ((stage !== f.stage && scene !== 'travel') || W !== f.W || H !== f.H) {
    stage = f.stage
    W = party.frameW = f.W
    H = party.frameH = f.H
    fitView()
    buildMap()
  }
  hard = f.hard
  const oldWave = G.wave,
    oldKills = G.kills,
    oldClear = G.cleared,
    hold = serverLeader() && f.phase === 'rest' && ['travel', 'victory'].includes(scene) ? scene : null
  const refresh = !predict || !!party.order || me.hp !== p.hp || me.coins !== G.coins || f.done !== G.done
  if (f.wave !== oldWave) {
    $('intermission').hidden = true
    resetInput()
    if (!party.duel && !party.visitor) {
      fx('start')
      recordWave(f.wave)
      save()
    }
  }
  const last = new Map()
  for (const z of G.zs) last.set(z.uid, z)
  const clock = Number.isFinite(f.tick) ? f.tick : f.total * 1000
  const step = (clock - (party.frameTiming?.clock ?? clock)) / 1000
  const timing = hordeClock(predict ? party.frameTiming : null, arrived, clock)
  party.frameTiming = timing
  for (const z of f.zs) {
    const prior = last.get(z.uid)
    if (prior && z.hp < prior.hp && z.flash && G.bits.length < 230) {
      for (let n = 0; n < 2; n++)
        G.bits.push({
          type: 'spark',
          local: true,
          x: z.x,
          y: z.y - 10,
          dx: rand(-32, 32),
          dy: rand(-45, -16),
          c: '#ffe690',
          size: 2,
          l: 0.18,
        })
    }
    trackFoe(z, prior, timing)
  }
  if (predict && step >= 0 && step < 0.38) {
    const shots = new Map(G.shots.map((s) => [s.netId, s]))
    for (const s of f.shots) {
      const prior = s.netId && shots.get(s.netId)
      if (party.duel) {
        // Advance by a bounded share of measured latency. Never blend across a bounce or parry.
        const mine = s.c === duelColors[party.slot]
        const foe = mine ? G.friends[0] : p
        if (!foe) continue
        const lead = min(mine ? 110 : 45, (party.motion?.ping || party.ping || 0) * (mine ? 0.9 : 0.42))
        advanceDuelShot(s, foe, (s.vx * lead) / 1000, (s.vy * lead) / 1000)
        if (
          !prior ||
          prior.stopped ||
          s.stopped ||
          s.vx !== prior.vx ||
          s.vy !== prior.vy ||
          s.c !== prior.c ||
          dist(prior, s) > 42
        )
          continue
      }
      if (!prior || dist(prior, s) > 72) continue
      s.errX = s.x - prior.x
      s.errY = s.y - prior.y
      s.x = prior.x
      s.y = prior.y
    }
  }
  for (let q of f.people) {
    let prev = q.slot === me.slot ? p : G.friends.find((r) => r.slot === q.slot)
    // The renderer can advance an ability between network samples. Discard
    // its previous clock on a new cast or when the authoritative effect ends.
    q.visualAge =
      q.powerT > 0 && prev?.powerT > 0 && prev.nextPower === q.nextPower
        ? clamp(prev.visualAge ?? q.powerAge, q.powerAge - 0.05, q.powerAge + 0.07)
        : q.powerAge
    if (q === me) {
      if (predict && party.localKick > 0) q.kick = max(q.kick || 0, party.localKick)
      if (predict && q.hp > 0 === p.hp > 0) reconcileGuest(q)
    } else if (sameArena && prev && prev.hp > 0 === q.hp > 0 && (!party.duel || predict)) {
      // Keep the two transport clocks separate. If a socket drops we still
      // have a fresh, smoothed world path, even after missing many frames.
      const last = prev.backup,
        elapsed = last ? clock - last.clock : 0
      const scale =
        elapsed > 0 && elapsed < 400
          ? min(1000 / elapsed, 425 / max(0.001, hypot(q.x - last.x, q.y - last.y)))
          : 0
      const sample = {
        x: q.x,
        y: q.y,
        dir: q.dir,
        vx: q.move && scale ? (q.x - last.x) * scale : 0,
        vy: q.move && scale ? (q.y - last.y) * scale : 0,
      }
      rememberPose(sample, predict ? last : null, arrived, clock)
      q.backup = sample
      q.x = prev.x
      q.y = prev.y
      q.step = prev.step
      q.move = prev.move
    }
    if (q !== me && q.move && q.lastDash > (prev?.lastDash || 0)) fx('dash')
    if (q !== me && (prev?.shotNo || 0) < q.shotNo) fx(shotSound(q.tier, q.id))
  }
  if (me.hp <= 0 && p.hp > 0) {
    resetInput()
    party.localDash = 0
  }
  if (me.hp < p.hp) {
    fx('hurt')
    party.redUntil = performance.now() + 245
  }
  if (f.kills > oldKills) fx('pop')
  for (const sound of f.sounds || []) if (sound !== 'goal') fx(sound)
  const localBits = G.bits.filter(
    (a) => a.local && a.l > 0 && sameArena && (!a.untilShot || a.untilShot > (me.shotNo || 0)),
  )
  if (f.kills > oldKills && oldWave === f.wave) {
    for (const z of f.zs) last.delete(z.uid)
    let n = 0
    for (const z of last.values()) {
      if (++n > 14) break
      const count = z.boss ? 36 : busyScreen ? 9 : 13
      for (let k = 0; k < count; k++) {
        const a = (k * TAU) / count,
          speed = rand(26, z.boss ? 132 : 70)
        localBits.push({
          type: 'spark',
          local: true,
          x: z.x,
          y: z.y - 10,
          dx: cos(a) * speed,
          dy: sin(a) * speed - 18,
          c: kinds[z.id][5],
          size: rand(1, 3),
          l: rand(0.15, 0.4),
        })
      }
    }
  }
  Object.assign(G, pickFields(f, syncFields), {
    friends: f.people.filter((q) => q !== me),
    zs: f.zs,
    shots: f.shots,
    danger: f.danger,
    bits: f.bits.concat(localBits.slice(-150)),
    builds: f.builds,
    buys: me.buys || f.buys,
    coins: me.coins ?? f.coins,
    orbs: f.orbs,
    boss: f.zs.find((z) => z.boss),
  })
  G.drops = (f.drops || []).map(([x, y, n, seed, age]) => ({ x, y, n, seed, age }))
  p = me
  G.red = clamp(((party.redUntil || 0) - performance.now()) / 720, 0, 0.35)
  if (party.duel) {
    if (oldWave !== f.wave || f.duel.status !== 'fight') party.previewCount = p.shotNo
    duelFrame(f)
    if (first && party) publishTotals()
    return
  }
  if (!party.visitor) bankTrophies()
  if (!party.visitor) {
    const visiting = G.friends.some((q) => q.slot === 4)
    if (visiting !== !!party.ownerHere) {
      party.ownerHere = visiting
      if (visiting) matchAlert({ action: 'visit', observer: G.friends.find((q) => q.slot === 4)?.observer })
      else personalNotice('jasem left the match')
    }
  }
  reconcileOrders(G.wave !== oldWave)
  if (p.hp <= 0 || G.wave !== oldWave || G.cleared !== oldClear) {
    closeShop()
    G.place = 0
  }
  if (G.wave !== oldWave) {
    party.flashAt = 0
    party.previewCount = p.shotNo || 0
  }
  if (!party.visitor && G.cleared > G.bankWave) {
    tally(G.kills - (G.lastKills || 0), true)
    creditWave(G.cleared)
    fx('goal')
  }
  if (f.phase === 'ended') {
    finish(!!f.win, !!f.quit)
    return
  }
  if ((party.dedicated || party.visitor) && (first || oldClear !== G.cleared || oldWave !== G.wave))
    publishTotals()
  party.wait =
    {
      rest: 'Wave clear! Buy gear while the host gets ready.',
      paused: 'Host paused the run',
      shopping: 'Host is shopping',
      travel: 'Host is choosing the map',
      victory: 'City saved! Waiting for host…',
    }[f.phase] || ''
  if (serverLeader()) party.wait = ''
  scene = hold || (f.phase === 'rest' ? 'rest' : party.wait ? 'waiting' : 'play')
  if (party.dedicated) serverBreak(f, first || oldClear !== G.cleared)
  if (party.wait && scene !== 'rest') resetInput()
  updateHUD(refresh)
}
function partyCamera() {
  if (party?.duel) return duelCamera()
  // Crop the arena on a guest device with a different display shape.
  const size = innerWidth + 'x' + innerHeight + '@' + W + 'x' + H
  if (party.viewport !== size) {
    party.viewport = size
    party.view = $('hud').clientWidth
    party.offset = ''
    const scale = (party.zoom = max(party.view / W, innerHeight / H))
    Object.assign(cv.style, { width: W * scale + 'px', height: H * scale + 'px', left: '0', top: '0' })
  }
  const view = party.view,
    s = party.zoom
  const focus = p
  // Anchor the camera to the very same sub-pixel as the displayed player.
  const x = innerWidth - view + clamp(view / 2 - screenPixel(focus.x) * s, view - W * s, 0)
  const y = clamp(innerHeight / 2 - screenPixel(focus.y) * s, innerHeight - H * s, 0)
  const offset = x + 'px,' + y + 'px'
  if (offset !== party.offset) {
    party.offset = offset
    cv.style.transform = 'translate3d(' + offset + ',0)'
  }
}
function tweenParty(dt) {
  if (!party.started) return
  moveGuest(dt)
  if (party.duel) {
    if (pending && (pending.life -= dt) <= 0) pending = null
    if (trigger || keys.KeyF) party.sendAim?.()
  }
  party.localKick = max(0, (party.localKick || 0) - dt * 9)
  if (
    scene === 'play' &&
    p.hp > 0 &&
    !chatOpen &&
    !G.sideShop &&
    !G.place &&
    $('veil').hidden &&
    (keys.KeyF || trigger || pending) &&
    time >= (party.flashAt || 0)
  ) {
    const a = party.duel && (trigger || keys.KeyF) ? aimAngle() : (pending?.a ?? aimAngle()),
      t = shotPattern(p.tier),
      element = !party.duel && sel >= 18 ? sel : 0,
      c = p.colossus
        ? '#ff6951'
        : party.duel
          ? duelColors[p.slot]
          : element
            ? heroes[sel].color
            : weapon().color
    party.flashAt =
      time +
      (party.duel
        ? duelDelay(duelGuns[p.duelGun], p.burstTime)
        : p.colossus
          ? 0.145
          : (weapon().cd * (sel === 1 && p.powerT > 0 ? 0.46 : 1)) /
            (heroes[sel].base === 1 && t ? 1.12 : 1))
    pending = null
    p.kick = party.localKick = 1
    faceDir(p, a)
    G.bits.push({
      local: true,
      type: 'flash',
      ...flashPoint(p, a, party.duel ? 0 : sel),
      t: a,
      l: 0.08,
      c,
      element,
    })
    // The match authority resolves hits. Give a guest instant visual feedback
    // while the input travels there and the result travels back.
    const beam =
      !party.duel &&
      (p.colossus ||
        t === 4 ||
        t === 6 ||
        t === -6 ||
        t === -10 ||
        t === -11 ||
        (!t && heroes[sel].base === 0))
    // Tracers are cosmetic. Only server hits change HP or credit a kill.
    const offsets = party.duel
      ? duelPattern(duelGuns[p.duelGun], G.duel.modifier, (p.volley || 0) + 1)
      : p.colossus
        ? [-0.22, 0, 0.22]
        : t === 2
          ? [-0.29, -0.145, 0, 0.145, 0.29]
          : t === 6
            ? [-0.175, 0, 0.175]
            : t === 1 || t === -3
              ? [-0.075, 0.075]
              : [0]
    const count = max(p.shotNo || 0, party.previewCount || 0) + 1
    party.previewCount = count
    for (const offset of offsets) {
      const u = cos(a + offset),
        v = sin(a + offset),
        x = p.x + u * 12,
        y = p.y - 10 + v * 12
      if (beam) {
        G.bits.push({
          local: true,
          type: 'ray',
          x,
          y,
          u: x + u * 550,
          v: y + v * 550,
          l: 0.075,
          c,
          element,
        })
      } else {
        G.bits.push({
          local: true,
          type: 'tracer',
          x,
          y,
          dx: u * (party.duel ? duelGuns[p.duelGun].speed : t >= 3 ? 512 : 425),
          dy: v * (party.duel ? duelGuns[p.duelGun].speed : t >= 3 ? 512 : 425),
          l: party.duel ? 0.16 : 0.21,
          c,
          untilShot: count,
        })
      }
    }
    fx(shotSound(p.tier, sel))
  }
  // Interpolate between poses. Carry motion across short delivery gaps,
  // then stop instead of drifting through walls during a lost connection.
  for (const o of G.friends) {
    if (o.hp <= 0 && party.duel) continue
    if (scene !== 'play') o.move = false
    else if (!followTeammate(o, dt) && o.backup)
      o.move = followPose(o, o.backup, dt, 0, 22, W - 22, 68, H - 23)
    o.step += dt * (o.move ? 1.04 : 0.88)
  }
  if (serverLeader() && scene === 'rest') rest(dt)
  if (scene === 'play') {
    for (const q of [p, ...G.friends])
      if (q.powerT > 0) {
        q.visualAge = min(q.powerAge + 0.1, q.powerAge + q.powerT, (q.visualAge ?? q.powerAge) + dt)
      }
    playHorde(G.zs, party.frameTiming, prev || performance.now(), dt)
    for (const drop of G.drops) drop.age += dt
  }
  if (party.duel) {
    // A preview only bridges the input trip. End it at the visible player or wall.
    const foe = G.friends[0]
    for (const bit of G.bits)
      if (foe && bit.local && bit.type === 'tracer') {
        const x = bit.x + bit.dx * dt,
          y = bit.y + bit.dy * dt + 9
        if (
          x < 0 ||
          x > W ||
          y < 35 ||
          y > H ||
          duelContact(bit.x - foe.x, bit.y + 9 - foe.y, bit.dx * dt, bit.dy * dt) <= 1
        )
          bit.l = 0
      }
  }
  animateParticles(dt)
  for (let s of G.shots) {
    if (party.duel) {
      const foe = s.c === duelColors[p.slot] ? G.friends[0] : p
      if (foe && !s.stopped && performance.now() - party.arrived < 105) {
        const f = 1 - Math.exp(-dt * 24)
        const x = (s.errX || 0) * f,
          y = (s.errY || 0) * f
        advanceDuelShot(s, foe, s.vx * dt + x, s.vy * dt + y)
        s.errX = (s.errX || 0) - x
        s.errY = (s.errY || 0) - y
      }
      continue
    }
    if (s.tier === -3 && s.sign) weave(s, dt)
    if (performance.now() - (party.arrived ?? 0) < 230) {
      s.x += s.vx * dt
      s.y += s.vy * dt
    }
    if (s.errX || s.errY) {
      const blend = 1 - Math.exp(-dt * 19)
      s.x += s.errX * blend
      s.y += s.errY * blend
      s.errX *= 1 - blend
      s.errY *= 1 - blend
    }
  }
}
