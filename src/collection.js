const qualities = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Impossible']
const qualityColor = ['#d2dbeb', '#76ffc1', '#63cfff', '#c098ff', '#ffd45b', '#ff719a', '#acfbff']
const categories = ['Gun skins', 'Kill effects', 'Pets', 'Hats', 'Auras']
const lootNames = ['Gun skin', 'Kill effect', 'Pet', 'Hat', 'Aura']
const hatList = [
  'Sun cap',
  'Sprout hood',
  'Diver',
  'Fox mask',
  'Magician',
  'Moon sail',
  'Neon horns',
  'Cloud ring',
  'Starlight',
  'Event horizon',
  'Icicle diadem',
  'Lava horns',
  'Feather crown',
  'DJ visor',
  'Bloom bonnet',
  'Tide fins',
  'Festival mask',
  'Volt helm',
  'Abyss horns',
  'Celestial diadem',
]
const levels = [1, 2, 2, 3, 4, 5, 6, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 6, 4, 5, 6]
const hatLevels = [0, 0, 1, 2, 2, 3, 4, 4, 5, 6, 4, 5, 6]
const auraNames = [
  'Glow dust',
  'Fireflies',
  'Wild mint',
  'Bubble jet',
  'Fire dance',
  'Blue comet',
  'Lotus veil',
  'Static field',
  'Sun crest',
  'Moon tide',
  'Nova wings',
  'Dark matter',
  'Stardust',
  'Infinity gates',
  'Solar crown',
  'Nebula drake',
  'Aurora rising',
  'Polar lights',
  'Molten orbit',
  'Six wings',
  'Sound check',
  'Firefly grove',
  'Blue current',
  'Lantern parade',
  'Tempest',
  'Crimson eclipse',
  'Prism seraph',
]
levels.push(0, 1, 2, 3, 4, 5, 6)
hatLevels.push(0, 1, 2, 3, 4, 5, 6)
const prestige = [9500000, 18000000, 35000000]
const items6 = slots.flatMap((slot, cat) =>
  Array.from(
    { length: cat === 3 ? hatList.length : cat === 4 ? auraNames.length : sets.length },
    (_, j) => ({
      slot,
      cat,
      id: j + 1,
      key: slot + (j + 1),
      name: cat === 4 ? auraNames[j] : cat === 3 ? hatList[j] : sets[j][cat + 4],
      rarity:
        cat === 4
          ? j >= 20
            ? j - 20
            : j >= 17
              ? j - 13
              : min(6, floor(j / 2))
          : (cat === 3 ? hatLevels : levels)[j],
      directPrice: cat === 4 ? prestige[j - 14] : 0,
    }),
  ),
)
// Free gameplay points only. Every redemption unlocks a new permanent,
// account-bound cosmetic. Items can't be traded or redeemed for points.
const boxes = [
  ['Rooftop', 15000, [70, 22, 6, 1.5, 0.4, 0.09, 0.01]],
  ['Ember', 45000, [54, 28, 12, 4, 1.5, 0.48, 0.02]],
  ['Glacier', 120000, [38, 30, 18, 9, 3.5, 1.45, 0.05]],
  ['Bloom', 320000, [25, 26, 22, 15, 8, 3.9, 0.1]],
  ['Galaxy', 750000, [14, 21, 24, 20, 13, 7.75, 0.25]],
  ['Rainbow', 2000000, [7, 13, 22, 24, 20, 13.5, 0.5]],
  ['Prismatic', 4500000, [3, 7, 16, 25, 27, 21, 1]],
]
const inventory = account()
inventory.aura ??= 0
inventory.hat ??= 0
inventory.found ??= (inventory.packs || []).flatMap((i) => slots.slice(0, 3).map((k) => k + i))
const collected = (item) => inventory.found.includes(item.key)
const crateCatalog = items6
function availableCrate() {
  if (!crateCatalog.some((o) => !collected(o))) return -1
  return boxes.findIndex(([, cost]) => inventory.balance >= cost)
}
function cratePool(index) {
  const groups = qualities.map(() => [])
  for (const o of crateCatalog) if (!collected(o)) groups[o.rarity].push(o)
  const weights = boxes[index][2]
  const sum = groups.slice(0, 6).reduce((n, g, i) => n + (g.length ? weights[i] : 0), 0)
  // Completed rarities drop out. The Impossible share stays fixed while
  // there are items in both the regular and Impossible groups.
  const top = groups[6].length ? (sum ? weights[6] : 100) : 0
  const chances = groups.map((g, i) => (i === 6 ? top : !g.length ? 0 : (weights[i] * (100 - top)) / sum))
  return { groups, chances }
}
function collectCrate(index) {
  const price = boxes[index]?.[1]
  if (!price || readCash(inventory.balance) === null || inventory.balance < price) return null
  const { groups, chances } = cratePool(index)
  let value = rand(100),
    rank = -1
  for (let i = 0; i < chances.length; i++) {
    if (!groups[i].length) continue
    rank = i
    value -= chances[i]
    if (value < 0) break
  }
  if (rank < 0) return null
  const item = one(groups[rank])
  // Save the cosmetic and the new balance in the same profile update.
  inventory.found.push(item.key)
  if (!spendTrophies(price)) {
    inventory.found.pop()
    return null
  }
  return item
}
// Unopened saves from the old version get one fixed, unowned item per voucher.
if (inventory.boxes) {
  let added = 0
  inventory.boxes.forEach((count, i) => {
    for (let n = 0; n < count; n++) {
      const item =
        crateCatalog.find((o) => o.rarity === i && !collected(o)) || crateCatalog.find((o) => !collected(o))
      if (!item) break
      inventory.found.push(item.key)
      added++
    }
  })
  inventory.converted = added
  delete inventory.boxes
  save()
}
const shortPrice = (n) =>
  n >= 1000000 ? +(n / 1000000).toFixed(3) + 'M' : n >= 1000 ? +(n / 1000).toFixed(2) + 'K' : fmt(n)
