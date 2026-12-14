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
]
const levels = [1, 2, 2, 3, 4, 5, 6, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 6]
const hatLevels = [0, 0, 1, 2, 2, 3, 4, 4, 5, 6]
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
]
const prestige = [9500000, 18000000, 35000000]
const items6 = slots.flatMap((slot, cat) =>
  Array.from({ length: cat === 3 ? 10 : cat === 4 ? auraNames.length : 20 }, (_, j) => ({
    slot,
    cat,
    id: j + 1,
    key: slot + (j + 1),
    name: cat === 4 ? auraNames[j] : cat === 3 ? hatList[j] : sets[j][cat + 4],
    rarity: cat === 4 ? min(6, floor(j / 2)) : (cat === 3 ? hatLevels : levels)[j],
    exclusive: cat === 4 ? prestige[j - 14] : 0,
  })),
)
// Each tier draws from the same catalog. A purchase has an exact published
// rarity, quantity and category order. Already owned items never repeat.
const boxes = [
  ['Rooftop', 15000, 1],
  ['Ember', 45000, 1],
  ['Glacier', 120000, 2],
  ['Bloom', 320000, 2],
  ['Galaxy', 750000, 3],
  ['Rainbow', 2000000, 3],
  ['Prismatic', 4500000, 4],
]
const inventory = account()
inventory.aura ??= 0
inventory.hat ??= 0
inventory.found ??= (inventory.packs || []).flatMap((i) => slots.slice(0, 3).map((k) => k + i))
const collected = (item) => inventory.found.includes(item.key)
const bundleItems = (i) =>
  items6.filter((o) => !o.exclusive && o.rarity === i).sort((a, b) => a.id - b.id || a.cat - b.cat)
