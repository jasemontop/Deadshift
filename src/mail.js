// A thread is always tied to the signed-in account and one other player.
const mailCall = (action, target = '', fields = {}) => callServer('mail', { action, target, ...fields })
let dmTimer = 0,
  dmSender = '',
  pendingMail = null
function dismissMail() {
  clearTimeout(dmTimer)
  pendingMail = null
  dmSender = ''
  $('mailPop').hidden = true
}
function notifyMail(name, line) {
  dismissMail()
  if (name && $('letterName')?.textContent === crownName(name) && !$('veil').hidden) return
  pendingMail = { name, line }
  displayMail()
}
function displayMail() {
  if (!pendingMail) return
  const box = $('mailPop')
  if (
    document.hidden ||
    !$('rewardDrop').hidden ||
    !$('veil').hidden ||
    !$('transit').hidden ||
    !$('bag').hidden ||
    chatOpen ||
    $('hud').classList.contains('shopping')
  ) {
    box.hidden = true
    dmTimer = setTimeout(displayMail, 450)
    return
  }
  dmSender = pendingMail.name
  $('mailFrom').textContent = pendingMail.line
  box.hidden = false
  if (!reducedFX && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    box.animate(
      [
        { translate: '0 calc(-100% - 130px)' },
        { translate: '0 5px', offset: 0.73 },
        { translate: '0 -2px', offset: 0.9 },
        { translate: '0 0' },
      ],
      { duration: 485, easing: 'cubic-bezier(.21,.7,.27,1)' },
    )
    box.querySelector('i').animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], {
      duration: 8000,
      fill: 'forwards',
    })
  }
  dmTimer = setTimeout(() => {
    if (reducedFX || matchMedia('(prefers-reduced-motion:reduce)').matches) return dismissMail()
    box.animate([{ translate: '0 0' }, { translate: '0 calc(-100% - 130px)' }], {
      duration: 210,
      easing: 'ease-in',
    })
    dmTimer = setTimeout(dismissMail, 208)
  }, 8000)
}
let mailDown
$('mailPop').addEventListener('pointerdown', (e) => {
  mailDown = e.clientY
})
$('mailPop').addEventListener('pointerup', (e) => {
  if (mailDown - e.clientY > 18) {
    e.preventDefault()
    dismissMail()
  }
  mailDown = null
})
$('dismissDM').onclick = dismissMail
$('readDM').onclick = () => openMessages(dmSender)
$('quickMail').onclick = () => openMessages()
function openMessages(sender) {
  if (!accountReady || localGame) return
  if (!$('veil').hidden) return
  dismissMail()
  chatClose(true)
  resetInput()
  if (scene === 'shopping' || G?.sideShop) closeShop()
  const stop = realMatch() && !party && scene === 'play'
  if (stop) {
    G.resumeScene = scene
    scene = 'paused'
    stopVoices()
  }
  const back = stop ? resume : closeModal
  if (sender) openLetter(sender, back)
  else inboxPage(back)
}
function inboxPage(back = leaderboard, search = '') {
  modal(
    '<h1>MESSAGES</h1><input class="pixel entry" id="mailSearch" type="search" aria-label="Search players" placeholder="Search players by username" maxlength="14" autocomplete="off" spellcheck="false"><small id="mailHint">Search for anyone, even if they’re offline.</small><div id="mailThreads" class="stack" aria-live="polite"></div><button class="pixel" id="backToRank">Back</button>',
    back,
  )
  $('backToRank').onclick = back
  const root = $('mailThreads'),
    input = $('mailSearch')
  input.value = search
  let seq = 0,
    timer
  async function render(turn) {
    const prefix = input.value.trim()
    root.textContent = prefix ? 'Searching…' : 'Loading…'
    try {
      const data = prefix ? await mailCall('search', '', { prefix }) : await mailCall('inbox')
      if (!root.isConnected || turn !== seq) return
      root.replaceChildren()
      const names = prefix
        ? data.names
        : [...new Set([...data.threads.map((q) => q.name), ...data.blocked])]
      if (!names.length)
        root.textContent = prefix ? 'No players found. Try the first few letters.' : 'No conversations yet.'
      for (const name of names) {
        const r = data.threads?.find((row) => row.name === name)
        const b = document.createElement('button')
        b.className = 'pixel threadLink'
        b.textContent = crownName(name)
        const note = document.createElement('em')
        note.textContent = data.blocked?.includes(name) ? 'Blocked' : r?.unread ? r.unread + ' new' : 'Chat'
        b.append(note)
        b.onclick = () => openLetter(name, () => inboxPage(back, prefix))
        root.append(b)
      }
    } catch (e) {
      if (turn === seq) root.textContent = e.message
    }
  }
  input.oninput = () => {
    clearTimeout(timer)
    root.replaceChildren()
    timer = setTimeout(render, 140, ++seq)
  }
  input.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      root.querySelector('button')?.click()
    }
  }
  render(++seq)
}
function openLetter(name, back = leaderboard) {
  if (pendingMail?.name === name) dismissMail()
  modal(
    '<h1>PRIVATE CHAT</h1><div class="row mailTitle"><em id="letterName"></em><button class="pixel" id="blockLetter">Block</button></div><div id="letterLog" role="log"><button id="olderMail" class="pixel" hidden>Earlier messages</button><div id="letterBody"></div></div><form id="letterForm" class="row" autocomplete="off"><input class="pixel entry" type="text" id="letterInput" maxlength="240" placeholder="Write a message…" aria-label="Private message"><button class="pixel" id="letterSend">Send</button></form><small id="letterStatus" role="status"></small><button class="pixel" id="mailBack">Back</button>',
    back,
  )
  $('mailBack').onclick = back
  $('letterName').textContent = crownName(name)
  const root = $('letterBody'),
    log = $('letterLog'),
    input = $('letterInput'),
    send = $('letterSend'),
    block = $('blockLetter'),
    status = $('letterStatus'),
    older = $('olderMail')
  let first = 0,
    latest = 0,
    blockedByMe = false,
    busy = false,
    locked = false
  const here = () => root.isConnected && $('veil').hidden === false && accountReady
  const hint =
    saveStorage === 'device'
      ? 'Temporary server • History clears on restart.'
      : 'Messages are saved. Keep personal details private.'
  function draw(data, prior, force) {
    const nearEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 45,
      h = log.scrollHeight
    const frag = document.createDocumentFragment()
    for (const q of data.lines) {
      if (q.seq >= first && q.seq <= latest) continue
      const row = document.createElement('div'),
        text = document.createElement('span'),
        time = document.createElement('time')
      row.className = 'letter ' + (q.mine ? 'mine' : '')
      text.textContent = q.body
      time.textContent = new Date(q.sent).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
      row.append(text, time)
      frag.append(row)
    }
    if (!latest || prior) older.hidden = !data.more
    if (prior) root.prepend(frag)
    else root.append(frag)
    if (data.lines.length) {
      first = min(first || Infinity, data.lines[0].seq)
      latest = max(latest, data.lines.at(-1).seq)
      if (prior) log.scrollTop += log.scrollHeight - h
      else if (nearEnd || force) log.scrollTop = log.scrollHeight
    }
    blockedByMe = data.blocked
    locked = data.locked
    block.textContent = blockedByMe ? 'Unblock' : 'Block'
    input.disabled = send.disabled = locked
    status.textContent = locked
      ? blockedByMe
        ? 'You blocked this player.'
        : 'Messaging unavailable.'
      : hint
  }
  async function read(prior = false) {
    if (!here()) return
    if (!busy && (!document.hidden || prior)) {
      try {
        const data = await mailCall('read', name, prior ? { before: first } : { after: latest })
        if (here() && !busy) draw(data, prior, false)
      } catch (e) {
        status.textContent = e.message
      }
    }
    if (!prior && here()) setTimeout(() => read(), 2400)
  }
  older.onclick = () => read(true)
  block.onclick = async () => {
    if (busy) return
    busy = true
    block.disabled = true
    try {
      await mailCall(blockedByMe ? 'unblock' : 'block', name)
      const data = await mailCall('read', name, { after: latest })
      if (here()) draw(data, false, false)
    } catch (e) {
      status.textContent = e.message
    } finally {
      busy = false
      block.disabled = false
    }
  }
  $('letterForm').onsubmit = async (e) => {
    e.preventDefault()
    const text = input.value.trim()
    if (!text || busy || locked) return
    busy = true
    send.disabled = true
    try {
      const data = await mailCall('send', name, { text, after: latest })
      if (!here()) return
      if (input.value.trim() === text) input.value = ''
      draw(data, false, true)
      input.focus()
    } catch (e) {
      status.textContent = e.message
    } finally {
      busy = false
      send.disabled = locked
    }
  }
  status.textContent = 'Loading…'
  read()
}
