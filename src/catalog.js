// Stable IDs preserve the original blueprints. Any three distinct pieces fit.
/* SIM START */
const loadouts = [
  [],
  [
    ['Landmine', 0, 'Explodes when stepped on.'],
    ['Ice trap', 18000, 'Freezes a crowd for 3 seconds.'],
    ['Gravity pad', 1200000, 'Pulls a crowd together, then bursts.'],
    ['Tar pool', 4200, 'Slows a wide area for 6 seconds.'],
    ['Spring pad', 22000, 'Launches nearby zombies away.'],
    ['Chain trap', 165000, 'Zaps up to 10 zombies in a row.'],
    ['Nova disc', 720000, 'Three expanding blasts in a row.'],
    ['Flash pod', 44000, 'Stuns the crowd and charges your special.'],
  ],
  [
    ['Turret', 0, 'Fires at nearby zombies.'],
    ['Arc tower', 95000, 'Lightning jumps between 3 targets.'],
    ['Sun tower', 3400000, 'Scorches a whole line of enemies.'],
    ['Frost coil', 16000, 'Chills a single target and slows it.'],
    ['Pulse drum', 58000, 'Hits everyone within a short radius.'],
    ['Twin turret', 240000, 'Strikes two different targets at once.'],
    ['Meteor relay', 2000000, 'Calls down meteors on groups.'],
    ['Siphon', 475000, 'Drains an enemy to heal the team.'],
  ],
  [
    ['Barricade', 0, 'Blocks the way.'],
    ['Briar wall', 48000, 'Grows thorns that hurt attackers.'],
    ['Repair gate', 1850000, 'Mends nearby defenses over time.'],
    ['Iron wall', 8000, 'Takes twice as many hits.'],
    ['Cold front', 76000, 'Freezes enemies that hit it.'],
    ['Blast door', 145000, 'Explodes when destroyed.'],
    ['Kick gate', 320000, 'Pushes attackers back on impact.'],
    ['Storm fence', 4100000, 'Sparks leap between attackers.'],
  ],
]
const catalog = loadouts
  .flatMap((group, kind) =>
    group.map(([name, price, desc], mod) => ({ key: kind + '-' + mod, name, price, desc, kind, mod })),
  )
  .sort((a, b) => a.price - b.price)
