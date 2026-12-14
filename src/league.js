// One permanent player name, with a different session key on each device.
const networkURL = './api/game'
let online = false,
  ownerHere = false,
  accountReady = false,
  claiming = false,
  posting = null,
  pendingSync = false
const localGame = location.protocol === 'file:' || location.hostname.endsWith('.github.io')
const device = (saved.key ??= Array.from(crypto.getRandomValues(new Uint8Array(24)), (n) =>
  n.toString(16).padStart(2, '0'),
).join(''))
const isTag = (s) => typeof s === 'string' && /^[a-zA-Z0-9_]{1,14}$/.test(s)
const crownName = (s) => (String(s).toLowerCase() === 'jasem' ? '👑 jasem' : String(s))
const tag = (s) => escapeText(crownName(s))
const stats = () => ({
  wave: max(saved.waveBest || 0, ...(saved.best || []).map((x) => x.wave)),
  kills: saved.kills || 0,
  balance: account().balance,
})
account().spent ??= max(0, account().earned - account().balance)
save()
async function callServer(op, data = {}) {
  if (localGame) throw Error('Open your online game for this feature.')
  let response = await fetch(networkURL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ op, key: device, ...data }),
    signal: AbortSignal.timeout(8500),
  })
  if (!response.ok || !response.headers.get('Content-Type')?.includes('application/json'))
    throw Error('Server unavailable. Try again in a moment.')
  let info = await response.json()
  if (info.until) banScreen(info)
  if (info.error) throw Error(info.error)
  online = true
  return info
}
function showOwner(active) {
  ownerHere = active
  $('roll').disabled = accountReady
  $('username').readOnly = accountReady
  $('adminDoor').hidden = !active && $('username').value.toLowerCase() !== 'jasem'
  $('userIcon').classList.toggle('crowned', active)
  if (active) $('userIcon').textContent = '👑'
  else if (!$('userIcon').querySelector('canvas')) html('userIcon', icon('user', 3.34))
}
function loginError(message) {
  modal(
    '<h1>USERNAME</h1><p id="nameProblem"></p><button class="pixel gold" id="fixName">TRY AGAIN</button>',
    closeModal,
  )
  $('nameProblem').textContent = message
  $('fixName').onclick = () => {
    closeModal()
    $('username').focus()
    $('username').select()
  }
}
let lastCloud = '',
  restoring = false
