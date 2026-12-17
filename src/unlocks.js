// The trophy counter is the exact amount banked in the current run.
// Use the confirmed total so replayed co-op packets cannot grant the same reward twice.
function bankTrophies() {
  if (party?.visitor) return
  if (!G || G.practice || !Number.isSafeInteger(G.score) || G.score <= G.winCoins) return
  let n = G.score - G.winCoins
  G.winCoins = G.score
  let c = account()
  c.balance = cashAdd(c.balance, n)
  c.earned = cashAdd(c.earned, n)
  save()
}
function migrateCollection() {
  const c = account()
  if (c.trophyVersion) return
  // Older saves keep up to five complete run scores. Deduct prior lifetime
  // payouts (including spent coins), keeping all existing items and balances.
  let recorded = (saved.best || [])
    .slice(0, 5)
    .reduce((n, v) => n + (Number.isSafeInteger(v.score) ? v.score : 0), 0)
  let catchup = max(0, recorded - c.earned)
  c.balance = cashAdd(c.balance, catchup)
  c.earned = cashAdd(c.earned, catchup)
  c.trophyVersion = 1
  c.catchup = catchup
  save()
}
migrateCollection()
function rewards() {
  let all = heroes.map((h, i) => ({ name: h.name, cost: h.price, id: i, owned: owns(i) }))
  return all.filter((i) => !i.owned && i.id !== 29).sort((a, b) => a.cost - b.cost)
}
function refreshStars() {
  if (!$('starAmount')) return
  $('starAmount').textContent = cashShort(saved.stars || 0)
  $('starShortcut').title = exactCash(saved.stars || 0) + ' stars • Upgrades'
}
function showBalance() {
  refreshStars()
  refreshCratePrice()
  const n = account().balance
  const hero = rewards().find((item) => item.id !== undefined),
    pack = availableCrate()
  $('heroesBtn').firstChild.replaceChildren(portrait(hero?.id ?? sel))
  $('cratesBtn').firstChild.replaceChildren(crate(pack >= 0 ? pack + 1 : 1))
  $('heroesBtn').classList.toggle('available', !!hero && n >= hero.cost)
  $('cratesBtn').classList.toggle('available', pack >= 0)
  $('heroesBtn').onclick = survivorShop
  $('cratesBtn').onclick = () => vault()
  if ($('townCash')) html('townCash', ticket(3.6) + fmt(n))
  html('vault', ticket(3.65) + '<strong>' + fmt(n) + '</strong><span>Unlocks</span>')
  $('vault').classList.toggle('largeBalance', n >= 100000)
  $('vault').ariaLabel = 'Unlocks • ' + fmt(n) + ' Trophies available'
  const next = rewards()[0],
    ready = next && n >= next.cost
  let label = next
    ? ready
      ? 'Unlock ' + next.name + ' now'
      : next.name + ' • ' + fmt(n) + ' / ' + fmt(next.cost)
    : 'View your collection'
  $('learn').classList.toggle('ready', !!ready)
  html(
    'learn',
    ticket(2.6) +
      '<span>' +
      (ready ? '' : next ? 'Next unlock &nbsp; ' : '') +
      '<em>' +
      label +
      '</em> &nbsp; ›</span>',
  )
  $('learn').onclick = () => openUnlocks(next)
}
function openUnlocks(hint = rewards()[0]) {
  survivorShop()
}
function shopHeader(section) {
  const c = account()
  return (
    '<div class="storeHead"><h1>UNLOCKS</h1><span>' +
    ticket(3.6) +
    '<em id="storeBalance">' +
    fmt(c.balance) +
    '</em></span></div>' +
    '<div class="modes storeTabs"><button class="pixel mode ' +
    (section === 0 ? 'active' : '') +
    '" id="heroTab">Characters</button><button class="pixel mode ' +
    (section === 1 ? 'active' : '') +
    '" id="packTab">Crates</button></div>'
  )
}
function storeButtons() {
  $('heroTab').onclick = survivorShop
  $('packTab').onclick = () => vault()
}
function survivorShop() {
  const c = account()
  let cards = heroes
    .filter((h, i) => i !== 29 || owns(i))
    .sort((a, b) => (a === heroes[29] ? -1 : a.price) - (b === heroes[29] ? -1 : b.price))
    .map((h) => {
      const i = heroes.indexOf(h),
        ready = c.balance >= h.price,
        have = owns(i)
      return (
        '<button class="pixel rewardCard ' +
        (ready && !have ? 'affordable' : '') +
        '" style="--accent:' +
        h.color +
        '" data-hero="' +
        i +
        '" aria-pressed="' +
        (sel === i) +
        '"><i></i><span><b>' +
        (i === 29 ? '♛ ' + h.name : h.name) +
        '</b><small>' +
        h.power +
        '</small><span class="costLine">' +
        (have ? (sel === i ? 'Selected' : 'Select') : ticket(2.65) + fmt(h.price)) +
        '</span></span></button>'
      )
    })
    .join('')
  let extra = c.catchup
    ? '<small class="catchup">+' + fmt(c.catchup) + ' credited from your saved runs.</small>'
    : ''
  modal(
    shopHeader(0) +
      '<div id="heroFilter" class="row"><button type="button" aria-pressed="true">All</button><button type="button">Owned</button><button type="button">To unlock</button><button type="button">Highest price</button></div>' +
      extra +
      '<div id="rewardGrid">' +
      cards +
      '</div><small>Unlocks are permanent.</small>',
    closeModal,
    true,
  )
  if (c.catchup) {
    c.catchup = 0
    save()
  }
  storeButtons()
  const grid = $('rewardGrid'),
    allCards = [...grid.children]
  const filters = [...$('heroFilter').children]
  function arrange(i) {
    for (const [j, b] of filters.entries()) b.setAttribute('aria-pressed', i === j)
    const list = allCards.filter((el) =>
      i === 1 ? owns(+el.dataset.hero) : i === 2 ? !owns(+el.dataset.hero) : true,
    )
    if (i === 3) list.sort((a, b) => heroes[+b.dataset.hero].price - heroes[+a.dataset.hero].price)
    grid.replaceChildren(
      ...(list.length
        ? list
        : [Object.assign(document.createElement('small'), { textContent: 'All characters unlocked!' })]),
    )
  }
  filters.forEach((b, i) => (b.onclick = () => arrange(i)))
  document.querySelectorAll('[data-hero]').forEach((btn) => {
    const i = +btn.dataset.hero
    btn.firstChild.append(portrait(i, 1))
    btn.onclick = () => inspectHero(i, survivorShop)
  })
}
function wavePay() {
  const n = G.score - G.startScore
  html(
    'summary',
    '<div class="row">' +
      icon('coin', 2.8) +
      '+' +
      fmt(G.earned - G.waveStart) +
      ' run coins &nbsp; ' +
      ticket(2.9) +
      '<em>+' +
      fmt(n) +
      '</em></div>',
  )
  const next = rewards()[0]
  let note =
    next && next.cost <= account().balance && next.cost > account().balance - n
      ? next.name + ' is ready after your run!'
      : G.wave === 1
        ? 'Spend trophies in the lobby Shop.'
        : ''
  if (!party?.visitor) {
    const q = questProgress(),
      t = questPlan(q.done)
    const line = document.createElement('small')
    line.className = 'questLine'
    line.textContent =
      'Quest ' + (q.done + 1) + ' • ' + t.detail + '  ' + fmt(q.value) + ' / ' + fmt(t.count)
    line.title = t.detail
    $('summary').append(line)
  }
  if (note) {
    let small = document.createElement('small')
    small.textContent = note
    $('summary').append(small)
  }
}
function postRun(win, quit, high) {
  const headline = win ? 'CITY SAVED!' : quit ? 'RUN COMPLETE' : 'OVERRUN!'
  const n = account().balance,
    choice = rewards()[0],
    unlocked = choice && choice.cost <= n
  const reward = availableCrate()
  let tip = unlocked
    ? 'You can unlock ' + choice.name + '!'
    : reward >= 0
      ? 'Visit Crates'
      : choice
        ? 'Earn ' + fmt(choice.cost - n) + ' more for ' + choice.name + '.'
        : 'View your collection.'
  modal(
    '<h1>' +
      headline +
      '</h1><p>' +
      tag(saved.name) +
      ' • ' +
      heroes[sel].name +
      ' • ' +
      stages[stage] +
      '</p><div class="stack" id="results">' +
      (marathon()
        ? '<div class="stat">Endless<em>' +
          survivalTime(G.t) +
          (G.newTime ? ' • NEW BEST' : ' / Best ' + survivalTime(saved.endless)) +
          '</em></div><div class="stat">Time bonus included<em>+' +
          fmt(G.timeBonus || 0) +
          '</em></div>'
        : '<div class="stat">Wave reached<em>' +
          G.wave +
          (G.wave > G.startBest ? '  •  NEW BEST' : '  /  Best ' + saved.waveBest) +
          '</em></div>') +
      '<div class="stat">Level ' +
      playerLevel(saved.xp) +
      '<em>+' +
      fmt(G.runXP || 0) +
      ' XP</em></div>' +
      '<div class="stat">Kills  •  Best streak<em>' +
      fmt(G.kills) +
      '  •  ' +
      G.bestChain +
      '×</em></div>' +
      '<div class="stat">Run coins earned<span>' +
      icon('coin', 3) +
      fmt(G.earned) +
      '</span></div>' +
      '<div class="stat">Stars earned<span>' +
      icon('star', 3) +
      G.stars +
      '</span></div>' +
      '<div class="stat">High score<em>' +
      fmt(saved.high) +
      (G.score > high ? ' • NEW BEST' : '') +
      '</em></div>' +
      '<div id="banked"><div class="row">' +
      ticket(4.4) +
      '<em>+' +
      fmt(G.winCoins) +
      '</em></div><small>Run score saved • Balance ' +
      fmt(n) +
      '</small></div>' +
      '<button class="pixel" id="shopRewards">' +
      tip +
      ' <em>Characters &amp; Crates ›</em></button>' +
      '<button class="pixel gold" id="again">' +
      (G.coop ? 'PARTIES' : 'PLAY AGAIN') +
      '</button><button class="pixel" id="backHome">Lobby</button></div>',
    home,
  )
  $('shopRewards').onclick = () => {
    home()
    if (!unlocked && reward >= 0) vault(reward)
    else openUnlocks(choice)
  }
  $('again').onclick = G.coop
    ? () => {
        home()
        partyMenu()
      }
    : () => {
        home()
        chooseMode(() => start())
      }
  $('backHome').onclick = home
}
