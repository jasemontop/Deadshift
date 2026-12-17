// One permanent player name, with a different session key on each device.
const networkURL = './api/game'
let online = false,
  ownerHere = false,
  helperHere = false,
  accountReady = false,
  claiming = false,
  posting = null,
  pendingSync = false
const localGame = location.protocol === 'file:' || location.hostname.endsWith('.github.io')
const device = (saved.key ??= Array.from(crypto.getRandomValues(new Uint8Array(24)), (n) =>
  n.toString(16).padStart(2, '0'),
).join(''))
const isTag = (s) => typeof s === 'string' && /^[a-zA-Z0-9_]{1,14}$/.test(s)
let helperNames = new Set()
const crownName = (s) => {
  const key = String(s).toLowerCase()
  return key === 'jasem' ? '👑 jasem' : helperNames.has(key) ? '🛡️ ' + s : String(s)
}
function syncBadges(data) {
  if (!Array.isArray(data.badges)) return
  const names = data.badges.map((name) => name.toLowerCase())
  if (helperNames.size === names.length && names.every((name) => helperNames.has(name))) return
  helperNames = new Set(names)
  lastPeople = ''
  if (saved.onlineName) refreshProfile()
}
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
    signal: AbortSignal.timeout(['resume', 'saves', 'claim'].includes(op) ? 60000 : 8500),
  })
  if (!response.ok || !response.headers.get('Content-Type')?.includes('application/json'))
    throw Error('Server unavailable. Try again in a moment.')
  let info = await response.json()
  if (info.restart) restartBanner(info.restart)
  if (info.until) banScreen(info)
  if (info.error) throw Object.assign(Error(info.error), { code: info.code })
  online = true
  return info
}
function showOwner(active, helper = false) {
  if ((helperHere || ownerHere) && !helper && !active && !$('veil').hidden && $('ops')) closeControls()
  ownerHere = !!active
  if (!owns(29) && sel === 29 && accountReady) {
    sel = saved.sel = 1
    pageIndex = 0
  }
  helperHere = !!helper
  const title = active ? '👑 Admin' : 'Helper'
  if ($('adminDoor').textContent !== title) $('adminDoor').textContent = title
  $('matchAdmin').textContent = active ? 'Admin' : 'Helper'
  $('watchIndicator').hidden = !realMatch() || !G.friends?.some((q) => q.observer)
  $('matchAdmin').hidden = !(active || helper) || !realMatch()
  $('roll').disabled = accountReady
  $('username').readOnly = accountReady
  $('adminDoor').hidden = !active && !helper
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
  restoring = false,
  saveStorage = '',
  savePending = false,
  needsPin = false
function deviceName() {
  const name = saved.onlineName || saved.name
  const c = account()
  return isTag(name) &&
    (saved.onlineName ||
      saved.visitedPlaza ||
      saved.revision != null ||
      saved.kills ||
      saved.waveBest ||
      c.balance ||
      c.earned ||
      c.owned?.length > 3 ||
      c.found?.length)
    ? name
    : ''
}
function saveNotice(e) {
  if (browserSaveFailed) {
    modal(
      '<h1>STORAGE FULL</h1><p>Allow site storage or free up space on this device so Deadshift can keep your progress.</p><small>Keep this site’s data.</small><button class="pixel gold" id="retryAccount">TRY AGAIN</button>',
    )
    $('retryAccount').onclick = () => location.reload()
    return
  }
  if (e?.message === 'Shared save unavailable.') {
    modal(
      '<h1>SAVE PROTECTED</h1><p>This server cannot find your shared account. Your copy is still on this device. Ask the owner to reconnect the same database.</p><button class="pixel" id="retryAccount">Try again</button>',
    )
    $('retryAccount').onclick = () => location.reload()
    return
  }
  modal(
    '<h1>RECONNECT</h1><div id="saveNotice" class="stack"><p>Waiting for the save server. Reconnecting automatically…</p>' +
      (deviceName()
        ? '<small>This browser still has a copy for <em>' +
          tag(deviceName()) +
          '</em>. Keep your browser data.</small>'
        : '') +
      '<button class="pixel gold" id="retryAccount">TRY AGAIN</button></div>',
  )
  $('retryAccount').onclick = () => location.reload()
  const notice = $('saveNotice')
  const retry = async () => {
    if (!notice.isConnected || $('veil').hidden || blocked || accountReady) return
    try {
      await callServer('saves')
      if (!notice.isConnected || $('veil').hidden) return
      if (deviceName()) resumeAccount()
      else closeModal()
    } catch {
      setTimeout(retry, 5500)
    }
  }
  setTimeout(retry, 3500)
}
async function checkSaves() {
  if (browserSaveFailed) {
    saveNotice()
    return
  }
  try {
    const r = await callServer('saves')
    saveStorage = r.storage
  } catch (e) {
    if (!accountReady && !blocked && !claiming && scene === 'home' && $('veil').hidden) saveNotice(e)
  }
}
function recoverPlayer(data, next) {
  const name = deviceName()
  if (!name) {
    closeModal()
    loginError('You have been logged out. Log back in.')
    return
  }
  $('username').value = name
  identify(next, data.exists ? 'login' : 'restore', true)
}
// Store the acknowledged total in the same save as the spendable balance.
function receiveGifts(data) {
  const gifts = data.gifts
  if (!gifts) return false
  let changed = false
  const delta = gifts.stars - (saved.giftStars || 0)
  if (delta > 0) {
    saved.stars = (saved.stars || 0) + delta
    saved.giftStars = gifts.stars
    changed = true
  }
  demonGift = gifts.heroes.includes(29)
  for (const id of gifts.heroes) {
    if (!heroes[id] || account().owned.includes(id)) continue
    account().owned.push(id)
    changed = true
  }
  if (!changed) return false
  save()
  if (scene === 'home') {
    showBalance()
    if ($('starBalance') && !$('veil').hidden) trainingPage(true, backAction || closeModal)
    if ($('rewardGrid') && $('heroFilter') && !$('veil').hidden) survivorShop()
  }
  return true
}
function progressData() {
  const out = {}
  for (const k of 'sel stage collection belt blueprints gear drills hard impossible waveBest waveRecord high stars giftStars kills tutorialDone visitedPlaza best quests trail xp endless autoStart'.split(
    ' ',
  ))
    if (saved[k] !== undefined) out[k] = saved[k]
  return out
}
// Explicit logout must remove the session even in browser-save mode.
// Keep a separate PIN-locked copy of progress only, with no device token.
const closedSave = (name) => 'deadshiftClosed8/' + name.toLowerCase()
const encodeBytes = (bytes) =>
  btoa(Array.from(new Uint8Array(bytes), (n) => String.fromCharCode(n)).join(''))
const decodeBytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
async function localLock(pin, salt = encodeBytes(crypto.getRandomValues(new Uint8Array(16)))) {
  if (!crypto.subtle) return null
  const pass = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, [
    'deriveBits',
  ])
  const key = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: decodeBytes(salt), iterations: 210000, hash: 'SHA-256' },
    pass,
    256,
  )
  return { salt, key: encodeBytes(key) }
}
async function archiveLogout() {
  const lock = saved.localLock
  if (!lock) throw Error('Use the secure game address to protect this save before logging out.')
  const key = await crypto.subtle.importKey('raw', decodeBytes(lock.key), 'AES-GCM', false, ['encrypt'])
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const body = JSON.stringify({ progress: progressData(), daily: saved.lastDaily, sourceName: saved.name })
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(body),
  )
  localStorage.setItem(
    closedSave(saved.name),
    JSON.stringify({ iv: encodeBytes(iv), salt: lock.salt, data: encodeBytes(encrypted) }),
  )
}
async function openLogout(name, pin) {
  const cached = localStorage.getItem(closedSave(name))
  if (!cached) return
  try {
    const { iv, salt, data } = JSON.parse(cached),
      lock = await localLock(pin, salt)
    const key = await crypto.subtle.importKey('raw', decodeBytes(lock.key), 'AES-GCM', false, ['decrypt'])
    const bytes = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: decodeBytes(iv) },
      key,
      decodeBytes(data),
    )
    const copy = JSON.parse(new TextDecoder().decode(bytes))
    if (copy.sourceName.toLowerCase() === name.toLowerCase()) return copy
  } catch {
    /* An incorrect code must leave the archive intact. */
  }
}
function identify(next, mode = 'create', loggedOut = false) {
  if (claiming || restoring) return
  if (!localGame && browserSaveFailed) {
    saveNotice()
    return
  }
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
    bind = mode === 'bind',
    recover = mode === 'restore'
  if (!login && !bind && deviceName()) {
    if (deviceName().toLowerCase() !== name.toLowerCase()) {
      loginError('Your browser has a save for ' + deviceName() + '. Restore that player first.')
      return
    }
    if (!recover) return resumeAccount(next)
  }
  if (!login && !bind && !recover && localStorage.getItem(closedSave(name))) return identify(next, 'login')
  const title = loggedOut
    ? 'LOG BACK IN'
    : login
      ? 'LOG IN'
      : recover
        ? 'RESTORE SAVE'
        : bind
          ? 'SAVE YOUR PLAYER'
          : 'CREATE ACCOUNT'
  modal(
    '<h1>' +
      title +
      '</h1><form id="accountForm" class="stack"><em>' +
      tag(name) +
      '</em><small>' +
      (loggedOut
        ? 'You have been logged out. Log back in.'
        : login
          ? ''
          : recover || bind
            ? 'Choose a 4-digit code.'
            : 'Your name is permanent. Use a new code just for this game.') +
      '</small><label>' +
      (login || loggedOut ? '4-digit code' : 'Choose a 4-digit code') +
      '<input id="gamePin" placeholder="• • • •" type="password" inputmode="numeric" autocomplete="off" class="pixel entry" maxlength="4" required></label>' +
      (name.toLowerCase() === 'jasem'
        ? '<label>Server owner code<input id="ownerPin" type="password" maxlength="64" autocomplete="off" class="pixel entry"></label>'
        : '') +
      '<small role="alert" id="authWarn"></small><button id="confirmAccount" class="pixel gold">' +
      (loggedOut
        ? 'LOG BACK IN'
        : login
          ? 'LOG IN'
          : recover
            ? 'RESTORE & PLAY'
            : bind
              ? 'SAVE CODE'
              : 'CREATE & PLAY') +
      '</button></form>',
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
      const progress = login ? undefined : progressData()
      if (recover) progress.waveBest = stats().wave
      const request = {
        mode,
        name,
        pin: pin.value,
        code: $('ownerPin')?.value,
        progress,
        ...(recover ? { sourceName: deviceName(), daily: saved.lastDaily } : {}),
      }
      let info
      try {
        info = await callServer('claim', request)
      } catch (error) {
        if (!login || error.code !== 'NO_ACCOUNT') throw error
        const copy = await openLogout(name, request.pin)
        if (!copy) throw error
        info = await callServer('claim', { ...request, ...copy, name: copy.sourceName, mode: 'restore' })
      }
      saved.localLock = info.browserSave ? await localLock(request.pin) : null
      pin.value = ''
      saved.onlineName = info.name
      if (login) delete saved.revision
      save()
      await resumeAccount(next, info.created && !login)
    } catch (e) {
      if (e.code === 'SAVE_DOWN') saveNotice(e)
      else {
        warn.textContent = e.message
        pin.select()
      }
    } finally {
      claiming = false
      btn.disabled = false
    }
  }
}
function keepTicket(data) {
  saveStorage = data.storage
  if (data.storage !== 'device') saved.sharedSave = true
  needsPin = !!data.needsPin
  if (data.ticket) saved.deviceTicket = data.ticket
  else delete saved.deviceTicket
}
// A cold Render instance has no record of this session. Rebuild only
// an absent name. A failed database request never takes this path.
async function resumeOrRestore() {
  const name = deviceName()
  let data = await callServer('resume', { name, ticket: saved.deviceTicket })
  if (saved.sharedSave && (data.storage === 'device' || data.automatic))
    throw Error('Shared save unavailable.')
  if (data.relinked) {
    data = await callServer('resume', { name })
    data.useServer = true
  }
  if (data.stats || !data.automatic || !name) return data
  const progress = progressData()
  progress.waveBest = stats().wave
  progress.kills = max(progress.kills || 0, saved.confirmedKills || 0)
  try {
    await callServer('claim', {
      mode: 'restore',
      automatic: true,
      name,
      sourceName: name,
      ticket: saved.deviceTicket,
      daily: saved.lastDaily,
      progress,
    })
  } catch (e) {
    if (e.code === 'OWNER_CHECK') return { ...data, verifyOwner: true }
    if (e.code === 'SAVE_DOWN') throw e
    // Another tab can finish restoring the same session first.
  }
  data = await callServer('resume', { name })
  if (data.stats) data.returning = true
  return data
}
async function resumeAccount(next = enterTown, fresh = false) {
  if (browserSaveFailed) {
    saveNotice()
    return
  }
  restoring = true
  try {
    const data = await resumeOrRestore()
    if (!data.stats) {
      restoring = false
      if (data.verifyOwner) {
        $('username').value = deviceName()
        identify(next, 'restore', true)
        return
      }
      if (data.bind) {
        $('username').value = data.name
        identify(next, 'bind', true)
        return
      }
      recoverPlayer(data, next)
      return
    }
    const copy = data.progress,
      stats = data.stats
    keepTicket(data)
    if (data.daily) acceptDaily(data.daily)
    // Prefer a newer cloud revision from another device. Keep unsent
    // changes on this device if the last server revision still matches.
    const local =
      fresh ||
      data.returning ||
      (!data.useServer && saved.revision === data.revision && saved.onlineName === data.name)
    if (!local) {
      const loaded = {
        ...copy,
        key: device,
        localLock: saved.localLock,
        deviceTicket: data.ticket,
        lastDaily: saved.lastDaily,
        sharedSave: data.storage !== 'device',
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
    c.balance = mergedBalance(c, stats)
    c.earned = cashHigh(c.earned, stats.earned)
    c.spent = cashHigh(c.spent, stats.spent)
    saved.kills = max(saved.kills || 0, stats.kills)
    saved.waveBest = max(saved.waveBest || 0, stats.wave)
    save()
    if (saved.localLock)
      try {
        localStorage.removeItem(closedSave(saved.name))
      } catch {}
    accountReady = true
    receiveGifts(data)
    syncBadges(data)
    watchAlerts(data)
    showOwner(data.admin, data.helper)
    showBalance()
    closeModal()
    publishTotals()
    next()
  } catch (e) {
    if (!blocked) saveNotice(e)
  } finally {
    restoring = false
  }
}
function firstLoginCode() {
  modal(
    '<h1>LOGIN CODE</h1><form class="stack" id="firstCode"><small>Choose a 4-digit code.</small><label>4-digit game code<input class="pixel entry" type="password" inputmode="numeric" autocomplete="off" id="newCode" maxlength="4" required></label><small id="codeResult"></small><button class="pixel gold">Save code</button></form>',
    playerAccount,
  )
  $('firstCode').onsubmit = async (event) => {
    event.preventDefault()
    const pin = $('newCode').value
    if (!/^\d{4}$/.test(pin)) {
      $('codeResult').textContent = 'Enter exactly four digits.'
      return
    }
    try {
      const result = await callServer('firstPin', { pin })
      if (result.ticket) saved.deviceTicket = result.ticket
      saved.localLock = saveStorage === 'device' ? await localLock(pin) : null
      needsPin = false
      save()
      playerAccount()
    } catch (e) {
      if ($('codeResult')) $('codeResult').textContent = e.message
    }
  }
}
function playerAccount() {
  modal(
    '<h1>ACCOUNT</h1><div class="stack"><em>' +
      tag(saved.name) +
      '</em>' +
      profileLevel() +
      '<small id="saveState"></small>' +
      (needsPin
        ? '<button class="pixel" id="setLoginCode">Set a login code</button>'
        : '<button class="pixel" id="logOut">Log out on this device</button>') +
      '<button class="pixel gold" id="accountBack">Back to lobby</button><small id="logStatus"></small></div>',
    closeModal,
  )
  $('accountBack').onclick = closeModal
  showSaveState()
  if (needsPin) {
    $('setLoginCode').onclick = firstLoginCode
    return
  }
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
      if (saveStorage === 'device') await archiveLogout()
      await callServer('logout')
      accountReady = false
      departTown()
      try {
        sessionStorage.setItem('signedOutName', saved.name)
      } catch {}
      localStorage.deadshiftV1 = JSON.stringify({ sound: saved.sound, mixer: saved.mixer })
      location.reload()
    } catch (e) {
      status.textContent = e.message
      btn.disabled = false
    }
  }
}
function showSaveState() {
  const status = $('saveState')
  if (!status) return
  const store =
    {
      device: 'This browser',
      supabase: 'Supabase',
      postgres: 'PostgreSQL',
      disk: 'Render disk',
      hosted: 'Online',
      sqlite: 'Local server',
    }[saveStorage] || 'Server'
  status.textContent = browserSaveFailed
    ? 'Browser storage full • Free up space'
    : savePending
      ? 'Waiting to sync • Keep this tab open'
      : saveStorage === 'device'
        ? 'Saved in this browser only. Other devices may show a different balance.'
        : store + ' • Save synced'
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
        if (playing && !party?.duel && !party?.visitor) {
          recordWave(G.wave)
          if (hard !== 3) r.wave = max(r.wave, G.wave)
          r.kills += G.kills - (G.lastKills || 0)
        }
        const copy = JSON.stringify(progressData())
        loadAlerts()
        const sent = {
          ...r,
          afterNotice: eventsData.lastNotice || 0,
          ackNotices: !!eventsData.ackNotices,
          afterMatchNotice: playing ? G.lastMatchNotice || 0 : 0,
          roster: true,
          showLevels: true,
          level: playerLevel(saved.xp),
          inbox: true,
          zone:
            G?.practice && scene !== 'home'
              ? 'training'
              : town.mode === 'inventory'
                ? 'inventory'
                : town.zone,
          duel: !!party?.duel,
          earned: c.earned,
          spent: c.spent,
          playing,
          runKey: playing ? G.runKey : undefined,
          room: party?.visitHost ? undefined : party?.room,
          currentWave: playing && !party?.duel && !party?.visitor ? G.wave : 0,
          active: playing && !party?.duel && scene === 'play' && !G.won,
          revision: saved.revision,
          progress: copy === lastCloud ? undefined : JSON.parse(copy),
        }
        const data = await callServer('sync', sent)
        if (blocked) return
        if (data.conflict) {
          delete saved.revision
          save()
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
        savePending = false
        saveStorage = data.storage || saveStorage
        syncBadges(data)
        receiveFloor(data.floor)
        if (receiveGifts(data)) pendingSync = true
        refreshPeople(data.roster)
        if (typeof data.mail === 'boolean') {
          $('board').classList.toggle('unread', data.mail)
          $('quickMail').classList.toggle('unread', data.mail)
          $('quickMail').setAttribute('aria-label', data.mail ? 'Messages, new mail' : 'Messages')
        }
        showSaveState()
        // An older sync can finish after the claim response. Never undo the payment.
        if (data.daily && !acceptDaily(data.daily)) continue
        if (data.daily && data.daily.last >= floor(data.daily.now / 86400000)) dailyMessage = ''
        if (sent.ackNotices && sent.afterNotice === eventsData.lastNotice) {
          eventsData.ackNotices = false
          storeAlerts()
        }
        watchAlerts(data)
        let old = c.balance
        if (cashSub(data.earned, sent.earned) >= 0 && cashSub(data.spent, sent.spent) >= 0) {
          c.balance = mergedBalance(c, data, sent)
          c.earned = cashHigh(c.earned, data.earned)
          c.spent = cashHigh(c.spent, data.spent)
        }
        saved.confirmedKills = data.kills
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
        showOwner(data.admin, data.helper)
        if (data.news && data.news.stamp !== saved.newsAt) {
          saved.newsAt = data.news.stamp
          save()
          receiveNews(data.news)
        }
        if (data.credit && realMatch() && G.runKey === data.credit.runKey && (!party || party.visitHost)) {
          const extra = cashSub(data.credit.total, G.liveCredit || 0)
          if (extra > 0) {
            G.coins = cashAdd(G.coins, extra)
            G.liveCredit = data.credit.total
            matchAlert({ action: 'matchCoins', amount: extra })
            updateHUD(true)
          }
        }
        if (data.spawn) receiveHorde(data.spawn)
        if (data.visit) welcomeOwner(data.visit)
      }
    } catch (e) {
      online = false
      savePending = true
      showSaveState()
      if (e.message === 'Choose your username first.' && accountReady) {
        try {
          const player = await resumeOrRestore()
          if (player.stats && player.name === saved.onlineName) {
            keepTicket(player)
            if (player.returning) {
              saved.revision = player.revision
              lastCloud = JSON.stringify(player.progress)
            }
            save()
            setTimeout(publishTotals, 80)
          } else if (scene === 'home') {
            accountReady = false
            showOwner(false)
            departTown()
            town.mode = ''
            $('home').classList.remove('inTown')
            $('welcome').hidden = false
            $('hub').hidden = true
            resize()
            save()
            resumeAccount()
          }
        } catch {
          /* Keep the browser copy and retry on the next heartbeat. */
        }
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
  c.balance = cashSub(c.balance, price)
  c.spent = cashAdd(c.spent, price)
  save()
  showBalance()
  queueMicrotask(publishTotals)
  return true
}
function recordWave(w) {
  const top = stats().wave
  if (hard === 3 || party?.duel || party?.visitor || w < top || w < 1) return
  // A tie on a harder mode is an improvement. Old records of unknown difficulty
  // get a label only when the player actually reaches the same wave again.
  if (w > top || saved.waveRecord?.wave !== w || Number(hard) > saved.waveRecord.mode) {
    if (w > top && w % 5 === 0 && typeof addAlert === 'function')
      addAlert('Personal best', 'Reached wave ' + w + ' on ' + difficulty().name + '.')
    saved.waveRecord = { wave: w, mode: Number(hard) }
  }
  saved.waveBest = w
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
  const tabs = {
    wave: 'Best wave',
    kills: 'Kills',
    balance: ticket(3.4),
    quests: 'Top quests',
    endless: 'Endless',
    level: 'Level',
  }
  const captions = {
    level: 'Highest level • Total XP breaks ties',
    endless: 'Longest survival in Endless',
    quests: 'Quest keeper • Most quests completed',
    wave: 'Highest wave reached',
    kills: 'All kills so far',
    balance: 'Trophies you have right now',
  }
  modal(
    '<h1>LEADERBOARD</h1><button class="pixel" id="mailBox" hidden>Messages</button><div id="rankTabs" class="modes">' +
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
  if (accountReady && !localGame) {
    $('mailBox').hidden = false
    $('mailBox').textContent = $('board').classList.contains('unread') ? 'Messages • New' : 'Messages'
    $('mailBox').onclick = () => inboxPage(() => leaderboard(sort, page))
  }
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
                  '</span><em title="' +
                  exactCash(v[sort]) +
                  '">' +
                  (sort === 'wave' && v.wave
                    ? '<span class="bestMode">' + (modes[v.mode]?.name || 'Unrecorded') + '</span> '
                    : '') +
                  (sort === 'endless'
                    ? survivalTime(v.endless)
                    : sort === 'level'
                      ? lvBadge(v.level)
                      : cashShort(v[sort])) +
                  '</em></div>',
              )
              .join('')
          : '<small>Play to set the first record!</small>',
      )
      if (accountReady && !localGame) {
        Array.from(list.querySelectorAll('.stat')).forEach((row, i) => {
          const name = rows[i].name
          if (name === saved.onlineName) return
          const b = document.createElement('button')
          b.className = 'rankChat'
          b.setAttribute('aria-label', 'Message ' + name)
          b.title = 'Private chat with ' + name
          b.replaceChildren(...row.childNodes)
          const chat = document.createElement('span')
          chat.className = 'letterIcon'
          chat.textContent = 'Chat'
          b.append(chat)
          b.onclick = () => openLetter(name, () => leaderboard(sort, page))
          row.replaceChildren(b)
        })
      }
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
      if (storage === 'temporary' || storage === 'device')
        list.insertAdjacentHTML(
          'beforeend',
          '<small>Temporary rankings • Only players who have returned since the server restarted appear here.</small>',
        )
    })
    .catch(() => {
      if (list.isConnected)
        html(
          list,
          '<small>Offline • Your record</small><div class="stat"><span>' +
            escapeText(saved.name || 'Player') +
            '</span><em>' +
            (sort === 'endless'
              ? survivalTime(saved.endless)
              : sort === 'level'
                ? lvBadge(playerLevel(saved.xp))
                : sort === 'quests'
                  ? fmt(questProgress().done)
                  : fmt(stats()[sort])) +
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
    ownerHere || helperHere
      ? adminPanel()
      : identify(() => {
          if (ownerHere) adminPanel()
        })
  $('username').oninput = () => showOwner(ownerHere, helperHere)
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
        .then(({ news, restart }) => {
          if (restart) restartBanner(restart)
          if (news && news.stamp !== saved.newsAt) {
            saved.newsAt = news.stamp
            save()
            receiveNews(news)
          }
        })
        .catch(() => {})
  }, 4200)
}
// The online panel rides on the normal account heartbeat, never on movement frames.
let lastPeople = '',
  presenceTime = 0
