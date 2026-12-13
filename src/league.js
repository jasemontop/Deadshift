// The device key stays private. Only the chosen alias and lifetime totals are listed.
const networkURL = './api/game'
let online = false
const device = (saved.key ??= Array.from(crypto.getRandomValues(new Uint8Array(24)), (n) =>
  n.toString(16).padStart(2, '0'),
).join(''))
save()
async function callServer(op, data = {}) {
  if (location.protocol === 'file:') throw Error('Online modes need the hosted game.')
  let response = await fetch(networkURL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ op, key: device, ...data }),
    signal: AbortSignal.timeout(6500),
  })
  if (!response.ok || !response.headers.get('Content-Type')?.includes('application/json'))
    throw Error('Open the server version for online play.')
  let info = await response.json()
  if (info.error) throw Error(info.error)
  online = true
  return info
}
const stats = () => ({
  name: saved.alias || saved.name || 'Player',
  wave: max(saved.waveBest || 0, ...(saved.best || []).map((x) => x.wave)),
  kills: saved.kills || 0,
  wins: account().wins,
  earned: account().earned,
})
function publishTotals() {
  if (saved.listed) callServer('stats', stats()).catch(() => {})
}
function creditWave(w) {
  bankTrophies()
  if (w <= G.bankWave) return
  if (G.bankWave < 20 && w >= 20) {
    account().wins++
    saved.hard = true
  }
  G.bankWave = w
  saved.waveBest = max(saved.waveBest || 0, w)
  save()
  publishTotals()
}
function leaderboard(sort = 'wave') {
  const tabs = { wave: 'Wave', kills: 'Kills', wins: 'Wins', earned: 'Win Coins' }
  const captions = {
    wave: 'Highest wave reached',
    kills: 'All-time kills',
    wins: 'Runs that cleared wave 20',
    earned: 'All trophy points earned, including spent Win Coins',
  }
  modal(
    '<h1>LEADERBOARD</h1><div id="rankTabs" class="modes">' +
      Object.entries(tabs)
        .map(
          ([k, v]) =>
            '<button data-rank="' +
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
      '</p><div id="myRank" class="stat"><span>' +
      icon('user', 3) +
      'Your record</span><em>' +
      fmt(stats()[sort]) +
      '</em></div><div id="leaders" class="stack"><small>Loading scores…</small></div><div id="shareArea"></div><div class="row"><button class="pixel" id="personal">Records & quests</button><button class="pixel" id="backLeague">Back</button></div>',
    closeModal,
  )
  $('personal').onclick = records
  $('backLeague').onclick = closeModal
  document.querySelectorAll('[data-rank]').forEach((e) => (e.onclick = () => leaderboard(e.dataset.rank)))
  const list = $('leaders'),
    share = $('shareArea')
  callServer('board', { sort })
    .then(({ list: rows }) => {
      if (!list.isConnected) return
      html(
        list,
        rows.length
          ? rows
              .map(
                (v, i) =>
                  '<div class="stat"><span>' +
                  (i === 0 ? icon('cup', 3) : '#' + (i + 1)) +
                  ' ' +
                  escapeText(v.name) +
                  '</span><em>' +
                  fmt(v[sort]) +
                  '</em></div>',
              )
              .join('')
          : '<small>No posted scores yet.</small>',
      )
      html(
        share,
        '<small>' +
          (saved.listed
            ? 'Listed as ' + escapeText(saved.alias) + ' • Updates after each wave'
            : 'Optional • Share a game name and totals with players here.') +
          '</small><button class="pixel" id="shareRank">' +
          (saved.listed ? 'Remove my scores' : 'Join leaderboard') +
          '</button>',
      )
      $('shareRank').onclick = async () => {
        if (!saved.listed) {
          html(
            share,
            '<small>Choose a nickname. Other players can see it and your scores.</small><div class="row"><input class="pixel entry" id="alias" maxlength="14" placeholder="Game name" autocomplete="off"><button class="pixel" id="listNow">Post stats</button></div>',
          )
          $('alias').value = $('username').value || saved.name || randomName()
          $('listNow').onclick = async () => {
            let name = $('alias').value.trim()
            if (!name) return
            try {
              await callServer('stats', { ...stats(), name })
              saved.alias = name
              saved.listed = true
              save()
              if (list.isConnected) leaderboard(sort)
            } catch {
              share.textContent = 'Unable to post. Try again later.'
            }
          }
        } else {
          try {
            await callServer('unlist')
            saved.listed = false
            save()
            if (list.isConnected) leaderboard(sort)
          } catch {
            share.textContent = 'Unable to remove. Try again later.'
          }
        }
      }
    })
    .catch(() => {
      list.innerHTML =
        '<small>Offline • Only your record is available. Open the online game to see shared scores.</small>'
    })
}
function initHome() {
  $('records').onclick = () => leaderboard()
  $('records').title = $('records').ariaLabel = 'Leaderboard'
  $('party').onclick = () => partyMenu()
  $('vault').onclick = survivorShop
  $('prevPage').onclick = () => rosterPage(-1)
  $('nextPage').onclick = () => rosterPage(1)
  $('showSkill').onclick = () => inspectHero(sel)
  $('home').addEventListener('keydown', (e) => {
    if (e.key === 'PageDown') rosterPage(1)
    if (e.key === 'PageUp') rosterPage(-1)
  })
  showRoster()
  showBalance()
}
initHome()
