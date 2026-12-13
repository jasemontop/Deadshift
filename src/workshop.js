const loadouts = [
  [],
  [
    ['Landmine', 0, 'Detonates on contact.'],
    ['Ice trap', 18000, 'Freezes a crowd for 3 seconds.'],
    ['Gravity pad', 1200000, 'Pulls a crowd together, then bursts.'],
  ],
  [
    ['Turret', 0, 'Picks off nearby zombies.'],
    ['Arc tower', 95000, 'Lightning jumps between 3 targets.'],
    ['Sun tower', 3400000, 'Sweeps a narrow beam through a line of enemies.'],
  ],
  [
    ['Barricade', 0, 'Blocks the way.'],
    ['Briar wall', 48000, 'Grows thorns that hurt attackers.'],
    ['Repair gate', 1850000, 'Heals itself and nearby defenses over time.'],
  ],
]
const equipped = (saved.loadout ??= [0, 0, 0, 0])
const tech = (saved.blueprints ??= [])
const drills = (saved.drills ??= [0, 0, 0])
function applyLoadout() {
  for (let i = 1; i <= 3; i++) {
    const [name, , desc] = loadouts[i][equipped[i]]
    items[i] = name
    helpText[i] = desc
  }
}
applyLoadout()
function workshop(slot = 1) {
  const header =
    '<div class="storeHead"><h1>SHOP</h1><span>' +
    ticket() +
    '<em id="stockBalance">' +
    fmt(account().balance) +
    '</em></span></div>'
  const tabs = ['Trap', 'Tower', 'Wall', 'Training']
    .map(
      (s, i) =>
        '<button class="pixel mode ' +
        (i + 1 === slot ? 'active' : '') +
        '" data-category="' +
        (i + 1) +
        '">' +
        s +
        '</button>',
    )
    .join('')
  const learning = [
    ['Footwork', '+2% move speed per level'],
    ['Recharge', '+2% special charge from kills per level'],
    ['Recovery', '+1 HP after each wave per level'],
  ]
  const cards = (slot === 4 ? learning : loadouts[slot])
    .map((row, i) => {
      const [name, price, desc] = row,
        owned = !i || tech.includes(slot + '-' + i)
      const label =
        slot === 4
          ? drills[i] >= 3
            ? 'MAX'
            : ticket(2.7) + fmt([2000, 11000, 56000][drills[i]])
          : equipped[slot] === i
            ? 'Equipped'
            : owned
              ? 'Equip'
              : ticket(2.7) + fmt(price)
      return (
        '<div class="storeRow"><i></i><div><em>' +
        name +
        (slot === 4 ? ' • ' + drills[i] + '/3' : '') +
        '</em><small>' +
        (slot === 4 ? row[1] : desc) +
        '</small></div><button data-stock="' +
        i +
        '" class="pixel" ' +
        ((slot === 4 ? drills[i] >= 3 : equipped[slot] === i) ? 'disabled' : '') +
        '>' +
        label +
        '</button></div>'
      )
    })
    .join('')
  modal(
    header +
      '<div class="modes">' +
      tabs +
      '</div><p>' +
      (slot === 4
        ? 'Small boosts that last. Each skill stops at level 3.'
        : 'Pick a slot and buy a defense. It replaces the one in that slot. Switch back for free.') +
      '</p><div class="stack" id="stock">' +
      cards +
      '</div><p id="stockNote">' +
      (slot === 4
        ? 'Hard and Impossible earn more trophies.'
        : 'In a match, use run coins to place each defense.') +
      '</p><button class="gold pixel" id="stockDone">DONE</button>',
    closeModal,
    true,
  )
  $('stockDone').onclick = closeModal
  document
    .querySelectorAll('[data-category]')
    .forEach((btn) => (btn.onclick = () => workshop(+btn.dataset.category)))
  document.querySelectorAll('[data-stock]').forEach((btn, i) => {
    const key = slot + '-' + i
    btn.parentNode.firstChild.append(
      slot === 4
        ? perkArt(['speed', 'armor', 'health'][i])
        : make(64, 40, () =>
            drawBuild({
              x: 32,
              y: 26,
              kind: slot,
              mod: i,
              dir: 1,
              face: -0.26,
              w: 10,
              h: 8,
              hp: 1,
              maxhp: 1,
            }),
          ),
    )
    btn.onclick = () => {
      const price =
        slot === 4 ? [2000, 11000, 56000][drills[i]] : tech.includes(key) ? 0 : loadouts[slot][i][1]
      if (account().balance < price) {
        $('stockNote').textContent = 'Earn ' + fmt(price - account().balance) + ' more trophies.'
        fx('deny')
        return
      }
      function activate() {
        if (!spendTrophies(price)) return
        if (slot === 4) drills[i]++
        else {
          if (price) tech.push(key)
          equipped[slot] = i
          applyLoadout()
        }
        save()
        fx('level')
        workshop(slot)
      }
      if (!price) return activate()
      modal(
        '<h1>' +
          (slot === 4 ? 'TRAIN' : 'BUY & EQUIP') +
          '</h1><p>' +
          (slot === 4 ? learning[i][0] : loadouts[slot][i][0]) +
          '</p><div class="row"><button class="pixel" id="noBuy">Back</button><button class="gold pixel" id="yesBuy">' +
          ticket(4) +
          fmt(price) +
          '</button></div>',
        () => workshop(slot),
      )
      $('yesBuy').onclick = activate
      $('noBuy').onclick = () => workshop(slot)
    }
  })
}
function modArt(b) {
  const i = b.kind,
    m = b.mod
  if (!m) return
  const color = [null, ['', '#6afaff', '#c584ff'], ['', '#77faff', '#ffd45d'], ['', '#81ff7d', '#64ffd4']][
    i
  ][m]
  if (i === 1) {
    oval(0, -4, 10, 5, '#282149')
    ring(0, -5, 8, color, 0.48, 2)
    if (m === 1) {
      star(0, -6, 5, white)
      line(-3, -9, 3, -3, color)
      line(3, -9, -3, -3, color)
    } else {
      ring(0, -6, 4, color)
      oval(0, -6, 3, 3, ink)
    }
  } else if (i === 2) {
    box(-7, -14, 15, 10, '#34234e')
    box(-6, -10, 13, 2, color)
    if (m === 1) {
      poly(color, -3, -10, -7, -16, -1, -24, 5, -16, 1, -10)
      star(0, -16, 3, white)
    } else {
      oval(0, -16, 8, 8, '#d77233')
      oval(0, -16, 6, 6, color)
      star(0, -16, 5, white)
    }
    glow(0, -16, 12, color + '66')
  } else {
    ctx.save()
    if (b.rot) ctx.rotate(Math.PI / 2)
    box(-25, -7, 50, 11, m === 1 ? '#275646' : '#23436a')
    box(-25, -6, 50, 2, color)
    if (m === 1) {
      for (let x = -22; x < 24; x += 6) poly(color, x, -7, x + 3, -14, x + 5, -7)
    } else for (let x of [-12, 0, 12]) star(x, -2, 4, color)
    ctx.restore()
  }
}
function triggerTrap(b) {
  if (b.mod === 1) {
    for (let z of G.zs) if (near(z, b, 92)) z.freeze = z.boss ? 1 : 3
    explode(b.x, b.y, 90, 71 + G.wave * 4, '#7cffff')
    shock(b.x, b.y, 84, '#52bbff')
  } else if (b.mod === 2) {
    for (let z of G.zs)
      if (!z.boss && near(z, b, 133)) {
        z.x += (b.x - z.x) * 0.81
        z.y += (b.y - z.y) * 0.81
      }
    explode(b.x, b.y, 67, 170 + G.wave * 6, '#cc8cff')
    shock(b.x, b.y, 112, '#9938ff')
  } else {
    explode(b.x, b.y, 72, 165 + G.wave * 7, '#ffb445')
    shock(b.x, b.y, 66, '#ff6626')
  }
}
function specialTower(b, z) {
  faceDir(b, angle(b, z))
  if (b.mod === 1) {
    let from = b,
      hit = []
    while (z && hit.length < 3) {
      ray(from, z, '#71ecff', 'bolt')
      damage(z, 10 + G.wave * 1.1)
      hit.push(z)
      from = z
      z = closest(from, hit, 74)
    }
    b.gun = 0.51
  } else {
    const a = angle(b, z)
    ray(b, { x: b.x + cos(a) * 230, y: b.y + sin(a) * 230 }, '#ffcf4b')
    for (let o of G.zs) {
      const r = dist(b, o),
        t = angle(b, o) - a
      if (r < 230 && cos(t) > 0 && abs(sin(t) * r) < o.r + 6) damage(o, 25 + G.wave * 2)
    }
    b.gun = 0.79
  }
}
function petPoint(q) {
  const a = G.total * 2.1 + (q.slot || 0) * 1.3
  return { x: q.x + cos(a) * 23, y: q.y + 6 + sin(a) * 8 }
}
function assistPets(dt) {
  if (G.practice) return
  for (let q of [p, ...G.friends]) {
    if (!q.pet) continue
    q.petWait = (q.petWait ?? 1.5) - dt
    if (q.petWait > 0) continue
    const from = petPoint(q),
      z = closest(from, [], 115)
    if (z) {
      ray(from, z, tint(q.pet))
      damage(z, 3 + floor(G.wave * 0.45))
      q.petWait = 2.3
      circleFX(from.x, from.y - 6, 10, tint(q.pet), 0.23)
    }
  }
}
