// Wave prizes have no price. Each of the 70 pieces drops at most once.
const qualities = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Impossible']
const qualityColor = ['#d2dbeb', '#76ffc1', '#63cfff', '#c098ff', '#ffd45b', '#ff719a', '#acfbff']
const categories = ['Gun skins', 'Kill effects', 'Pets', 'Hats']
const lootNames = ['Gun skin', 'Kill effect', 'Pet', 'Hat']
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
const items6 = slots.flatMap((slot, cat) =>
  Array.from({ length: cat === 3 ? 10 : 20 }, (_, j) => ({
    slot,
    cat,
    id: j + 1,
    key: slot + (j + 1),
    name: cat === 3 ? hatList[j] : sets[j][cat + 4],
    rarity: (cat === 3 ? hatLevels : levels)[j],
  })),
)
const boxes = [
  ['Rooftop', [61, 26, 10, 2.4, 0.5, 0.09, 0.01]],
  ['Ember', [42, 32, 17, 7, 1.7, 0.27, 0.03]],
  ['Glacier', [27, 30, 26, 12, 4, 0.95, 0.05]],
  ['Bloom', [15, 24, 31, 21, 7, 1.9, 0.1]],
  ['Galaxy', [9, 16, 24, 31, 15, 4.75, 0.25]],
  ['Rainbow', [4, 10, 18, 24, 30, 13.5, 0.5]],
  ['Prismatic', [1, 3, 9, 17, 29, 40, 1]],
]
const inventory = account()
inventory.hat ??= 0
inventory.found ??= (inventory.packs || []).flatMap((i) => slots.slice(0, 3).map((k) => k + i))
inventory.boxes ??= Array(7).fill(0)
inventory.clears ??= 0
const collected = (item) => inventory.found.includes(item.key)
function earnCrate(wave) {
  if (G.practice || inventory.found.length + inventory.boxes.reduce((a, b) => a + b, 0) >= 70) {
    G.prize = null
    return
  }
  inventory.clears++
  const rank =
    wave % 15 === 0
      ? 6
      : wave % 10 === 0
        ? 5
        : wave % 5 === 0
          ? 4
          : wave % 3 === 0
            ? 2
            : wave % 2 === 0
              ? 1
              : 0
  const box = min(6, rank + Number(hard))
  inventory.boxes[box]++
  G.prize = boxes[box][0]
}
function chances(index) {
  const groups = qualities.map((_, j) => items6.filter((o) => o.rarity === j && !collected(o)))
  const weights = boxes[index][1].map((w, r) => (groups[r].length ? w : 0))
  const total = weights.reduce((s, w) => s + w, 0)
  return groups.map((group, r) => ({ group, chance: total ? weights[r] / total : 0 }))
}
function oddsText(x) {
  return +(100 * x).toFixed(2) + '%'
}
function vault(index = packIndex) {
  packIndex = index
  const odds = chances(index),
    amount = inventory.boxes[index]
  const choices = boxes
    .map(
      ([n], i) =>
        '<button class="pixel caseBtn ' +
        (i === index ? 'chosen' : '') +
        '" data-box="' +
        i +
        '"><i></i>' +
        n +
        '<em>×' +
        inventory.boxes[i] +
        '</em></button>',
    )
    .join('')
  const oddsRows = odds
    .map(
      ({ group, chance }, r) =>
        '<div style="--q:' +
        qualityColor[r] +
        '"><b>' +
        qualities[r] +
        '</b><span>' +
        (group.length ? group.length + ' hidden' : 'All found') +
        '</span><em>' +
        oddsText(chance) +
        '</em></div>',
    )
    .join('')
  modal(
    '<h1>CRATES</h1><p>Clear a wave to earn a crate. Boss waves and harder modes give better crates.</p><div id="caseBar">' +
      choices +
      '</div><div id="caseView"><div id="bigCase"><i></i><strong>' +
      boxes[index][0] +
      '</strong><button class="gold pixel" id="openPack" ' +
      (!amount || inventory.found.length === 70 ? 'disabled' : '') +
      '>' +
      (inventory.found.length === 70 ? 'Complete' : amount ? 'OPEN ×1' : 'None yet') +
      '</button></div><div id="odds">' +
      oddsRows +
      '</div></div><small>One new item every time. Items in the same rarity have equal chances.</small><button id="toIndex" class="pixel">Open Index • ' +
      inventory.found.length +
      '/70</button>',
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
  $('toIndex').onclick = () => indexDialog(0, () => vault(index))
  $('openPack').onclick = () => openCrate(index)
}
function openCrate(index) {
  if (!inventory.boxes[index]) return
  let r = rand()
  const active = chances(index).filter((v) => v.group.length)
  if (!active.length) return
  const bucket = active.find((v) => (r -= v.chance) <= 0) || active.at(-1)
  const item = one(bucket.group)
  inventory.boxes[index]--
  inventory.found.push(item.key)
  save()
  showBalance()
  modal('<h1>OPENING</h1><div id="reveal"></div><small>Tap the crate to skip</small>')
  const el = $('reveal'),
    screen = surface(214, 132),
    begin = performance.now(),
    chest = crate(index + 1),
    open = crate(index + 1, true)
  el.append(screen)
  fx('start')
  let popped = false
  const finishOpening = () => {
    if (el.isConnected) itemDetails(item, () => vault(index), true)
  }
  el.onclick = finishOpening
  function animate(ts) {
    if (!el.isConnected || $('veil').hidden) return
    let t = (ts - begin) / 1000
    if (t > 1.68) return finishOpening()
    const before = ctx
    target(screen)
    ctx.clearRect(0, 0, 214, 132)
    const q = t < 0.96 ? sets[index][2] : qualityColor[item.rarity]
    glow(107, 65, 44 + t * 29, q + '88')
    const k = clamp((t - 0.96) / 0.7, 0, 1)
    for (let j = 0; j < 22; j++) {
      let a = (TAU * j) / 22 + t * 0.6,
        d = 22 + 24 * abs(sin(t * 2 + j)) + k * 65
      star(107 + cos(a) * d, 66 + sin(a) * d * 0.7, 1 + (j % 3), j % 2 ? q : white)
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
      blit(open, 63, 38, 2)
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
    fx('pick')
    refresh()
  }
  $('lootBack').onclick = back
  refresh()
}
function indexDialog(category = 0, back = closeModal) {
  const list = items6.filter((i) => i.cat === category)
  const cards = list
    .map(
      (item) =>
        '<button class="indexCard pixel" style="--q:' +
        qualityColor[item.rarity] +
        '" ' +
        (collected(item) ? '' : 'disabled') +
        '><i>' +
        (collected(item) ? '' : '?') +
        '</i><span>' +
        (collected(item) ? item.name : 'Hidden') +
        '</span><small>' +
        (inventory[item.slot] === item.id ? 'Equipped' : qualities[item.rarity]) +
        '</small></button>',
    )
    .join('')
  modal(
    '<h1>INDEX • ' +
      inventory.found.length +
      '/70</h1><div class="modes">' +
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
      (category === 2
        ? 'Every pet helps in battle. All hit equally hard.'
        : 'Open crates to reveal items. Tap any item you own to wear it.') +
      '</p><div id="library">' +
      cards +
      '</div><button id="cases" class="pixel">View crates</button>',
    back,
    true,
  )
  document.querySelectorAll('.category').forEach((b, i) => (b.onclick = () => indexDialog(i, back)))
  document.querySelectorAll('.indexCard').forEach((b, j) => {
    const item = list[j]
    if (!collected(item)) return
    const sample = surface(90, 70)
    drawSample(item, sample, 0.32)
    b.firstChild.append(sample)
    b.onclick = () => itemDetails(item, () => indexDialog(category, back))
  })
  $('cases').onclick = () => vault()
}
