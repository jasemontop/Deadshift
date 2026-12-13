// The original seven art sets retain their previous equipment IDs.
const sets = [
  ['Neon', 550, '#38ffcb', '#185998', 'Neon rush', 'Sparks', 'Sprout'],
  ['Afterglow', 4400, '#ff8457', '#bd365a', 'Ember', 'Fireburst', 'Fox'],
  ['Glacier', 22500, '#9bdeff', '#496ecc', 'Ice floe', 'Shatter', 'Snow owl'],
  ['Sakura', 95000, '#ffa5d1', '#d24c81', 'Rose silk', 'Petal rain', 'Bunny'],
  ['Galaxy', 475000, '#b694ff', '#472782', 'Milky Way', 'Star swirl', 'Wisp'],
  ['Rainbow', 2100000, '#ffde54', '#eb4b7b', 'Rainbow', 'Color pop', 'Lion'],
  ['Prismatic', 8000000, '#9bffff', '#7056ef', 'Prism', 'Star gems', 'Dragon'],
  ['Pear', 0, '#c2ec65', '#469540', 'Lime', 'Leaf fall', 'Slime'],
  ['Reef', 0, '#ff98bc', '#b74e79', 'Coral', 'Sea foam', 'Jelly'],
  ['Carbon', 0, '#b8d5df', '#435873', 'Steel', 'Bits', 'Byte'],
  ['Lagoon', 0, '#3ddafc', '#226daa', 'Tide', 'Rain', 'Koi'],
  ['Hive', 0, '#ffc42e', '#783629', 'Honey', 'Buzz', 'Bee'],
  ['Dusk', 0, '#a48bff', '#4b3597', 'Midnight', 'Echo', 'Bat'],
  ['Marsh', 0, '#ff80a3', '#bf275e', 'Candy', 'Hearts', 'Axolotl'],
  ['Grove', 0, '#ed7060', '#8a3765', 'Toadstool', 'Spore pop', 'Shroom'],
  ['Dream', 0, '#e18dff', '#6254dd', 'Silk', 'Flutter', 'Moth'],
  ['Orbit', 0, '#ebcaff', '#602ade', 'Saturn', 'Moonfall', 'Comet'],
  ['Storm', 0, '#96fff2', '#375df5', 'Arc light', 'Ice spikes', 'Kirin'],
  ['Sunrise', 0, '#ffda53', '#dd247e', 'Sunrise', 'Meteor', 'Phoenix'],
  ['Void', 0, '#f9fffc', '#362f6b', 'Infinity', 'Star web', 'Seraph'],
]
const slots = ['skin', 'effect', 'pet', 'hat']
let packIndex = 0
function tint(i) {
  return sets[i - 1]?.[2]
}
function petSprite(i, f = 0) {
  return sprite('pet' + i + '.' + f, 30, 29, () => {
    let [, cost, c, d] = sets[i - 1],
      l = white
    if (i > 7) return specialPet(i, f, c, d)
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
const spectra = [
  [],
  ['#40ffdb', '#7eff82', '#22cfff', '#f35cff', '#76faff'],
  ['#ff5634', '#ffb229', '#fff783', '#ff356a'],
  ['#80ffff', '#90bcff', '#e0ffff', '#728cff'],
  ['#ff579b', '#ff78e2', '#fff1ca', '#b384ff'],
  ['#7840ed', '#40d8ff', '#ae70ff', '#fb67cf', '#fff2bf'],
  ['#ff4877', '#ffa022', '#fff966', '#5af5bf', '#459dff', '#d17bff'],
  ['#ff79fb', '#9b65ff', '#57ecff', '#72ffc1', '#fff589', '#ff889a', '#eafffa'],
]
for (let i = 8; i <= 20; i++) {
  const c = sets[i - 1]
  spectra[i] = [
    c[2],
    [
      '#dafb81',
      '#fff5c7',
      '#88f8ff',
      '#5dffea',
      '#ffa549',
      '#f655ff',
      '#fba370',
      '#fff390',
      '#7afbff',
      '#fc6bba',
      '#50f9fc',
      '#ff648c',
      '#65fffb',
    ][i - 8],
    c[3],
    i >= 15 ? '#fff5ff' : c[2],
  ]
}
spectra[20] = ['#fa91ff', '#864cff', '#475cff', '#52fff3', '#f1fffe', '#ffe26a', '#ff87ba']
function chroma(i, offset = 0, phase = floor(time * 8)) {
  const row = spectra[i]
  return row[(phase + offset + row.length * 99) % row.length]
}
function paintPet(i, x, y, scale, t) {
  if (!sets[i - 1]) return
  let yy = y + round(scale * 2.6 * sin(t * 4)),
    c = chroma(i)
  oval(x, y + 5 * scale, 7 * scale, max(1, 2 * scale), '#18122966')
  glow(x, yy - 8 * scale, 16 * scale, c + '83')
  if (levels[i - 1] >= 3 || i === 1) {
    ring(x, yy - 8 * scale, 12 * scale, chroma(i, 2), 0.31)
    for (let k = 0; k < 3; k++) {
      let a = t * 2 + 2.1 * k
      star(x + cos(a) * 13 * scale, yy - 9 * scale + sin(a) * 6 * scale, 2, chroma(i, k))
    }
  }
  stamp(petSprite(i, floor(t * 5) % 2), x, yy, scale)
  if (levels[i - 1] >= 4) {
    for (let k = 0; k < levels[i - 1]; k++) {
      const a = t * 2 + k * 1.65
      star(x + cos(a) * 16 * scale, yy - 10 * scale + sin(a) * 10 * scale, k % 2 ? 2 : 1, chroma(i, k))
    }
  }
  if (i === 7 || i === 5) star(x - scale, yy - 13 * scale, 2, chroma(i, 1))
}
function paintWeapon(img, skin) {
  if (!sets[skin - 1]) return img
  const phase = floor(time * 8) % spectra[skin].length
  const key = 'skin' + skin + '.' + (img._key ?? (img._key = atlas.size)) + '.' + phase
  if (!atlas.has(key)) {
    const d = sets[skin - 1][3]
    atlas.set(
      key,
      make(img.width, img.height, () => {
        blit(img, 0, 0)
        let pix = ctx.getImageData(0, 0, img.width, img.height)
        for (let n = 0; n < pix.data.length; n += 4) {
          let [r, g, b, a] = pix.data.subarray(n, n + 4)
          if (!a || r + g + b < 105 || (r > 195 && g > 120 && b < 155)) continue
          let x = (n / 4) % img.width,
            y = floor(n / 4 / img.width),
            q = floor((x + y * 0.63) / 3)
          let val = chroma(skin, q, phase)
          if (skin > 7) {
            const z = [
              x,
              y + floor(x / 4),
              x + y,
              x - y,
              x % 6,
              x * y,
              abs(y - 8) + x,
              x + y * 3,
              floor(3 * sin(x * 0.6) + y),
              x - y * 2,
              abs(x - y * 2),
              x * 2 + y,
              abs(y - 10) + x,
            ][skin - 8]
            val = chroma(skin, floor(z / (skin === 20 ? 2 : 3)), phase)
            if (skin >= 15 && (x + y + phase * 2) % 7 === 0) val = '#fffdfe'
          }
          if ((x + y + phase * 3) % 13 === 0 || r + g + b > 580) val = '#fffdea'
          else if (x % 7 === 0 || g < 52 || (skin === 5 && (x + y) % 3 !== 1)) val = d
          for (let k = 0; k < 3; k++) pix.data[n + k] = parseInt(val.slice(1 + k * 2, 3 + k * 2), 16)
        }
        ctx.putImageData(pix, 0, 0)
      }),
    )
  }
  return atlas.get(key)
}
function finisher(x, y, i, t) {
  if (!sets[i - 1]) return
  if (i > 7) return rareBurst(x, y, i, t)
  const r = 4 + t * (24 + levels[i - 1] * 9),
    aura = chroma(i)
  glow(x, y, 22 * (1 - t) + 6, aura + '99')
  if (t < 0.55) star(x, y, round(8 - 12 * t), white)
  if (i >= 5) {
    star(x, y, round(22 * (1 - t)), white)
    for (let k = 0; k < 3; k++) ring(x, y, r * (0.45 + k * 0.22), chroma(i, k), i === 5 ? 0.38 : 0.92)
  }
  if (i === 1 || i >= 5) {
    const aspect = i === 5 ? 0.42 : 0.84
    ring(x, y, r, aura, aspect)
    ring(x, y, r * 0.71, chroma(i, 2), aspect)
  }
  for (let j = 0; j < (i >= 5 ? 12 : 8); j++) {
    let a = (j * TAU) / (i >= 5 ? 12 : 8) + (i === 5 ? t * 3.6 : t * 0.84)
    let u = x + cos(a) * r,
      v = y + sin(a) * r * (i === 5 ? 0.54 : 1),
      c = chroma(i, j)
    switch (i) {
      case 1:
        poly(c, u, v - 4, u + 3, v, u, v + 4, u - 3, v)
        box(u, v, 1, 1, white)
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
        oval(u, v + 7 * t, 2, 1, c)
        star(u, v, 1, white)
        break
      case 5:
        line(u, v, x + cos(a - 0.51) * r * 0.77, y + sin(a - 0.51) * r * 0.45, c, 1)
        star(u, v, 3, c)
        break
      case 6:
        line(x + cos(a) * r * 0.64, y + sin(a) * r * 0.64, u, v, c, 2)
        star(u, v, 3, c)
        box(u, v, 1, 1, white)
        break
      case 7:
        poly(c, u, v - 5, u + 3, v, u, v + 5, u - 3, v)
        star(u, v, 2, white)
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
      if (i === 1 || i >= 5) {
        for (let j = 0; j < 8; j++) {
          box(6 + j * 4, y + 1, 4, 3, chroma(i, j, 0))
          box(7 + j * 4, 30, 3, 2, chroma(i, j, 0))
        }
        star(37, 8, 3, '#ffe4fa')
        star(6, 25, 2, c)
      }
      for (let k = 0; k < i; k++) box(22 - (i - 1) * 2 + 4 * k, 27, 2, 2, white)
    }),
  )
}
