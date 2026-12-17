// This device keeps a small activity log per account. Private message contents
// and access credentials are never copied into it.
let eventsKey = '',
  eventsData,
  dropTimer
function loadAlerts() {
  const key = 'deadshiftEvents:' + (saved.onlineName || saved.name || '').toLowerCase()
  if (key === eventsKey) return
  eventsKey = key
  eventsData = { rows: [], mail: false, day: -1 }
  try {
    const log = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(log?.rows)) eventsData = log
  } catch {}
  eventsData.rows = eventsData.rows.filter((e) => e.title !== 'Level up')
  dismissMail()
  clearTimeout(dropTimer)
  $('rewardDrop').hidden = true
  markBell()
  if (eventsData.rows.some((row) => row.pending)) dropTimer = setTimeout(nextDrop, 300)
}
function markBell() {
  const n = eventsData.rows.filter((e) => !e.seen).length
  const b = $('notices')
  b.classList.toggle('unread', !!n)
  b.dataset.count = n
  b.setAttribute('aria-label', 'Notifications' + (n ? ', ' + n + ' unread' : ''))
  b.title = 'Notifications' + (n ? ' (' + n + ')' : '')
}
function storeAlerts() {
  markBell()
  try {
    localStorage.setItem(eventsKey, JSON.stringify(eventsData))
  } catch {}
}
function addAlert(title, body, details = {}) {
  if (!accountReady || localGame || blocked) return
  loadAlerts()
  eventsData.rows.unshift({ title, body, stamp: Date.now(), ...details })
  eventsData.rows.length = min(eventsData.rows.length, 32)
  if ($('eventList') && !$('veil').hidden) fillAlerts()
  else storeAlerts()
}
function watchAlerts(data) {
  loadAlerts()
  for (const item of data.notices || []) {
    if (item.seq <= (eventsData.lastNotice || 0)) continue
    eventsData.lastNotice = item.seq
    if (!item.seen) eventsData.ackNotices = true
    staffAlert(item)
  }
  matchReceipts(data.matchNotices)
  if (typeof data.mail === 'boolean') {
    const latest = data.newMail?.seq || 0
    const changed = data.mail !== eventsData.mail
    const first = data.mail && (!eventsData.mail || latest > (eventsData.lastMail || 0))
    eventsData.mail = data.mail
    if (first) {
      eventsData.lastMail = max(latest, eventsData.lastMail || 0)
      const line = data.newMail?.name ? 'From ' + crownName(data.newMail.name) : 'Open Messages to read it.'
      addAlert('New message', line)
      notifyMail(data.newMail?.name, line)
    } else if (changed) storeAlerts()
    if (!data.mail) dismissMail()
  }
  if (data.daily) {
    const day = floor(data.daily.now / 86400000)
    if (day > eventsData.day && data.daily.last < day) {
      eventsData.day = day
      addAlert('Daily reward', 'Your daily reward is ready in the lobby.')
    }
  }
}
function fillAlerts() {
  const list = $('eventList')
  list.replaceChildren()
  for (const entry of eventsData.rows) {
    const row = document.createElement('section')
    row.className = entry.seen ? '' : 'fresh'
    if (entry.icon) {
      row.dataset.style = entry.style
      const icon = dropIcon(entry)
      icon.setAttribute('aria-hidden', 'true')
      row.append(icon)
    }
    for (const [el, value] of [
      ['strong', entry.title],
      [
        'time',
        new Date(entry.stamp).toLocaleString(undefined, {
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        }),
      ],
      ['span', entry.body],
    ]) {
      const part = document.createElement(el)
      part.textContent = value
      row.append(part)
    }
    list.append(row)
    entry.seen = true
  }
  $('clearEvents').disabled = !list.childElementCount
  if (!list.childElementCount)
    list.textContent = 'All caught up! Rewards, messages and game news will appear here.'
  storeAlerts()
}
$('notices').onclick = () => {
  if (!accountReady || blocked || !$('veil').hidden) return
  loadAlerts()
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
  modal(
    '<h1>NOTIFICATIONS</h1><div id="eventList" tabindex="0"></div><div class="row"><button id="clearEvents" class="pixel">Clear all</button><button id="eventDone" class="pixel gold">Done</button></div>',
    back,
  )
  $('clearEvents').onclick = () => {
    dismissDrop()
    eventsData.rows = []
    fillAlerts()
  }
  $('eventDone').onclick = back
  fillAlerts()
}

