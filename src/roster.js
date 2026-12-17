// Permanent unlocks. The first three survivors remain available to every player.
/* SIM START */
const premium = [
  [
    'Jett',
    'Slipstream',
    'Double your speed for 5 seconds. Run through zombies to knock them out.',
    '#5dffad',
    '#11887d',
    '#d1ffcc',
    350,
  ],
  [
    'Ember',
    'Wildfire',
    'Leave a trail of fire as you run. It burns and slows enemies.',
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
    'Grow a garden that heals you and slows enemies inside it.',
    '#ff9fcf',
    '#f04f9b',
    '#ffe0ee',
    78000,
  ],
  [
    'Onyx',
    'Eclipse',
    'Stop the horde for 5 seconds while shadow strikes hunt the strongest targets.',
    '#ce87ff',
    '#6323b9',
    '#ffe8ff',
    360000,
  ],
  [
    'Sol',
    'Supernova',
    'Heal fully. Three beams of sunlight sweep around you for 6 seconds.',
    '#ffe25c',
    '#ec6a2b',
    '#fffbd1',
    1250000,
  ],
  [
    'Kite',
    'Leaf Storm',
    'Three spinning leaves fly around you for 6 seconds. Move close to the horde to hit more zombies.',
    '#bdff54',
    '#158872',
    '#f6ffa0',
    1600,
  ],
  [
    'Echo',
    'Bass Drop',
    'Push zombies back with five sound waves. Each wave hits a bigger area.',
    '#52fcff',
    '#5462f4',
    '#ff8add',
    9200,
  ],
  [
    'Lyra',
    'Star Rain',
    'Stars chase groups of zombies for 6 seconds. Each hit lights up the whole group.',
    '#ffc9ff',
    '#7638db',
    '#ffdf62',
    150000,
  ],
  [
    'Vex',
    'Mirage',
    'Three shadow twins draw enemies away and strike them for 8 seconds.',
    '#66ffcd',
    '#343c89',
    '#afffff',
    620000,
  ],
  [
    'Marina',
    'High Tide',
    'Three huge waves sweep across the map, pushing the horde away.',
    '#42e1ff',
    '#245bbd',
    '#c6fff8',
    2700000,
  ],
  [
    'Atlas',
    'Sky Guard',
    'Three drones zap enemies and stop enemy shots around you for 9 seconds.',
    '#ff9283',
    '#792250',
    '#ffe6a1',
    5000000,
  ],
  [
    'Rivet',
    'Patchwork',
    'Repairs every defense and speeds up your towers for 8 seconds.',
    '#ffae43',
    '#a34626',
    '#fff3b1',
    12000,
  ],
  [
    'Finch',
    'Crosswind',
    'Sends three flocks across the arena, damaging and slowing zombies.',
    '#a2fa8a',
    '#157d77',
    '#efffc9',
    185000,
  ],
  [
    'Kepler',
    'Time lock',
    'Stop enemy shots and slow zombies. After 7 seconds, trapped shots turn into stars that chase enemies.',
    '#81caff',
    '#4040af',
    '#e9fcff',
    1300000,
  ],
  [
    'Rime',
    'Icefall',
    'Two walls of ice cross the arena. The first freezes zombies. The second shatters the ice for extra damage.',
    '#4eeaff',
    '#1659f6',
    '#dbffff',
    10000000,
  ],
  [
    'Pyro',
    'Firestorm',
    'Twin dragons scorch a wide spiral, then explode. Their fire trails burn groups along the way.',
    '#ff4938',
    '#b30836',
    '#ffce60',
    10000000,
  ],
  [
    'Seraph',
    'Ascension',
    'Revive and heal your squad. Light strikes the strongest zombies for 8 seconds, then hits the whole map.',
    '#ffe870',
    '#ca7eff',
    '#fffcef',
    25000000,
  ],
  [
    'Solar',
    'Galaxy Collision',
    'Two galaxies pull zombies into their beam. The collision hits every zombie and clears enemy shots.',
    '#9c87ff',
    '#482491',
    '#66ffff',
    100000000,
  ],
  [
    'Shade',
    'Shadow Hunt',
    'An eclipse slows the entire horde. Three shadows hunt groups and heal you with each strike.',
    '#101010',
    '#000000',
    '#555555',
    50000000,
  ],
  [
    'Lebron',
    'Full Court',
    'Launch 12 giant basketballs. Each ball hits zombies in its path and lands seven times. The last bounce hits a bigger area.',
    '#ffae2d',
    '#a45432',
    '#ffdd7c',
    75000000,
  ],
  [
    'Diamond',
    'Refraction',
    'Six gems spin across the arena. Their beams slow and mark zombies. When the gems collide, marked zombies take a bigger hit.',
    '#67f6fc',
    '#415ed6',
    '#d7ffff',
    75000000,
  ],
  [
    'Light',
    'Daybreak',
    'Eight rays rotate around you. Move to sweep the horde. A final flash hits every zombie and clears enemy shots.',
    '#ffdf28',
    '#ffb816',
    '#fffde2',
    250000000,
  ],
  [
    'Lux',
    'White Echo',
    'Giant copies sweep the map four times, freezing zombies and erasing enemy shots. The final pulse strikes every enemy and heals the team by 40%.',
    '#ffffff',
    '#ffffff',
    '#adffff',
    500000000,
  ],
  [
    'Revenant',
    'Grave March',
    'Eight spectral scythes sweep through the horde. They freeze enemies and steal health. A giant skull shatters every frozen enemy.',
    '#63ffd7',
    '#387d91',
    '#eaffed',
    1000000000,
  ],
  [
    'Aureus',
    'King’s Decree',
    'A golden crown summons falling lances. Each impact locks enemies in gold. The final crown crushes the map and fully heals your team.',
    '#ffbc21',
    '#be510f',
    '#fff8ab',
    2500000000,
  ],
  [
    'Dreadlord',
    'Hellgate',
    'Open Hellgate to erase zombies and enemy shots across the arena while shielding your team.',
    '#ff364f',
    '#851438',
    '#ffbb4e',
    10000000000,
  ],
  [
    'Zeus',
    'Wrath of Olympus',
    'A thunderstorm rolls across the roof. Lightning stuns the horde, shatters armor and shields your team. The final thunderbolt hits every enemy and heals your squad.',
    '#57e8ff',
    '#344db4',
    '#ffec92',
    5000000000,
  ],
]
for (let [i, h] of heroes.entries()) Object.assign(h, { price: 0, bonus: 0, base: i })
for (let [i, [name, power, desc, color, dark, light, price]] of premium.entries()) {
  let base = [1, 2, 0, 2, 1, 0, 1, 2, 0, 2, 0, 1, 1, 0, 2, 1, 1, 2, 1, 2, 1, 0, 1, 0, 0, 1, 2, 0][i]
  heroes.push({
    ...heroes[base],
    name,
    power,
    desc: price > 25000000 ? desc + ' Tap once for 10 seconds, even between waves.' : desc,
    color,
    dark,
    light,
    price,
    base,
    bonus: [
      10, 20, 30, 40, 50, 60, 15, 25, 45, 55, 70, 80, 24, 48, 66, 95, 95, 120, 175, 150, 160, 160, 210, 250,
      315, 425, 900, 625,
    ][i],
  })
}
Object.assign(heroes[18], { gun: 'Ice shard', cd: 0.21, atk: 26 })
Object.assign(heroes[19], { gun: 'Firebrand', cd: 0.14, atk: 18 })
Object.assign(heroes[20], { gun: 'Sunstar', cd: 0.24, atk: 33 })
Object.assign(heroes[21], { gun: 'Pulsar', cd: 0.2, atk: 36 })
Object.assign(heroes[22], { gun: 'Umbra', cd: 0.19, atk: 31 })
Object.assign(heroes[23], { gun: 'Fast break', cd: 0.16, atk: 26 })
Object.assign(heroes[24], { gun: 'Light cutter', cd: 0.21, atk: 41 })
Object.assign(heroes[25], { gun: 'Sunburst', cd: 0.13, atk: 34 })
Object.assign(heroes[27], { gun: 'Bone splinter', cd: 0.14, atk: 48 })
Object.assign(heroes[28], { gun: 'Royal sun', cd: 0.115, atk: 54 })
Object.assign(heroes[30], { gun: 'Thunderbolt', cd: 0.12, atk: 75 })
Object.assign(heroes[29], { gun: 'Hellfire', cd: 0.09, atk: 90 })
Object.assign(heroes[26], { gun: 'Wisp', cd: 0.115, atk: 38 })
/* SIM END */
const rosterPages = ceil(heroes.length / 3)
const exactCash = (n) =>
  /^\d+$/.test(String(n)) ? BigInt(n).toLocaleString('en-US') : Number(n).toLocaleString('en-US')
