/* SIM START */
const kinds = [
  ['Walker', 21, 22, 10, 10, '#84bf68', '#498455', '#bced85'],
  ['Runner', 14, 50, 8, 8, '#db7e83', '#904269', '#ffc091'],
  ['Spitter', 32, 19, 10, 12, '#78c5aa', '#39857b', '#c8ff92'],
  ['Crusher', 92, 15, 15, 18, '#77b15a', '#386255', '#b7d859'],
  ['Splitter', 39, 24, 11, 12, '#b592d8', '#77509e', '#f3caff'],
  ['Fuse', 25, 33, 9, 16, '#ef995d', '#9f4057', '#ffd980'],
  ['King Rot', 650, 18, 23, 21, '#9263ad', '#553678', '#dc89df'],
  ['Warden', 880, 21, 24, 24, '#3b95bd', '#254a76', '#94dde5'],
  ['Hellhound', 1200, 25, 23, 25, '#df693e', '#91345c', '#ffc062'],
  ['Nightfall', 1650, 26, 25, 26, '#c53768', '#5e2358', '#fa8898'],
  ['Skater', 18, 55, 9, 8, '#fbb94f', '#a44554', '#ffe489'],
  ['Lancer', 49, 27, 10, 16, '#638ad5', '#343960', '#96e4ff'],
  ['Medic', 58, 24, 10, 9, '#6ef5b2', '#238075', '#b4ffcb'],
  ['Wrecker', 72, 33, 10, 15, '#d3945a', '#944152', '#fec281'],
  ['Blink', 42, 34, 9, 12, '#8b84e9', '#39307e', '#8effff'],
  ['Siren', 54, 27, 10, 14, '#cb5caa', '#643464', '#faaaef'],
  ['Caller', 108, 17, 11, 12, '#925ac9', '#56287d', '#ff90fc'],
  ['Oracle', 66, 24, 10, 17, '#e6507d', '#9b2255', '#ffce5b'],
]
/* SIM END */
function monster(id, f) {
  return sprite('z' + id + '.' + f, 52, 57, () => {
    let [, , , , , g, b, c] = kinds[id],
      arm = id === 3 || isBoss(id),
      boss = isBoss(id),
      k = [-2, -1, 1, 2, 2, 1, -1, -2][f],
      h = f % 4 < 2 ? -1 : 0,
      m = arm ? 1 : 0
    for (let d of [-1, 1]) {
      let x = d * (m ? 5 : 3) + d * k - 2
      box(x, -7, 4, 7, '#35314a')
      box(x, -5, 3, 3, b)
      box(x - 1, -2, 6, 3, '#2d273c')
      box(x, -2, 4, 2, '#5c5060')
    }
    ctx.translate(0, h)
    let top = arm ? -24 : -16
    if (arm) {
      oval(0, -16, 13, 10, b)
      oval(-1, -16, 12, 8, g)
      box(-8, -12, 17, 7, boss ? '#573646' : '#354175')
      for (let d of [-1, 1]) {
        let x = d * 12,
          u = round(d * k * 1.3)
        oval(x, -17, 6, 7, b)
        oval(x, -18, 5, 6, g)
        box(x - 2, -22, 4, 1, c)
        oval(x + u, -10, 5, 6, b)
        oval(x + u, -11, 4, 5, g)
        box(x - 3 + u, -8, 7, 4, b)
        for (let i = 0; i < 3; i++) box(x + u - 3 + 3 * i, -7, 2, 4, g)
        if (!boss) {
          box(d * 6 - 1, -21, 3, 13, '#32416d')
          box(d * 6, -20, 1, 11, '#6476a2')
          box(d * 6 - 1, -12, 2, 2, '#e9b04e')
        } else {
          box(x - 5, -11, 10, 4, '#312244')
          box(x - 5, -11, 10, 1, '#be824b')
          box(x - 1, -10, 2, 2, '#e7ab50')
        }
      }
      if (boss) {
        box(-9, -11, 18, 3, '#31213d')
        box(0, -11, 4, 3, '#fbb65d')
        line(-5, -17, 1, -15, b)
        line(1, -15, 7, -17, b)
      } else box(-4, -12, 9, 5, '#506195')
    } else {
      let cloth = ['#75819c', '#933e52', '#43425d', '#293953', '#894879', '#b76e40'][id] || b
      box(-5, -16, 10, 10, '#353149')
      box(-5, -15, 10, 7, cloth)
      box(-4, -14, 5, 5, '#ffffff30')
      box(-5, -10, 3, 2, g)
      box(-3, -7, 2, 2, cloth)
      box(3, -8, 2, 2, cloth)
      if (id === 1) {
        box(3, -13, 4, 7, '#9b3e45')
        box(-7, -13, 3, 5, '#733150')
      }
      let lift = round(k / 2)
      box(3, -14 + lift, 9, 4, b)
      box(4, -14 + lift, 8, 2, g)
      line(-5, -12, -2, -10 - lift, '#242036', 5)
      line(-5, -13, -2, -11 - lift, cloth, 4)
      box(0, -11 - lift, 8, 4, ink)
      box(0, -11 - lift, 8, 3, b)
      box(0, -11 - lift, 6, 2, g)
      box(6, -11 - lift, 3, 1, g)
    }
    ctx.translate(k < 0 ? -1 : 0, top)
    if (boss) ctx.scale(1.25, 1.25)
    oval(1, -6, 8, 8, b)
    box(-5, -9, 14, 10, b)
    oval(1, -7, 8, 7, g)
    box(-4, -9, 13, 8, g)
    box(-5, -9, 2, 6, b)
    box(-3, -13, 6, 1, c)
    box(-5, -12, 3, 1, c)
    box(-5, -11, 2, 1, c)
    box(-7, -5, 2, 3, b)
    box(-7, -5, 1, 2, g)
    box(-4, -8, 1, 1, b)
    box(-2, -9, 1, 1, b)
    let eye = boss ? '#ffef51' : '#ff6161'
    for (let x of [-2, 6]) {
      box(x - 1, -6, 5, 4, b)
      box(x, -5, 3, 2, eye)
      box(x, -5, 2, 1, boss ? '#fffcd8' : '#ffad82')
      if (boss || id == 1) line(x - 1, -7, x + 3, -6 + (x < 0 ? 1 : -2), ink, 1)
    }
    box(2, -2, 4, 1, b)
    box(3, -2, 1, 1, '#39243f')
    if (arm || id === 1) {
      box(0, -2, 7, 3, '#412339')
      box(1, -2, 1, 1, white)
      box(5, -2, 1, 1, white)
      box(3, 0, 2, 1, '#f47b78')
    }
    if (id === 1) {
      line(-1, -12, -6, -17, '#6b294b', 3)
      line(0, -13, -3, -18, '#e13753', 3)
      box(1, -17, 2, 5, '#e64e5b')
    }
    if (id === 2) {
      oval(4, -1, 6, 4, '#253341')
      for (let x of [0, 7]) {
        oval(x, -1, 3, 3, b)
        oval(x, -2, 2, 2, g)
      }
      box(3, -2, 3, 4, '#b3ff34')
      box(4, -1, 1, 2, '#fff864')
    }
    if (id === 4) {
      for (let [x, y] of [
        [-5, -13],
        [0, -14],
        [4, -12],
      ]) {
        oval(x, y, 3, 3, b)
        oval(x, y - 1, 2, 2, c)
        box(x - 1, y - 2, 2, 1, white)
      }
    }
    if (id === 5) {
      box(-6, -10, 15, 3, '#652840')
      box(-1, -12, 7, 6, ink)
      box(1, -11, 3, 4, f % 4 < 2 ? '#ffe059' : '#fe4040')
    }
    if (id > 9) specialLook(id, f, c)
    if (boss) {
      for (let d of [-1, 1]) {
        ctx.save()
        ctx.scale(d, 1)
        poly('#623558', 6, -9, 6, -14, 12, -20, 11, -14, 9, -9)
        poly(id === 9 ? '#ff743c' : '#fedb95', 7, -10, 7, -14, 11, -19, 10, -14, 9, -11)
        box(8, -15, 1, 3, '#fff5c6')
        ctx.restore()
      }
      if (id == 6 || id === 9) {
        box(-4, -16, 10, 4, '#e29130')
        for (let x of [-4, 0, 4]) box(x, -18, 2, 4, '#fff065')
        box(-4, -15, 10, 1, '#ffdc47')
        box(0, -15, 2, 2, '#f14751')
      }
      if (id === 7) {
        box(-6, -12, 16, 6, '#253553')
        box(-4, -11, 13, 3, '#7487a9')
        box(-4, -5, 14, 1, '#ff564f')
      }
      if (id === 8) {
        box(-8, -11, 15, 3, '#f7ae41')
        box(-8, -9, 3, 6, '#edcc73')
      }
    }
  })
}
const footShadows = new Map()
function zombie(z) {
  let { x, y, id, dir, scale: s } = z
  const sw = round(z.r + 1),
    sh = round(4 * s),
    key = sw * 100 + sh
  let shadow = footShadows.get(key)
  if (!shadow) {
    shadow = make(2 * sw + 1, 2 * sh + 1, () => oval(sw, sh, sw, sh, '#221b3466'))
    footShadows.set(key, shadow)
  }
  ctx.drawImage(shadow, screenPixel(x) - sw, screenPixel(y) + 2 - sh)
  if (z.nest) {
    let im = sprite('nest', 52, 51, () => {
      for (let [x, y, r] of [
        [-13, -7, 9],
        [12, -6, 9],
        [2, -18, 15],
        [-6, -5, 8],
        [6, -6, 7],
      ]) {
        oval(x, y, r, r, '#5a236f')
        oval(x, y - 2, r - 1, r - 2, '#ae4295')
        oval(x + 1, y - 3, r * 0.57, r * 0.58, '#ef6aa8')
        box(x - 4, y - r + 1, 5, 2, '#ffb7cc')
      }
      oval(1, -19, 11, 8, ink)
      oval(1, -19, 9, 6, '#f5d871')
      oval(2, -19, 3, 6, '#441348')
      box(3, -23, 2, 3, white)
    })
    if (z.flash > 0) ctx.globalAlpha = 0.62
    stamp(im, x, y, 1)
    ctx.globalAlpha = 1
    box(x - 19, y - 41, 38, 5, ink)
    box(x - 18, y - 40, (36 * z.hp) / z.maxhp, 3, '#f66eb7')
    return
  }
  if (z.warp) {
    ring(z.warp.x, z.warp.y, 18, '#6dfaff', 0.7, 2)
    star(z.warp.x, z.warp.y, 4, '#fff')
  }
  let frame = floor(z.walk) % 8
  if (z.freeze > 0) frame = 0
  let img = monster(id, frame)
  let col =
    z.flash > 0
      ? '#fff3c3'
      : z.freeze > 0
        ? z.gilded
          ? '#ffc42d'
          : '#85f7ff'
        : z.target
          ? '#ffe861'
          : G.night === 'bloodmoon'
            ? '#ff2949'
            : null
  if (col) {
    let key = 'tint' + id + '_' + frame + col
    if (!atlas.has(key))
      atlas.set(
        key,
        make(img.width, img.height, () => {
          blit(img, 0, 0)
          ctx.globalCompositeOperation = 'source-atop'
          ctx.globalAlpha = z.flash > 0 ? 0.86 : col === '#ff2949' ? 0.37 : 0.45
          box(0, 0, img.width, img.height, col)
        }),
      )
    img = atlas.get(key)
  }
  stamp(img, x, y, s, dir, z.lunge > 0 ? 0.22 : 0)
  let top = y - s * (isBoss(id) ? 50 : id === 3 ? 42 : id > 9 ? 37 : 32)
  if (z.hp < z.maxhp && !z.boss && (z.maxhp > 38 || z.target)) {
    box(x - 10, top, 20, 3, ink)
    box(x - 9, top + 1, (18 * z.hp) / z.maxhp, 1, z.target ? sun : '#ef4e62')
  }
  if (z.plates) {
    const w = z.plates * 6
    box(x - w / 2 - 1, top + 3, w + 1, 5, ink)
    for (let i = 0; i < z.plates; i++) {
      box(x - w / 2 + 6 * i, top + 4, 5, 3, '#388dd2')
      box(x - w / 2 + 6 * i, top + 4, 5, 1, '#baffff')
    }
  }
  if (z.target) star(x, top - 5 + sin(time * 6) * 2, 3, '#ffeb35')
}
