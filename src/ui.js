const icons = {
  danger: [
    '....rrrrr....',
    '..rrwwwwwrr..',
    '.rwwwwwwwwwr.',
    '.rwwwwwwwwwr.',
    'rwwwrwwwrwwwr',
    'rwrdddrdddrwr',
    'rwrdddwdddrwr',
    'rwwwwrdrwwwwr',
    '.rrwwwwwwwrr.',
    '...rwwwwwr...',
    '...rwrwrwr...',
    '...rrrrrrr...',
  ],
  gear: [
    '.....www.....',
    '.ww..www..ww.',
    '.wwwwwwwwwww.',
    '..wwwwwwwww..',
    '..www...www..',
    'wwww.....wwww',
    'wwww.....wwww',
    'wwww.....wwww',
    '..www...www..',
    '..wwwwwwwww..',
    '.wwwwwwwwwww.',
    '.ww..www..ww.',
    '.....www.....',
  ],
  ranks: [
    '.....y.....',
    '....yyy....',
    '.....y.....',
    '...........',
    '....yyy....',
    '....yyy....',
    '....yyy....',
    'www.yyy....',
    'www.yyy....',
    'www.yyy.ppp',
    'www.yyy.ppp',
    'www.yyy.ppp',
  ],
  coin: [
    '...ooooo...',
    '..oyyyyyo..',
    '.oywwyyyyo.',
    'oywyyooyyyo',
    'oywyooyyyyo',
    'oywyooyyyyo',
    'oyyyooyyyyo',
    'oyyyoooyyyo',
    '.oyyyyyyyo.',
    '..ooooooo..',
    '...ooooo...',
  ],
  cup: [
    '..yyyyyyyy..',
    '.ywwwwwwwyy.',
    'yyywwyyyyyyy',
    'y.yyyyyyyo.y',
    'y.oyyyyyyo.y',
    '.yoyyyyyooy.',
    '...oyyyoo...',
    '....ooo.....',
    '.....yy.....',
    '....oyyo....',
    '...oooooo...',
    '..yyyyyyyy..',
  ],
  sound: [
    '......w......',
    '.....ww...w..',
    '....www.w..w.',
    'wwwwwww..w..w',
    'wwwwwww..w..w',
    'wwwwwww..w..w',
    'wwwwwww..w..w',
    '....www.w..w.',
    '.....ww...w..',
    '......w......',
  ],
  mute: [
    '......w......',
    '.....ww......',
    '....www......',
    'wwwwwww.r...r',
    'wwwwwww..r.r.',
    'wwwwwww...r..',
    'wwwwwww..r.r.',
    '....www.r...r',
    '.....ww......',
    '......w......',
  ],
  full: [
    'wwww....wwww',
    'wwww....wwww',
    'ww........ww',
    'ww........ww',
    '............',
    '............',
    '............',
    '............',
    'ww........ww',
    'ww........ww',
    'wwww....wwww',
    'wwww....wwww',
  ],
  user: [
    '...pppp...',
    '..pppppp..',
    '..pppppp..',
    '..pppppp..',
    '...pppp...',
    '..........',
    '..pppppp..',
    '.pppppppp.',
    'pppppppppp',
    'pppppppppp',
  ],
  dice: [
    '.wwwwwwwwww.',
    'wwwwwwwwwwww',
    'wwddwwwwddww',
    'wwddwwwwddww',
    'wwwwwwwwwwww',
    'wwwwwddwwwww',
    'wwwwwddwwwww',
    'wwwwwwwwwwww',
    'wwddwwwwddww',
    'wwddwwwwddww',
    'pwwwwwwwwwwp',
    '.pppppppppp.',
  ],
  play: [
    'dd........',
    'dddd......',
    'dddddd....',
    'dddddddd..',
    'dddddddddd',
    'dddddddddd',
    'dddddddd..',
    'dddddd....',
    'dddd......',
    'dd........',
  ],
  map: [
    '...yw.....gg.',
    '..yywww..ggyg',
    '.yygwwwwggyyg',
    'gygggwwwggggg',
    'ggggggwwggggg',
    'ggggggbwggyyg',
    'gyygbbbbyyyyg',
    'yyggbbggyyyyg',
    'ygggbbggggggg',
    'ggbb.bbggggg.',
    'bb....bbggg..',
  ],
  book: [
    '.wwwww.wwwww.',
    'wpppppWpppppw',
    'wpppppWpppppw',
    'wpwwwpWpwwwpw',
    'wpppppWpppppw',
    'wpwwwpWpwwwpw',
    'wpppppWpppppw',
    'wpppppWpppppw',
    'wwwwwwWwwwwww',
    '.....www.....',
  ],
  arrow: ['ww.....ww', '.ww...ww.', '..ww.ww..', '...www...', '....w....'],
  close: [
    'ww.....ww',
    'www...www',
    '.www.www.',
    '..wwwww..',
    '...www...',
    '..wwwww..',
    '.www.www.',
    'www...www',
    'ww.....ww',
  ],
  pause: ['www..www', 'www..www', 'www..www', 'www..www', 'www..www', 'www..www', 'www..www', 'www..www'],
  gem: [
    '..wwwwwww..',
    '.wabbbbaaa.',
    'wawbbbbaaab',
    'wwwwaaaaaab',
    '.abaaaaabb.',
    '..abaaabb..',
    '...ababb...',
    '....abb....',
    '.....b.....',
  ],
  heart: [
    '.rrr...rrr.',
    'rwrrr.rrrrr',
    'rwrrrrrrrrr',
    'rrrrrrrrrrr',
    'rrrrrrrrrrr',
    '.rrrrrrrrr.',
    '..rrrrrrr..',
    '...rrrrr...',
    '....rrr....',
    '.....r.....',
  ],
  star: [
    '.....y.....',
    '.....y.....',
    '....yyy....',
    '....ywy....',
    'yyyyyyyyyyy',
    '.yyyyyyyyy.',
    '..yyyyyyy..',
    '..yyyyyyy..',
    '..yyy.yyy..',
    '.yyo...oyy.',
    '.o.......o.',
  ],
}
function drawIcon(k) {
  let a = icons[k]
  return make(a[0].length, a.length, () =>
    a.forEach((s, y) =>
      [...s].forEach((c, x) => {
        if (c != '.')
          box(
            x,
            y,
            1,
            1,
            {
              y: '#ffde33',
              o: '#ff9620',
              w: '#fffbee',
              p: '#bbbada',
              d: '#30213b',
              b: '#328df7',
              g: '#73df85',
              a: '#61f5ff',
              r: '#ff4768',
              W: '#79719b',
            }[c],
          )
      }),
    ),
  )
}
function icon(k, size = 3.5) {
  let a = icons[k]
  return (
    '<i data-icon="' +
    k +
    '" style="width:' +
    size +
    'rem;height:' +
    (size * a.length) / a[0].length +
    'rem"></i>'
  )
}
function paintIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((e) => e.replaceChildren(drawIcon(e.dataset.icon)))
}
function html(el, val) {
  if (typeof el === 'string') el = $(el)
  el.innerHTML = val
  paintIcons(el)
}
let saved = {}
try {
  saved = JSON.parse(localStorage.deadshiftV1 || '{}')
} catch {}
let browserSaveFailed = false
const save = () => {
  try {
    localStorage.deadshiftV1 = JSON.stringify(saved)
    browserSaveFailed = false
  } catch {
    browserSaveFailed = true
  }
}
let sel = saved.sel ?? 1,
  stage = saved.stage ?? 0,
  sky,
  sound = saved.sound ?? true,
  hard = 0