const fmt = (n) => (n >= 1000000 ? cashShort(n) : exactCash(n))
function cashHigh(a, b) {
  return cashSub(a, b) >= 0 ? a : b
}
function mergedBalance(c, data, base = data) {
  const added = cashHigh(0, cashSub(c.earned, base.earned))
  const spent = cashHigh(0, cashSub(c.spent, base.spent))
  return cashHigh(0, cashSub(cashAdd(data.balance, added), spent))
}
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
let demonGift = false
const owns = (id) =>
  account().owned.includes(id) || (id === 29 && (demonGift || (ownerHere && saved.name === 'jasem')))
function showRoster() {
  let ids = [0, 1, 2].map((n) => pageIndex * 3 + n).filter((id) => heroes[id])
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
  html('go', localGame ? icon('play', 3.7) + ' ENTER LOBBY' : 'CREATE')
  $('prompt').innerHTML = 'CHOOSE YOUR CHARACTER <span>' + (pageIndex + 1) + '/' + rosterPages + '</span>'
}
function rosterPage(d) {
  pageIndex = (pageIndex + d + rosterPages) % rosterPages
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
  if (!$('bag').hidden) refreshBag()
  fx('pick')
}
function portrait(id, scale = 1) {
  if (id >= 18) {
    const wide = scale > 1
    const frame = id >= 21 ? surface(214, id >= 25 ? 162 : 148) : surface(124, 96)
    frame.style.width = scale * (wide ? (id >= 21 ? 28 : 19) : 13) + 'rem'
    function paint() {
      const old = ctx
      target(frame)
      ctx.clearRect(0, 0, frame.width, frame.height)
      hero(
        id,
        frame.width / 2,
        id >= 27 ? 125 : id >= 25 ? 116 : id >= 21 ? 102 : 73,
        1,
        time + id,
        1,
        false,
        0.12,
        0,
      )
      ctx = old
      if (wide)
        requestAnimationFrame(() => {
          if (frame.isConnected && !$('veil').hidden) paint()
        })
    }
    paint()
    return frame
  }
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
      '</div><button class="pixel gold" id="getHero" ' +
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
  $('model').style.setProperty('--glow', h.color)
  $('model').append(portrait(i, 1.55))
  $('returnHero').onclick = back
  if (owns(i)) {
    let btn = $('getHero')
    btn.textContent = sel === i ? 'Selected' : 'Select'
    btn.disabled = sel === i
    btn.nextSibling.textContent =
      h.gun +
      (specialBoost(i) > 1
        ? ' • +' + round((specialBoost(i) - 1) * 100) + '% special damage'
        : ' • Starter weapon')
    btn.onclick = () => {
      chooseHero(i)
      closeModal()
    }
    return
  }
  $('getHero').onclick = () => {
    if (!owns(i) && account().balance >= cost) {
      if (!spendTrophies(cost)) return
      account().owned.push(i)
      addAlert('Character unlocked', h.name + ' joined your roster.')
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
  if (id === 15) {
    oval(0, -27, 14, 10, b)
    oval(0, -29, 13, 9, c)
    box(-15, -28, 31, 5, ink)
    box(-14, -28, 28, 3, l)
    for (let k of [-8, 0, 8]) {
      box(k - 1, -36, 3, 9, b)
      box(k, -36, 1, 8, l)
    }
    box(-5, -33, 11, 8, ink)
    box(-4, -32, 9, 6, '#567289')
    box(-2, -31, 5, 4, '#9afff7')
    star(0, -29, 2, white)
    for (let s of [-1, 1]) {
      box(s * 12 - 2, -23, 5, 10, '#272239')
      box(s * 12 - 1, -21, 3, 6, b)
    }
    box(-6, -16, 13, 3, '#38273a')
    box(-3, -16, 8, 1, '#aa6752')
  } else if (id === 16) {
    poly(b, -13, -18, -16, -33, -8, -31, 0, -40, 8, -31, 16, -33, 13, -19, 7, -26, 0, -22, -7, -26)
    for (let dir of [-1, 1]) {
      ctx.save()
      ctx.scale(dir, 1)
      poly(c, 0, -25, 10, -37, 17, -39, 12, -27, 5, -24)
      line(6, -29, 15, -36, l)
      box(10, -22, 5, 9, '#1e505b')
      line(11, -17, 16, -23, l, 2)
      ctx.restore()
    }
    poly('#fff0ac', -4, -27, 0, -33, 4, -27, 0, -23)
    box(-10, -17, 5, 2, c)
  } else if (id === 17) {
    oval(0, -27, 15, 13, b)
    oval(0, -27, 14, 11, '#1e2850')
    box(-11, -22, 23, 8, ink)
    for (let s of [-1, 1]) {
      box(s * 11 - 2, -28, 5, 12, c)
      line(s * 3, -19, s * 8, -21, '#6cfeff', 2)
      line(s * 12, -25, s * 17, -33, l)
    }
    ring(0, -35 + q, 18, '#ffe38a', 0.33)
    star(0, -30, 5, c)
    star(0, -30, 2, l)
    star(-13, -39 + q, 2, white)
  } else if (id === 12) {
    poly('#171937', -14, -15, -14, -29, -8, -36, 7, -36, 14, -29, 11, -14, 9, -24, 0, -29, -8, -23)
    for (let f of [-1, 1]) {
      ctx.save()
      ctx.scale(f, 1)
      poly(b, 3, -30, 14, -42, 12, -28)
      poly(c, 6, -31, 12, -38, 10, -30)
      line(8, -32, 11, -33, l)
      ctx.restore()
    }
    poly('#7964be', -12, -24, -9, -32, 3, -36, 10, -30, 6, -31, 9, -27, 2, -29, -2, -23, 0, -29, -9, -22)
    box(-10, -18, 21, 5, '#151931')
    line(-8, -17, 3, -14, b)
    star(0, -30, 3, c)
    box(6, -17, 2, 1, c)
  } else if (id === 13) {
    poly('#1251a0', -13, -14, -13, -29, -8, -36, 5, -36, 14, -29, 11, -15, 8, -21, 8, -25, -7, -23)
    poly(c, -12, -22, -11, -30, -6, -34, 6, -34, 12, -29, 9, -23, 7, -29, 2, -23, 3, -27, -6, -23, -5, -27)
    for (let f of [-1, 1]) {
      ctx.save()
      ctx.scale(f, 1)
      poly('#1478bf', 9, -23, 18, -30, 14, -20, 16, -17, 10, -18)
      line(10, -22, 16, -26, l, 2)
      star(12, -19, 2, sun)
      ctx.restore()
    }
    line(-7, -32, 5, -32, l, 2)
    star(-6, -29, 4, white)
    star(4, -34 + q, 2, l)
  } else if (id === 14) {
    oval(0, -26, 15, 12, b)
    oval(0, -28, 14, 9, '#c44445')
    for (let f of [-1, 1]) {
      ctx.save()
      ctx.scale(f, 1)
      poly(l, 1, -28, 17, -41, 12, -26, 10, -24)
      poly('#ed6e36', 4, -29, 15, -38, 9, -28)
      box(10, -23, 6, 9, '#352640')
      box(12, -22, 3, 6, c)
      ctx.restore()
    }
    poly('#231938', -12, -26, 0, -23, 12, -26, 10, -16, 0, -13, -10, -16)
    for (let f of [-1, 1]) line(f * 3, -19, f * 9, -22, '#6cfaff', 2)
    poly(l, -4, -29, 0, -35, 4, -29, 0, -23)
    star(0, -29, 2, white)
    box(-4, -15, 9, 2, c)
  } else if (id === 9) {
    // Frog hood, two glass eyes, and a stitched rim.
    oval(0, -30, 14, 7, b)
    oval(0, -30, 13, 6, '#62c953')
    for (let side of [-1, 1]) {
      oval(side * 8, -34, 6, 6, b)
      oval(side * 8, -35, 5, 4, c)
      oval(side * 8, -35, 3, 3, white)
      box(side * 8, -37, 2, 4, ink)
      box(side * 8, -37, 1, 1, white)
      box(side * 11 - 1, -25, 4, 10, b)
      box(side * 11 - 1, -25, 3, 7, c)
      box(side * 3, -30, 1, 2, b)
    }
    box(-10, -27, 21, 3, '#0c504a')
    box(-12, -28, 25, 2, c)
    poly('#133955', -9, -24, 9, -24, 5, -21, 4, -24, -2, -21, 0, -24, -7, -21)
    line(-4, -34, 2, -34, l)
    star(-13, -27 + q, 2, l)
  } else if (id === 10) {
    // Split-color hair and illuminated headphones.
    poly('#212040', -13, -18, -14, -32, -6, -38, 2, -36, 9, -40, 8, -34, 14, -30, 11, -18, 5, -26, -8, -24)
    poly(
      '#5134ac',
      -12,
      -25,
      -12,
      -32,
      -4,
      -36,
      3,
      -34,
      7,
      -37,
      6,
      -31,
      11,
      -32,
      12,
      -26,
      5,
      -28,
      1,
      -22,
      -3,
      -27,
      -8,
      -22,
    )
    poly(c, -9, -25, -3, -34, 2, -34, -3, -30, -1, -30, -6, -23, -6, -27)
    poly(l, 1, -25, 5, -34, 4, -30, 10, -31, 5, -28)
    for (let side of [-1, 1]) {
      box(side * 12 - 3, -26, 6, 12, ink)
      box(side * 12 - 2, -25, 4, 9, b)
      box(side * 12 - 1, -24, 2, 6 + q, side < 0 ? l : c)
    }
    box(-8, -17, 4, 1, l)
    box(-6, -16, 3, 1, c)
  } else if (id === 11) {
    // A bent star hat with a dangling moon.
    poly('#433095', -13, -17, -12, -30, 9, -30, 14, -18, 7, -25, 5, -21, 1, -27, -4, -22, -4, -25, -10, -19)
    poly(c, -10, -22, -9, -27, 7, -28, 4, -25, 3, -26, -2, -23, -1, -26)
    poly('#362265', -14, -28, -9, -35, -5, -42, 3, -45, 12, -40, 5, -40, 10, -33, 12, -28)
    poly(b, -11, -31, -5, -41, 2, -44, 9, -41, 1, -41, 6, -33)
    line(-10, -33, 10, -32, l, 2)
    oval(0, -29, 17, 4, '#342565')
    oval(0, -30, 17, 3, b)
    line(-14, -30, 13, -30, '#c982ff')
    star(1, -32, 4, l)
    star(1, -32, 2, white)
    line(-15, -29, -16, -22 + q, c)
    star(-16, -22 + q, 3, l)
  } else if (id === 3) {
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
  if (id === 12) {
    for (let i = 0; i < 3; i++) {
      line(-5, -12, -21, -16 + q + i * 3, b, 2)
      star(-19, -17 + q + i * 5, 2, c)
    }
  } else if (id === 13) {
    for (let f of [-1, 1]) {
      oval(f * 11, -16, 6, 15, b)
      oval(f * 12, -15 + q, 4, 12, c)
      star(f * 12, -7 + q, 2, l)
    }
  } else if (id === 14) {
    for (let f of [-1, 1]) {
      box(11 * f - 4, -16, 9, 11, b)
      box(11 * f - 3, -14, 7, 5, c)
      line(11 * f, -6, 14 * f, -2 + q, '#77ffff', 2)
    }
  } else if (id === 9) {
    poly('#e85539', -4, -10, -14, -17 + q, -22, -14 + q, -18, -12 + q, -21, -9 + q, -13, -12 + q)
    line(-6, -11, -15, -14 + q, '#ffcd63', 2)
  } else if (id === 10) {
    for (let i = 0; i < 5; i++) {
      let r = round(5 + 3 * sin(t * 0.79 + i))
      box(-12 - i * 2, -8 - r, 1, r, i % 2 ? c : l)
    }
  } else if (id === 11) {
    for (let f of [-1, 1]) {
      oval(f * 10, -15, 5, 11, b)
      oval(f * 12, -15 + q, 3, 10, c)
      star(f * 13, -9 + q, 2, l)
    }
  } else if (id === 3 || id === 7) {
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
