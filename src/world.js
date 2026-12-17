let floorArt,
  parts = []
function floorTile(x, y, size, c, light, dark, r) {
  box(x, y, size, size, dark)
  box(x + 1, y + 1, size - 2, size - 2, c)
  box(x + 1, y + 1, size - 1, 1, light)
  box(x + 1, y + 1, 1, size - 1, light)
  if (r() < 0.46) box(x + 1, y + 1, size - 2, size - 2, '#1813330a')
  if (r() < 0.43) {
    let X = x + floor(r() * (size - 8)) + 2,
      Y = y + floor(r() * (size - 8)) + 3
    box(X, Y, 2, 1, dark)
    box(X + 2, Y + 1, 2, 1, dark)
    box(X + 3, Y + 2, 2, 1, light)
  }
}
function stripes(x, y, w, h, col = '#ecb84b') {
  box(x, y, w, h, '#383044')
  for (let i = 0; i < w - 10; i += 11) for (let j = 0; j < h; j++) box(x + i + h - j, y + j, 6, 1, col)
}
function floorBase(map, w, h) {
  if (map >= 3) return extraArena(map, w, h)
  parts = []
  return make(w, h, () => {
    let r = seeded(841),
      a = round(w / 2),
      b = round(h / 2) + 4
    if (!map) {
      box(0, 0, w, h, '#393451')
      for (let x = 0; x < w; x += 17) {
        let y = round(9 + r() * 18)
        box(x, y, 16, 40, '#62597d')
        box(x, y, 16, 1, '#b58595')
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 3; j++)
            box(x + 2 + j * 5, y + 4 + i * 6, 2, 3, r() > 0.42 ? '#d59688' : '#463d61')
      }
      for (let y = 36; y < h - 11; y += 28)
        for (let x = -2; x < w; x += 28) floorTile(x, y, 28, '#aa9992', '#c7b4a2', '#897d7d', r)
      let z = min(88, round(w * 0.27))
      oval(a, b, z + 3, z + 3, '#554f60')
      oval(a, b, z + 1, z + 1, '#ffefcf')
      oval(a, b, z - 2, z - 2, '#646474')
      for (let i = 0; i < 3; i++) ring(a, b, z - 17 + i, '#e9dcbe')
      for (let i of [-1, 1])
        box(a + i * round(0.26 * z) - z * 0.08, b - z * 0.4, z * 0.16, z * 0.8, '#e9dcbe')
      box(a - z * 0.22, b - z * 0.078, z * 0.46, z * 0.156, '#e9dcbe')
      for (let i = 0; i < 55; i++) {
        let t = r() * TAU,
          d = r() * (z - 1)
        box(a + sin(t) * d, b + cos(t) * d, r() * 4, 1, '#37364924')
      }
      for (let i = 0; i < 32; i++) {
        let t = (i * TAU) / 32
        line(
          a + (z + 10) * cos(t),
          b + (z + 10) * sin(t),
          a + (z + 10) * cos(t + 0.09),
          b + (z + 10) * sin(t + 0.09),
          '#ebc172',
          2,
        )
      }
      for (let x = 0; x < w; x += 25) {
        box(x, 30, 24, 13, '#383043')
        box(x, 32, 23, 8, '#76687b')
        box(x, 31, 23, 3, '#d5b59e')
        box(x + 2, 36, 7, 1, '#584e66')
        box(x, h - 13, 24, 12, '#383043')
        box(x, h - 11, 23, 6, '#88777a')
        box(x, h - 12, 24, 2, '#ceb299')
      }
      for (let x of [0, w - 12]) {
        box(x, 32, 12, h - 36, '#443954')
        for (let y = 30; y < h; y += 22) {
          box(x + 1, y, 10, 21, '#746072')
          box(x + 2, y, 3, 20, '#b59e95')
          box(x + 3, y + 2, 6, 1, '#b59e95')
        }
      }
      for (let x of [2, w - 43]) {
        for (let y of [35, h - 46]) {
          box(x + 2, y + 6, 40, 38, '#342e4755')
          box(x, y, 41, 39, '#312b40')
          box(x + 2, y + 1, 37, 36, '#585568')
          box(x + 2, y + 1, 37, 31, '#9d99a3')
          box(x + 3, y + 1, 35, 2, '#eee0c7')
          box(x + 3, y + 4, 34, 26, '#6a687c')
          oval(x + 16, y + 17, 12, 12, '#bab2af')
          oval(x + 16, y + 17, 11, 11, '#3a384b')
          parts.push([x + 16, y + 17])
          for (let i = 0; i < 5; i++) box(x + 30, y + 6 + i * 5, 5, 2, '#262537')
          box(x + 27, y + 32, 8, 3, '#282038')
          box(x + 28, y + 33, 5, 1, '#ff7053')
        }
      }
      for (let x of [a - 112, a + 60]) {
        stripes(x, 34, 52, 5)
        stripes(x, h - 12, 52, 5)
      }
    } else if (map === 1) {
      box(0, 0, w, h, '#205674')
      for (let i = 0; i < (w * h) / 450; i++)
        box(floor(r() * w), floor(r() * h), r() * 19, 2, r() > 0.4 ? '#4089a0' : '#6eb3ae')
      box(10, 33, w - 20, h - 42, '#473043')
      for (let y = 40; y < h - 14; y += 13)
        for (let col = 0; col < w / 48; col++) {
          let x = 15 + col * 48
          box(x, y, min(47, w - 15 - x), 12, oneWood())
          box(x, y, min(47, w - 15 - x), 1, '#ce9972')
          if (x + 47 < w - 14) {
            box(x + 2, y + 6, 1, 1, '#604050')
            box(x + 44, y + 6, 1, 1, '#604050')
            box(x + 5 + floor(r() * 13), y + floor(r() * 7 + 3), r() * 22, 1, '#97634c')
          }
        }
      function oneWood() {
        return ['#b5795b', '#ae7153', '#b77756', '#b57d61'][floor(r() * 4)]
      }
      box(11, 38, w - 22, 5, '#796476')
      box(11, h - 16, w - 22, 5, '#856d70')
      for (let x of [10, w - 18])
        for (let y = 40; y < h - 18; y += 22) {
          box(x, y, 8, 21, '#846d71')
          box(x, y, 3, 20, '#b8a5a1')
        }
      for (let x = 24; x < w - 30; x += 62) {
        for (let y of [21, h - 25]) {
          let c = ['#477497', '#a34243', '#39777a'][floor(r() * 3)]
          box(x, y, 57, 29, '#3e2d45')
          box(x + 2, y + 2, 53, 20, c)
          box(x + 2, y + 2, 53, 1, '#e1b998')
          box(x + 2, y + 23, 53, 4, '#705760')
          for (let j = 0; j < 8; j++) box(x + 5 + j * 6, y + 4, 3, 16, '#1613314d')
        }
      }
      for (let i of [-1, 1]) {
        box(a + i * 53, b - 46, 3, 94, '#d7ac7d')
        box(a - 53, b + i * 46, 108, 2, '#d7ac7d')
      }
      ring(a, b, 35, '#eac08a', 1, 2)
      box(a - 5, b - 18, 12, 9, '#eac08a')
      box(a - 1, b - 9, 4, 31, '#eac08a')
      box(a - 12, b - 4, 26, 3, '#eac08a')
      line(a - 18, b + 12, a, b + 21, '#eac08a', 3)
      line(a, b + 21, a + 18, b + 12, '#eac08a', 3)
    } else {
      box(0, 0, w, h, '#26223c')
      for (let x = 0; x < w; x += 12) box(x, 0, 6, h, '#584860')
      for (let y of [16, 32, h - 18, h - 4]) {
        box(0, y, w, 4, '#49485a')
        box(0, y, w, 1, '#aca4b0')
      }
      for (let y = 39; y < h - 37; y += 21)
        for (let x = 0; x < w; x += 21) floorTile(x, y, 21, '#768596', '#96a2aa', '#61667c', r)
      for (let y of [39, h - 31]) {
        box(0, y, w, 10, '#3c3751')
        box(0, y + 1, w, 7, '#dfa949')
        for (let x = 0; x < w; x += 4) box(x, y + 3, 2, 2, '#ffdc6b')
      }
      for (let i of [-1, 1]) {
        let x = a + i * w * 0.28
        for (let y of [51, h - 50]) {
          box(x - 10, y, 22, 15, ink)
          box(x - 9, y, 20, 13, '#322f4e')
          box(x - 9, y - 3, 20, 10, '#d8cbba')
          box(x - 8, y - 4, 18, 1, '#ffe7c5')
          box(x - 9, y + 5, 20, 2, '#ec7350')
        }
        for (let j = 0; j < 3; j++) {
          let u = a + i * (j * 8 + 21)
          line(u, b - 17, u + 10 * i, b - 7, '#c6cac1', 4)
          line(u, b + 3, u + 10 * i, b - 7, '#c6cac1', 4)
        }
      }
    }
    // Corner shading
    for (let i = 0; i < 24; i++) {
      ctx.strokeStyle = '#100e2b06'
      ctx.strokeRect(i + 0.5, i + 0.5, w - 2 * i - 1, h - 2 * i - 1)
    }
  })
}
// Build once at arena resolution. Keep walls, silhouettes, pickups and all UI
// independent of the owner's image. Never resize a full image in the frame loop.
const floorPreset = { stamp: 0, checked: 0, image: null, pending: 0, art: null }
function floorControls() {
  if ($('floorLive')) $('floorLive').hidden = !floorPreset.stamp
}
async function receiveFloor(state, photo) {
  if (!state || state.checked < floorPreset.checked) return
  floorPreset.checked = state.checked
  const stamp = state.stamp
  if (stamp !== floorPreset.stamp) {
    Object.assign(floorPreset, { stamp, pending: 0, image: null, art: null, base: null })
    floorControls()
  }
  if (!stamp || floorPreset.image || floorPreset.pending === stamp) return
  floorPreset.pending = stamp
  try {
    const source = photo || (await callServer('floorPicture', { stamp })).photo
    if (stamp !== floorPreset.stamp || !source?.startsWith('data:image/jpeg;base64,')) return
    const img = new Image()
    img.src = source
    await img.decode()
    if (stamp === floorPreset.stamp) floorPreset.image = img
  } catch {
    // Leave the normal arena in place and retry on the next account heartbeat.
  } finally {
    if (stamp === floorPreset.stamp) floorPreset.pending = 0
  }
}
function customFloor() {
  const img = floorPreset.image
  if (!img) return floorArt
  if (!floorPreset.art || floorPreset.base !== floorArt) {
    floorPreset.base = floorArt
    const w = floorArt.width,
      h = floorArt.height,
      x = 12,
      y = 38,
      fw = w - x * 2,
      fh = h - y - 13,
      scale = max(fw / img.naturalWidth, fh / img.naturalHeight),
      sw = fw / scale,
      sh = fh / scale
    floorPreset.art = make(w, h, () => {
      blit(floorArt, 0, 0)
      ctx.imageSmoothingEnabled = true
      ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, fw, fh)
      box(x, y, fw, fh, '#19203f62')
      for (let i = x + 28; i < w - x; i += 28) box(i, y, 1, fh, '#13132c24')
      for (let j = y + 28; j < y + fh; j += 28) box(x, j, fw, 1, '#13132c24')
      ctx.strokeStyle = '#181432a0'
      ctx.lineWidth = 2
      ctx.strokeRect(x + 1, y + 1, fw - 2, fh - 2)
    })
  }
  return floorPreset.art
}
function buildMap() {
  floorArt = makeArena(stage, W, H)
}
function arena() {
  blit(customFloor(), 0, 0)
  if (reducedFX || floorPreset.image) return
  ambientMap()
  if (stage >= 3) {
    biomeFX()
    return
  }
  if (!stage) {
    for (let [x, y] of parts) {
      for (let i = 0; i < 4; i++) {
        let t = time * 2 + (i * Math.PI) / 2
        line(x - 1, y - 1, x + 8 * cos(t) - 1, y + 8 * sin(t) - 1, '#7b7990', 3)
      }
      oval(x, y, 3, 3, '#202239')
      box(x - 1, y - 1, 3, 3, '#c5bec2')
    }
  } else if (stage == 1) {
    for (let i = 0; i < 55; i++) box(i % 2 ? 2 : W - 8, (time * 22 + 47 * i) % H, 4, 1, '#8adada')
  } else {
    for (let j of [0, 1]) {
      let X = floor((time * 145 + 600 * j) % (3 * W + 400)) - W * 1.28
      if (j) X = W - X
      for (let i = 0; i <= W / 80; i++) {
        let x = X + i * 80,
          y = j ? H - 20 : 8
        box(x, y, 78, 28, '#363552')
        box(x + 2, y + 2, 74, 24, '#a1adc0')
        box(x + 2, y + 3, 74, 2, '#e3cfba')
        box(x + 2, y + 21, 74, 3, '#c54d54')
        for (let k = 0; k < 4; k++) {
          box(x + 5 + k * 18, y + 6, 14, 12, '#293149')
          box(x + 6 + k * 18, y + 7, 11, 9, '#fcc86c')
          box(x + 8 + k * 18, y + 7, 2, 9, '#fff4be')
        }
      }
    }
  }
}