const bundleNew = (i) => bundleItems(i).filter((o) => !collected(o))
const bundlePrice = (i) => ceil(boxes[i][1] * min(1, bundleNew(i).length / boxes[i][2]))
// Unopened saves from the old version get one fixed, unowned item per voucher.
if (inventory.boxes) {
  let added = 0
  inventory.boxes.forEach((count, i) => {
    for (let n = 0; n < count; n++) {
      const item = bundleNew(i)[0] || items6.find((o) => !collected(o))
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
function vault(index = packIndex, category = -1) {
  packIndex = index
  const price = bundlePrice(index),
    unowned = bundleNew(index)
  const choices = boxes
    .map(
      ([n], i) =>
        '<button class="pixel caseBtn ' +
        (i === index ? 'chosen' : '') +
        '" data-box="' +
        i +
        '"><i></i>' +
        n +
        '<em>' +
        (bundlePrice(i) ? shortPrice(bundlePrice(i)) : 'Owned') +
        '</em></button>',
    )
    .join('')
  const count = min(unowned.length, boxes[index][2])
  const picked = unowned
    .filter((o) => o.cat === category)
    .concat(unowned.filter((o) => o.cat !== category))
    .slice(0, count)
  const tabs = categories
    .map(
      (n, i) =>
        '<button data-pool="' +
        i +
        '" class="pixel ' +
        (category === i ? 'gold' : '') +
        '" ' +
        (unowned.some((o) => o.cat === i) ? '' : 'disabled') +
        '>' +
        n +
        '</button>',
    )
    .join('')
  modal(
    '<div class="storeHead"><h1>CRATES</h1><span>' +
      ticket() +
      '<em id="storeBalance">' +
      fmt(inventory.balance) +
      '</em></span></div><p>Each crate gives a guaranteed rarity. No duplicates.</p><div id="caseBar">' +
      choices +
      '</div><div id="caseView"><div id="bigCase"><i></i><strong>' +
      boxes[index][0] +
      '</strong><button class="gold pixel" id="openPack" ' +
      (!price ? 'disabled' : '') +
      '>' +
      (price ? 'BUY 🏆 ' + fmt(price) : 'Complete') +
      '</button></div><div class="crateRules"><strong style="color:' +
      qualityColor[index] +
      '">' +
      qualities[index] +
      '</strong><p>' +
      (count
        ? count + ' new ' + (count === 1 ? 'item' : 'items') + ' • ' + unowned.length + ' left'
        : 'All items collected') +
      '</p><div class="sealed">' +
      picked.map((o) => '<b>?</b>').join('') +
      '</div><small>Pick a category to collect first. Any extra spots go to other categories.</small><div class="poolTabs">' +
      tabs +
      '</div></div></div><small id="caseNote" role="status">Names and artwork stay hidden until you open the crate.</small><div class="row"><button id="toIndex" class="pixel">Inventory • ' +
      inventory.found.length +
      '/' +
      items6.length +
      '</button><button id="prestige" class="pixel">Elite auras</button></div>',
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
  document
    .querySelectorAll('[data-pool]')
    .forEach((b) => (b.onclick = () => vault(index, category === +b.dataset.pool ? -1 : +b.dataset.pool)))
  $('bigCase').firstChild.append(crate(index + 1))
  $('toIndex').onclick = () => indexDialog()
  $('prestige').onclick = eliteAuras
  $('openPack').onclick = () => {
    if (inventory.balance < price) {
      $('caseNote').textContent = 'Earn ' + fmt(price - inventory.balance) + ' more trophies.'
      fx('deny')
      return
    }
    const back = () => vault(index, category)
    modal(
      '<h1>' +
        boxes[index][0].toUpperCase() +
        '</h1><p>' +
        qualities[index] +
        ' • ' +
        picked.map((o) => lootNames[o.cat]).join(' + ') +
        '</p><p>Spend 🏆 ' +
        fmt(price) +
        '?</p><div class="row"><button id="cancelBox" class="pixel">Cancel</button><button class="pixel gold" id="buyBox">BUY & OPEN</button></div>',
      back,
    )
    $('cancelBox').onclick = back
    $('buyBox').onclick = () => openCrate(index, price, picked)
  }
}
function eliteAuras() {
  const list = items6.filter((o) => o.exclusive)
  modal(
    '<div class="storeHead"><h1>ELITE AURAS</h1><span>' +
      ticket() +
      '<em>' +
      fmt(inventory.balance) +
      '</em></span></div><p>Three permanent styles for your character. Each is sold separately.</p><div class="stack">' +
      list
        .map(
          (item, i) =>
            '<div class="stat"><span>✦ ' +
            (collected(item) ? item.name : 'Elite ' + (i + 1) + ' • ???') +
            '</span><button class="pixel gold" data-elite="' +
            i +
            '">' +
            (collected(item) ? 'View' : '🏆 ' + shortPrice(item.exclusive)) +
            '</button></div>',
        )
        .join('') +
      '</div><p>Cosmetic only. Wear one in Inventory → Auras.</p><button id="cases" class="pixel">Back to crates</button>',
    () => vault(),
  )
  $('cases').onclick = () => vault()
  document.querySelectorAll('[data-elite]').forEach(
    (b, i) =>
      (b.onclick = () => {
        const item = list[i]
        if (collected(item)) return itemDetails(item, eliteAuras)
        payConfirm('Elite aura ' + (i + 1), item.exclusive, eliteAuras, () => {
          inventory.found.push(item.key)
          save()
          publishTotals()
          itemDetails(item, eliteAuras, true)
        })
      }),
  )
}
function openCrate(index, price, fresh) {
  if (!fresh.length || fresh.some(collected) || price !== bundlePrice(index) || !spendTrophies(price))
    return vault(index)
  inventory.found.push(...fresh.map((o) => o.key))
  save()
  publishTotals()
  showBalance()
  if (!$('bag').hidden) refreshBag()
  modal('<h1>OPENING</h1><div id="reveal"></div><small>Tap the crate to skip</small>', closeModal)
  const el = $('reveal'),
    screen = surface(214, 132),
    begin = performance.now(),
    chest = crate(index + 1),
    open = crate(index + 1, true)
  el.append(screen)
  fx('start')
  let popped = false
  const rank = max(...fresh.map((o) => o.rarity)),
    stars = fresh.filter((o) => o.rarity === rank)
  const duration = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0.45 : 1.55 + rank * 0.17
  const finishOpening = () => {
    if (el.isConnected) revealSet(fresh, index)
  }
  el.onclick = finishOpening
  function animate(ts) {
    if (!el.isConnected || $('veil').hidden) return
    let t = (ts - begin) / 1000
    if (t > duration) return finishOpening()
    const before = ctx
    target(screen)
    ctx.clearRect(0, 0, 214, 132)
    const q = t < 0.96 ? sets[index][2] : qualityColor[rank]
    glow(107, 65, 44 + t * 29, q + '88')
    const k = clamp((t - 0.96) / 0.7, 0, 1)
    for (let j = 0; j < 22; j++) {
      let a = (TAU * j) / 22 + t * (0.6 + rank * 0.2),
        d = 22 + 24 * abs(sin(t * 2 + j)) + k * 65
      star(107 + cos(a) * d, 66 + sin(a) * d * 0.7, 1 + (j % 3), j % 2 ? q : white)
    }
    if (rank >= 3) {
      for (let j = 0; j < rank - 1; j++) {
        const a = t * (1 + j * 0.14) + j,
          rx = 34 + j * 7 + k * 36
        ctx.save()
        ctx.translate(107, 63)
        ctx.rotate(a)
        ring(0, 0, rx, rank === 6 ? chroma(7, j) : qualityColor[rank], 0.4 + j * 0.04)
        if (rank > 4) {
          star(-rx, 0, 3, white)
          star(rx, 0, 2, sun)
        }
        ctx.restore()
      }
    }
    if (t < 0.96) {
      ctx.save()
      ctx.translate(107, 70 - abs(sin(t * 10)) * 10)
      ctx.rotate(0.16 * sin(38 * t) * t)
      blit(chest, -44, -38, 2)
      ctx.restore()
    } else {
      if (!popped) {
        popped = true
        fx('goal')
      }
      blit(open, 63, 38 + 29 * k, 2)
      for (let j = 0; j < 13; j++) {
        const a = (j * TAU) / 13
        line(
          107 + cos(a) * k * 62,
          62 + sin(a) * k * 62,
          107 + cos(a) * (k * 47 + 30),
          62 + sin(a) * (k * 47 + 30),
          j % 2 ? q : white,
          2,
        )
      }
      star(107, 55, round(31 * (1 - k)), white)
      if (t > 1.1) {
        const progress = clamp((t - 1.1) / 0.34, 0, 1),
          size = progress * (1 + 0.18 * sin(progress * Math.PI))
        const u = rank === 6 ? chroma(7, floor(t * 10)) : q
        if (rank === 6) {
          for (let side of [-1, 1])
            for (let i = 0; i < 7; i++) {
              const h = 12 + sin(7 * t + i) * 6,
                px = 107 + side * (35 + i * 8)
              const color = chroma(7, i)
              poly(color, px, 69, px + side * 18, 53 - i * 3 - h, px + side * 12, 81 - i * 2, px, 85)
              line(px, 69, px + side * 18, 53 - i * 3 - h, white)
            }
        } else if (rank >= 4)
          for (let side of [-1, 1])
            for (let i = 0; i < rank * 2; i++) {
              let a = i * 0.23 + t * 0.6,
                x = 107 + side * (45 + 24 * sin(a)),
                y = 51 + cos(a) * 44
              if (rank === 5) {
                line(x, y, x + side * 12, y - 9, u, 2)
                line(x + side * 12, y - 9, x + side * 8, y - 17, white)
              }
              star(x, y, 2 + (i % 2), i % 2 ? white : u)
            }
        const piece = stars[floor((t - 1.1) * 3) % stars.length]
        ctx = before
        const sample = surface(90, 70)
        drawSample(piece, sample, t)
        target(screen)
        blit(sample, 107 - size * 45, 55 - size * 35, size)
        label(qualities[rank].toUpperCase(), 107, 20, rank >= 5 ? 21 : 16, u)
        label(piece.name, 107, 117, 15, white)
      }
    }
    ctx = before
    requestAnimationFrame(animate)
  }
  requestAnimationFrame(animate)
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
    ctx.scale(0.76, 0.76)
    finisher(0, 0, id, 0.16 + ((t * 0.8) % 0.57))
    ctx.restore()
  }
  if (cat === 2) paintPet(id, 45, 52, 1.88, t)
  if (cat === 3) drawHat(id, 45, 105, 2, t)
  if (cat === 4) drawAura(id, 45, 53, 0.88, t)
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
      '<button class="gold pixel" id="equipLoot"></button><button class="pixel" id="lootBack">Back</button></div>',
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
function revealSet(items, index) {
  modal(
    '<h1>UNLOCKED!</h1><p>Tap a new item to equip it.</p><div id="library">' +
      items.map(itemCard).join('') +
      '</div><button id="cases" class="pixel gold">🎒 Inventory</button>',
    () => vault(index),
    true,
  )
  paintCards($('modal'), items, () => revealSet(items, index))
  $('cases').onclick = () => indexDialog(items[0].cat)
}
function itemCard(item) {
  const owned = collected(item)
  const set = item.exclusive ? 'Elite' : '???'
  return (
    '<button class="indexCard pixel" style="--q:' +
    qualityColor[item.rarity] +
    '"><i>' +
    (owned ? '' : '?') +
    '</i><span>' +
    (owned ? item.name : set) +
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
      b.onclick = item.exclusive ? eliteAuras : () => vault(item.rarity, item.cat)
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
      '<button id="emptyBag"><i></i><em>Explore crates</em><small>Crates start at 🏆 15,000</small></button>',
    )
    $('emptyBag').firstChild.append(crate(1))
    $('emptyBag').onclick = () => vault(0)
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
      hero(sel, 56, 78, 1.45, time, 1, false, 0.16, 0, 0, inventory.skin)
      if (inventory.hat) drawHat(inventory.hat, 56, 78, 1.45, time)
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