function refreshPeople(roster) {
  if (!Array.isArray(roster)) return
  presenceTime = performance.now()
  const key = JSON.stringify(roster)
  if (lastPeople === key) return
  lastPeople = key
  const body = $('peopleList'),
    scroll = body.scrollTop
  $('peopleCount').textContent = roster.length + ' online'
  body.replaceChildren()
  levelMap.clear()
  for (const [name, place, lv] of roster) {
    if (lv) levelMap.set(name, lv)
    const row = document.createElement('div'),
      who = document.createElement('span'),
      area = document.createElement('span')
    if (name === saved.onlineName) row.className = 'self'
    who.textContent = crownName(name)
    area.textContent = place
    if (place.includes('·') || place === '1v1') area.className = 'fighting'
    row.append(who, area)
    body.append(row)
  }
  body.scrollTop = scroll
}
function peopleToggle() {
  const next = !$('peopleList').hidden
  $('peopleList').hidden = next
  $('peopleHead').setAttribute('aria-expanded', String(!next))
}
// Align chat to the actual width of the online header, even with a folded list.
const measurePeople = () => {
  const width = Math.max($('peopleTools').offsetWidth, $('quickRow').offsetWidth)
  if (width) document.body.style.setProperty('--rosterHead', width + 'px')
}
new ResizeObserver(measurePeople).observe($('peopleTools'))
new ResizeObserver(measurePeople).observe($('quickRow'))
$('peopleHead').onclick = () => {
  peopleToggle()
  try {
    localStorage.peopleExpanded = $('peopleList').hidden ? '0' : '1'
  } catch {}
}
$('matchAdmin').onclick = adminPanel
try {
  if (localStorage.peopleExpanded !== '1') peopleToggle()
} catch {
  peopleToggle()
}
setInterval(() => {
  const missing = performance.now() - presenceTime > 13000
  if (missing && lastPeople) {
    lastPeople = ''
    $('peopleList').replaceChildren()
    $('peopleCount').textContent = 'Connecting…'
  }
  $('peopleTray').hidden = !accountReady || blocked || localGame || (!inTown() && !realMatch())
  $('watchIndicator').hidden = !realMatch() || !G.friends?.some((q) => q.observer)
  $('matchAdmin').hidden = !(ownerHere || helperHere) || !realMatch()
}, 280)

initHome()
initTown()
