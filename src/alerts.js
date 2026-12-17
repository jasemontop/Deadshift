// This device keeps a small activity log per account. Private message contents
// and access credentials are never copied into it.
let eventsKey = '',
  eventsData,
  toastTimer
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
  $('eventToast').hidden = true
  markBell()
}
function markBell() {
  const n = eventsData.rows.filter((e) => !e.seen).length
  const b = $('notices')
  b.classList.toggle('unread', !!n)
  b.setAttribute('aria-label', 'Notifications' + (n ? ', ' + n + ' unread' : ''))
  b.title = 'Notifications' + (n ? ' (' + n + ')' : '')
}
function storeAlerts() {
  markBell()
  try {
    localStorage.setItem(eventsKey, JSON.stringify(eventsData))
  } catch {}
}
function addAlert(title, body, toast = false) {
  if (!accountReady || localGame || blocked) return
  loadAlerts()
  eventsData.rows.unshift({ title, body, stamp: Date.now() })
  eventsData.rows.length = min(eventsData.rows.length, 32)
  if ($('eventList') && !$('veil').hidden) fillAlerts()
  else {
    storeAlerts()
    if (toast && $('veil').hidden && inTown() && !chatOpen) {
      const box = $('eventToast')
      box.textContent = body
      box.hidden = false
      clearTimeout(toastTimer)
      toastTimer = setTimeout(() => (box.hidden = true), 3100)
    }
  }
}
function watchAlerts(data) {
  loadAlerts()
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
  $('eventToast').hidden = true
  modal(
    '<h1>NOTIFICATIONS</h1><div id="eventList" tabindex="0"></div><div class="row"><button id="clearEvents" class="pixel">Clear all</button><button id="eventDone" class="pixel gold">Done</button></div>',
    back,
  )
  $('clearEvents').onclick = () => {
    eventsData.rows = []
    fillAlerts()
  }
  $('eventDone').onclick = back
  fillAlerts()
}
