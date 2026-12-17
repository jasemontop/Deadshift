let blocked = false,
  newsTimer
function hideBulletin() {
  clearTimeout(newsTimer)
  $('broadcast').hidden = true
  $('bulletinImage').removeAttribute('src')
}
function announce(text, photo, sender = 'jasem', bang = false) {
  $('newsAuthor').textContent = photo
    ? ''
    : sender.toLowerCase() === 'jasem'
      ? '👑 jasem'
      : '🛡️ ' + sender + ' · Helper'
  clearTimeout(newsTimer)
  const box = $('broadcast'),
    img = $('bulletinImage')
  if (photo) {
    text = ''
    img.src = photo
    // Restart the fade even when the last picture is still on screen.
    img.getAnimations?.().forEach((a) => {
      a.currentTime = 0
    })
  } else img.removeAttribute('src')
  img.hidden = !photo
  box.classList.toggle('picture', !!photo)
  box.classList.toggle('bang', bang)
  if (bang) {
    fx('bang')
    if (!reducedFX && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      (photo ? img : $('bulletin')).animate(
        [{ scale: '.75' }, { scale: '1.05', offset: 0.44 }, { scale: '1' }],
        { duration: 330, easing: 'ease-out' },
      )
  }
  $('bulletin').textContent = text
  $('bulletin').hidden = !text
  box.hidden = false
  const label = $('bulletin')
  label.style.fontSize = ''
  if (bang && !photo) {
    let size = parseFloat(getComputedStyle(label).fontSize)
    while (
      size > 18 &&
      (label.scrollHeight > label.clientHeight + 1 || label.scrollWidth > label.clientWidth + 1)
    ) {
      size -= 2
      label.style.fontSize = size + 'px'
    }
  }
  newsTimer = setTimeout(hideBulletin, bang ? 3200 : photo ? (realMatch() ? 3900 : 5200) : 9400)
}
async function receiveNews(news) {
  const photo = news.photo === news.stamp
  if (!photo)
    addAlert(
      news.sender ? 'Server • ' + crownName(news.sender) : 'Server news',
      news.body || 'Server update',
    )
  if (photo) {
    try {
      const data = await callServer('picture', { stamp: news.stamp })
      if (saved.newsAt !== news.stamp) return
      if (data.photo?.startsWith('data:image/jpeg;base64,')) {
        const img = new Image()
        img.src = data.photo
        await img.decode()
        if (saved.newsAt === news.stamp) announce(news.body, data.photo, news.sender, news.bang)
        return
      }
    } catch {}
  }
  if (!photo && news.body && saved.newsAt === news.stamp) announce(news.body, null, news.sender, news.bang)
}
$('hideNews').onclick = hideBulletin
function pictureComposer() {
  const input = $('newsText'),
    upload = $('newsFile'),
    send = $('sendAll'),
    img = $('newsPreview'),
    hint = $('newsHelp')
  let seq = 0,
    photo = ''
  function clear() {
    seq++
    photo = ''
    upload.value = ''
    img.removeAttribute('src')
    $('newsDraft').hidden = true
    input.hidden = false
    send.disabled = false
    hint.textContent = $('sendBang')
      ? 'Bang fills the screen. Map Set puts an image on every match floor.'
      : 'Paste an image or choose a file.'
  }
  async function attach(file) {
    if (!file) return
    clear()
    const turn = seq
    if (file.size > 18000000 || !/^image\/(png|jpeg|webp|gif|avif)$/i.test(file.type)) {
      hint.textContent = 'Use a PNG, JPG, GIF, WebP or AVIF under 18 MB.'
      return
    }
    send.disabled = true
    hint.textContent = 'Preparing preview…'
    const source = new Image(),
      url = URL.createObjectURL(file)
    try {
      source.src = url
      await source.decode()
      if (seq !== turn || !send.isConnected) return
      const w = source.naturalWidth,
        h = source.naturalHeight
      for (const [edge, quality] of [
        [1024, 0.86],
        [900, 0.76],
        [768, 0.65],
        [600, 0.59],
        [420, 0.5],
        [320, 0.46],
      ]) {
        const ratio = min(1, edge / max(w, h))
        const canvas = surface(max(1, round(w * ratio)), max(1, round(h * ratio)))
        const brush = canvas.getContext('2d')
        brush.fillStyle = '#19152d'
        brush.fillRect(0, 0, canvas.width, canvas.height)
        brush.drawImage(source, 0, 0, canvas.width, canvas.height)
        const data = canvas.toDataURL('image/jpeg', quality)
        if (data.length <= 98000 && data.startsWith('data:image/jpeg;base64,')) {
          img.src = photo = data
          $('newsDraft').hidden = false
          input.hidden = true
          hint.textContent = $('mapSet')
            ? 'Map Set changes the floor in all matches. It stays until reset or server restart.'
            : 'Everyone will see just the image.'
          return
        }
      }
      throw Error()
    } catch {
      if (seq === turn) hint.textContent = 'Could not load that image. Try another file.'
    } finally {
      URL.revokeObjectURL(url)
      if (seq === turn) send.disabled = false
    }
  }
  $('newsPick').onclick = () => upload.click()
  $('noPhoto').onclick = clear
  upload.onchange = () => attach(upload.files[0])
  $('ops').onpaste = (e) => {
    if (
      !send.getClientRects().length ||
      ($('ops').contains(e.target) && e.target.matches('input') && e.target !== input)
    )
      return
    const file = Array.from(e.clipboardData?.files || []).find((f) => f.type.startsWith('image/'))
    if (file) {
      e.preventDefault()
      attach(file)
    }
  }
  clear()
  return {
    clear,
    get photo() {
      return photo
    },
  }
}
function banScreen(data) {
  if (blocked) return
  blocked = true
  dismissDrop()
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
  const banner = owner ? '👑 CONTROL ROOM' : '🛡️ HELPER DESK'
  const player =
    '<div class="row lookup"><input class="pixel entry" placeholder="Type a username" maxlength="14" aria-label="Target player" id="who" autocomplete="off" autocorrect="off" spellcheck="false" aria-controls="suggestList"><button class="pixel" id="findOnline">Online</button><button class="pixel" data-op="inspect">Stats</button></div><div id="suggestList" class="nameGrid" hidden></div><div hidden class="nameGrid" id="playersOnline"></div>'
  const tools = owner
    ? `<section class="controlBlock"><strong>Trophies</strong><small>Try 1K, 10.1M or 1B</small><div class="row"><input class="pixel entry" placeholder="10.1M" type="text" autocomplete="off" aria-label="Amount" id="amount"><button class="pixel" data-op="pay">Give ${ticket()}</button><button class="pixel" data-op="remove">Remove</button><button class="pixel" data-op="set">Set total</button></div></section>`
    : `<section class="controlBlock"><strong>Give trophies</strong><small>Share up to 5,000,000 every 60 minutes across all players.</small>
      <small id="helperLimit" role="status">Checking your limit…</small>
      <div class="row"><input class="pixel entry" placeholder="Amount" id="helperAmount" aria-label="Trophies to give" type="text" autocomplete="off">
      <button id="helperGift" class="pixel gold" disabled>Give ${ticket()}</button></div>
      <small>Each payment frees up again one hour later. Your own balance stays the same.</small></section>`
  const moderation = `<section class="controlBlock"><strong>${owner ? 'Moderation' : 'Chat · 5 minutes max'}</strong>
  <div class="row"><input class="pixel entry" id="minutes" placeholder="Minutes" type="number" min="1" max="${owner ? 525600 : 5}" aria-label="Minutes"><button class="pixel" data-op="mute">Mute chat</button><button class="pixel" data-op="unmute">${owner ? 'Unmute' : 'Undo my mute'}</button></div>
  ${owner ? '<div class="row"><input class="pixel entry" id="reason" placeholder="Ban reason" aria-label="Reason" maxlength="140"><button class="pixel" data-op="ban">Timed ban</button><button class="pixel" data-op="unban">Unban</button></div>' : '<small>Use short mutes for chat spam. You can undo your own mutes.</small>'}</section>`
  const roles = owner
    ? `<section class="controlBlock"><strong>Helpers</strong><small>Helpers can send global messages, check stats, mute chat for 5 minutes and give up to 5,000,000 trophies per hour.</small>
    <div class="row"><button class="pixel" data-op="grantHelper">Add helper</button><button class="pixel" data-op="revokeHelper">Remove helper</button></div><div id="staffMembers" class="nameGrid"></div></section>`
    : ''
  const messageTools = `<div class="row"><input class="pixel entry" maxlength="140" placeholder="Message or paste image" aria-label="Global message" id="newsText"></div><div class="row newsActions"><button class="pixel" id="sendAll">Send all</button>${owner ? '<button class="pixel" id="sendBang" title="Full screen with a boom">Bang</button><button type="button" class="pixel" id="mapSet" title="Use this picture as the floor in every match">Map Set</button>' : ''}<button type="button" id="newsPick"  class="pixel">+ Image</button><input id="newsFile" type="file" accept="image/png,image/jpeg,image/gif,image/webp,image/avif" hidden><small id="newsHelp" role="status"></small></div>${owner ? '<div id="floorLive" class="row" hidden><small>Custom floor live • All matches</small><button type="button" id="mapReset" class="pixel">Reset map</button></div>' : ''}<div id="newsDraft" class="row" hidden><img id="newsPreview" alt="Global message preview"><button type="button" class="pixel" id="noPhoto">Remove</button></div>`
  const server = owner
    ? `<section class="controlBlock"><strong>Server</strong><button id="restartGames" class="pixel" type="button">Restart games</button>${messageTools}<div class="row"><button class="pixel" id="liveNow">Live matches</button><button id="sendHorde" class="pixel">Spawn zombies</button></div></section>`
    : `<section class="controlBlock"><strong>Global message</strong>${messageTools}</section>`
  const liveTools = owner
    ? `<section class="controlBlock">${realMatch() && !party?.duel && !G.practice && !p.observer ? '<button class="pixel" id="siegeButton">' + (p.colossus ? 'Restore my gun' : 'Equip Colossus') + '</button>' : ''}<strong>Match coins</strong><small>For this survival run only. Pick a player above.</small><div class="row"><input id="coinValue" type="text" value="500" autocomplete="off" placeholder="Coins" class="pixel entry" aria-label="Match coins"><button class="pixel" id="giveMatch">Give coins</button></div><div class="row" id="coinQuick">${[100, 500, 2500, 10000].map((n) => '<button class="pixel" data-grant="' + n + '">' + fmt(n) + '</button>').join('')}</div></section>`
    : ''
  const gifts = owner
    ? `<section class="controlBlock" id="giftDesk">
    <strong>Send a gift</strong>
    <small>Choose a username above. Gifts stay on their account, even if they’re offline.</small>
    <div class="row"><input id="giftCount" class="pixel entry" type="text" inputmode="text" autocomplete="off" placeholder="Stars · 1K" aria-label="Stars to give"><button class="pixel gold" id="giveStars">Give ★</button></div>
    <div class="row"><select id="giftPick" class="pixel entry" aria-label="Character to give"><option value="">Choose character</option>${heroes.map((h, i) => '<option value="' + i + '">' + h.name + (i === 29 ? ' • Custom' : '') + '</option>').join('')}</select><button class="pixel" id="giveHero">Give character</button></div>
    <small id="giftHint">The player can equip their gift in Characters.</small>
    </section>`
    : ''
  const tabs = owner
    ? `<div id="opsTabs" class="row">${['Match', 'Trophies', 'Gifts', 'Moderation', 'Helpers', 'Accounts'].map((x) => '<button class="pixel" type="button">' + x + '</button>').join('')}</div>`
    : ''
  const state =
    saveStorage === 'device'
      ? 'Browser saves only · Rankings and roles reset on restart.'
      : 'Shared saves connected'
  modal(
    `<h1>${banner}</h1><div id="ops"><small id="opsInfo">${party?.playing ? 'Your match is still live.' : owner ? state : 'Find a player by name.'}</small>${player}<div class="nameGrid" id="squadPicks" hidden></div><em id="adminResult" role="status">Select a player to get started</em>${tabs}<div id="opsGrid">${liveTools}${server}${tools}${gifts}${moderation}${roles}</div></div>`,
    closeControls,
    owner,
  )
  const output = $('adminResult'),
    field = $('who'),
    box = $('playersOnline'),
    list = $('suggestList')
  let timer,
    seq = 0
  const composer = pictureComposer()
  if (owner) {
    floorControls()
    const mapButton = $('mapSet'),
      resetButton = $('mapReset'),
      picker = $('newsPick')
    async function changeFloor(reset) {
      if ($('sendAll').disabled) return
      const photo = reset ? '' : composer.photo
      if (!reset && !photo) {
        $('newsHelp').textContent = 'Choose an image, then press Map Set to apply it.'
        return picker.click()
      }
      const controls = [mapButton, resetButton, picker, $('sendAll'), $('sendBang'), $('noPhoto')]
      for (const b of controls) b.disabled = true
      output.textContent = reset ? 'Restoring maps…' : 'Setting the floor…'
      try {
        const res = await adminCall(reset ? 'resetFloor' : 'setFloor', reset ? {} : { photo })
        receiveFloor(res.floor, photo)
        if (!output.isConnected) return
        if (!reset) composer.clear()
        output.textContent = reset ? 'Original floors restored.' : 'Floor updated for all matches.'
      } catch (e) {
        if (output.isConnected) output.textContent = e.message
      } finally {
        for (const b of controls) b.disabled = false
      }
    }
    mapButton.onclick = () => changeFloor(false)
    resetButton.onclick = () => changeFloor(true)
  }
  async function sendNews(bang) {
    if ($('sendAll').disabled) return
    const bangBtn = $('sendBang')
    $('sendAll').disabled = true
    if (bangBtn) bangBtn.disabled = true
    try {
      await run('broadcast', {
        text: composer.photo ? '' : $('newsText').value,
        photo: composer.photo,
        bang,
      })
    } finally {
      if ($('sendAll')) $('sendAll').disabled = false
      if (bangBtn) bangBtn.disabled = false
    }
  }
  $('sendAll').onclick = () => sendNews(false)
  if ($('sendBang')) $('sendBang').setAttribute('aria-label', 'Bang • full screen with a boom')
  if ($('sendBang')) $('sendBang').onclick = () => sendNews(true)
  const cannon = $('siegeButton')
  if (cannon)
    cannon.onclick = async () => {
      const key = G.runKey
      cannon.disabled = true
      try {
        await adminCall('colossus')
        if (!cannon.isConnected || !realMatch() || G.runKey !== key || party?.duel || p.observer) return
        const on = !(party?.colossus ?? p.colossus)
        p.colossus = on
        p.gun = 0
        if (party) {
          party.colossus = on
          party.flush?.()
        }
        closeControls()
        fx(on ? 'power' : 'pick')
        notice(on ? 'Colossus equipped' : 'Gun restored')
        updateHUD(true)
      } catch (err) {
        output.textContent = err.message
      } finally {
        cannon.disabled = false
      }
    }
  if (!owner) helperGifts(field, output)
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
      if (['pay', 'remove', 'set', 'grantHelper', 'revokeHelper'].includes(action)) publishTotals()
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
          exactCash(res.balance) +
          (res.muted ? ' · Muted ' + res.muted + 'm' : '') +
          (res.banned ? ' · Banned ' + res.banned + 'm' : '')
      } else if (action === 'broadcast') {
        output.textContent = 'Message sent.'
        $('newsText').value = ''
        composer.clear()
      } else if (res.helper != null) {
        output.textContent = target + (res.helper ? ' is now a helper.' : ' is now a regular player.')
      } else if (res.balance != null) output.textContent = target + ' · 🏆 ' + exactCash(res.balance)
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
      const amount = ['pay', 'set', 'remove'].includes(action) ? readCash(value.value) : +value?.value || 0
      if (amount === null) {
        output.textContent = 'Try 1000, 1K, 10.1M or 1B.'
        return
      }
      run(action, { target, amount, text: $('reason')?.value || '' })
    }
  if (owner) {
    const tabs = [...$('opsTabs').children]
    const giftPick = $('giftPick'),
      count = $('giftCount')
    giftPick.onchange = () => {
      $('giftHint').textContent =
        giftPick.value === '29'
          ? 'Includes Hellgate. Admin controls stay private.'
          : 'The player can equip their gift in Characters.'
    }
    let pendingGift
    async function sendGift(character) {
      const target = field.value.trim()
      if (!isTag(target)) {
        output.textContent = 'Choose a username first.'
        field.focus()
        return
      }
      const hero = character ? +giftPick.value : null
      const amount = character ? 0 : readCash(count.value)
      if (character && !giftPick.value) {
        output.textContent = 'Pick a character.'
        return
      }
      if (!character && (!Number.isSafeInteger(amount) || amount < 1)) {
        output.textContent = 'Enter a whole number of stars, like 500 or 2K.'
        return
      }
      if (
        !pendingGift ||
        pendingGift.target !== target ||
        pendingGift.hero !== hero ||
        pendingGift.amount !== amount
      ) {
        const receipt = Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) =>
          v.toString(16).padStart(2, '0'),
        ).join('')
        pendingGift = { receipt, target, hero, amount }
      }
      const turn = ++seq
      const buttons = [$('giveStars'), $('giveHero')]
      for (const b of buttons) b.disabled = true
      list.hidden = box.hidden = true
      output.textContent = 'Sending…'
      try {
        const result = await adminCall(character ? 'giftHero' : 'giftStars', pendingGift)
        pendingGift = null
        if (target.toLowerCase() === saved.onlineName.toLowerCase()) publishTotals()
        if (!output.isConnected || turn !== seq) return
        if (character) {
          giftPick.value = ''
          giftPick.onchange()
        } else count.value = ''
        const label = character ? heroes[hero].name : exactCash(amount) + ' ★'
        output.textContent = result.already
          ? target + ' already owns ' + label
          : 'Sent ' + label + ' to ' + target
      } catch (e) {
        if (turn === seq) output.textContent = e.message
      } finally {
        for (const b of buttons) b.disabled = false
      }
    }
    $('giveStars').onclick = () => sendGift(false)
    $('giveHero').onclick = () => sendGift(true)
    function switchTools(i) {
      if (i === 5) return securityPanel()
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
        amount = readCash($('coinValue').value)
      if (!isTag(target)) {
        field.focus()
        output.textContent = 'Pick a player first.'
        return
      }
      if (amount === null || amount < 1) {
        output.textContent = 'Enter a positive amount, like 10.1M.'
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
  el.replaceChildren()
  try {
    const mine = myWave()
    if (mine) {
      const b = document.createElement('button')
      b.id = 'myHorde'
      b.className = 'pixel gold'
      b.textContent = 'My match • Wave ' + mine.wave
      b.onclick = () => chooseHorde(mine)
      el.append(b)
    }
    const { live } = await adminCall('list')
    if (!el.isConnected) return
    if (!mine && !live.length) el.textContent = 'No active waves. Start a wave to send zombies.'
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
function myWave() {
  if (
    !realMatch() ||
    party?.duel ||
    G.won ||
    G.cleared >= G.wave ||
    !(scene === 'play' || (scene === 'paused' && G.resumeScene === 'play'))
  )
    return null
  return { mine: true, name: 'My match', wave: G.wave, runKey: G.runKey, party: !!party, room: party?.room }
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
      '</p><div class="row" id="spawnTabs"><button class="pixel" id="mobsTab">Zombies</button><button class="pixel" id="bossTab">Bosses</button></div><div id="enemyStrip" class="row"><button id="prevEnemy" class="pixel" aria-label="Previous zombie">‹</button><div id="foePreview"></div><button id="nextEnemy" class="pixel" aria-label="Next zombie">›</button></div><div class="row" id="packSize">' +
      group.map((n) => '<button class="pixel">' + n + '</button>').join('') +
      '</div><small>They enter from the edges and count toward the wave.</small><em id="sentPack" role="status"></em><div class="row"><button id="spawnNow" class="pixel gold">Spawn</button><button id="refreshWave" class="pixel">Refresh wave</button></div>',
    spawnMenu,
  )
  const allKinds = kinds.map((_, i) => i)
  let types = allKinds.filter((i) => !isBoss(i))
  function selectGroup(bosses) {
    types = allKinds.filter((i) => isBoss(i) === bosses)
    count = bosses ? 1 : 5
    index = 0
    for (const b of $('packSize').children) b.hidden = bosses && ![1, 50].includes(Number(b.textContent))
    $('packSize').nextElementSibling.textContent = bosses
      ? 'Choose 1 or 50. Spawns use available room in this wave.'
      : 'They enter from the edges and count toward the wave.'
    show()
  }
  $('bossTab').onclick = () => selectGroup(true)
  $('mobsTab').onclick = () => selectGroup(false)
  let index = 0,
    count = 5
  const btn = $('spawnNow'),
    status = $('sentPack')
  $('refreshWave').onclick = async () => {
    const el = $('refreshWave')
    el.disabled = true
    try {
      const data = q.mine ? { live: [myWave()].filter(Boolean) } : await adminCall('list')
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
    $('bossTab').setAttribute('aria-pressed', isBoss(id))
    $('mobsTab').setAttribute('aria-pressed', !isBoss(id))
    const picture = make(64, 58, () => {
      oval(32, 52, 16, 4, '#100e21')
      stamp(monster(id, 2), 32, 51, isBoss(id) ? 0.86 : 1.1, 1)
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
      if (q.mine && (myWave()?.wave !== q.wave || G.runKey !== q.runKey))
        throw Error('Wave changed. Refresh the wave.')
      const result = await adminCall(q.mine ? 'spawnHere' : 'spawn', {
        room: q.room,
        target: q.name,
        runKey: q.runKey,
        wave: q.wave,
        count,
        kind,
      })
      if (result.local) {
        if (!myWave() || G.runKey !== q.runKey || G.wave !== q.wave) throw Error('Wave ended.')
        result.count = extraHorde(kind, count, true)
        if (!result.count) throw Error('The wave is full. Try again in a moment.')
        fx('start')
        updateHUD(true)
      }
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
        : 'Spectate to float around as a ghost for the entire match. Join to fight.') +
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
      sub.textContent = q.runKey ? (q.party ? 'Party' : 'Solo') + ' • Wave ' + q.wave : 'Waiting for a wave'
      who.append(sub)
      const btn = document.createElement('button')
      btn.className = 'pixel'
      btn.textContent = 'Spectate'
      btn.disabled = !q.runKey || realMatch() || !!party
      btn.onclick = () => joinMatch(q, btn, true)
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
function securityPanel() {
  modal(
    '<h1>ACCOUNT SECURITY</h1><p>Enter your owner code to see who has a login code and who is temporarily locked out.</p><form class="row" id="securityGate"><input id="verifyOwner" class="pixel entry" type="password" aria-label="Owner code" maxlength="128" autocomplete="off" required><button class="pixel gold">Check</button></form><small id="accessHint" role="status">Player codes stay private.</small><div class="stack" id="accountStates"></div><button class="pixel" id="accountBack">Back</button>',
    adminPanel,
  )
  $('accountBack').onclick = adminPanel
  const form = $('securityGate'),
    hint = $('accessHint'),
    list = $('accountStates'),
    field = $('verifyOwner')
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (field.disabled) return
    const code = field.value
    field.value = ''
    field.disabled = true
    try {
      const data = await adminCall('accounts', { code })
      if (!form.isConnected || $('veil').hidden) return
      form.hidden = true
      hint.textContent = 'Locked accounts can try again after 15 minutes. Player codes stay private.'
      for (const item of data.players) {
        const row = document.createElement('div'),
          status = document.createElement('em')
        row.className = 'stat'
        status.textContent = ['Set code on original device', 'Code set', 'Temporarily locked'][item.state]
        row.append(document.createTextNode(crownName(item.name)), status)
        list.append(row)
      }
    } catch (err) {
      hint.textContent = err.message
      field.disabled = false
    }
  }
  field.focus()
}
// Spectators use the same movement channel as party members.
async function joinMatch(row, button, observer = false) {
  if (party || !ownerHere || !inTown()) return
  for (const b of $('liveList').querySelectorAll('button')) b.disabled = true
  button.textContent = 'Joining…'
  try {
    const info = await adminCall('visit', { ...identity(), observer, target: row.name, runKey: row.runKey })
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
    button.textContent = observer ? 'Spectate' : 'Join'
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
    energy: q.observer ? 0 : 100,
    id: q.hero,
    human: true,
    ghost: !!q.observer,
    pet: q.observer ? 0 : q.pet,
    hp: q.observer ? 0 : hp,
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
  matchAlert({ action: 'visit', observer: q.observer })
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
        recordWave(G.wave)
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

function helperGifts(field, output) {
  const give = $('helperGift'),
    amount = $('helperAmount'),
    limit = $('helperLimit')
  let busy = false,
    remaining = 0,
    version = 0,
    pending
  function render(data) {
    if (!give.isConnected) return
    const turn = ++version
    remaining = data.remaining
    amount.max = remaining
    give.disabled = busy || !remaining
    const until = Date.now() + data.nextIn
    function tick() {
      if (!give.isConnected || turn !== version) return
      const left = Math.ceil((until - Date.now()) / 1000)
      limit.textContent =
        exactCash(remaining) +
        ' left to give' +
        (left > 0 ? ' • More in ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : '')
      if (left > 0) setTimeout(tick, 1000)
      else if (data.nextIn) refresh()
    }
    tick()
  }
  async function refresh() {
    const turn = ++version
    try {
      const data = await adminCall('allowance')
      if (turn === version) render(data)
    } catch (e) {
      if (turn === version && limit.isConnected) limit.textContent = e.message
    }
  }
  give.onclick = async () => {
    if (busy) return
    const target = field.value.trim(),
      n = readCash(amount.value)
    if (!isTag(target)) {
      output.textContent = 'Choose a username first.'
      field.focus()
      return
    }
    if (!Number.isInteger(n) || n < 1 || n > remaining) {
      output.textContent = 'Enter a whole amount from 1 to ' + fmt(remaining) + '.'
      amount.focus()
      return
    }
    if (!pending || pending.target !== target || pending.amount !== n) {
      const receipt = Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) =>
        v.toString(16).padStart(2, '0'),
      ).join('')
      pending = { target, amount: n, receipt }
    }
    busy = give.disabled = true
    output.textContent = 'Sending…'
    try {
      const data = await adminCall('helperPay', pending)
      pending = null
      if (!give.isConnected) return
      amount.value = ''
      output.textContent = 'Sent 🏆 ' + fmt(data.paid) + ' to ' + data.recipient
      render(data)
    } catch (e) {
      if (!give.isConnected) return
      output.textContent = e.message
      await refresh()
    } finally {
      busy = false
      give.disabled = !remaining
    }
  }
  refresh()
}