// These are display receipts only. Balances and unlocks come from the
// authoritative sync or arena snapshot, never from the notification queue.
function matchReceipts(items) {
  if (!items || !realMatch()) return
  for (const item of items) {
    if (item.runKey !== G.runKey || item.seq <= (G.lastMatchNotice || 0)) continue
    G.lastMatchNotice = item.seq
    matchAlert(item)
  }
}
function matchAlert(item) {
  if (realMatch()) staffAlert({ ...item, sender: 'jasem', runKey: G.runKey })
}
function staffAlert({
  action,
  sender,
  amount,
  hero,
  stamp = Date.now(),
  seen = false,
  minutes,
  kind,
  count,
  observer,
  runKey,
}) {
  const gift = 'Gift from ' + sender
  const update = 'Account update from ' + sender
  const match = 'Match update from ' + sender
  function show(title, body, icon, style = 'reward') {
    // Long amounts still appear in full in the bell.
    const headline =
      amount != null && String(amount).length > 9
        ? body.replace(exactCash(amount), cashShort(amount))
        : body
    const timedOut = action === 'mute' && stamp + minutes * 60000 <= Date.now()
    addAlert(title, body, { stamp, seen, icon, style, hero, headline, runKey, pending: !seen && !timedOut })
    if ($('rewardDrop').hidden && !seen) nextDrop()
  }
  switch (action) {
    case 'duelResult':
      show(
        '1v1 vs ' + sender,
        amount ? (amount > 0 ? '+' : '') + exactCash(amount) + ' trophies' : 'No trophies exchanged',
        'cup',
        amount > 0 ? 'reward' : 'info',
      )
      break
    case 'giftHero':
      if (heroes[hero]) show(gift, heroes[hero].name + ' unlocked!', 'hero', 'hero')
      break
    case 'giftStars':
      show(gift, '+' + exactCash(amount) + (amount === 1 ? ' star' : ' stars'), 'star')
      break
    case 'matchCoins':
      show(gift, '+' + exactCash(amount) + (amount === 1 ? ' match coin' : ' match coins'), 'coin')
      break
    case 'helperPay':
    case 'pay':
      show(gift, '+' + exactCash(amount) + (amount === 1 ? ' trophy' : ' trophies'), 'cup')
      break
    case 'set':
      show(update, 'Trophies set to ' + exactCash(amount), 'cup', 'info')
      break
    case 'remove':
      show(update, '−' + exactCash(amount) + (amount === 1 ? ' trophy' : ' trophies'), 'cup', 'warning')
      break
    case 'grantHelper':
      show('Promoted by ' + sender, 'You’re a helper!', 'star', 'hero')
      break
    case 'revokeHelper':
      show(update, 'Helper role removed', 'user', 'info')
      break
    case 'mute':
      show('Chat update from ' + sender, 'Chat muted for ' + minutes + ' min', 'mute', 'warning')
      break
    case 'unmute':
      show('Chat update from ' + sender, 'Chat unmuted', 'sound', 'info')
      break
    case 'unban':
      show(update, 'Time out lifted', 'user', 'info')
      break
    case 'visit':
      show('Owner visit', sender + (observer ? ' is spectating' : ' joined the match'), 'user', 'info')
      break
    case 'spawn':
      show(match, count + ' × ' + kinds[kind][0] + ' incoming!', 'danger', 'warning')
      break
  }
}

function dropIcon(row) {
  const image = row.icon === 'hero' ? portrait(row.hero, 0.7) : drawIcon(row.icon)
  image.style.width = ''
  return image
}
function dismissDrop() {
  clearTimeout(dropTimer)
  $('rewardDrop').hidden = true
  $('dropStars').replaceChildren()
  dropTimer = setTimeout(nextDrop, 160)
}
$('dismissDrop').onclick = dismissDrop
function nextDrop() {
  clearTimeout(dropTimer)
  const box = $('rewardDrop')
  if (!accountReady || blocked || localGame || !box.hidden || !eventsData) return
  const queue = eventsData.rows.filter((row) => row.pending)
  if (!queue.length) return
  // Never run down the timer behind a loading screen, a DM, or another tab.
  if (document.hidden || !$('transit').hidden || !$('broadcast').hidden || !$('mailPop').hidden) {
    dropTimer = setTimeout(nextDrop, 350)
    return
  }
  const row = queue.at(-1)
  delete row.pending
  storeAlerts()
  if (row.runKey && (G?.runKey !== row.runKey || !realMatch() || Date.now() - row.stamp > 15000)) {
    nextDrop()
    return
  }
  const celebrate = row.style === 'reward' || row.style === 'hero'
  const motion = !reducedFX && !matchMedia('(prefers-reduced-motion:reduce)').matches
  const ms = queue.length > 3 ? 2400 : row.runKey ? 3150 : 4900
  box.dataset.kind = row.icon
  box.className = row.style
  box.classList.toggle('hasCharacter', row.icon === 'hero')
  box.classList.toggle('animateDrop', motion)
  box.style.setProperty('--dropTime', ms + 'ms')
  $('dropBy').textContent = row.title
  $('dropText').textContent = row.headline
  $('dropIcon').replaceChildren(dropIcon(row))
  box.hidden = false
  // Fit long names and nine-digit amounts on compact phones.
  for (const label of [$('dropBy'), $('dropText')]) {
    label.style.fontSize = ''
    const size = parseFloat(getComputedStyle(label).fontSize)
    if (label.scrollWidth > label.clientWidth)
      label.style.fontSize = Math.floor((size * label.clientWidth) / label.scrollWidth) + 'px'
  }
  if (celebrate) {
    fx('gift')
    if (motion) dropSparkles()
  }
  dropTimer = setTimeout(dismissDrop, ms)
}
function dropSparkles() {
  // A single small burst, independent of the combat particle budget.
  const layer = $('dropStars')
  for (let i = 0; i < 16; i++) {
    const spark = document.createElement('i')
    const fromLeft = i % 2 === 0
    spark.style.left = fromLeft ? '15%' : '85%'
    spark.style.background = ['#fff8cc', '#ffca40', '#82fff2', '#efa4ff'][i % 4]
    layer.append(spark)
    const x = (fromLeft ? -1 : 1) * (12 + ((i * 29) % 90)),
      y = -(22 + ((i * 11) % 58))
    spark.animate(
      [
        { transform: 'scale(0)' },
        { transform: 'translate(' + x * 0.65 + 'px,' + y + 'px) scale(1.1)', offset: 0.35 },
        { transform: 'translate(' + x + 'px,48px) scale(0) rotate(95deg)' },
      ],
      { duration: 640 + (i % 5) * 75, delay: (i % 4) * 48, fill: 'both', easing: 'ease-out' },
    )
  }
}
