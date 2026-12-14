import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

function playback() {
  const api = vm.createContext({ prev: 0, performance: { now: () => api.prev } })
  vm.runInContext(
    'const {min,max,hypot,abs}=Math,clamp=(v,a,b)=>min(b,max(a,v));' +
      readFileSync(new URL('../src/motion.js', import.meta.url), 'utf8'),
    api,
  )
  return api
}

for (const hz of [30, 60, 120]) {
  test('A moving zombie stays in stride with duplicate ticks and bunched frames at ' + hz + ' Hz', () => {
    const api = playback(),
      dt = 1 / hz,
      frames = []
    const delays = [41, 54, 38, 68, 47, 46, 79, 42, 49, 97, 58, 49, 43, 42, 68, 50]
    const speed = 46
    let last = 0
    for (let n = 0; n < 120; n++) {
      const t = Math.round((n * 1000) / 30)
      last = Math.max(last, Math.ceil((t + delays[n % 16]) / 12) * 12)
      frames.push({ t, arrival: last })
      if (n % 11 === 7) frames.push({ t, arrival: last + 12 })
    }
    let i = 0,
      timing,
      z,
      peak = 0,
      mistakes = 0,
      samples = 0
    for (let now = 0; now < 4450; now += 1000 / hz) {
      const before = z?.x
      while (i < frames.length && frames[i].arrival <= now) {
        const { t } = frames[i++]
        if (frames[i]?.arrival <= now) continue
        const row = {
          id: 0,
          x: 100 + Math.round((Math.min(t, 3200) * speed) / 250) / 4,
          y: 80,
          walk: 0,
          dir: 1,
        }
        timing = api.hordeClock(timing, now, t)
        api.trackFoe(row, z, timing)
        if (z) assert.equal(row.x, z.x, 'Receiving a packet must not move the rendered sprite')
        z = row
      }
      if (!z) continue
      api.playHorde([z], timing, now, dt)
      if (now > 600 && now < 3200) {
        const actual = (z.x - before) * hz
        assert.ok(actual > 0, 'Unexpected pause during constant motion')
        peak = Math.max(peak, actual)
        mistakes += Math.abs(actual - speed)
        samples++
      }
    }
    assert.ok(peak < speed * 1.6)
    assert.ok(mistakes / samples < speed * 0.15)
    assert.equal(z.x, 247.25)
  })
}
test('A stall has a bounded coast, a warp and a fresh arena snap to their real positions', () => {
  const api = playback()
  let t = api.hordeClock(null, 0, 0)
  let z = { id: 2, x: 80, y: 60, dir: 1, walk: 0 }
  api.trackFoe(z, null, t)
  t = api.hordeClock(t, 40, 40)
  const next = { ...z, x: 84 }
  api.trackFoe(next, z, t)
  for (let i = 1; i <= 90; i++) api.playHorde([next], t, 40 + (1000 * i) / 60, 1 / 60)
  assert.ok(next.x >= 84 && next.x < 99)
  t = api.hordeClock(t, 1540, 1540)
  const fresh = { id: 2, x: 120, y: 60, dir: 1, walk: 0, warp: { x: 160, y: 60 } }
  api.trackFoe(fresh, next, t)
  assert.equal(fresh.x, 120)
  const warp = { id: 2, x: 160, y: 60, dir: 1, walk: 0 }
  api.trackFoe(warp, fresh, api.hordeClock(t, 1580, 1580))
  assert.equal(warp.x, 160)
  assert.equal(warp.trailFrames.length, 1)
})

test('The local guest applies input before any acknowledgement and keeps unconfirmed steps', () => {
  const api = playback()
  const squad = { slot: 1, playing: true, realtime: true, started: true }
  const m = (squad.motion = {
    world: '1/600/380',
    history: new Map(),
    steps: [],
    peers: new Map(),
    adjustX: 0,
    adjustY: 0,
    ws: { readyState: 1, bufferedAmount: 0, send() {} },
    seq: 0,
    sent: -500,
    started: 0,
  })
  Object.assign(api, {
    W: 600,
    H: 380,
    scene: 'play',
    party: squad,
    device: 'test',
    G: { wave: 1 },
    p: { x: 100, y: 90, dir: 1, face: 0, hp: 100 },
    chatOpen: false,
    $: () => ({ hidden: true }),
    moveDir: () => [1, 0],
    keys: {},
    look: null,
    aim: null,
    trigger: null,
  })
  Object.assign(api.p, { speed: 105, dashWait: 0, step: 0 })
  const code = readFileSync(new URL('../src/party.js', import.meta.url), 'utf8')
  vm.runInContext(
    code.slice(code.indexOf('function moveGuest'), code.indexOf('function reconcileGuest')),
    api,
  )
  for (let i = 1; i <= 9; i++) {
    api.prev = (i * 1000) / 60
    api.moveGuest(1 / 60)
    api.updateMotion(1 / 60)
    assert.equal(api.p.x, 100 + i * 1.75)
  }
  api.receiveMotion(squad, m, [1, m.world, 1, 101.75, 90, 105, 0, 1, 0, 100, 1000 / 60, 0])
  assert.equal(m.adjustX, 0)
  assert.equal(api.p.x, 115.75)
})

test('A delayed frame cannot rewind a newer one before or after a draw', () => {
  const api = playback()
  const code = readFileSync(new URL('../src/party.js', import.meta.url), 'utf8')
  vm.runInContext(
    code.slice(code.indexOf('function queueArena'), code.indexOf('function partyResult')),
    api,
  )
  const squad = (api.party = { playing: true, slot: 1 })
  const got = []
  api.applyFrame = ({ serial }, at) => got.push([serial, at])
  const send = (serial, tick, now) => api.queueArena(squad, JSON.stringify({ serial, tick }), now)
  send(81, 3683, 120)
  send(80, 3633, 131)
  api.consumeArena(squad)
  send(79, 3583, 148)
  assert.equal(squad.latest, null)
  send(82, 3683, 150)
  api.consumeArena(squad)
  assert.deepEqual(got, [
    [81, 120],
    [82, 150],
  ])
})
