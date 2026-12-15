let touch = matchMedia('(pointer:coarse)').matches,
  backAction = null,
  front = null
document.body.classList.toggle('touch', touch)
function dismissButton(id, label) {
  return (
    '<button type="button" id="' +
    id +
    '" class="dismiss pixel square" aria-label="' +
    label +
    '" title="' +
    label +
    '">' +
    icon('close', 2.75) +
    '</button>'
  )
}
function modal(markup, back = null, wide = false) {
  let box = $('modal')
  if (scene === 'home') {
    resetInput()
    if (chatOpen && !party) chatClose(true)
  }
  box.classList.remove('outfit')
  $('veil').hidden = false
  $('home').inert = true
  $('hud').inert = true
  box.classList.toggle('wide', wide)
  backAction = back
  html(box, (back ? '<div class="dismissPin">' + dismissButton('close', 'Close') + '</div>' : '') + markup)
  if (back) $('close').onclick = back
  box.scrollTop = 0
}
function closeModal() {
  $('veil').hidden = true
  $('home').inert = false
  $('hud').inert = false
  backAction = null
}
function mapDialog(travel = false) {
  if (travel) G.stageAtBreak = stage
  fx('pick')
  modal(
    '<h1>' +
      (travel ? 'SECTOR CLEAR!' : 'CHOOSE A MAP') +
      '</h1><p>' +
      (travel
        ? 'Pick the next stop for waves ' +
          (G.wave + 1) +
          '–' +
          (G.wave + 5) +
          '. Keep your upgrades. Changing maps clears defenses.'
        : 'Switch maps after each boss. A new map clears placed defenses.') +
      '</p><div class="choice" id="maps"></div>' +
      '<div style="height:2rem"></div><button class="gold pixel" id="mapReady">' +
      (travel ? 'CONTINUE' : 'DONE') +
      '</button>',
    travel ? () => $('mapReady').click() : closeModal,
  )
  let old = parts
  stages.forEach((name, i) => {
    let b = document.createElement('button')
    b.className = 'pixel map'
    b.append(makeArena(i, 220, 142), name)
    $('maps').append(b)
    b.onclick = () => {
      stage = i
      refresh()
      fx('pick')
    }
  })
  parts = old
  function refresh() {
    ;[...$('maps').children].forEach((b, i) => b.classList.toggle('active', i === stage))
    profile()
  }
  refresh()
  $('mapReady').onclick = () => {
    closeModal()
    if (travel) {
      if (stage !== G.stageAtBreak) G.builds = []
      if (serverLeader()) {
        party.nextMap = stage
        party.flush?.()
      }
      buildMap()
      scene = 'rest'
      G.left = 6
      updateHUD(true)
    }
  }
}
function info() {
  let back = scene === 'paused' ? pause : closeModal
  modal(
    '<h1>HOW TO PLAY</h1>' +
      (scene === 'home' ? '<button class="pixel gold" id="tryLesson">PLAY TUTORIAL</button>' : '') +
      '<p>Zombies arrive in groups. Defeat every one, including the boss every fifth wave. Clear wave 20 for a win and unlock Hard mode. In Blackout, aim your flashlight to see zombies. In Bloodmoon, zombies move faster and hit harder.</p><div class="helpgrid"><em>Move</em><div>' +
      (touch ? 'Drag on the left half of the map.' : 'Use WASD or the arrow keys.') +
      '</div><em>Shoot</em><div>' +
      (touch
        ? 'Drag FIRE in the direction you want to shoot.'
        : 'Aim with the mouse. Click or hold to fire.') +
      '</div><em>Shop</em><div>Earn run coins per kill. ' +
      (touch
        ? 'Tap SHOP to pause and buy.'
        : 'Click the left buttons or use keys 1–8. Press B to pause and shop.') +
      ' Prices rise with each purchase.</div><em>Defend</em><div>Choose a defense and ' +
      (touch ? 'tap' : 'click') +
      ' the map to place it. Zombies can break defenses.</div><em>Perks</em><div>Buy extra health, speed or armor. Run coins and perks reset each run.</div><em>' +
      (touch ? '' : 'Space · ') +
      'Dash</em><div>Dodge through danger.</div><em>' +
      (touch ? '' : 'E · ') +
      'Special</em><div><b>' +
      heroes[sel].power +
      '</b> ' +
      heroes[sel].desc +
      ' After 15 seconds, fight to recharge from 0%.</div></div><p>Tap Daily in the lobby to collect trophies. Walk to the Shop or tap its sign to swap defenses and train. Use trophies at Crates for a new cosmetic. Tap a crate to see the chances for each rarity. Equip your items in Inventory. Open Parties to play together. On the online game server, tap a lobby player and choose Challenge to 1v1 for a duel. Tap Lobby chat or press / to talk online.</p><button class="pixel gold" id="got">GOT IT</button>',
    back,
  )
  if ($('tryLesson') && town.mode) {
    $('tryLesson').insertAdjacentHTML(
      'afterend',
      '<button class="pixel" id="tourAgain">Lobby tour</button>',
    )
    $('tourAgain').onclick = () => {
      closeModal()
      setTab('lobby')
      tourStep(1)
    }
  }
  if ($('tryLesson'))
    $('tryLesson').onclick = () => {
      closeModal()
      identify(() => {
        hard = 0
        playFromLobby(true)
      })
    }
  $('got').onclick = back
}
function escapeText(s) {
  let e = document.createElement('span')
  e.textContent = s
  return e.innerHTML
}
function records() {
  let recent = (saved.best || [])
    .map(
      (v, i) =>
        '<div class="stat"><span><em>#' +
        (i + 1) +
        '</em> ' +
        tag(v.name) +
        '</span><span>' +
        heroes[v.id].name +
        '</span><span>Wave ' +
        v.wave +
        '</span><em>' +
        v.score +
        '</em></div>',
    )
    .join('')
  let quests = questsNow()
  modal(
    '<h1>RECORDS</h1><p>Best wave ' +
      max(saved.waveBest || 0, ...(saved.best || []).map((r) => r.wave)) +
      ' • Top runs on this device</p><div class="stack">' +
      (recent || '<div class="stat">Your first finished run goes here.</div>') +
      '<div class="row">' +
      icon('star') +
      '<em>' +
      (saved.stars || 0) +
      ' stars</em> • ' +
      (saved.kills || 0) +
      ' zombies defeated</div>' +
      quests
        .map(
          (q) =>
            '<div class="stat"><span>' +
            q.name +
            '</span><span>' +
            min(q.goal, q.n) +
            ' / ' +
            q.goal +
            ' ' +
            (q.done ? '✓' : '+' + q.stars + icon('star', 2.7)) +
            '</span></div>',
        )
        .join('') +
      '<button class="pixel" id="gear">Spend stars on upgrades</button><button class="pixel" id="download">Save offline copy</button></div>',
    closeModal,
  )
  if (location.hostname.endsWith('.chatgpt.site')) {
    const zip = document.createElement('button')
    zip.className = 'pixel'
    zip.id = 'zip'
    zip.textContent = 'Download ZIP for GitHub'
    zip.onclick = () => {
      let a = document.createElement('a')
      a.href = './Deadshift.zip'
      a.download = 'Deadshift.zip'
      a.click()
    }
    $('download').before(zip)
  }
  $('download').onclick = downloadGame
  $('gear').onclick = gearDialog
}
function gearDialog() {
  let lv = (saved.gear ??= [0, 0, 0])
  modal(
    '<h1>UPGRADES</h1><p>Permanent bonuses for all ' +
      heroes.length +
      ' characters.</p><div class="stack"><div class="row">' +
      icon('star') +
      '<em>' +
      (saved.stars || 0) +
      ' stars left</em></div>' +
      ['+5% damage', '+5 max HP', '+10 starting coins']
        .map(
          (name, i) =>
            '<div class="stat"><div>' +
            name +
            '<small>Level ' +
            lv[i] +
            ' / 4</small></div><button class="pixel" id="buy' +
            i +
            '">' +
            (lv[i] === 4 ? 'MAX' : icon('star', 3) + (lv[i] + 1) * 4) +
            '</button></div>',
        )
        .join('') +
      '<p>Gain a star for every wave cleared. Complete quests to earn extra stars.</p><button id="okGear" class="pixel gold">DONE</button></div>',
    records,
  )
  $('okGear').onclick = records
  for (let i = 0; i < 3; i++) {
    let btn = $('buy' + i),
      cost = (lv[i] + 1) * 4
    btn.disabled = (saved.stars || 0) < cost || lv[i] === 4
    btn.onclick = () => {
      saved.stars -= cost
      lv[i]++
      save()
      fx('pick')
      gearDialog()
    }
  }
}
function questsNow() {
  let t = floor(Date.now() / 86400000),
    week = floor((t + 3) / 7)
  saved.quests = saved.quests || []
  return [
    { name: 'Daily • Defeat zombies', goal: 40, stars: 5, key: t },
    { name: 'Daily • Clear waves', goal: 5, stars: 4, key: t },
    { name: 'Weekly • Beat bosses', goal: 4, stars: 20, key: week },
  ].map((q, i) => {
    let old = saved.quests[i]
    if (old && old.key === q.key) return old
    return (saved.quests[i] = { ...q, n: 0, done: false })
  })
}
function tally(kills, wave) {
  let qs = questsNow(),
    won = 0
  qs.forEach((v, i) => {
    v.n += [kills, wave ? 1 : 0, wave && G.wave % 5 === 0 ? 1 : 0][i]
    if (!v.done && v.n >= v.goal) {
      v.done = true
      won += v.stars
    }
  })
  saved.kills = (saved.kills || 0) + kills
  saved.stars = (saved.stars || 0) + won + (wave ? 1 : 0)
  G.stars += won + (wave ? 1 : 0)
  G.lastKills = G.kills
  save()
}
function home() {
  transit('BACK TO LOBBY')
  cv.removeAttribute('style')
  if (party) dropParty()
  syncChat()
  showRoster()
  showBalance()
  document.body.classList.remove('guest', 'versus')
  scene = 'home'
  resetInput()
  closeModal()
  $('hud').hidden = true
  $('home').hidden = false
  profile()
  resize()
  enterTown()
  publishTotals()
}
function pause() {
  if (isGuest()) {
    guestMenu()
    return
  }
  if (!inShop() && scene !== 'paused') return
  if (scene === 'shopping') closeShop()
  if (scene !== 'paused') G.resumeScene = scene
  scene = 'paused'
  resetInput()
  stopVoices()
  if (G.practice) return practicePause()
  modal(
    '<h1>PAUSED</h1><p>' +
      stages[stage] +
      ' • Wave ' +
      G.wave +
      '</p><div class="stack"><em>' +
      G.hint +
      '</em><small>' +
      ticket(2.9) +
      ' +' +
      (G.score - G.startScore) +
      ' • ' +
      G.coins +
      ' coins</small><div>' +
      heroes[sel].name +
      '  •  ' +
      heroes[sel].power +
      '</div><small>' +
      heroes[sel].desc +
      '</small><button class="pixel gold" id="resume">RESUME</button><div class="row"><button class="pixel" id="manual">How to play</button><button class="pixel" id="muter">Settings</button></div><button class="secondary" id="leave">End run</button></div>',
    resume,
  )
  $('resume').onclick = resume
  $('manual').onclick = info
  $('muter').onclick = () => soundSettings(pause)
  $('leave').textContent = 'Return to lobby'
  $('leave').onclick = () => {
    finish(false, true)
    home()
  }
}
function resume() {
  closeModal()
  scene = G.resumeScene || 'play'
  resetInput()
}
function perkArt(id) {
  let a = make(28, 28, () => {
    let C = {
      damage: '#ff5a46',
      speed: '#65e4fc',
      rate: '#ffb734',
      armor: '#5cc2ff',
      health: '#ff5252',
      chain: '#61faff',
      fan: '#ffe672',
      orb: '#d94cff',
      vamp: '#ff5169',
      blast: '#ff8022',
      drone: '#8de87d',
      charge: '#fbea4e',
      magnet: '#e7567a',
      dash: '#ffb232',
      regen: '#ffffff',
    }[id]
    if (id === 'armor') {
      poly(C, 5, 5, 14, 3, 23, 5, 23, 15, 14, 24, 5, 15)
      poly('#274e92', 8, 7, 14, 5, 20, 7, 20, 14, 14, 21, 8, 14)
      box(13, 8, 2, 9, white)
      box(10, 10, 8, 2, white)
    }
    if (id === 'vamp' || id === 'health') {
      blit(hearts, 3, 5, 2)
      if (id === 'vamp') {
        box(8, 14, 3, 5, white)
        box(17, 14, 3, 5, white)
      }
    }
    if (id === 'magnet') {
      box(4, 7, 6, 12, C)
      box(17, 7, 6, 12, C)
      box(6, 17, 15, 6, C)
      for (let x of [4, 17]) box(x, 5, 6, 5, white)
    }
    if (id === 'damage' || id === 'orb' || id === 'blast') {
      if (id === 'blast')
        for (let i = 0; i < 8; i++)
          line(13, 13, 13 + 11 * cos((i * TAU) / 8), 13 + 11 * sin((i * TAU) / 8), C, 3)
      oval(14, 14, 8, 8, C)
      oval(14, 13, 6, 6, id === 'orb' ? '#fca2ff' : '#ffb92a')
      star(13, 12, 5, white)
      ring(14, 14, 11, C, 0.4)
    }
    if (id === 'drone') {
      box(6, 8, 16, 12, '#7d8eac')
      box(6, 8, 16, 3, '#dae6f6')
      box(8, 12, 12, 6, ink)
      box(9, 13, 10, 3, C)
      for (let x of [2, 21]) {
        box(x, 7, 5, 8, C)
        box(x - 1, 6, 7, 2, white)
      }
    }
    if (id === 'regen') {
      box(4, 7, 20, 15, '#da4665')
      box(4, 7, 20, 2, '#ffaba8')
      box(12, 10, 4, 10, C)
      box(9, 13, 10, 4, C)
    }
    if (id === 'charge' || id === 'chain') {
      poly(C, 15, 3, 22, 3, 16, 11, 22, 11, 8, 26, 11, 16, 5, 16)
      line(14, 6, 9, 13, white)
    }
    if (id === 'speed') {
      box(7, 5, 9, 15, C)
      box(6, 14, 14, 7, C)
      box(7, 20, 16, 3, white)
      box(19, 17, 4, 4, C)
      box(7, 5, 9, 3, white)
      box(10, 10, 6, 2, '#2e75c8')
    }
    if (id === 'dash' || id === 'rate' || id === 'fan') {
      for (let i = -1; i <= 1; i++) {
        if (id === 'fan') {
          line(5, 13, 21, 13 + i * 9, C, 3)
          box(20, 12 + i * 9, 4, 4, white)
        } else {
          line(4 + i * 6 + 5, 6, 10 + i * 6 + 5, 13, C, 3)
          line(10 + i * 6 + 5, 13, 4 + i * 6 + 5, 20, C, 3)
        }
      }
    }
    star(4, 4, 1, white)
    star(23, 21, 1, sun)
  })
  return outline(a)
}
