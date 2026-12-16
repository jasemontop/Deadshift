// Stable IDs preserve the original blueprints. Any four distinct pieces fit.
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
    ['Rift pad', 360000, 'Sends nearby zombies back to the edge. Bosses slow down instead.'],
    ['Cross mine', 35000, 'Sends a wave across its whole row and column.'],
    ['Rescue pod', 390000, 'Heals allies and shoves enemies away when triggered.'],
    ['Time lock', 8800000, 'Stops all zombies for 2 seconds. Bosses stop briefly.'],
    ['Starfall', 36000000, 'Drops a blast on the four strongest zombies anywhere.'],
    ['Snare pad', 0, 'Grabs up to 5 nearby zombies for 2 seconds and damages them. Bosses escape faster.'],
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
    ['Halo beacon', 7200000, 'Stops enemy shots and heals the weakest teammate. Zaps nearby zombies too.'],
    ['Seeker', 125000, 'Hunts the strongest zombie nearby. Hits bosses twice as hard.'],
    ['Prism fork', 1700000, 'Splits a ray between three targets. A lone target takes the full hit.'],
    ['Vortex', 14500000, 'Pulls nearby zombies toward its target and slows the group.'],
    ['Eclipse', 92000000, 'Drains a circle of enemies. Finishes weak zombies instantly.'],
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
    ['Living wall', 2350000, 'Regrows 12% health each second after two seconds without a hit.'],
    ['Guard post', 64000, 'Blocks the first three hits for free.'],
    ['Mirror wall', 835000, 'Turns nearby enemy shots back on zombies.'],
    ['Surge gate', 6500000, 'Every fourth bite releases a wave that stuns attackers.'],
    ['Sanctuary', 24000000, 'Stand nearby to heal and earn special charge every 3 seconds.'],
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
// Preserve a returning player's three choices and append a free fourth blueprint.
if (belt.length === 3) belt.push('1-13')
const defense = (i) => partFor(belt[i - 1])
const isWall = (i) => !!i && defense(i)?.kind === 3
const drills = (saved.drills ??= [])
while (drills.length < 5) drills.push(0)
function applyLoadout() {
  for (let i = 1; i <= 4; i++) {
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
  trainingPage(false, closeModal)
}
function starPrice(level) {
  // Preserve the original opening prices. Once level four is reached,
  // each further step costs twice as much as its predecessor.
  return level < 4 ? 4 * (level + 1) : 2 ** (level + 1)
}
function trainingPage(stars, back) {
  const levels = stars ? (saved.gear = starLevels()) : drills
  const costs = [2000, 11000, 56000]
  const tuition = (lv) => (stars ? starPrice(lv) : costs[lv])
  const parts = stars
    ? [
        ['Damage', 5, '% more damage', 'damage'],
        ['Max health', 5, ' more HP', 'health'],
        ['Starting coins', 10, ' extra coins at the start of each run', 'coin'],
        ['Power surge', 8, '% more special damage', 'blast'],
        ['Guard', 0.5, 's of extra protection when you use a special', 'armor'],
        ['Second wind', 6, ' HP restored when you use a special', 'vamp'],
        ['Overcharge', 8, '% more gun damage during a special', 'orb'],
      ]
    : [
        ['Footwork', 4, '% faster movement', 'speed'],
        ['Recharge', 5, '% more special charge per kill', 'charge'],
        ['Recovery', 3, ' extra HP after each wave', 'health'],
        ['Construction', 8, '% more defense health', 'armor'],
        ['Sprint', 0.15, 's off your dash cooldown', 'dash'],
      ]
  const balance = stars ? saved.stars || 0 : inventory.balance
  const currency = stars ? 'star' : 'cup'
  const iconSize = 3.35
  const rows = parts
    .map(([name, step, unit], i) => {
      const lv = levels[i],
        price = tuition(lv),
        maxed = !stars && lv >= costs.length
      const attr = stars ? 'id="buy' + i + '"' : 'data-skill="' + i + '"'
      const caption = maxed ? 'MAX' : icon(currency, iconSize) + fmt(price)
      const amount = Math.round(100 * step * (maxed ? lv : lv + 1)) / 100
      const detail = (maxed ? 'Total' : 'Next') + ' • ' + amount + unit
      const levelsBar = (stars ? [] : costs)
        .map((_, j) => '<b class="' + (j < lv ? 'lit' : '') + '"></b>')
        .join('')
      const canBuy = !maxed && (!stars || balance >= price)
      return (
        '<section class="storeRow lessonRow"><div class="skillArt"></div><div><em>' +
        name +
        ' <span>' +
        (stars ? 'LV ' + lv : lv + ' / ' + costs.length) +
        '</span></em><div class="skillLv">' +
        levelsBar +
        '</div><small>' +
        detail +
        '</small></div><button type="button" class="pixel ' +
        (canBuy && price <= balance ? 'gold' : '') +
        '" ' +
        attr +
        ' ' +
        (canBuy ? '' : 'disabled') +
        ' aria-label="' +
        name +
        (maxed ? ' fully upgraded' : ' upgrade for ' + fmt(price) + (stars ? ' stars' : ' trophies')) +
        '">' +
        caption +
        '</button></section>'
      )
    })
    .join('')
  modal(
    '<div id="trainingPanel"><div class="storeHead"><h1>TRAINING</h1><span>' +
      icon(currency, 4) +
      '<em id="' +
      (stars ? 'starBalance' : 'stockBalance') +
      '">' +
      fmt(balance) +
      '</em></span></div>' +
      '<div class="row" id="skillTabs" role="group" aria-label="Upgrade type"><button class="pixel" type="button" id="learnSkills" aria-pressed="' +
      !stars +
      '">' +
      ticket(3.3) +
      'Skills</button><button class="pixel" type="button" id="learnStars" aria-pressed="' +
      stars +
      '">' +
      icon('star', 3.3) +
      'Star upgrades</button></div>' +
      '<p>' +
      (stars
        ? 'No level limit. Prices double after level 4.'
        : 'Spend trophies to train all your characters.') +
      ' Upgrades last forever.</p><div class="stack">' +
      rows +
      '</div>' +
      '<div class="row">' +
      (stars ? '<button class="pixel" id="starQuests">View quests</button>' : '') +
      '<button class="pixel gold" id="' +
      (stars ? 'okGear' : 'trainDone') +
      '">DONE</button></div></div>',
    back,
    true,
  )
  $('learnSkills').onclick = () => trainingPage(false, back)
  $('learnStars').onclick = () => trainingPage(true, back)
  $(stars ? 'okGear' : 'trainDone').onclick = back
  if (stars) $('starQuests').onclick = records
  document.querySelectorAll('#trainingPanel .lessonRow').forEach((row, i) => {
    const symbol = parts[i][3]
    row.querySelector('.skillArt').append(symbol === 'coin' ? drawIcon('coin') : perkArt(symbol))
    const btn = row.querySelector('button'),
      cost = tuition(levels[i])
    btn.onclick = () => {
      if (!btn.isConnected || btn.disabled || cost == null || cost !== tuition(levels[i])) return
      const top = $('modal').scrollTop
      const refresh = () => {
        trainingPage(stars, back)
        $('modal').scrollTop = top
      }
      const complete = () => {
        levels[i]++
        if (stars) refreshStars()
        save()
        publishTotals()
        refresh()
        $('trainingPanel')
          .querySelectorAll('.lessonRow')
          [i].animate?.([{ background: '#665983' }, { background: '#17142c' }], { duration: 340 })
      }
      if (!stars) return payConfirm(parts[i][0], cost, refresh, complete)
      if ((saved.stars || 0) < cost) return
      btn.disabled = true
      saved.stars -= cost
      fx('pick')
      complete()
    }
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
      '</div><div id="partFocus"><div id="partInfo"></div><button id="purchase" class="pixel gold" hidden></button></div><div id="railLabel">YOUR FOUR DEFENSES</div><div id="belt">' +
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
        index !== -1 ? 'Key ' + (index + 2) : ownedPart(o) ? 'Owned' : '🏆 ' + shortPrice(o.price)
    }
    seats.forEach((b, j) => {
      const o = defense(j + 1)
      b.innerHTML = '<b>' + (j + 2) + '</b><i></i><span>' + o.name + '</span>'
      b.children[1].append(defenseImage(o))
    })
    const owned = choice && ownedPart(choice)
    $('belt').classList.toggle('choose', !!owned)
    $('purchase').hidden = !choice || owned
    $('partInfo').innerHTML = choice
      ? '<em>' + choice.name + '</em> • ' + choice.desc
      : 'Drag a defense to a slot below, or tap both to swap.'
    $('railLabel').textContent = owned
      ? 'Tap a slot or drag here to swap'
      : choice
        ? 'Unlock once, then pick any slot'
        : 'Four defenses • Keys 2, 3, 4 and 5'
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
      name + ' equipped on key ' + (j + 2) + '! Use run coins to place it during a wave.'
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