function progressData() {
  const out = {}
  for (const k of 'sel stage collection belt blueprints gear drills hard impossible waveBest high stars kills tutorialDone visitedPlaza best quests autoStart'.split(
    ' ',
  ))
    if (saved[k] !== undefined) out[k] = saved[k]
  return out
}
function identify(next, mode = 'create') {
  if (claiming || restoring) return
  if (accountReady) return next()
  const name = $('username').value.trim() || (localGame ? randomName() : '')
  $('username').value = name
  if (!isTag(name)) {
    loginError('Choose a name with 1–14 letters, numbers or underscores.')
    return
  }
  if (localGame) {
    if (name.toLowerCase() === 'jasem') return loginError('The owner name is only available online.')
    saved.name = name
    save()
    next()
    return
  }
  const login = mode === 'login',
    bind = mode === 'bind'
  const title = login ? 'LOG IN' : bind ? 'SAVE YOUR PLAYER' : 'CREATE ACCOUNT'
  modal(
    '<h1>' +
      title +
      '</h1><form id="accountForm" class="stack"><em>' +
      tag(name) +
      '</em><small>' +
      (login
        ? 'Use the code you chose for this game.'
        : bind
          ? 'Keep your progress. Set a code on this device first.'
          : 'Your name is permanent. Use a new code just for this game.') +
      '</small><label>' +
      (login ? '4-digit code' : 'Choose a 4-digit code') +
      '<input id="gamePin" placeholder="• • • •" type="password" inputmode="numeric" autocomplete="off" class="pixel entry" maxlength="4" required></label>' +
      (name.toLowerCase() === 'jasem'
        ? '<label>Server owner code<input id="ownerPin" type="password" maxlength="64" autocomplete="off" class="pixel entry"></label>'
        : '') +
      '<small role="alert" id="authWarn"></small><button id="confirmAccount" class="pixel gold">' +
      (login ? 'LOG IN' : bind ? 'SAVE CODE' : 'CREATE & PLAY') +
      '</button><small>Stay signed in until you log out from your name in the lobby.</small></form>',
    closeModal,
  )
  const pin = $('gamePin'),
    form = $('accountForm'),
    btn = $('confirmAccount'),
    warn = $('authWarn')
  pin.focus()
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (claiming) return
    if (!/^\d{4}$/.test(pin.value)) {
      warn.textContent = 'Enter exactly 4 digits.'
      return
    }
    claiming = true
    btn.disabled = true
    try {
      const info = await callServer('claim', {
        mode,
        name,
        pin: pin.value,
        code: $('ownerPin')?.value,
        progress: login ? undefined : progressData(),
      })
      pin.value = ''
      saved.onlineName = info.name
      if (login) delete saved.revision
      save()
      await resumeAccount(next, info.created)
    } catch (e) {
      warn.textContent = e.message
      pin.select()
    } finally {
      claiming = false
      btn.disabled = false
    }
  }
}
async function resumeAccount(next = enterTown, fresh = false) {
  restoring = true
  try {
    const data = await callServer('resume')
    if (!data.stats) {
      restoring = false
      if (data.bind) {
        $('username').value = data.name
        identify(next, 'bind')
        return
      }
      closeModal()
      delete saved.onlineName
      delete saved.revision
      save()
      loginError('Please log in again. If this server was reset, create your player again.')
      return
    }
    const copy = data.progress,
      stats = data.stats
    // Prefer a newer cloud revision from another device. Keep unsent
    // changes on this device if the last server revision still matches.
    const local = fresh || (saved.revision === data.revision && saved.onlineName === data.name)
    if (!local) {
      const loaded = {
        ...copy,
        key: device,
        onlineName: data.name,
        name: data.name,
        revision: data.revision,
        mixer: saved.mixer,
        sound: saved.sound,
      }
      const c = (loaded.collection ??= { owned: [0, 1, 2], found: [], trophyVersion: 1 })
      Object.assign(c, { earned: stats.earned, spent: stats.spent, balance: stats.balance })
      loaded.kills = stats.kills
      loaded.waveBest = stats.wave
      localStorage.deadshiftV1 = JSON.stringify(loaded)
      location.reload()
      return
    }
    saved.name = saved.onlineName = $('username').value = data.name
    saved.revision = data.revision
    lastCloud = JSON.stringify(copy)
    const c = account()
    c.balance = max(0, stats.balance + max(0, c.earned - stats.earned) - max(0, c.spent - stats.spent))
    c.earned = max(c.earned, stats.earned)
    c.spent = max(c.spent, stats.spent)
    saved.kills = max(saved.kills || 0, stats.kills)
    saved.waveBest = max(saved.waveBest || 0, stats.wave)
    save()
    accountReady = true
    showOwner(data.admin)
    showBalance()
    closeModal()
    publishTotals()
    next()
  } catch (e) {
    if (!blocked) {
      modal(
        '<h1>SIGN IN</h1><p>Could not load your save. Please reconnect and try again.</p><button id="retryAccount" class="pixel gold">RETRY</button>',
      )
      $('retryAccount').onclick = () => resumeAccount(next, fresh)
    }
  } finally {
    restoring = false
  }
}
function playerAccount() {
  modal(
    '<h1>ACCOUNT</h1><div class="stack"><em>' +
      tag(saved.name) +
      '</em><small>Your name stays the same. On another device, open this game and use Log in.</small><button class="pixel" id="logOut">Log out on this device</button><button class="pixel gold" id="accountBack">Back to lobby</button><small id="logStatus"></small></div>',
    closeModal,
  )
  $('accountBack').onclick = closeModal
  const btn = $('logOut'),
    status = $('logStatus')
  btn.onclick = async () => {
    btn.disabled = true
    status.textContent = 'Saving…'
    try {
      await publishTotals()
      if (!online || !accountReady || JSON.stringify(progressData()) !== lastCloud) await publishTotals()
      if (!online || !accountReady || JSON.stringify(progressData()) !== lastCloud)
        throw Error('Reconnect to save before logging out.')
      await callServer('logout')
      accountReady = false
      departTown()
      localStorage.deadshiftV1 = JSON.stringify({ sound: saved.sound, mixer: saved.mixer })
      location.reload()
    } catch (e) {
      status.textContent = e.message
      btn.disabled = false
    }
  }
}
function realMatch() {
  return !!G && !G.practice && !['ended', 'home', 'trained'].includes(scene)
}
function publishTotals() {
  if (!accountReady || localGame || blocked) return
  pendingSync = true
  if (posting) return posting
  posting = (async () => {
    try {
      while (pendingSync && accountReady) {
        pendingSync = false
        const c = account(),
          r = stats(),
          playing = realMatch()
        if (playing) {
          r.wave = max(r.wave, G.wave)
          r.kills += G.kills - (G.lastKills || 0)
        }
        const copy = JSON.stringify(progressData())
        const sent = {
          ...r,
          earned: c.earned,
          spent: c.spent,
          playing,
          revision: saved.revision,
          progress: copy === lastCloud ? undefined : JSON.parse(copy),
        }
        const data = await callServer('sync', sent)
        if (blocked) return
        if (data.conflict) {
          accountReady = false
          modal(
            '<h1>NEWER SAVE</h1><p>Your player was updated on another device. Load that save to continue.</p><button class="pixel gold" id="freshSave">LOAD SAVE</button>',
          )
          $('freshSave').onclick = () => location.reload()
          return
        }
        if (data.revision != null) {
          saved.revision = data.revision
          lastCloud = copy
        }
        if (data.name !== saved.onlineName) {
          accountReady = false
          return
        }
        // An older sync can finish after the claim response. Never undo the payment.
        if (data.daily && !acceptDaily(data.daily)) continue
        if (data.daily && data.daily.last >= floor(data.daily.now / 86400000)) dailyMessage = ''
        let old = c.balance
        if (data.earned >= sent.earned && data.spent >= sent.spent) {
          c.balance = max(0, data.balance + (c.earned - sent.earned) - (c.spent - sent.spent))
          c.earned = max(c.earned, data.earned)
          c.spent = max(c.spent, data.spent)
        }
        if (!playing) {
          saved.kills = max(saved.kills || 0, data.kills)
          saved.waveBest = max(saved.waveBest || 0, data.wave)
        }
        save()
        if (old !== c.balance && scene === 'home') {
          showBalance()
          if ($('storeBalance')) $('storeBalance').textContent = fmt(c.balance)
          if ($('stockBalance')) $('stockBalance').textContent = fmt(c.balance)
        }
        showOwner(data.admin)
        if (data.news && data.news.stamp !== saved.newsAt) {
          saved.newsAt = data.news.stamp
          save()
          announce(data.news.body)
        }
        if (data.watching && playing) shareView()
      }
    } catch (e) {
      online = false
      if (e.message === 'Choose your username first.' && scene === 'home' && accountReady) {
        accountReady = false
        showOwner(false)
        departTown()
        town.mode = ''
        $('home').classList.remove('inTown')
        $('welcome').hidden = false
        $('hub').hidden = true
        resize()
        delete saved.onlineName
        save()
      }
    } finally {
      posting = null
    }
  })()
  return posting
}
function spendTrophies(price) {
  const c = account()
  if (price > c.balance) return false
  c.balance -= price
  c.spent += price
  save()
  showBalance()
  queueMicrotask(publishTotals)
  return true
}
function creditWave(w) {
  bankTrophies()
  if (w <= G.bankWave) return
  G.bankWave = w
  saved.waveBest = max(saved.waveBest || 0, w)
  if (w >= 20) saved.hard = true
  if (w >= 50) saved.impossible = true
  if (w % 5 === 0 && hard) saved.stars = (saved.stars || 0) + 1
  save()
  publishTotals()
}
function leaderboard(sort = 'wave', page = 0) {
  const tabs = { wave: 'Best wave', kills: 'Kills', balance: ticket(3.4) }
  const captions = {
    wave: 'Highest wave reached',
    kills: 'All kills so far',
    balance: 'Trophies you have right now',
  }
  modal(
    '<h1>LEADERBOARD</h1><div id="rankTabs" class="modes">' +
      Object.entries(tabs)
        .map(
          ([k, v]) =>
            '<button aria-label="' +
            k +
            '" data-rank="' +
            k +
            '" class="pixel mode ' +
            (sort === k ? 'active' : '') +
            '">' +
            v +
            '</button>',
        )
        .join('') +
      '</div><p>' +
      captions[sort] +
      '</p><div id="leaders" class="stack"><small>Loading…</small></div><div class="row" id="paging"></div><button class="pixel" id="personal">Records & quests</button>',
    closeModal,
  )
  $('personal').onclick = records
  document.querySelectorAll('[data-rank]').forEach((e) => (e.onclick = () => leaderboard(e.dataset.rank)))
  const list = $('leaders')
  Promise.resolve(publishTotals())
    .then(() => callServer('board', { sort, page }))
    .then(({ list: rows, more, storage }) => {
      if (!list.isConnected) return
      html(
        list,
        rows.length
          ? rows
              .map(
                (v, i) =>
                  '<div class="stat ' +
                  (v.name === saved.onlineName ? 'mine' : '') +
                  '"><span>#' +
                  (page * 25 + i + 1) +
                  ' &nbsp; ' +
                  tag(v.name) +
                  '</span><em>' +
                  fmt(v[sort]) +
                  '</em></div>',
              )
              .join('')
          : '<small>Play to set the first record!</small>',
      )
      if (page || more) {
        html(
          'paging',
          '<button class="pixel" id="older" ' +
            (!page ? 'disabled' : '') +
            '>Back</button><span>' +
            (page + 1) +
            '</span><button class="pixel" id="newer" ' +
            (!more ? 'disabled' : '') +
            '>More</button>',
        )
        $('older').onclick = () => leaderboard(sort, page - 1)
        $('newer').onclick = () => leaderboard(sort, page + 1)
      }
      if (storage === 'temporary')
        list.insertAdjacentHTML(
          'beforeend',
          '<small>Temporary server. Connect the database to keep names and scores.</small>',
        )
    })
    .catch(() => {
      if (list.isConnected)
        html(
          list,
          '<small>Offline • Your record</small><div class="stat"><span>' +
            escapeText(saved.name || 'Player') +
            '</span><em>' +
            fmt(stats()[sort]) +
            '</em></div>',
        )
    })
}
function initHome() {
  html('shopBtn', icon('coin', 3.6) + 'Shop')
  html('indexBtn', '🎒 Inventory')
  $('records').onclick = () => leaderboard()
  $('records').title = $('records').ariaLabel = 'Leaderboard'
  $('party').onclick = () => identify(enterTown, 'login')
  $('vault').onclick = survivorShop
  $('prevPage').onclick = () => rosterPage(-1)
  $('nextPage').onclick = () => rosterPage(1)
  $('showSkill').onclick = () => inspectHero(sel)
  $('home').addEventListener('keydown', (e) => {
    if (e.key === 'PageDown') rosterPage(1)
    if (e.key === 'PageUp') rosterPage(-1)
  })
  $('indexBtn').onclick = () => indexDialog()
  $('shopBtn').onclick = () => workshop()
  $('adminDoor').onclick = () =>
    ownerHere
      ? adminPanel()
      : identify(() => {
          if (ownerHere) adminPanel()
        })
  $('username').oninput = () => showOwner(ownerHere)
  $('username').onfocus = () => {
    if (!localGame) $('home').classList.add('naming')
  }
  $('username').onblur = () => $('home').classList.remove('naming')
  $('roll').onclick = () => {
    if (!ownerHere) {
      $('username').value = randomName()
      showOwner(false)
      fx('pick')
    }
  }
  showRoster()
  showBalance()
  showOwner(false)
  if (!localGame) {
    $('welcome').classList.add('accounts')
    $('party').textContent = 'LOG IN'
    $('profileName').title = 'Account and log out'
    $('nameNote').textContent = 'Pick a permanent nickname or enter your existing name.'
    window.addEventListener('storage', (e) => {
      if (e.key === 'deadshiftV1' && JSON.parse(e.newValue || '{}').key !== device) location.reload()
    })
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && accountReady) publishTotals()
    })
  }
  window.addEventListener('online', publishTotals)
  setInterval(() => {
    if (document.hidden || localGame || blocked) return
    if (accountReady) publishTotals()
    else
      callServer('news')
        .then(({ news }) => {
          if (news && news.stamp !== saved.newsAt) {
            saved.newsAt = news.stamp
            save()
            announce(news.body)
          }
        })
        .catch(() => {})
  }, 4200)
}
initHome()
initTown()
