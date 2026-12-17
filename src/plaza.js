// Both areas use the same center point. The open rooftop extends past the market on each side.
const locations = [
  { x: 58, title: 'INVENTORY', col: '#ffce71', shade: '#a75035', open: () => indexDialog() },
  { x: 300, title: 'SHOP', col: '#5fffee', shade: '#2479a8', open: () => setTab('shop') },
  { x: 542, title: 'PARTIES', col: '#e4b2ff', shade: '#824acc', open: () => partyMenu() },
]
const counters = [
  { x: 68, title: 'CHARACTERS', col: '#a4d4ff', shade: '#5345c6', open: () => survivorShop() },
  { x: 184, title: 'CRATES', col: '#ff99ec', shade: '#a33c91', open: () => vault() },
  { x: 300, title: 'DEFENSES', col: '#60ffee', shade: '#247e9e', open: () => workshop() },
  { x: 416, title: 'TRAINING', col: '#ffcb59', shade: '#cc4c38', open: trainingShop },
  { x: 532, title: 'INVENTORY', col: '#9dffb3', shade: '#198273', open: () => indexDialog() },
]
const stands = () => (town.zone === 'shop' ? counters : locations)
function buildStreet(shop, width) {
  const size = max(shop ? 600 : 1440, width),
    r = seeded(1098),
    depth = shop ? 0 : 100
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
        cable(d < 0 ? -33 : x, d < 0 ? x : 633, 74, 19)
        cable(d < 0 ? -195 : 633, d < 0 ? -33 : 795, 74, 23)
      }
      ctx.save()
      // Keep the logo below the second row of lobby controls in portrait.
      if (width <= 460) {
        ctx.translate(300, 68)
        ctx.scale(0.61, 0.59)
        ctx.translate(-300, -77)
      } else {
        ctx.translate(300, 62)
        ctx.scale(0.94, 0.84)
        ctx.translate(-300, -77)
      }
      box(201, 53, 198, 49, ink)
      box(203, 55, 194, 45, '#653c68')
      box(205, 57, 190, 41, '#231732')
      for (let y = 61; y < 97; y += 4) box(206, y, 188, 1, '#472840')
      for (let x of [204, 393]) for (let y of [56, 98]) box(x, y, 2, 2, '#ee9895')
      let scale = min(0.64, (width - 12) / logo.width)
      blit(logo, 300 - (logo.width * scale) / 2, 77 - (logo.height * scale) / 2, scale)
      ctx.restore()
      // Painted landing pad. The side lanes lead to the garden and arcade.
      const cy = 299
      for (const side of [-1, 1]) {
        const xx = 300 + side * 144
        for (const y of [247, 351]) {
          for (let j = 0; j < 11; j++) box(300 + side * (166 + j * 27) - 7, y, 15, 2, '#c88c6c')
          for (let j = 0; j < 5; j++) box(300 + side * (90 + j * 10) - 3, y, 5, 2, '#dfad8999')
        }
        for (let k = -2; k <= 2; k++) box(xx - 3, cy - 5 + k * 18, 6, 10, '#dbc8a4')
        for (let y of [228, 370]) {
          box(xx - 8, y, 16, 2, '#e6bba5')
          box(xx - 1, y - 4, 2, 10, '#e6bba5')
        }
        const booth = locations[1 + side].x
        for (let k = -1; k <= 1; k++) {
          let a = booth + 14 * k
          line(a - 7, 284, a, 278, '#ffbc75', 3)
          line(a, 278, a + 7, 284, '#ffbc75', 3)
        }
        for (let j = 0; j < 2; j++) {
          let a = 300 + side * (317 + j * 13)
          line(a, cy - 9, a + 9 * side, cy, '#b98ca1', 3)
          line(a, cy + 9, a + 9 * side, cy, '#b98ca1', 3)
        }
        // Recessed lights around the landing zone.
        for (let j = 0; j < 5; j++) {
          const x = 300 + side * (75 + j * 90)
          box(x - 9, 390, 18, 6, ink)
          box(x - 6, 391, 12, 2, '#ffa567')
          box(x - 4, 391, 8, 1, '#fff4a7')
          glow(x, 392, 11, '#ffb34755')
        }
      }
      oval(300, cy + 2, 131, 67, '#251e39')
      oval(300, cy, 130, 66, '#b899a7')
      oval(300, cy, 125, 63, '#373450')
      ring(300, cy, 111, '#98859c', 0.5, 2)
      for (let j = 0; j < 24; j++) {
        const a = (TAU * j) / 24
        line(300 + 115 * cos(a), cy + 58 * sin(a), 300 + 121 * cos(a), cy + 61 * sin(a), '#937a93', 2)
      }
      for (let d of [-1, 1]) box(300 + d * 18 - 6, cy - 21, 13, 42, '#988499')
      box(282, cy - 4, 36, 9, '#988499')
      for (const x of [174, 426]) {
        box(x - 5, cy - 2, 11, 6, ink)
        box(x - 3, cy - 1, 7, 3, '#71faff')
        glow(x, cy, 14, '#61eae75c')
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
    if (!shop) {
      // West terrace, a pergola with a bench and flower beds.
      const garden = -113
      oval(garden, 195, 80, 10, '#23143199')
      for (const side of [-1, 1]) {
        const u = garden + side * 58
        box(u - 5, 123, 10, 72, ink)
        box(u - 2, 127, 4, 66, '#ba7253')
        for (let k = 0; k < 4; k++) box(u - 4, 134 + 13 * k, 8, 2, '#774053')
      }
      for (const y of [121, 130]) {
        box(garden - 75, y, 151, 8, ink)
        box(garden - 73, y + 1, 147, 4, '#b65c51')
        box(garden - 73, y + 1, 147, 1, '#ffac79')
      }
      for (let j = 0; j < 20; j++) {
        let u = garden - 71 + j * 7 + r() * 3,
          v = 121 + r() * 6
        oval(u, v, 7, 6, '#133144')
        oval(u, v - 3, 6, 5, j % 3 ? '#267876' : '#399875')
        for (let k = 0; k < 3; k++)
          box(u - 3 + k * 3, v - 6 + r() * 5, 3, 2, k === 1 ? '#a6db84' : '#4ac18c')
        if (j % 3 === 1) {
          for (let z = 0; z < 5; z++) box(u + sin(z) * 3, v + 4 * z, 4, 5, z % 2 ? '#23906a' : '#51b978')
          star(u, v - 4, 2, '#ffac92')
        }
      }
      box(garden - 41, 165, 82, 25, ink)
      for (let j = 0; j < 3; j++) {
        box(garden - 39, 167 + 6 * j, 78, 5, '#b45d4e')
        box(garden - 38, 167 + 6 * j, 76, 1, '#ffb071')
      }
      for (const side of [-1, 1]) {
        const x = garden + side * 36
        box(x - 3, 182, 6, 16, ink)
        box(x - 1, 185, 2, 11, '#765071')
        for (let k = 0; k < 2; k++) pot(garden + side * (55 + k * 23), 194 + k * 7)
      }
      box(garden - 46, 182, 92, 10, ink)
      box(garden - 44, 184, 88, 6, '#a54f4e')
      box(garden - 44, 184, 88, 3, '#ffc17d')
      // East terrace, two old arcade cabinets with different neon trims.
      oval(714, 197, 69, 11, '#20153099')
      for (const side of [-1, 1]) {
        const x = 714 + side * 24,
          c = side < 0 ? '#ff81ac' : '#38e2ea',
          d = side < 0 ? '#954474' : '#277f9a'
        box(x - 22, 125, 44, 72, ink)
        box(x - 19, 127, 38, 67, d)
        box(x - 17, 129, 34, 64, '#322643')
        box(x - 22, 123, 44, 13, ink)
        box(x - 19, 125, 38, 9, c)
        box(x - 18, 126, 36, 2, white)
        for (let k = -3; k <= 3; k++) box(x + 4 * k, 129, 2, 3, d)
        box(x - 16, 137, 32, 25, ink)
        box(x - 14, 139, 28, 21, '#1d1d46')
        box(x - 22, 162, 44, 10, ink)
        box(x - 19, 164, 38, 5, d)
        box(x - 18, 164, 36, 2, c)
        box(x - 10, 158, 2, 8, ink)
        oval(x - 10, 159, 2, 2, '#f4615f')
        for (let u of [5, 10]) box(x + u, 162, 3, 3, '#ffe47a')
        box(x - 5, 176, 10, 10, ink)
        box(x - 3, 178, 6, 2, '#ffce74')
        for (let y of [187, 189]) box(x - 10, y, 20, 1, '#584060')
        glow(x, 135, 21, c + '40')
      }
      // Two illuminated rooftop courts on either side of the market.
      for (const side of [-1, 1]) {
        const x = 300 + side * 594,
          c = side < 0 ? '#5bfbed' : '#ffad54',
          mid = side < 0 ? '#208c98' : '#be5362'
        cable(side < 0 ? -398 : 795, side < 0 ? -195 : 998, 74, 20)
        for (const sign of [-1, 1]) {
          const post = x + sign * 93
          box(post - 4, 69, 9, 125, ink)
          box(post - 2, 71, 3, 118, '#7d5774')
          box(post - 8, 64, 17, 14, ink)
          box(post - 6, 66, 13, 9, mid)
          box(post - 5, 67, 11, 6, c)
          box(post - 4, 67, 9, 3, white)
          glow(post, 72, 27, c + '7d')
          parcel(post - 8, 197)
          pot(post - sign * 23, 197)
          for (let j = 0; j < 3; j++) {
            const px = x + sign * (73 + j * 8)
            box(px, 146, 3, 32, mid)
            box(px, 148, 2, 17, c)
          }
        }
        for (let xx = x - 66; xx <= x + 66; xx += 118) box(xx, 128, 9, 63, ink)
        box(x - 71, 107, 142, 61, ink)
        box(x - 68, 110, 136, 55, mid)
        box(x - 66, 112, 132, 51, '#19152f')
        for (let j = 0; j < 12; j++) box(x - 65, 114 + j * 4, 130, 1, '#353052')
        label(side < 0 ? 'WEST • 01' : 'EAST • 02', x, 135, 23, c)
        label(side < 0 ? 'MARKET   >>' : '<<   MARKET', x, 155, 12, white)
        for (let sign of [-1, 1])
          for (let d of [0, 1]) {
            const px = x + sign * 67,
              py = 110 + d * 53
            box(px - 1, py, 3, 3, c)
          }
        glow(x, 136, 72, c + '2e')
        ring(x, 298, 81, mid, 0.71, 2)
        ring(x, 298, 75, '#fff7df4a', 0.71)
        ring(x, 298, 33, c + '7c', 0.71, 2)
        for (let d of [-1, 1]) {
          box(x + d * 81, 224, 2, 147, mid)
          box(x - 81, 298 + d * 73, 163, 2, mid)
          for (let j = 0; j < 4; j++) box(x - 76 + j * 46, 298 + d * 70, 14, 1, c)
          for (let j = 0; j < 2; j++) {
            const y = 298 + d * 32,
              xx = x - side * (9 + j * 12)
            line(xx, y - 5, xx - side * 7, y, c, 2)
            line(xx - side * 7, y, xx, y + 5, c, 2)
          }
        }
      }
      pot(775, 197)
      parcel(653, 197)
      for (let side of [-1, 1]) {
        let u = 300 + side * 414
        let col = side < 0 ? '#75d9aa' : '#a7a1f5'
        for (let k = 0; k < 4; k++) {
          const x = u + (k % 2 ? 53 : -53),
            y = 299 + (k < 2 ? -31 : 31)
          box(x - 1, y - 1, 3, 3, col)
          box(x - (k % 2 ? 12 : 1), y, 14, 1, col)
          box(x, y - (k < 2 ? 0 : 7), 1, 8, col)
        }
      }
    }
    for (let d of [-1, 1]) {
      let x = 300 + d * (shop ? 272 : 495)
      if (!shop) {
        const xx = 300 + d * 333
        box(xx - 2, 69, 5, 123, ink)
        box(xx - 1, 70, 1, 121, '#735571')
        box(xx - 6, 66, 13, 10, ink)
        box(xx - 4, 68, 9, 6, '#ffdc76')
        glow(xx, 71, 17, '#ff964677')
      }
      box(x - 3, 65, 6, 141, ink)
      box(x - 2, 69, 2, 134, '#7e5277')
      box(x - 7, 203, 14, 4, ink)
      box(x - 9, 64, 18, 18, ink)
      box(x - 6, 66, 12, 13, '#ff945c')
      box(x - 4, 67, 8, 10, '#ffe784')
      box(x - 10, 62, 20, 4, ink)
      box(x - 6, 59, 12, 4, ink)
      glow(x, 73, 29, '#ffac5f85')
      if (shop) {
        pot(x + 5 * d, 214)
        parcel(x, 306)
        parcel(x - 31 * d, 306)
        parcel(x - 8 * d, 283)
        pot(x - 46 * d, 311)
      } else {
        pot(x + 5 * d, 214)
        parcel(x + 11 * d, 407)
        parcel(x + 10 * d, 383)
        pot(x + 11 * d, 348)
      }
    }
    for (const [i, s] of (shop ? counters : locations).entries()) {
      const { x, col: c, shade: d } = s
      ctx.save()
      ctx.translate(x, 0)
      if (shop) ctx.scale(0.73, 1)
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
          if (s.title === 'INVENTORY') {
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
            for (const u of [15, 120]) {
              box(u, 24, 17, 15, '#6337a2')
              box(u + 2, 26, 13, 11, '#cd9bff')
              box(u + 7, 27, 3, 9, white)
              box(u + 4, 30, 9, 3, white)
            }
          } else if (s.title === 'CHARACTERS') {
            for (const u of [25, 125]) {
              star(u, 36, 8, s.col)
              star(u, 36, 5, white)
            }
          } else if (s.title === 'CRATES') {
            blit(town.chest, 11, 23, 0.76)
            blit(crate(5), 105, 26, 0.69)
          }
          if (s.title === 'DEFENSES') {
            drawBuild({ x: 26, y: 46, kind: 2, mod: 1, hp: 1, maxhp: 1, dir: 1 })
            drawBuild({ x: 124, y: 46, kind: 1, mod: 6, hp: 1, maxhp: 1 })
          }
          if (s.title === 'TRAINING') {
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
    const x = 1020 - ((time * 33) % 1490),
      y = 105 + 6 * sin(time * 2)
    // The west garden cat naps while the arcade displays cycle across the street.
    if (town.camera < 0) {
      const rise = sin(time * 2) > 0.5 ? 1 : 0
      oval(-114, 180, 13, 5 + rise, ink)
      oval(-114, 180, 11, 4 + rise, '#fa9962')
      oval(-120, 179, 6, 5, '#ffa76d')
      for (const xx of [-125, -117]) {
        poly(ink, xx - 2, 177, xx, 170, xx + 4, 176)
        box(xx, 174, 3, 3, '#ff9961')
        box(xx, 179, 3, 1, ink)
      }
      line(-106, 181, -98, 180, '#ffc87c', 3)
      line(-98, 180, -96, 177 + sin(time * 3) * 2, '#ffc87c', 3)
      for (let j = 0; j < 6; j++) {
        const t = time * 1.3 + j * 2
        box(-107 + sin(t) * 58, 153 + cos(t * 1.35) * 9, 2, 2, '#fff394')
      }
    }
    if (town.camera + W > 650) {
      for (const d of [-1, 1]) {
        const x = 714 + d * 24
        const dx = round(sin(time * 2) * 7 * d)
        if (d < 0) {
          for (let j = 0; j < 5; j++) box(x - 11 + j * 5, 141, 3, 3, '#ff94b6')
          box(x + dx - 3, 156, 8, 2, '#79fef1')
          box(x + dx, 154, 2, 2, white)
          box(x + dx, 154 - ((time * 24) % 10), 1, 2, sun)
        } else {
          for (let j = 0; j < 5; j++) box(x + ((j * 7 + time * 12) % 24) - 12, 142 + j * 3, 1, 1, white)
          star(x + dx, 149, 5, '#ffd660')
          star(x + dx, 149, 2, white)
        }
      }
    }
    box(x, y, 17, 4, ink)
    box(x + 5, y - 3, 8, 4, '#512748')
    box(x + 1, y, 6, 1, '#9efeff')
    box(x + 17, y + 1, 18, 1, '#ffaf8c88')
    for (let j = 0; j < 4; j++) {
      let x = 32 + sin(time + j) * 3,
        y = 63 - ((time * 10 + j * 8) % 32)
      oval(x, y, 2 + j, 2 + j, '#e6bdde50')
    }
    for (let x of W <= 460 ? [250, 350] : [216, 384])
      star(x, W <= 460 ? 56 : 43, round(1.4 + sin(time * 3 + x)), sun)
  } else if (W > 522) {
    label('NIGHT MARKET', 300, 60, 21, '#ffe48d')
  }
  for (const [i, s] of stands().entries()) {
    let { x, col: c } = s
    if (shop) {
      hero([2, 11, 8, 4, 15][i], x, 183, 1.06, time + i, 1, false, 0.15, 0, 0, 0)
      ctx.drawImage(town.signs[i], x - 54, 124, 108, 75)
    } else if (i !== 1) {
      if (i === 0) {
        hero(15, x, 179, 1, time, 1, false, 0.14, 0, 0, 0)
      } else {
        for (const side of [-1, 1])
          hero(
            side < 0 ? 1 : 0,
            x + side * 20,
            174 + sin(time * 3 + side) * 1.4,
            0.88,
            time + side,
            -side,
            false,
            0.1,
            0,
            0,
            0,
          )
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
    label(s.title, x, 100, shop ? (s.title.length > 8 ? 13 : 15) : s.title === 'INVENTORY' ? 17 : 21, c)
    glow(x, 198, 39, c + '45')
    ring(x, 207, 26 + sin(time * 3 + i) * 2, c, 0.26)
    for (let u of [-1, 1]) line(x + u * 5, 207 + sin(time * 4) * 2, x, 203 + sin(time * 4) * 2, c, 2)
  }
  if (reducedFX) return
  for (let i = 0; i < (shop ? 31 : 50); i++) {
    const u = ((time * 11 + i * 221) % (shop ? 600 : 1440)) - (shop ? 0 : 420),
      v = (shop ? 300 : 390) - ((time * 13 + i * 319) % (shop ? 240 : 320))
    if (i % 5 === 0) star(u, v, 1, '#ffe49898')
    else box(u, v, 1, 1, '#ffcf80')
  }
}