const stages = ['Rooftops', 'Cargo Ship', 'Subway', 'Snowfield', 'Pinewood', 'Foundry']
function profile() {
  $('select')
    .querySelectorAll('button')
    .forEach((e, i) => e.setAttribute('aria-pressed', i + pageIndex * 3 === sel))
  html('mapBtn', icon('map', 4.4) + 'Maps' + icon('arrow', 2.4))
  html('sound', icon('gear', 3.5) + '<span>Settings</span>')
  Object.assign(saved, { sel, stage, sound })
  save()
}
let lastSel = sel,
  changed = -1
function select(i) {
  chooseHero(i)
}
html('records', icon('ranks', 3.8))
html('full', icon('full', 3.35))
html('help', icon('book', 4) + 'How to play')
html('go', icon('play', 3.7) + ' PLAY')
html('roll', icon('dice', 3.4))
html('userIcon', icon('user', 3.34))
$('username').value = saved.name || ''
function randomName() {
  return (
    one(['Pixel', 'Wild', 'Lucky', 'Super', 'Frost', 'Night', 'Sky', 'Neon', 'Star', 'Mega']) +
    one(['Fox', 'Dash', 'Cat', 'Wave', 'Owl', 'Wolf', 'Ace', 'Bee', 'Pup', 'Bolt']) +
    floor(rand(99))
  )
}
$('roll').onclick = () => {
  $('username').value = randomName()
  fx('pick')
}
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    $('full').hidden = true
  }
}
$('sound').onclick = () => soundSettings()
$('mapBtn').onclick = () => mapDialog()
$('records').onclick = () => records()
$('help').onclick = () => info()
$('join').onsubmit = (e) => {
  e.preventDefault()
  if (scene !== 'home' || !$('veil').hidden) return
  identify(enterTown)
}
if (!document.fullscreenEnabled) $('full').hidden = true
profile()
function resize() {
  let w = innerWidth,
    h = innerHeight,
    oldW = W,
    oldH = H
  let side = scene === 'home' || w / h < 1.18 ? 0 : round(min(h * 0.289, w * 0.215))
  document.body.style.setProperty('--side', side + 'px')
  document.body.classList.toggle('narrow', w / h < 1.18)
  let fullW = w
  w -= side
  if (scene === 'home') {
    H = $('home').classList.contains('inTown') && !$('hub').classList.contains('market') ? 460 : 360
    W = round((w / h) * H)
    if (!$('home').classList.contains('inTown')) sky = city(W, H)
    document.body.style.setProperty('--gap', (menuSize().step * 100) / W + 'vw')
  } else {
    H = max(342, min(650, round((455 * h) / w)))
    W = round((w * H) / h)
    if (G && p && isGuest() && party.frameW) {
      W = party.frameW
      H = party.frameH
    }
    if (G && p && (oldW !== W || oldH !== H)) {
      resetInput()
      for (let o of new Set([
        p,
        ...G.friends,
        ...G.builds,
        ...G.orbs,
        ...G.zs,
        ...G.shots,
        ...G.danger,
        ...G.nodes,
        ...(G.path || []),
      ])) {
        o.x = clamp((o.x * W) / oldW, 12, W - 12)
        o.y = clamp((o.y * H) / oldH, 52, H - 20)
      }
      G.bits = []
    }
    buildMap()
  }
  document.documentElement.style.fontSize = h / 100 + 'px'
  document.body.classList.toggle('compact', fullW / h < 1.18)
  fitView()
  if ($('lesson') && G?.practice) lessonCopy()
}
window.addEventListener('resize', resize)
resize()
