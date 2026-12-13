// Permanent unlocks. The first three survivors remain available to every player.
const premium = [
  [
    'Jett',
    'Slipstream',
    'Surge through the crowd. Double your speed and leave explosive echoes for 5s.',
    '#5dffad',
    '#11887d',
    '#d1ffcc',
    750,
  ],
  [
    'Ember',
    'Wildfire',
    'Set every zombie ablaze for 6s. The fire spreads on each pulse.',
    '#ff9457',
    '#be3458',
    '#ffe87f',
    4500,
  ],
  [
    'Rune',
    'Vortex',
    'Draw enemies into a gravity well, then detonate it.',
    '#99cdff',
    '#556cff',
    '#e7ffff',
    18500,
  ],
  [
    'Iris',
    'Bloom',
    'Restore 60 HP and unleash six waves of razor petals.',
    '#ff9fcf',
    '#f04f9b',
    '#ffe0ee',
    78000,
  ],
  [
    'Onyx',
    'Eclipse',
    'Stop the horde for 6s while shadow strikes hunt the strongest targets.',
    '#ce87ff',
    '#6323b9',
    '#ffe8ff',
    360000,
  ],
  [
    'Sol',
    'Supernova',
    'Heal fully and scorch the arena with nine expanding solar blasts.',
    '#ffe25c',
    '#ec6a2b',
    '#fffbd1',
    1250000,
  ],
]
for (let [i, h] of heroes.entries()) Object.assign(h, { price: 0, bonus: 0, base: i })
for (let [i, [name, power, desc, color, dark, light, price]] of premium.entries()) {
  let base = [1, 2, 0, 2, 1, 0][i]
  heroes.push({ ...heroes[base], name, power, desc, color, dark, light, price, base, bonus: 10 + 10 * i })
}
const fmt = (n) => Number(n).toLocaleString('en-US')
const ticket = (size = 3.1) => icon('cup', size)
let pageIndex = floor(sel / 3)
const account = () => saved.collection
saved.collection ??= {
  balance: 0,
  earned: 0,
  wins: 0,
  owned: [0, 1, 2],
  packs: [],
  skin: 0,
  effect: 0,
  pet: 0,
}
const owns = (id) => account().owned.includes(id)
function showRoster() {
  let ids = [0, 1, 2].map((n) => pageIndex * 3 + n)
  html(
    'select',
    ids
      .map((i) => {
        let h = heroes[i]
        return (
          '<button type="button" class="survivor" onclick="select(' +
          i +
          ')" aria-pressed="' +
          (i === sel) +
          '"><b>' +
          h.name.toUpperCase() +
          '</b><span>' +
          (owns(i) ? h.power : ticket(2.45) + ' ' + fmt(h.price)) +
          '</span></button>'
        )
      })
      .join(''),
  )
  if (floor(sel / 3) !== pageIndex) {
    $('go').classList.add('previewing')
    $('go').textContent = 'PLAY AS ' + heroes[sel].name.toUpperCase()
  } else {
    $('go').classList.remove('previewing')
    html('go', icon('play', 3.7) + ' PLAY')
  }
  $('prompt').innerHTML = 'CHOOSE YOUR SURVIVOR <span>' + (pageIndex + 1) + '/3</span>'
}
function rosterPage(d) {
  pageIndex = (pageIndex + d + 3) % 3
  showRoster()
  fx('pick')
}
function chooseHero(i) {
  if (!owns(i)) {
    inspectHero(i)
    return
  }
  lastSel = sel
  sel = i
  changed = time
  pageIndex = floor(i / 3)
  showRoster()
  profile()
  fx('pick')
}
function portrait(id, scale = 1) {
  let a = make(52, 50, () => hero(id, 26, 47, 1, time + id, 1, false, 0.12, 0))
  a.style.width = scale * 12 + 'rem'
  return a
}
function inspectHero(i, back = closeModal) {
  let h = heroes[i],
    cost = h.price,
    ok = account().balance >= cost
  modal(
    '<h1>' +
      h.name.toUpperCase() +
      '</h1><div id="model"></div><div class="stack"><em>' +
      h.power +
      '</em><small>' +
      h.desc +
      '</small><div class="row">+' +
      h.bonus +
      ' HP &nbsp; • &nbsp; +' +
      h.bonus +
      '% damage</div><div class="row">' +
      ticket() +
      fmt(account().balance) +
      ' Win Coins</div><button class="pixel gold" id="getHero" ' +
      (ok ? '' : 'disabled') +
      '>Unlock ' +
      fmt(cost) +
      '</button><small>' +
      (ok
        ? 'Permanent unlock'
        : 'Earn ' + fmt(cost - account().balance) + ' more from kills, streaks and wave clears.') +
      '</small><button class="pixel" id="returnHero">Back</button></div>',
    back,
  )
  $('model').append(portrait(i, 1.55))
  $('returnHero').onclick = back
  if (owns(i)) {
    let btn = $('getHero')
    btn.textContent = sel === i ? 'Selected' : 'Select'
    btn.disabled = sel === i
    btn.nextSibling.textContent = h.gun + ' • Starter weapon'
    btn.onclick = () => {
      chooseHero(i)
      closeModal()
    }
    return
  }
  $('getHero').onclick = () => {
    if (!owns(i) && account().balance >= cost) {
      account().balance -= cost
      account().owned.push(i)
      chooseHero(i)
      showBalance()
      fx('goal')
      closeModal()
    }
  }
}
function headgear(id, t, h) {
  let { color: c, light: l, dark: b } = h
  let q = Math.round(sin((t * TAU) / 8) * 2)
  if (id === 3) {
    poly('#163d53', -14, -20, -14, -29, -8, -35, 5, -35, 13, -29, 13, -22, 6, -25, -6, -25, -9, -19)
    poly(b, -13, -27, -9, -32, 3, -35, 11, -30, 12, -27)
    for (let x of [-8, -4, 0]) poly(c, x, -31, x - 6, -38, x + 6, -34, x + 6, -30)
    line(-11, -28, 11, -28, c, 2)
    box(9, -28, 7, 2, l)
    oval(-11, -21, 4, 5, ink)
    oval(-11, -21, 3, 4, c)
    box(-12, -23, 2, 4, b)
  } else if (id === 4) {
    for (let f of [-1, 1]) {
      ctx.save()
      ctx.scale(f, 1)
      poly('#69243a', 4, -31, 12, -40, 14, -24, 8, -24)
      poly(c, 7, -31, 12, -38, 11, -27)
      poly(l, 8, -31, 11, -35, 11, -30)
      ctx.restore()
    }
    poly('#9d293c', -12, -14, -14, -27, -7, -34, 7, -33, 13, -25, 11, -17, 7, -26, 0, -21, 1, -25, -7, -23)
    poly('#fb6841', -11, -19, -12, -27, -7, -32, 5, -33, 11, -27, 9, -24, 8, -28, 1, -23, 3, -28, -8, -24)
    line(-7, -30, 5, -31, l, 2)
    box(-10, -24, 2, 6, c)
    box(7, -18, 3, 1, b)
  } else if (id === 5) {
    oval(0, -26, 14, 11, '#2d3971')
    box(-13, -29, 27, 10, b)
    box(-12, -28, 24, 8, ink)
    box(-10, -27, 21, 4, '#4069ab')
    box(-7, -25, 5, 3, l)
    box(5, -25, 5, 3, l)
    for (let x of [-14, 11]) {
      box(x, -27, 4, 10, b)
      box(x + 1, -25, 2, 6, l)
    }
    box(-8, -19, 18, 5, '#788ad1')
    box(-7, -17, 14, 3, '#242949')
    for (let i = -4; i <= 5; i += 3) box(i, -17, 1, 3, c)
    line(-9, -32, 7, -33, c, 2)
    star(0, -32, 3, white)
  } else if (id === 6) {
    for (let f of [-1, 1]) {
      oval(f * 10, -32, 6, 6, b)
      oval(f * 11, -33, 5, 4, c)
      star(f * 11, -33, 3, l)
    }
    poly(
      '#a7326b',
      -11,
      -16,
      -13,
      -28,
      -8,
      -35,
      5,
      -36,
      12,
      -30,
      11,
      -18,
      7,
      -26,
      4,
      -23,
      2,
      -27,
      -5,
      -23,
      -8,
      -25,
    )
    poly(c, -11, -21, -12, -28, -6, -34, 6, -35, 11, -29, 10, -25, 6, -29, 4, -25, 3, -28, -5, -25, -7, -28)
    line(-7, -30, 6, -31, l, 2)
    star(-9, -24, 4, '#fff496')
    box(-9, -24, 2, 2, white)
  } else if (id === 7) {
    poly(
      '#27213e',
      -12,
      -15,
      -14,
      -26,
      -10,
      -34,
      0,
      -38,
      10,
      -34,
      14,
      -25,
      11,
      -15,
      7,
      -23,
      0,
      -25,
      -8,
      -23,
    )
    line(-11, -24, 0, -30, b, 2)
    line(0, -30, 10, -25, b, 2)
    for (let d of [-1, 1]) {
      ctx.save()
      ctx.scale(d, 1)
      poly(b, 5, -30, 11, -42, 13, -27)
      line(7, -30, 11, -39, l)
      ctx.restore()
    }
    box(-9, -18, 19, 6, '#291c40')
    line(-8, -16, 2, -14, b)
    box(1, -16, 5, 1, c)
    star(0, -31, 2, c)
  } else {
    poly('#b56735', -12, -15, -13, -31, -7, -35, 7, -35, 13, -29, 11, -16, 6, -26, 0, -22, 0, -26, -6, -23)
    poly('#fff5d7', -11, -20, -12, -30, -7, -34, 9, -33, 12, -24, 7, -27, 1, -23, 3, -29, -5, -24, -6, -27)
    poly(b, -11, -29, -12, -38, -5, -34, 0, -42, 6, -34, 12, -38, 10, -29)
    poly(c, -10, -30, -11, -37, -5, -32, 0, -41, 5, -32, 11, -37, 9, -30)
    line(-11, -29, 10, -29, l, 2)
    star(0, -32, 3, '#ff653f')
    star(-15, -30 + q, 2, white)
  }
}
function mantle(id, t, h) {
  let { color: c, dark: b, light: l } = h,
    q = round(sin((t * TAU) / 8) * 2)
  if (id === 3 || id === 7) {
    for (let i of [-2, 2]) {
      line(-5, -12, -13, -14 + i, b, 3)
      line(-13, -14 + i, -21, -11 + q + i, c, 2)
    }
  } else if (id === 4) {
    poly('#a23249', -4, -5, -13, -4, -17, -7, -18, -14, -16, -21 + q, -11, -15, -11, -9)
    poly(c, -6, -5, -14, -6, -16, -11, -16, -18 + q, -13, -14, -12, -8)
    poly(l, -17, -11, -17, -20 + q, -13, -16, -14, -12)
  } else if (id === 5) {
    box(-13, -17, 23, 13, ink)
    for (let d of [-1, 1]) {
      box(d * 10 - 2, -16, 5, 11, b)
      box(d * 10, -15, 2, 7, l)
      box(d * 10, -4, 2, 3 + q, c)
    }
  } else if (id === 6) {
    for (let d of [-1, 1]) {
      oval(d * 11, -20, 5, 14, b)
      oval(d * 12, -19, 3, 12, c)
      line(d * 12, -22, d * 12, -10, l)
    }
  } else {
    for (let f of [-1, 1]) {
      ctx.save()
      ctx.scale(f, 1)
      for (let k = 0; k < 3; k++) {
        let a = 20 - k * 2
        poly(b, 4, -9, 8, -16, a, -23 + q + k * 5, a - 3, -14 + k * 4, 7, -6)
        line(8, -12 + k * 2, a - 1, -21 + q + k * 5, l, 2)
      }
      ctx.restore()
    }
  }
}