/* SIM END */
const tech = (saved.blueprints ??= [])
const ownedPart = (part) => !part.price || tech.includes(part.key)
/* SIM START */
const partFor = (key) => catalog.find((o) => o.key === key)
/* SIM END */
const belt = (saved.belt ??= [1, 2, 3].map((i) => i + '-' + (saved.loadout?.[i] || 0)))
const defense = (i) => partFor(belt[i - 1])
const isWall = (i) => !!i && defense(i)?.kind === 3
const drills = (saved.drills ??= [])
while (drills.length < 5) drills.push(0)
function applyLoadout() {
  for (let i = 1; i <= 3; i++) {
    const { name, desc } = defense(i)
    items[i] = name
    helpText[i] = desc
  }
}
applyLoadout()
function defenseImage(part) {
  return make(64, 40, () =>
    drawBuild({
      x: 32,
      y: 31,
      kind: part.kind,
      mod: part.mod,
      dir: 1,
      face: -0.26,
      w: part.kind === 3 ? 26 : 10,
      h: 8,
      hp: 1,
      maxhp: 1,
    }),
  )
}
function payConfirm(name, price, back, done) {
  if (inventory.balance < price) {
    modal(
      '<h1>' +
        name +
        '</h1><p>Earn ' +
        fmt(price - inventory.balance) +
        ' more trophies. Keep playing waves to save up!</p><button class="gold pixel" id="noBuy">BACK</button>',
      back,
    )
    $('noBuy').onclick = back
    fx('deny')
    return
  }
  modal(
    '<h1>' +
      name +
      '</h1><p>Spend 🏆 ' +
      fmt(price) +
      ' for this permanent upgrade?</p><div class="row"><button class="pixel" id="noBuy">Cancel</button><button class="gold pixel" id="yesBuy">CONFIRM</button></div>',
    back,
  )
  $('yesBuy').onclick = () => {
    if (spendTrophies(price)) {
      fx('level')
      done()
    } else back()
  }
  $('noBuy').onclick = back
}
function trainingShop() {
  const learning = [
    ['Footwork', 'Move 4% faster', 'speed'],
    ['Recharge', 'Gain 5% more special charge per kill', 'charge'],
    ['Recovery', 'Heal 3 more HP after each wave', 'health'],
    ['Construction', 'Give all defenses 8% more health', 'armor'],
    ['Sprint', 'Recharge your dash 0.15 seconds sooner', 'dash'],
  ]
  const cards = learning
    .map(
      ([name, desc], i) =>
        '<div class="storeRow"><i></i><div><em>' +
        name +
        ' • ' +
        drills[i] +
        '/3</em><small>' +
        desc +
        ' per level</small></div><button data-skill="' +
        i +
        '" class="pixel" ' +
        (drills[i] >= 3 ? 'disabled' : '') +
        '>' +
        (drills[i] >= 3 ? 'MAX' : '🏆 ' + fmt([2000, 11000, 56000][drills[i]])) +
        '</button></div>',
    )
    .join('')
  modal(
    '<div class="storeHead"><h1>TRAINING</h1><span>' +
      ticket() +
      '<em id="stockBalance">' +
      fmt(inventory.balance) +
      '</em></span></div><p>Permanent skills for every character. Each one goes up to level 3.</p><div class="stack">' +
      cards +
      '</div><button class="pixel gold" id="trainDone">DONE</button>',
    closeModal,
    true,
  )
  $('trainDone').onclick = closeModal
  document.querySelectorAll('[data-skill]').forEach((btn, i) => {
    btn.parentNode.firstChild.append(perkArt(learning[i][2]))
    btn.onclick = () =>
      payConfirm(learning[i][0], [2000, 11000, 56000][drills[i]], trainingShop, () => {
        drills[i]++
        save()
        trainingShop()
      })
  })
}
function workshop(selected = null, scroll = 0) {
  let choice = partFor(selected),
    drag
  const card = (o) =>
    '<button data-part="' +
    o.key +
    '" class="pixel part"><i></i><span>' +
    o.name +
    '</span><small></small></button>'
  const back = () => {
    closeModal()
    if (town.lesson === 3) tourStep(4)
  }
  modal(
    '<div class="storeHead"><h1>DEFENSES</h1><span>' +
      ticket() +
      '<em id="stockBalance">' +
      fmt(inventory.balance) +
      '</em></span></div><div id="parts">' +
      catalog.map(card).join('') +
      '</div><div id="partFocus"><div id="partInfo"></div><button id="purchase" class="pixel gold" hidden></button></div><div id="railLabel">YOUR THREE DEFENSES</div><div id="belt">' +
      belt.map((k, i) => '<button class="pixel" data-seat="' + i + '"></button>').join('') +
      '</div><button class="pixel" id="shopDone">Done</button>',
    back,
    true,
  )
  $('modal').classList.add('outfit')
  $('shopDone').onclick = back
  const list = $('parts'),
    seats = [...$('belt').children]
  function redraw() {
    for (const b of list.children) {
      const o = partFor(b.dataset.part),
        index = belt.indexOf(o.key)
      b.classList.toggle('picked', o === choice)
      b.classList.toggle('unlocked', ownedPart(o))
      b.lastChild.textContent =
        index !== -1 ? 'Slot ' + (index + 1) : ownedPart(o) ? 'Owned' : '🏆 ' + shortPrice(o.price)
    }
    seats.forEach((b, j) => {
      const o = defense(j + 1)
      b.innerHTML = '<b>' + (j + 1) + '</b><i></i><span>' + o.name + '</span>'
      b.children[1].append(defenseImage(o))
    })
    const owned = choice && ownedPart(choice)
    $('belt').classList.toggle('choose', !!owned)
    $('purchase').hidden = !choice || owned
    $('partInfo').innerHTML = choice
      ? '<em>' + choice.name + '</em> • ' + choice.desc
      : 'Drag a defense picture onto a slot below, or tap a defense and then a slot.'
    $('railLabel').textContent = owned
      ? 'Tap a slot or drag here to swap'
      : choice
        ? 'Unlock once, then pick any slot'
        : 'Your three defenses • Any type fits'
    if (choice && !owned) {
      const key = choice.key
      $('purchase').textContent = 'Buy 🏆 ' + fmt(choice.price)
      $('purchase').onclick = () => {
        let top = list.scrollTop
        const show = () => workshop(key, top)
        payConfirm(choice.name, choice.price, show, () => {
          tech.push(key)
          save()
          show()
        })
      }
    }
  }
  function put(j) {
    if (!choice || !ownedPart(choice)) {
      fx('deny')
      $('partInfo').textContent = 'First choose an owned defense above.'
      return
    }
    let from = belt.indexOf(choice.key)
    if (from !== -1) belt[from] = belt[j]
    belt[j] = choice.key
    applyLoadout()
    save()
    if (!$('bag').hidden) refreshBag()
    fx('level')
    const name = choice.name
    choice = null
    redraw()
    $('partInfo').textContent =
      name + ' equipped in slot ' + (j + 1) + '! Use run coins to place it during a wave.'
    for (let b of [seats[j], seats[from]])
      b?.animate(
        [
          { transform: 'scale(.85)' },
          { transform: 'scale(1.06)', filter: 'brightness(1.8)' },
          { transform: 'scale(1)' },
        ],
        300,
      )
  }
  seats.forEach((b, j) => (b.onclick = () => put(j)))
  for (let b of list.children) {
    const o = partFor(b.dataset.part)
    b.firstChild.append(defenseImage(o))
    b.onclick = () => {
      if (b.skip) {
        b.skip = false
        return
      }
      choice = o
      fx('pick')
      redraw()
    }
    b.onpointerdown = (e) => {
      b.skip = false
      if (
        !ownedPart(o) ||
        drag ||
        e.button !== 0 ||
        (e.pointerType === 'touch' && !b.firstChild.contains(e.target))
      )
        return
      drag = { x: e.clientX, y: e.clientY, id: e.pointerId }
      b.setPointerCapture(e.pointerId)
    }
    b.onpointermove = (e) => {
      if (drag?.id !== e.pointerId) return
      if (!drag.ghost) {
        if (hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return
        choice = o
        redraw()
        fx('pick')
        const g = (drag.ghost = defenseImage(o))
        g.id = 'ghost'
        document.body.append(g)
      }
      drag.ghost.style.left = e.clientX + 'px'
      drag.ghost.style.top = e.clientY + 'px'
      drag.target = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-seat]')
      seats.forEach((s) => s.classList.toggle('hover', s === drag.target))
    }
    b.onpointerup =
      b.onpointercancel =
      b.onlostpointercapture =
        (e) => {
          if (drag?.id !== e.pointerId) return
          b.skip = !!drag.ghost
          drag.ghost?.remove()
          seats.forEach((s) => s.classList.remove('hover'))
          if (drag.target && e.type === 'pointerup' && list.isConnected) put(+drag.target.dataset.seat)
          drag = null
        }
  }
  redraw()
  list.scrollTop = scroll
}
