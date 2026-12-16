const levelMap = new Map()
const levelInk = (n) =>
  n >= 1000 ? '#60ffe3' : n >= 250 ? '#ff85d2' : n >= 100 ? '#63baff' : n >= 50 ? '#ff636c' : '#fff'
function lvBadge(n) {
  return (
    '<b class="levelTag ' +
    (n >= 1000 ? 'neonLevel' : '') +
    '" style="color:' +
    levelInk(n) +
    '">Lv ' +
    n +
    '</b>'
  )
}
function profileLevel() {
  const xp = saved.xp || 0,
    n = playerLevel(xp),
    to = n * (190 + 10 * n)
  return (
    '<div id="xpRow">' +
    lvBadge(n) +
    '<span>' +
    fmt(xp) +
    ' XP</span><small>' +
    fmt(to - xp) +
    ' to next level</small></div>'
  )
}
function refreshProfile() {
  const n = playerLevel(saved.xp)
  $('profileName').innerHTML = tag(saved.name) + ' ' + lvBadge(n)
  $('profileName').classList.toggle('long', saved.name.length > 9)
}
const plateWidths = new Map()
function nameWidth(text, size) {
  const key = size + ':' + text
  if (plateWidths.has(key)) return plateWidths.get(key)
  ctx.font = size + 'px Game,monospace'
  const w = ctx.measureText(text).width
  if (plateWidths.size > 200) plateWidths.clear()
  if (document.fonts.status === 'loaded') plateWidths.set(key, w)
  return w
}
function leveledName(name, x, y, size, color) {
  const n = name === saved.name ? playerLevel(saved.xp) : levelMap.get(name)
  if (!n) return playerLabel(crownName(name), x, y, size, color)
  const txt = crownName(name),
    lv = 'Lv ' + n
  const tone =
    n >= 1000
      ? ['#88ffff', '#85ffaf', '#faff92', '#ffa6dc', '#ca9fff', '#93bfff'][floor(time * 6) % 6]
      : levelInk(n)
  const a = nameWidth(txt, size),
    b = nameWidth(lv, size - 1)
  playerLabel(txt, x - (b + 5) / 2, y, size, color)
  playerLabel(lv, x + (a + 5) / 2, y, size - 1, tone)
}
function earnXP(clear) {
  // Party snapshots are cumulative, so repeating an old packet cannot pay twice.
  const boss = G.bossKills || 0
  const total = G.kills * 8 + boss * 112
  const w = clear ? (isGuest() ? G.cleared : G.wave) : 0
  let delta = max(0, total - (G.lastKillXP || 0))
  if (delta) G.lastKillXP = total
  if (w > (G.lastXpWave || 0)) {
    G.lastXpWave = w
    delta += 40 + 5 * w
  }
  if (marathon() && floor(G.t) > (saved.endless || 0)) {
    G.newTime = true
    saved.endless = floor(G.t)
  }
  if (!delta) return
  const old = playerLevel(saved.xp)
  G.runXP = (G.runXP || 0) + delta
  saved.xp = (saved.xp || 0) + delta
  const level = playerLevel(saved.xp)
  if (level > old) {
    addAlert('Level up', 'You reached level ' + level + '!')
    alertCard('LEVEL ' + level, '+' + fmt(G.runXP) + ' XP this run', 'levelPop')
  }
}
