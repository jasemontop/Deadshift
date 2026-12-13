// Both areas use the same center point. The open rooftop extends past the market on each side.
const locations = [
  { x: 76, title: 'INVENTORY', col: '#ffce71', shade: '#a75035', open: () => indexDialog() },
  { x: 300, title: 'SHOP', col: '#5fffee', shade: '#2479a8', open: () => setTab('shop') },
  { x: 524, title: 'CRATES', col: '#e4b2ff', shade: '#824acc', open: () => vault() },
]
const counters = [
  { x: 116, title: 'CRATES', col: '#ff99ec', shade: '#a33c91', open: () => vault() },
  { x: 300, title: 'DEFENSES', col: '#60ffee', shade: '#247e9e', open: () => workshop() },
  { x: 484, title: 'TRAINING', col: '#ffcb59', shade: '#cc4c38', open: trainingShop },
]
const stands = () => (town.zone === 'shop' ? counters : locations)
function buildStreet(shop, width) {
  const size = max(shop ? 600 : 720, width),
    r = seeded(1098),
    depth = shop ? 0 : 40
  const bg = shop ? null : city(size, 360)
  return make(size, 360 + depth, () => {
    if (bg) blit(bg, 0, 0)
    else {
      box(0, 0, size, 200, grad(0, 190, '#151329', '#30204b', '#77395a'))
      for (let y = 8; y < 190; y += 10)
        for (let x = -19; x < size; x += 25) {
          const xx = x + (y % 20) * 1.2
          box(xx, y, 24, 9, r() > 0.85 ? '#483155' : '#39284a')
          box(xx, y, 23, 1, '#573256')
        }
      for (let x = 0; x < size; x += 60) {
        box(x, 0, 10, 190, ink)
        box(x + 2, 0, 4, 190, '#625675')
        box(x + 12, 32, 43, 45, ink)
        box(x + 14, 34, 39, 41, grad(34, 76, '#d35284', '#ffb768'))
        for (let a = 14; a < 53; a += 10) box(x + a, 34, 2, 41, ink)
        box(x + 13, 52, 42, 2, ink)
      }
      box(0, 72, size, 10, ink)
      box(0, 73, size, 2, '#8d587b')
      for (let x = 0; x < size; x += 24) {
        line(x, 76, x + 10, 85, ink, 3)
        line(x + 10, 85, x + 20, 76, ink, 3)
      }
      box(0, 86, size, 6, ink)
      box(0, 87, size, 1, '#d37b78')
    }
    box(0, 182, size, 180 + depth, shop ? '#261b35' : '#231f40')
    for (let y = 186; y < 360 + depth; y += 17)
      for (let x = 0; x < size + 25; x += 34) {
        const u = x - (y % 2) * 17
        box(
          u,
          y,
          33,
          16,
          shop
            ? ['#63374a', '#643e50', '#6b4055'][floor(r() * 3)]
            : ['#493957', '#4b3e5f', '#51415d'][floor(r() * 3)],
        )
        box(u, y, 33, 1, shop ? '#95605c' : '#735471')
        box(u, y, 1, 16, '#b179761b')
        if (r() < 0.55) box(u + 3 + r() * 19, y + 2 + r() * 11, 2 + r() * 4, 1, '#2018376a')
        if (r() < 0.25) box(u + 5 + r() * 22, y + 3 + r() * 10, 2, 1, '#b1788799')
      }
    ctx.translate(floor((size - 600) / 2), 0)
    const edge = (size - 600) / 2
    function cable(x, u, y, h) {
      for (let a = x; a <= u; a++) {
        let v = y + sin((Math.PI * (a - x)) / (u - x)) * h
        box(a, v, 1, 2, ink)
        if ((a - x) % 16 === 6) {
          const color = ['#ffbe5c', '#ff8b85', '#89fffc'][floor(r() * 3)]
          box(a - 1, v + 1, 3, 4, ink)
          box(a - 1, v + 4, 3, 4, color)
          box(a, v + 5, 1, 2, white)
          glow(a, v + 5, 8, color + '99')
        }
      }
    }
    if (shop) {
      for (let x = 0; x < 650; x += 150) cable(x, x + 150, 44, 15)
      box(40, 196, 521, 98, '#2c1831')
      box(42, 197, 517, 95, '#b15d57')
      box(44, 199, 513, 91, '#5c254c')
      for (let j = 0; j < 2; j++) {
        box(47, 201 + j * 83, 507, 2, '#ff9c6585')
        for (let x = 48; x < 553; x += 6) box(x, 204 + j * 79, 3, 1, '#a94f62')
      }
      for (let x = 75; x < 550; x += 45) {
        line(x, 246, x + 22, 228, '#773250')
        line(x, 246, x + 22, 264, '#773250')
        line(x + 22, 228, x + 45, 246, '#773250')
        line(x + 22, 264, x + 45, 246, '#773250')
      }
      for (let x of [106, 300, 494]) {
        box(x - 25, 6, 50, 41, ink)
        box(x - 22, 7, 44, 39, '#382345')
        box(x - 18, 42, 36, 5, '#ffbd65')
        box(x - 17, 43, 34, 2, '#fff8ae')
        glow(x, 47, 36, '#ff9f5666')
      }
    } else {
      for (let x = -edge; x < 600 + edge; x += 22) {
        box(x, 167, 3, 19, ink)
        box(x + 1, 167, 2, 2, '#ffa888')
        box(x, 168, 22, 2, ink)
        box(x, 173, 22, 1, ink)
      }
      box(-edge, 180, size, 6, ink)
      box(-edge, 180, size, 2, '#bc6380')
      for (let d of [-1, 1]) {
        const x = 300 + d * 79
        box(x - 3, 64, 7, 119, ink)
        box(x - 2, 65, 2, 117, '#715073')
        for (let y = 65; y < 180; y += 14) {
          line(x, y, x + 12 * d, y + 14, ink, 2)
          line(x + 12 * d, y, x, y + 14, ink, 2)
        }
        box(x + 12 * d, 66, 2, 116, ink)
        cable(d < 0 ? -25 : x, d < 0 ? x : 625, 74, 19)
      }
      ctx.save()
      // Keep the logo below the second row of lobby controls in portrait.
      if (width <= 400) {
        ctx.translate(300, 68)
        ctx.scale(0.65, 0.65)
        ctx.translate(-300, -77)
      } else ctx.translate(0, -17)
      box(201, 53, 198, 49, ink)
      box(203, 55, 194, 45, '#653c68')
      box(205, 57, 190, 41, '#231732')
      for (let y = 61; y < 97; y += 4) box(206, y, 188, 1, '#472840')
      for (let x of [204, 393]) for (let y of [56, 98]) box(x, y, 2, 2, '#ee9895')
      let scale = min(0.64, (width - 12) / logo.width)
      blit(logo, 300 - (logo.width * scale) / 2, 77 - (logo.height * scale) / 2, scale)
      ctx.restore()
      ctx.save()
      ctx.translate(0, 21)
      oval(300, 249, 112, 54, '#322c48')
      oval(300, 248, 111, 53, '#87708a')
      oval(300, 248, 107, 50, '#37334f')
      ring(300, 248, 93, '#958097', 0.45)
      for (let d of [-1, 1]) box(300 + d * 15 - 5, 231, 11, 34, '#8f7790')
      box(286, 244, 28, 8, '#8f7790')
      for (let x = -40; x < 660; x += 28)
        for (let y of [217, 280]) if (abs(x - 300) > 110) box(x, y, 15, 2, '#c88c6c')
      for (let x of [62, 510])
        for (let k of [0, 1, 2]) {
          let a = x + 14 * k
          line(a, 245, a + 7, 239, '#f2af72', 3)
          line(a + 7, 239, a + 14, 245, '#f2af72', 3)
        }
      ctx.restore()
      for (let side of [-1, 1]) {
        const xx = 300 + side * 121
        for (let k = 0; k < 3; k++) box(xx - 3, 248 + k * 18, 6, 9, '#dbc8a4')
        for (let y of [223, 319]) {
          box(xx - 8, y, 16, 2, '#e6bba5')
          box(xx - 1, y - 4, 2, 10, '#e6bba5')
        }
      }
    }
    function pot(x, y) {
      oval(x, y, 17, 5, '#120f2777')
      box(x - 11, y - 15, 22, 15, ink)
      box(x - 9, y - 14, 18, 12, '#ae4b50')
      box(x - 7, y - 11, 4, 7, '#f18159')
      box(x - 13, y - 17, 26, 5, ink)
      box(x - 12, y - 16, 24, 3, '#ff9768')
      for (let i = 0; i < 17; i++) {
        let a = i * 2.4,
          d = 6 + r() * 13,
          u = x + cos(a) * d,
          v = y - 19 + sin(a) * d * 0.66
        line(x, y - 17, u, v, '#103148', 5)
        line(x, y - 18, u, v - 1, ['#248b88', '#68b879', '#56df97'][i % 3], 3)
        if (i % 4 === 0) star(u, v, 2, '#ff9691')
      }
    }
    function parcel(x, y) {
      box(x - 14, y - 24, 29, 25, ink)
      box(x - 12, y - 23, 25, 22, '#814454')
      for (let i = 0; i < 4; i++) box(x - 11 + i * 6, y - 20, 5, 18, '#b86553')
      for (let q of [-1, 1]) line(x + q * 10, y - 3, x - q * 10, y - 21, '#e88854', 2)
      box(x - 12, y - 23, 25, 3, '#ffb469')
      box(x - 12, y - 4, 25, 3, '#ff9c5a')
    }
    for (let d of [-1, 1]) {
      let x = 300 + d * (shop ? 272 : 326)
      box(x - 3, 65, 6, 141, ink)
      box(x - 2, 69, 2, 134, '#7e5277')
      box(x - 7, 203, 14, 4, ink)
      box(x - 9, 64, 18, 18, ink)
      box(x - 6, 66, 12, 13, '#ff945c')
      box(x - 4, 67, 8, 10, '#ffe784')
      box(x - 10, 62, 20, 4, ink)
      box(x - 6, 59, 12, 4, ink)
      glow(x, 73, 29, '#ffac5f85')
      pot(x + 5 * d, 214)
      parcel(x, 306 + depth)
      parcel(x - 31 * d, 306 + depth)
      parcel(x - 8 * d, 283 + depth)
      pot(x - 46 * d, 311 + depth)
    }
    for (const [i, s] of (shop ? counters : locations).entries()) {
      const { x, col: c, shade: d } = s
      ctx.save()
      ctx.translate(x, 0)
      oval(0, 193, 82, 11, '#19152c99')
      if (!shop && i === 1) {
        box(-62, 104, 124, 89, ink)
        box(-59, 108, 118, 82, i ? '#493461' : '#583145')
        box(-57, 126, 114, 64, i ? '#533f71' : '#843d51')
        for (let k = -56; k < 54; k += 10) {
          box(k, 133, 2, 57, '#22192d55')
          box(k + 2, 133, 1, 57, '#ffb89244')
        }
        for (let side of [-1, 1]) {
          const xx = side * 40
          box(xx - 14, 142, 28, 33, ink)
          box(xx - 12, 145, 24, 27, grad(144, 173, '#eb6e68', '#ffe483'))
          box(xx - 1, 144, 2, 29, ink)
          box(xx - 12, 155, 24, 2, ink)
          box(xx - 15, 172, 30, 3, '#382345')
          for (let k = 0; k < 4; k++) box(xx - 11 + 6 * k, 167 - r() * 6, 5, 6, ink)
          glow(xx, 157, 29, '#ff934f55')
        }
        box(-22, 133, 44, 60, ink)
        box(-19, 134, 38, 56, c)
        box(-17, 135, 34, 55, '#161126')
        for (let k = 0; k < 5; k++)
          box(-17, 175 + k * 4, 34, 3, ['#402847', '#533050', '#7a465a', '#b46b67', '#ffb470'][k])
        for (let y = 148; y < 174; y += 7) {
          box(-16, y, 2, 4, d)
          box(14, y, 2, 4, d)
        }
      } else {
        box(-68, 113, 136, 77, ink)
        box(-65, 115, 130, 73, '#28182e')
        for (let y of [145, 160, 175]) {
          for (let a = -60; a < 60; a += 10) {
            const h = 4 + r() * 8
            box(a, y - h, 8, h, [c, d, '#7b4456', '#ff995a'][floor(r() * 4)])
            box(a + 1, y - h, 6, 2, '#fff2cc99')
          }
          box(-64, y, 128, 3, '#a06167')
        }
        for (let u of [-64, 61]) {
          box(u, 118, 4, 70, d)
          box(u + 1, 120, 1, 65, c)
        }
      }
      box(-73, 108, 146, 21, ink)
      for (let a = 0; a < 12; a++) {
        const xx = -71 + 12 * a,
          color = a % 2 ? d : c
        box(xx, 110, 11, 18, color)
        box(xx, 113, 11, 3, '#ffffff46')
        box(xx, 122, 11, 6, '#220e2c42')
        box(xx + 1, 128, 9, 4, ink)
        box(xx + 1, 126, 9, 4, color)
      }
      box(-76, 104, 152, 7, ink)
      box(-74, 105, 148, 2, c)
      box(-49, 79, 98, 30, ink)
      box(-47, 81, 94, 26, d)
      box(-45, 83, 90, 22, '#1d152f')
      box(-42, 84, 84, 1, c)
      box(-42, 103, 84, 1, c)
      if (!shop && i === 1) {
        parcel(-58, 199)
        pot(54, 202)
      }
      ctx.restore()
    }
    ctx.translate(0, depth)
    box(-edge, 316, size, 50, ink)
    box(-edge, 316, size, 2, '#b66a79')
    for (let x = -edge; x < size; x += 35) {
      box(x, 312, 6, 16, ink)
      box(x, 312, 6, 2, '#ffa980')
      box(x, 320, 35, 4, '#654565')
    }
  })
}
function drawStreet(shop) {
  if (!town.base || town.w !== W || town.inStore !== shop) {
    town.w = W
    town.inStore = shop
    town.base = buildStreet(shop, W)
    town.chest = crate(7)
    town.signs = stands().map((s, i) =>
      make(150, 75, () => {
        if (shop || i !== 1) {
          box(6, 48, 138, 24, ink)
          box(8, 50, 134, 20, '#724258')
          box(8, 51, 134, 5, '#af5862')
          for (let a = 11; a < 144; a += 10) box(a, 55, 2, 14, '#523349')
          box(4, 46, 142, 8, ink)
          box(6, 47, 138, 4, '#df8361')
          box(8, 47, 134, 1, '#ffce7a')
          box(24, 58, 102, 8, ink)
          box(26, 60, 98, 3, s.col)
          if (!shop && i === 0) {
            for (let a of [12, 108]) {
              box(a, 23, 29, 24, ink)
              box(a + 2, 25, 25, 18, '#355071')
              box(a + 2, 25, 25, 2, counterColor())
              box(a + 8, 20, 13, 5, ink)
              box(a + 5, 34, 19, 8, '#ba5734')
              box(a + 7, 35, 15, 2, '#ffc559')
              box(a + 11, 37, 6, 4, '#fad761')
            }
            function counterColor() {
              return s.col
            }
          } else if (!shop && i === 2) {
            blit(crate(4), 10, 24, 0.71)
            blit(crate(6), 107, 24, 0.71)
          } else if (i === 0) {
            blit(town.chest, 11, 23, 0.76)
            blit(crate(5), 105, 26, 0.69)
          }
          if (i === 1) {
            drawBuild({ x: 26, y: 46, kind: 2, mod: 1, hp: 1, maxhp: 1, dir: 1 })
            drawBuild({ x: 124, y: 46, kind: 1, mod: 6, hp: 1, maxhp: 1 })
          }
          if (shop && i === 2) {
            for (let x of [24, 121]) {
              box(x - 12, 37, 25, 4, '#ccd6fa')
              for (let u of [-10, 7]) {
                box(x + u, 31, 5, 16, ink)
                box(x + u + 1, 32, 3, 13, '#8987bf')
              }
            }
          }
        }
      }),
    )
  }
  blit(town.base, -floor((town.base.width - 600) / 2), 0)
  if (!shop) {
    const x = 660 - ((time * 33) % 800),
      y = 114 + 6 * sin(time * 2)
    box(x, y, 17, 4, ink)
    box(x + 5, y - 3, 8, 4, '#512748')
    box(x + 1, y, 6, 1, '#9efeff')
    box(x + 17, y + 1, 18, 1, '#ffaf8c88')
    for (let j = 0; j < 4; j++) {
      let x = 32 + sin(time + j) * 3,
        y = 63 - ((time * 10 + j * 8) % 32)
      oval(x, y, 2 + j, 2 + j, '#e6bdde50')
    }
    for (let x of W <= 400 ? [245, 355] : [215, 385])
      star(x, W <= 400 ? 54 : 35, round(1.4 + sin(time * 3 + x)), sun)
  } else if (W > 522) {
    label('NIGHT MARKET', 300, 60, 21, '#ffe48d')
  }
  for (const [i, s] of stands().entries()) {
    let { x, col: c } = s
    if (shop) {
      hero([11, 8, 4][i], x, 183, 1.06, time + i, 1, false, 0.15, 0, 0, 0)
      blit(town.signs[i], x - 75, 124)
    } else if (i !== 1) {
      if (i === 0) {
        hero(15, x, 179, 1, time, 1, false, 0.14, 0, 0, 0)
      } else {
        const y = 145 + sin(time * 3) * 3
        glow(x, y + 8, 32, '#ae71ffbd')
        blit(town.chest, x - 23, y - 10, 1.05)
        for (let j = 0; j < 6; j++)
          star(x + sin(time * 2 + j) * 29, y + 7 + cos(time * 2 + j) * 13, 2, chroma(7, j))
      }
      blit(town.signs[i], x - 75, 124)
    } else {
      const k = clamp(1 - dist(town, { x, y: 204 }) / 95, 0, 0.95)
      const y = 139 - k * 6
      for (let m = 0; m < 5; m++) {
        box(x - 16, y + m * 4, 33, 3, '#4b4263')
        box(x - 15, y + m * 4, 31, 1, '#786986')
      }
      if (k > 0) glow(x, 181, 33, c + '77')
    }
    label(s.title, x, 100, s.title === 'INVENTORY' ? 17 : shop ? 19 : 21, c)
    glow(x, 198, 39, c + '45')
    ring(x, 207, 26 + sin(time * 3 + i) * 2, c, 0.26)
    for (let u of [-1, 1]) line(x + u * 5, 207 + sin(time * 4) * 2, x, 203 + sin(time * 4) * 2, c, 2)
  }
  for (let i = 0; i < 31; i++) {
    const u = ((time * 11 + i * 221) % (shop ? 600 : 720)) - (shop ? 0 : 60),
      v = (shop ? 300 : 333) - ((time * 13 + i * 319) % 240)
    if (i % 5 === 0) star(u, v, 1, '#ffe49898')
    else box(u, v, 1, 1, '#ffcf80')
  }
}