function refreshCratePrice() {
  const btn = $('openPack')
  if (!btn || !btn.isConnected || $('veil').hidden || btn.dataset.complete) return
  const price = boxes[+btn.dataset.index][1]
  const need = max(0, price - inventory.balance)
  btn.disabled = need > 0
  $('caseNote').hidden = !need
  $('shortBy').textContent = fmt(need)
  $('storeBalance').textContent = fmt(inventory.balance)
}
function vault(index = 0) {
  const { groups, chances } = cratePool(index)
  const complete = groups.every((group) => !group.length)
  const [title, cost] = boxes[index]
  const choices = boxes
    .map(
      ([name, price], i) =>
        '<button class="pixel caseBtn ' +
        (i === index ? 'chosen' : '') +
        '" aria-pressed="' +
        (i === index) +
        '" data-box="' +
        i +
        '"><i></i>' +
        name +
        '<em>' +
        ticket(2.15) +
        shortPrice(price) +
        '</em></button>',
    )
    .join('')
  const odds = chances
    .map(
      (chance, i) =>
        '<div style="--q:' +
        qualityColor[i] +
        '"><b>' +
        qualities[i] +
        '</b><span><i style="width:' +
        chance +
        '%"></i></span><em>' +
        (groups[i].length ? +chance.toFixed(2) + '%' : 'Done') +
        '</em></div>',
    )
    .join('')
  modal(
    '<div class="storeHead" id="caseHeader"><h1>CRATES</h1><span>' +
      ticket(3.6) +
      '<em id="storeBalance">' +
      fmt(inventory.balance) +
      '</em></span></div><div id="caseBar">' +
      choices +
      '</div><div id="caseView"><div id="bigCase"><i></i><strong>' +
      title +
      '</strong><button class="gold pixel" id="openPack" data-index="' +
      index +
      '" ' +
      (complete ? 'disabled data-complete="1"' : '') +
      '>' +
      (complete ? 'COMPLETE' : 'OPEN ' + ticket(3) + fmt(cost)) +
      '</button></div><div id="odds" aria-label="Rarity chances">' +
      odds +
      '</div></div><div id="caseNote" hidden>Need ' +
      ticket(2.7) +
      '<span id="shortBy"></span> more</div>',
    closeModal,
    true,
  )
  document.querySelectorAll('.caseBtn').forEach((b, i) => {
    b.firstChild.append(crate(i + 1))
    b.onclick = () => {
      fx('pick')
      vault(i)
    }
  })
  $('bigCase').firstChild.append(crate(index + 1))
  refreshCratePrice()
  $('openPack').onclick = (e) => {
    if (!e.currentTarget.isConnected || e.currentTarget.disabled || $('veil').hidden) return
    e.currentTarget.disabled = true
    openCrate(index)
  }
}
function eliteAuras() {
  const list = items6.filter((o) => o.directPrice)
  modal(
    '<div class="storeHead"><h1>ELITE AURAS</h1><span>' +
      ticket() +
      '<em>' +
      fmt(inventory.balance) +
      '</em></span></div><p>These auras also appear in every crate.</p><div class="stack">' +
      list
        .map(
          (item, i) =>
            '<div class="stat"><span>✦ ' +
            (collected(item) ? item.name : 'Elite ' + (i + 1) + ' • ???') +
            '</span><button class="pixel gold" data-elite="' +
            i +
            '">' +
            (collected(item) ? 'View' : '🏆 ' + shortPrice(item.directPrice)) +
            '</button></div>',
        )
        .join('') +
      '</div><p>Cosmetic only. Wear one in Inventory → Auras.</p><button id="cases" class="pixel">Back</button>',
    closeModal,
  )
  $('cases').onclick = closeModal
  document.querySelectorAll('[data-elite]').forEach(
    (b, i) =>
      (b.onclick = () => {
        const item = list[i]
        if (collected(item)) return itemDetails(item, eliteAuras)
        payConfirm('Elite aura ' + (i + 1), item.directPrice, eliteAuras, () => {
          inventory.found.push(item.key)
          save()
          publishTotals()
          itemDetails(item, eliteAuras, true)
        })
      }),
  )
}
function openCrate(index) {
  const piece = collectCrate(index)
  if (!piece) return vault(index)
  if (!$('bag').hidden) refreshBag()
  rollCrate(index, piece)
}
function drawSample(item, canvas, t) {
  const old = ctx
  target(canvas)
  const { id, cat, rarity } = item
  ctx.clearRect(0, 0, 90, 70)
  glow(45, 35, 31, qualityColor[rarity] + '42')
  if (cat === 0) {
    stamp(paintWeapon(gunSprite([4, 2, 5, 7, 6][id % 5]), id), 24, 56, 2, 1, -0.47)
    star(66, 19, 3, chroma(id))
  }
  if (cat === 1) {
    ctx.save()
    ctx.translate(45, 35)
    const k = id >= 24 ? 0.56 : 0.76
    ctx.scale(k, k)
    finisher(0, 0, id, 0.16 + ((t * 0.8) % 0.57))
    ctx.restore()
  }
  if (cat === 2) paintPet(id, 45, 54, id >= 24 ? 1.33 : 1.88, t)
  if (cat === 3) drawHat(id, 45, id >= 14 ? 97 : 105, id >= 14 ? 1.36 : 2, t, 0)
  if (cat === 4) drawAura(id, 45, id >= 21 ? 49 : 53, id >= 21 ? 0.49 : 0.88, t)
  ctx = old
}
function itemDetails(item, back, first = false) {
  const q = qualityColor[item.rarity]
  modal(
    '<h1>' +
      (first ? 'NEW ITEM!' : lootNames[item.cat].toUpperCase()) +
      '</h1><div class="stack itemView" style="--q:' +
      q +
      '"><i id="modelView"></i><strong>' +
      item.name +
      '</strong><span>' +
      qualities[item.rarity] +
      ' • ' +
      lootNames[item.cat] +
      '</span>' +
      (item.cat === 2 ? '<small>All pets deal the same light damage.</small>' : '') +
      '<button class="gold pixel" id="equipLoot"></button><button class="pixel" id="lootBack">' +
      (first ? 'Done' : 'Back') +
      '</button></div>',
    back,
  )
  const model = surface(90, 70)
  $('modelView').append(model)
  function paint() {
    if (model.isConnected && !$('veil').hidden) {
      drawSample(item, model, time)
      requestAnimationFrame(paint)
    }
  }
  paint()
  const equipped = () => inventory[item.slot] === item.id
  const btn = $('equipLoot')
  function refresh() {
    btn.textContent = equipped() ? 'UNEQUIP' : 'EQUIP'
  }
  btn.onclick = () => {
    inventory[item.slot] = equipped() ? 0 : item.id
    save()
    publishTotals()
    fx('pick')
    refresh()
    if (!$('bag').hidden) refreshBag()
  }
  $('lootBack').onclick = back
  refresh()
}
function itemCard(item) {
  const owned = collected(item)
  return (
    '<button class="indexCard pixel" style="--q:' +
    qualityColor[item.rarity] +
    '"><i>' +
    (owned ? '' : '?') +
    '</i><span>' +
    (owned ? item.name : '???') +
    '</span><small>' +
    (inventory[item.slot] === item.id ? 'Equipped' : qualities[item.rarity]) +
    '</small></button>'
  )
}
function paintCards(root, items, back) {
  root.querySelectorAll('.indexCard').forEach((b, j) => {
    const item = items[j]
    b.style.animationDelay = min(j, 9) * 32 + 'ms'
    if (!collected(item)) {
      b.classList.add('locked')
      b.onclick = () => vault()
      return
    }
    const sample = surface(90, 70)
    drawSample(item, sample, 0.32)
    b.firstChild.append(sample)
    b.onclick = () => itemDetails(item, back)
  })
}
function showIndex(category = 0) {
  const list = items6.filter((item) => item.cat === category).sort((a, b) => a.rarity - b.rarity)
  const count = list.filter(collected).length
  modal(
    '<h1>INDEX</h1><div class="modes">' +
      categories
        .map(
          (s, i) =>
            '<button class="pixel mode ' +
            (i === category ? 'active' : '') +
            '" data-ix="' +
            i +
            '">' +
            s +
            '</button>',
        )
        .join('') +
      '</div><p>' +
      count +
      ' / ' +
      list.length +
      ' collected • ' +
      inventory.found.length +
      ' / ' +
      items6.length +
      ' total</p><div id="library">' +
      list.map(itemCard).join('') +
      '</div><button class="pixel" id="cases">🎒 Inventory</button>',
    closeModal,
    true,
  )
  document.querySelectorAll('[data-ix]').forEach((b) => (b.onclick = () => showIndex(+b.dataset.ix)))
  paintCards($('modal'), list, () => showIndex(category))
  $('cases').onclick = () => indexDialog(category)
}
function indexDialog(category = 0) {
  closeModal()
  town.cat = category
  setTab('inventory')
}
function refreshBag() {
  const category = town.cat || 0,
    list = items6.filter((i) => i.cat === category && collected(i)).sort((a, b) => b.rarity - a.rarity)
  const scroll = $('shelf')?.scrollTop || 0
  html(
    'bag',
    '<aside id="fitting"><div id="avatarCard"></div><em>' +
      heroes[sel].name +
      '</em><div id="wearing">' +
      slots
        .map(
          (slot, i) =>
            '<button class="pixel" data-wear="' +
            i +
            '"><small>' +
            lootNames[i] +
            '</small><span>' +
            (items6.find((o) => o.slot === slot && inventory[slot] === o.id)?.name || 'Default') +
            '</span></button>',
        )
        .join('') +
      '</div></aside><div id="collectionPane"><div class="row"><h1>🎒 INVENTORY</h1><em>' +
      inventory.found.length +
      '/' +
      items6.length +
      '</em><button id="seeIndex" class="pixel">Index</button><button id="seeCrates" class="pixel">Crates</button>' +
      dismissButton('exitBag', 'Close inventory') +
      '</div><div class="modes">' +
      categories
        .map(
          (s, i) =>
            '<button class="pixel mode category ' +
            (category === i ? 'active' : '') +
            '">' +
            s +
            '</button>',
        )
        .join('') +
      '</div><p>' +
      (inventory.converted
        ? inventory.converted + ' old crates converted into new items. '
        : !list.length
          ? 'Your first cosmetics come from the Crates stand.'
          : category === 2
            ? 'Every pet helps in battle. All hit equally hard.'
            : 'Tap a piece to equip or remove it. Check Index for missing pieces.') +
      '</p><div id="shelf">' +
      list.map(itemCard).join('') +
      '</div><button id="bagBelt" class="pixel"><em>Defenses</em><span></span><strong>Edit</strong></button></div>',
  )
  if (!list.length) {
    html(
      'shelf',
      '<button id="emptyBag"><i></i><em>Explore crates</em><small>Use your trophies</small></button>',
    )
    $('emptyBag').firstChild.append(crate(1))
    $('emptyBag').onclick = () => vault()
  }
  if (category === 4) {
    $('shelf').insertAdjacentHTML(
      'beforeend',
      '<button id="eliteEntry" class="pixel">✦ Elite auras</button>',
    )
    $('eliteEntry').onclick = eliteAuras
  }
  const rail = $('bagBelt')
  for (const key of belt) rail.querySelector('span').append(defenseImage(partFor(key)))
  rail.onclick = () => workshop()
  const model = surface(112, 93)
  $('avatarCard').append(model)
  let last = -1
  function renderPreview() {
    if (!model.isConnected || $('bag').hidden || !inTown()) return
    if (time - last > 0.045) {
      last = time
      const before = ctx
      target(model)
      box(0, 0, 112, 93, grad(0, 92, '#211644', '#463067', '#211737'))
      for (let i = 0; i < 24; i++)
        star(
          (i * 43) % 112,
          (i * 73) % 80,
          sin(i + time * 3) > 0.8 ? 1 : 0,
          i % 3 === 0 ? '#ffdf97' : '#c1a6fa',
        )
      glow(56, 61, 43, heroes[sel].color + '44')
      oval(56, 81, 40, 10, ink)
      oval(56, 79, 39, 9, '#493e72')
      ring(56, 79, 36, heroes[sel].color, 0.2)
      if (inventory.effect && (time * 0.72) % 1.3 < 1) {
        ctx.save()
        ctx.translate(56, 48)
        ctx.scale(0.62, 0.62)
        finisher(0, 0, inventory.effect, (time * 0.72) % 1.3)
        ctx.restore()
      }
      drawAura(inventory.aura, 56, 78, 1.28, time)
      hero(
        sel,
        56,
        78,
        sel >= 27 ? 0.68 : sel >= 21 ? 1.12 : 1.45,
        time,
        1,
        false,
        0.16,
        0,
        0,
        inventory.skin,
      )
      if (inventory.hat) drawHat(inventory.hat, 56, 78, sel >= 27 ? 0.68 : sel >= 21 ? 1.12 : 1.45, time)
      if (inventory.pet) paintPet(inventory.pet, 21, 74, 1, time)
      ctx = before
    }
    requestAnimationFrame(renderPreview)
  }
  renderPreview()
  $('wearing')
    .querySelectorAll('button')
    .forEach(
      (b, i) =>
        (b.onclick = () => {
          town.cat = i
          fx('pick')
          refreshBag()
          $('shelf').scrollTop = 0
        }),
    )
  $('bag')
    .querySelectorAll('.category')
    .forEach(
      (b, i) =>
        (b.onclick = () => {
          town.cat = i
          fx('pick')
          refreshBag()
          $('shelf').scrollTop = 0
        }),
    )
  $('exitBag').onclick = exitTownScreen
  $('seeCrates').onclick = () => vault()
  $('seeIndex').onclick = () => showIndex(category)
  paintCards($('bag'), list, closeModal)
  $('shelf').scrollTop = scroll
  if (inventory.converted) {
    delete inventory.converted
    save()
  }
}
