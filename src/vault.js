// All purchases have fixed contents and use only coins earned by playing.
const sets = [
  ['Harbor', 2500, '#38eac9', '#146f9f', 'Sea glass', 'Bubbles', 'Sprout'],
  ['Afterglow', 12500, '#ff8457', '#bd365a', 'Ember', 'Fireburst', 'Fox'],
  ['Glacier', 50000, '#9bdeff', '#496ecc', 'Ice floe', 'Shatter', 'Snow owl'],
  ['Sakura', 200000, '#ffa5d1', '#d24c81', 'Rose silk', 'Petal rain', 'Bunny'],
  ['Specter', 750000, '#c284ff', '#6439be', 'Amethyst', 'Rift', 'Wisp'],
  ['Solar', 2400000, '#ffde54', '#f77824', 'Sun metal', 'Starfall', 'Lion'],
  ['Zenith', 8000000, '#f9ffff', '#7056ef', 'Aurora', 'Supernova', 'Dragon'],
]
const slots = ['skin', 'effect', 'pet']
let packIndex = 0
function tint(i) {
  return sets[i - 1]?.[2]
}
function petSprite(i, f = 0) {
  return sprite('pet' + i + '.' + f, 30, 29, () => {
    let [, cost, c, d] = sets[i - 1],
      l = white
    if (i === 1) {
      line(0, -11, -3, -18, d, 2)
      oval(-4, -18, 3, 2, '#8beb58')
      oval(2, -16, 3, 2, '#bbf570')
    }
    if (i === 2) {
      poly(c, -4, -2, -11, -2, -13, -12, -7, -7)
      box(-13, -12, 3, 5, l)
    }
    if (i === 5) {
      poly(d, -7, -3, -2, 1, 1, -2, 5, 0, 7, -4)
      star(9, -14 + f, 2, c)
    }
    if (i === 6) for (let k = 0; k < 10; k++) oval(7 * sin(k * 0.63), -7 + 7 * cos(k * 0.63), 3, 3, d)
    for (let side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      if (i === 2 || i === 3 || i === 7) {
        poly(d, 2, -11, 8, -19, 8, -9)
        poly(c, 4, -11, 7, -16, 7, -10)
      }
      if (i === 4) {
        oval(4, -16, 2, 6, d)
        oval(4, -16, 1, 5, c)
      }
      if (i === 3 || i === 7) {
        poly(d, 5, -8, 13, -14 + f * 4, 11, -5, 6, -3)
        line(6, -7, 12, -12 + f * 4, c)
      }
      ctx.restore()
    }
    oval(0, -7, 7, 6, d)
    oval(0, -8, 6, 5, c)
    if (i === 5) oval(0, -7, 5, 4, ink)
    for (let x of [-4, 2]) {
      if (i === 3) oval(x + 1, -7, 3, 3, white)
      box(x, -9, 2, 4, i === 5 ? white : ink)
      box(x, -9, 1, 1, i === 5 ? c : white)
      if (i === 7) box(x, -16, 2, 5, '#ffda45')
    }
    box(-1, -5, 2, 1, i === 3 ? sun : d)
    box(-3, -12, 3, 1, white)
  })
}
function paintPet(i, x, y, scale, t) {
  if (!i) return
  let yy = y + round(scale * 2 * sin(t * 4))
  oval(x, y + 5 * scale, 7 * scale, max(1, 2 * scale), '#18122966')
  stamp(petSprite(i, floor(t * 5) % 2), x, yy, scale)
}
function paintWeapon(img, skin) {
  if (!skin) return img
  const key = 'skin' + skin + '.' + (img._key ?? (img._key = atlas.size))
  if (!atlas.has(key)) {
    const [, cost, c, d] = sets[skin - 1]
    atlas.set(
      key,
      make(img.width, img.height, () => {
        blit(img, 0, 0)
        let pix = ctx.getImageData(0, 0, img.width, img.height)
        for (let n = 0; n < pix.data.length; n += 4) {
          let [r, g, b, a] = pix.data.subarray(n, n + 4)
          if (!a || r + g + b < 104 || (r > 195 && g > 120 && b < 155)) continue
          let x = (n / 4) % img.width
          let val = r + g + b > 520 ? '#fffdea' : x % 6 === 0 || g < 58 ? d : c
          for (let k = 0; k < 3; k++) pix.data[n + k] = parseInt(val.slice(1 + k * 2, 3 + k * 2), 16)
        }
        ctx.putImageData(pix, 0, 0)
      }),
    )
  }
  return atlas.get(key)
}
function finisher(x, y, i, t) {
  let c = tint(i),
    r = 4 + t * (i === 7 ? 37 : 22)
  if (i === 5 || i === 7) {
    ring(x, y, r, c, i === 5 ? 0.48 : 1)
    ring(x, y, r * 0.7, i === 5 ? '#aa89ff' : sun)
  }
  for (let j = 0; j < 8; j++) {
    let a = (j * TAU) / 8 + (i === 4 ? t * 1.3 : t * 0.4),
      u = x + cos(a) * r,
      v = y + sin(a) * r
    switch (i) {
      case 1:
        ring(u, v - t * 9, 2 + (j % 3), c)
        break
      case 2:
        line(u, v - 8 * t, u + cos(a) * 6, v - 5 * t, c, 2)
        box(u, v, 2, 2, sun)
        break
      case 3:
        line(u, v, u + cos(a) * 5, v + sin(a) * 6, c, 2)
        box(u, v, 1, 1, white)
        break
      case 4:
        oval(u, v + 7 * t, 2, 1, j % 2 ? c : '#fff3ec')
        break
      case 5:
        star(u, v, 2, c)
        break
      case 6:
        star(u, v - 9 * t, 3, c)
        box(u, v - 9 * t, 1, 1, white)
        break
      case 7:
        star(u, v, 4, sets[j % 7][2])
        break
    }
  }
}
function crate(i, opened = false) {
  let [, cost, c, d] = sets[i - 1]
  return outline(
    make(44, 38, () => {
      glow(22, 18, 20, c + '55')
      box(5, 14, 34, 20, d)
      box(7, 15, 30, 16, '#2d2647')
      box(8, 18, 28, 10, d)
      for (let x of [7, 32]) {
        box(x, 14, 5, 19, c)
        box(x, 16, 1, 15, white)
      }
      box(7, 30, 30, 2, c)
      let y = opened ? 2 : 8
      box(5, y, 34, 9, d)
      box(6, y, 32, 4, c)
      box(8, y, 27, 1, white)
      box(6, y + 7, 32, 2, ink)
      if (opened) {
        box(7, 13, 30, 3, '#fffad2')
        star(22, 11, 6, white)
      }
      box(17, 15, 10, 10, ink)
      poly(c, 22, 15, 27, 20, 22, 25, 17, 20)
      star(22, 20, 1, white)
      for (let k = 0; k < i; k++) box(22 - (i - 1) * 2 + 4 * k, 27, 2, 2, white)
    }),
  )
}
function vault(index = packIndex, reveal = false) {
  packIndex = index
  let i = index + 1,
    lib = account(),
    [name, cost, c, d, ...names] = sets[index],
    own = lib.packs.includes(i)
  let left =
    '<div id="packList">' +
    sets
      .map(
        ([n, v, col], j) =>
          '<button style="--accent:' +
          col +
          '" class="pixel pack ' +
          (index === j ? 'active' : '') +
          '" data-pack="' +
          j +
          '"><i></i><div>' +
          n +
          '<small>' +
          (lib.packs.includes(j + 1) ? 'Owned' : ticket(2.15) + fmt(v)) +
          '</small></div></button>',
      )
      .join('') +
    '</div>'
  let cards = slots
    .map(
      (s, j) =>
        '<button id="slot' +
        j +
        '" class="pixel slot" ' +
        (own ? '' : 'disabled') +
        '><i></i><small>' +
        ['Gun skin', 'Kill effect', 'Pet'][j] +
        '</small>' +
        names[j] +
        (own ? '<em>' + (lib[s] === i ? 'Equipped' : 'Equip') + '</em>' : '') +
        '</button>',
    )
    .join('')
  modal(
    shopHeader(1) +
      '<div id="vaultGrid">' +
      left +
      '<div id="packDetail" style="--accent:' +
      c +
      '"><div id="chest" class="' +
      (reveal ? 'reveal' : '') +
      '"></div><div class="packTitle">' +
      name.toUpperCase() +
      ' CRATE</div><div class="row">' +
      cards +
      '</div>' +
      (own
        ? '<p>Tap an item to equip or remove it.</p>'
        : '<button id="openPack" class="pixel gold" ' +
          (lib.balance < cost ? 'disabled' : '') +
          '>Get all 3 ' +
          ticket(3.15) +
          fmt(cost) +
          '</button><small>All three items are included.</small>') +
      '</div></div><small>Collect trophy points during any run. Each one adds a Win Coin.</small>',
    closeModal,
    true,
  )
  storeButtons()
  $('chest').append(crate(i, own))
  document.querySelectorAll('.pack').forEach((b, j) => {
    b.firstChild.append(crate(j + 1))
    b.onclick = () => {
      fx('pick')
      vault(j)
    }
  })
  slots.forEach((s, j) => {
    let btn = $('slot' + j)
    let model = make(58, 43, () => {
      if (!j) stamp(paintWeapon(gunSprite(4), i), 12, 36, 1.6, 1, -0.47)
      if (j === 1) finisher(29, 22, i, 0.32)
      if (j === 2) stamp(petSprite(i, 1), 29, 39, 1.68)
    })
    btn.firstChild.append(model)
    btn.onclick = () => {
      if (!own) return
      lib[s] = lib[s] === i ? 0 : i
      save()
      fx('pick')
      vault(index)
    }
  })
  if (!own)
    $('openPack').onclick = () => {
      if (lib.balance < cost || lib.packs.includes(i)) return
      lib.balance -= cost
      lib.packs.push(i)
      for (let s of slots) lib[s] = i
      showBalance()
      save()
      fx('goal')
      vault(index, true)
    }
}
