// Shared with the server via daily.json. Day boundaries are UTC.
const dailyValues = 'DAILY_AMOUNTS'
const rewardDay = 86400000
let dailyData = null,
  dailyTick = 0,
  dailyBusy = false,
  dailyMessage = ''
function initDaily() {
  icons.gift = [
    '..yyy...yyy..',
    '.yy.yyyyy.yy.',
    '.yyyyyyyyyyy.',
    'wwwwwyyywwwww',
    'aaaaayyyaaaaa',
    'bbbbbbybbbbbb',
    '.ggggyyygggg.',
    '.aaaayyyaaaa.',
    '.aaaayyyaaaa.',
    '.baaaoyyaaab.',
    '.bbbbbobbbbb.',
  ]
  icons.tick = [
    '........ww',
    '.......www',
    '......www.',
    'w....www..',
    'ww..www...',
    'wwwwww....',
    '.wwww.....',
    '..ww......',
  ]
  html('dailyBtn', icon('gift', 4) + '<span>Daily</span>')
  $('dailyBtn').onclick = openDaily
  if (localGame) {
    dailyData = saved.daily || { last: -1, count: 0 }
    window.addEventListener('storage', (e) => {
      if (e.key !== 'deadshiftV1' || !e.newValue) return
      try {
        const copy = JSON.parse(e.newValue)
        if (copy.daily?.count > dailyData.count) {
          saved.daily = dailyData = copy.daily
          Object.assign(account(), copy.collection)
          showBalance()
          refreshDaily()
        }
      } catch {}
    })
  }
  setInterval(() => {
    if (!document.hidden && inTown()) refreshDaily()
  }, 1000)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !inTown()) return
    if (!localGame) publishTotals()
    refreshDaily()
  })
}
function acceptDaily(state) {
  if (!state || (dailyData && state.count < dailyData.count)) return false
  dailyTick = performance.now()
  dailyData = state
  if (!localGame) saved.lastDaily = { last: state.last, count: state.count }
  refreshDaily()
  return true
}
function dailyNow() {
  return localGame || !dailyData ? Date.now() : dailyData.now + (performance.now() - dailyTick)
}
function openDaily() {
  fx('pick')
  dailyMessage = ''
  modal(
    '<h1>DAILY REWARDS</h1><div id="dailyPanel"><p>Collect trophies once a day. Miss a day? You keep your place.</p><div id="calendar"></div><div id="rewardFoot"><button class="pixel gold" type="button" id="takeDaily"></button><div id="dailyResult" role="status"></div><small id="dailyTimer"></small></div></div>',
    closeModal,
    true,
  )
  $('takeDaily').onclick = claimDaily
  refreshDaily()
  if (!dailyData) publishTotals()
}
// Grow from a plain brass cup to a jeweled trophy with wings.
function prizeCup(n) {
  const [shade, base, shine] = [
    ['#954423', '#f29550', '#ffe2a3'],
    ['#684b8d', '#b3ade7', '#f8f4ff'],
    ['#a64e14', '#ffbc22', '#fff588'],
    ['#0d758e', '#38e7bb', '#bffff3'],
    ['#204dc2', '#38cfff', '#cdfaff'],
    ['#8c2ca6', '#f181ff', '#fff1ff'],
    ['#df6010', '#ffcf27', '#fffaa6'],
  ][n]
  return make(36, 28, () => {
    const gold = n === 6
    if (gold)
      for (let dir of [-1, 1])
        for (let j = 0; j < 4; j++) {
          const x = dir < 0 ? j * 2 : 26
          box(x, 5 + 3 * j, 10 - j * 2, 4, '#825eae')
          box(x, 5 + 3 * j, 10 - j * 2, 2, j % 2 ? '#dac8ff' : white)
        }
    for (let x of [6, 24]) {
      box(x, 5, 6, 9, shade)
      box(x, 5, 6, 2, shine)
      box(x, 7, 6, 5, base)
      box(x + 2, 7, 2, 4, '#3b2756')
    }
    box(13, 14, 10, 3, shade)
    box(16, 16, 4, 5, base)
    box(17, 17, 2, 4, shine)
    box(11, 20, 14, 3, shade)
    box(12, 20, 11, 2, base)
    box(9, 22, 18, 5, ink)
    box(10, 22, 16, 2, '#805485')
    box(10, 24, 16, 2, '#543550')
    box(15, 23, 6, 2, base)
    for (let j = 0; j < 3; j++) {
      const h = [8, 3, 2][j],
        x = 10 + 2 * j,
        y = [4, 12, 15][j]
      box(x, y, 36 - 2 * x, h, shade)
      box(x, y, 34 - 2 * x, h - 1, base)
      box(x + 1, y, 2, h - 1, shine)
    }
    box(9, 2, 18, 3, base)
    box(9, 2, 18, 1, white)
    box(10, 3, 13, 1, shine)
    if (n >= 2) {
      const gem = gold ? '#53ffff' : shine
      box(17, 6, 2, 8, shade)
      box(14, 9, 8, 2, shade)
      box(16, 8, 4, 4, gem)
      box(17, 6, 2, 7, gem)
      box(14, 9, 8, 1, gem)
      box(17, 8, 2, 2, white)
    }
    if (n > 2) {
      star(5, 3, 2, shine)
      star(30, 17, 2, white)
    }
    if (gold) {
      star(30, 2, 2, white)
      star(6, 21, 2, sun)
    }
  })
}
function refreshDaily() {
  const btn = $('dailyBtn'),
    now = dailyNow(),
    day = floor(now / rewardDay)
  const ready = !!dailyData && dailyData.last < day
  btn.classList.toggle('available', ready)
  btn.classList.toggle('collected', !!dailyData && !ready)
  btn.title = ready
    ? 'Daily rewards • Ready to claim'
    : dailyData
      ? 'Daily rewards • Claimed today'
      : 'Daily rewards'
  const panel = $('dailyPanel')
  if (!panel || $('veil').hidden) return
  const grid = $('calendar'),
    action = $('takeDaily'),
    status = $('dailyResult'),
    clock = $('dailyTimer')
  const count = dailyData?.count || 0
  const len = dailyValues.length,
    done = ready || !count ? count % len : 1 + ((count - 1) % len)
  const key = [count, done, ready, !!dailyData].join('/')
  if (grid.dataset.key !== key) {
    grid.dataset.key = key
    html(
      grid,
      dailyValues
        .map((amount, n) => {
          const state = n < done ? 'claimed' : n === done && ready ? 'available' : 'later'
          return (
            '<div class="dailySlot ' +
            state +
            '"><span>DAY ' +
            (n + 1) +
            '</span><div class="prize"></div><strong>+' +
            fmt(amount) +
            '</strong>' +
            (state === 'claimed'
              ? '<i class="stamp" aria-label="Claimed">' + icon('tick', 2.2) + '</i>'
              : '') +
            '</div>'
          )
        })
        .join(''),
    )
    grid.querySelectorAll('.prize').forEach((el, n) => el.append(prizeCup(n)))
  }
  const label = dailyBusy
    ? 'Collecting…'
    : !dailyData
      ? 'Retry'
      : ready
        ? 'CLAIM ' + ticket(4) + ' ' + fmt(dailyValues[done])
        : ''
  if (action.dataset.label !== label) {
    action.dataset.label = label
    html(action, label)
  }
  action.disabled = dailyBusy
  action.hidden = !label
  const collected = !ready && dailyData && !dailyBusy
  const note =
    dailyMessage ||
    (!dailyData
      ? 'Waiting for the game server…'
      : collected
        ? 'Collected today  +' + fmt(dailyValues[done - 1]) + ' trophies'
        : '')
  if (status.textContent !== note) status.textContent = note
  status.classList.toggle('success', !!collected)
  const secs = ceil(((day + 1) * rewardDay - now) / 1000)
  const timer = [floor(secs / 3600), floor(secs / 60) % 60, secs % 60]
    .map((v) => String(v).padStart(2, '0'))
    .join(':')
  const hint = collected
    ? (done === len ? 'Day 1 starts again in ' : 'Next reward in ') + timer
    : 'Resets at midnight UTC'
  if (clock.textContent !== hint) clock.textContent = hint
}
async function claimDaily() {
  if (dailyBusy) return
  const day = floor(dailyNow() / rewardDay)
  if (dailyData && dailyData.last >= day) return
  dailyBusy = true
  dailyMessage = ''
  refreshDaily()
  const panel = $('dailyPanel')
  let paid = 0
  try {
    if (localGame) {
      const claim = () => {
        const old = JSON.parse(localStorage.deadshiftV1 || '{}')
        const row = old.daily || dailyData
        if (row.last < day) {
          paid = dailyValues[row.count % dailyValues.length]
          const next = { last: day, count: row.count + 1 }
          const balance = cashAdd(account().balance, paid)
          localStorage.deadshiftV1 = JSON.stringify({
            ...saved,
            daily: next,
            collection: { ...account(), balance },
          })
          saved.daily = dailyData = next
          account().balance = balance
          showBalance()
        } else {
          dailyData = saved.daily = row
          Object.assign(account(), old.collection)
          showBalance()
        }
      }
      if (navigator.locks) await navigator.locks.request('deadshift-daily', claim)
      else claim()
    } else if (!dailyData) {
      await publishTotals()
      if (!dailyData) dailyMessage = 'Connect to the game server and try again.'
    } else {
      const data = await callServer('daily', { day })
      if (!data.daily) throw Error('Update the game server to claim rewards.')
      paid = data.paid
      if (acceptDaily(data.daily)) {
        const c = account()
        c.balance = mergedBalance(c, data)
        c.earned = cashHigh(c.earned, data.earned)
        c.spent = cashHigh(c.spent, data.spent)
        save()
        showBalance()
      }
      publishTotals()
    }
  } catch (e) {
    dailyMessage = localGame
      ? 'Allow browser storage to save your reward.'
      : e.message.startsWith('Spend some')
        ? e.message
        : 'Couldn’t check your reward. Try again.'
    if (!localGame) publishTotals()
  } finally {
    dailyBusy = false
    refreshDaily()
  }
  if (paid && typeof addAlert === 'function')
    addAlert('Daily reward', 'Collected ' + fmt(paid) + ' trophies.')
  if (paid && panel.isConnected && !$('veil').hidden) {
    fx('goal')
    const slot = Array.from(panel.querySelectorAll('.claimed')).at(-1)
    if (slot && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
      slot.classList.add('justPaid')
      for (let i = 0; i < 14; i++) {
        let spark = document.createElement('i')
        spark.className = 'prizeStar'
        const angle = (i * TAU) / 14,
          d = 6 + (i % 3) * 2.4
        spark.style.setProperty('--sx', cos(angle) * d + 'rem')
        spark.style.setProperty('--sy', sin(angle) * d + 'rem')
        spark.style.animationDelay = (i % 3) * 0.05 + 's'
        slot.append(spark)
        spark.onanimationend = () => spark.remove()
      }
    }
  }
}
