import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { startArena } from '../arena.mjs'
import { createMovement } from '../movement.mjs'
import { createSimulation } from '../simulation.mjs'

const roster = [
  { slot: 0, hero: 1, name: 'Leader' },
  { slot: 1, hero: 2, name: 'Guest' },
]
const options = { w: 600, h: 360, stage: 0, hard: 0 }
const decoder = vm.createContext({ performance })
vm.runInContext(readFileSync(new URL('../src/stream.js', import.meta.url), 'utf8'), decoder)

test('Independent server clock keeps a crowded party running without host frames', () => {
  const room = startArena(roster, options, createMovement(), 0)
  room.run(1900)
  for (let j = 0; j < 6; j++) assert.equal(room.game.extraHorde(0, 20), 20)
  const first = room.packet.data.serial
  const client = {}
  let full = 0,
    sent = 0
  for (let step = 1; step <= 120; step++) {
    const previous = room.packet
    room.run(1900 + (step * 1000) / 60 + 0.01)
    if (previous === room.packet) continue
    const packet = room.packet
    const wire = (client.baseFrame && packet.delta) || packet.full
    decoder.receiveState(client, JSON.parse(wire))
    assert.deepEqual(JSON.parse(JSON.stringify(client.latest)), packet.data)
    // The renderer is allowed to modify visible coordinates.
    client.latest.people[0].x = -100
    full += packet.full.length
    sent += wire.length
  }
  assert.ok(room.packet.data.zs.length >= 100)
  assert.equal(room.packet.data.serial - first, 60)
  assert.ok(sent < full * 0.75, 'compact frames should save at least 25% of uncompressed data')
  assert.equal(room.packet.data.need, 167)
})
test('A fresh full frame recovers a skipped delta and late packets cannot rewind it', () => {
  const room = startArena(roster, options, createMovement(), 0)
  const s = {}
  decoder.receiveState(s, JSON.parse(room.packet.full))
  room.run(1950)
  const older = room.packet
  room.run(1990)
  decoder.receiveState(s, JSON.parse(room.packet.delta))
  assert.equal(s.resync, true)
  decoder.receiveState(s, JSON.parse(room.packet.full))
  assert.equal(s.resync, false)
  decoder.receiveState(s, JSON.parse(older.full))
  assert.equal(s.latest.serial, room.packet.serial)
})
test('The server validates purchases for both slots and applies each order once', () => {
  const room = startArena(roster, options, createMovement(), 0)
  const skills = [1, 0, 1, 3, 0, 0, 0, 4]
  const order = [1, 1, 1, 0, 120, 110, false]
  room.controls(0, { skills }, 500)
  room.controls(1, { skills }, 500)
  room.run(1910)
  room.controls(1, { order, wave: 1 }, 1950)
  room.controls(1, { order, wave: 1 }, 1960)
  room.controls(0, { order: [1, 3, 3, 0, 241, 163, true], wave: 1 }, 1970)
  room.run(2010)
  const state = room.packet.data
  assert.deepEqual(
    state.people.map((q) => q.coins),
    [12, 22],
  )
  assert.deepEqual(
    state.builds.map((b) => b.owner),
    [1, 0],
  )
  assert.equal(state.builds[1].rot, true)
  assert.equal(room.game.extraHorde(7, 1), 1)
  assert.equal(room.game.extraHorde(7, 5), 0)
  assert(room.game.frame(2050).zs.some((row) => (row[3] & 31) === 7))
  assert.equal(room.game.extraHorde(0, 21), 0)
})
test('Movement gaps recover without double-counting late or repeated commands', () => {
  const m = createMovement()
  const g = createSimulation(roster, options, m)
  m.update(g.arenaState(), 100)
  const start = g.frame(0).people[1].x
  const base = { world: '1/600/360', steps: [[50, 100, 0, 0]], t: 60 }
  m.input(1, { ...base, seq: 1 }, 130)
  const row = {
    ...base,
    seq: 3,
    backup: [
      [1, base.steps],
      [2, base.steps],
    ],
  }
  m.input(1, row, 250)
  m.input(1, { ...base, seq: 2 }, 251)
  m.input(1, row, 260)
  g.tick(265, 1 / 60)
  assert.equal(g.frame(0).people[1].x, start + 15)
})
test('Only the leader advances a cleared wave and old inputs cannot start the next one', () => {
  const g = createSimulation(
    [
      { slot: 0, hero: 20, name: 'A' },
      { slot: 1, hero: 20, name: 'B' },
    ],
    options,
    createMovement(),
  )
  for (let n = 0; n < 3000 && g.phase === 'play'; n++) {
    if (n % 3 === 0) {
      const f = g.frame(0)
      for (const q of f.people) {
        const targets = f.zs
          .slice()
          .sort(
            (a, b) =>
              Math.hypot(a[1] / 4 - q.x, a[2] / 4 - q.y) - Math.hypot(b[1] / 4 - q.x, b[2] / 4 - q.y),
          )
        if (targets.length) {
          const [, x, y] = targets[0]
          g.controls(q.slot, { fire: true, a: Math.atan2(y / 4 - q.y, x / 4 - q.x) }, n * 17)
        }
      }
    }
    g.tick(n * 17, 1 / 60)
  }
  assert.equal(g.phase, 'rest')
  const f = g.frame(0)
  assert.equal(f.done, f.need)
  assert.equal(g.extraHorde(2, 5), 0)
  g.controls(1, { wave: 1, advance: true }, 52000)
  assert.equal(g.phase, 'rest')
  g.controls(0, { wave: 1, advance: true }, 52020)
  assert.equal(g.wave, 2)
  assert.equal(g.phase, 'play')
  g.controls(0, { wave: 1, advance: true }, 52060)
  assert.equal(g.wave, 2)
})

import { roomRelay } from '../realtime.mjs'
import { handle } from '../service.mjs'
import { DatabaseSync } from 'node:sqlite'
import { randomBytes } from 'node:crypto'

test('Only the owner can send a group and a request cannot follow a player into another wave', async () => {
  const token = () => randomBytes(24).toString('hex')
  const sql = new DatabaseSync(':memory:')
  sql.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'))
  const db = {
    pin: token(),
    sessions: new Map(),
    prepare(query) {
      const stmt = sql.prepare(query)
      return {
        bind(...a) {
          return {
            run: async () => ({ meta: stmt.run(...a) }),
            first: () => stmt.get(...a),
            all: () => ({ results: stmt.all(...a) }),
          }
        },
      }
    },
  }
  db.relay = roomRelay(db)
  const send = (key, op, fields = {}) => handle(db, { key, op, ...fields })
  const owner = token(),
    user = token(),
    target = 'Visitor'
  assert.equal((await send(owner, 'claim', { name: 'jasem', pin: '1398', code: db.pin })).admin, true)
  assert.equal((await send(user, 'claim', { name: target, pin: '3271' })).name, target)
  const state = { playing: true, runKey: '12-34-56', currentWave: 3, active: true }
  await send(user, 'sync', state)
  const request = { target, action: 'spawn', kind: 1, count: 5, wave: 3, runKey: state.runKey }
  assert.equal((await send(user, 'admin', request)).error, 'Owner only.')
  assert((await send(owner, 'admin', { ...request, count: 99 })).error)
  assert((await send(owner, 'admin', { ...request, kind: 6 })).error)
  assert((await send(owner, 'admin', { ...request, wave: 2 })).error)
  assert.equal((await send(owner, 'admin', request)).queued, true)
  assert((await send(owner, 'admin', request)).error)
  assert.equal((await send(user, 'sync', state)).spawn.count, 5)
  assert.equal((await send(user, 'sync', state)).spawn, undefined)
  await send(user, 'sync', { ...state, runKey: '55-23-90' })
  assert((await send(owner, 'admin', request)).error)
  assert((await send(owner, 'admin', { ...request, runKey: '55-23-90' })).queued)
  assert.equal(
    (await send(user, 'sync', { ...state, runKey: '55-23-90', currentWave: 4 })).spawn,
    undefined,
  )
  await send(user, 'sync', { playing: false })
  assert((await send(owner, 'admin', request)).error)
  sql.close()
})

test('Quasar retains the galaxy character and health bonus in a server party', () => {
  const game = createSimulation(
    [roster[0], { slot: 1, name: 'Orbit', hero: 21 }],
    options,
    createMovement(),
  )
  const guest = game.frame(0).people[1]
  assert.equal(guest.id, 21)
  assert.equal(guest.maxhp, 275)
})

test('Run grants stay in their own wallet and every survival perk can reach the higher cap', () => {
  const game = createSimulation(
    [
      { slot: 0, hero: 21, name: 'Solar' },
      { slot: 1, hero: 22, name: 'Shade' },
    ],
    options,
    createMovement(),
  )
  assert.equal(game.grantCoins(1, 1000000), true)
  assert.equal(game.grantCoins(3, 5), false)
  assert.equal(game.grantCoins(0, -2), false)
  const before = game.frame(0).people
  assert.equal(before[0].coins, 0)
  assert.equal(before[1].coins, 1000000)
  let seq = 0
  for (const [item, cap] of [
    [5, 14],
    [6, 10],
    [7, 12],
  ]) {
    for (let i = 0; i < cap; i++) game.controls(1, { order: [++seq, item], seq }, seq * 50)
    const state = game.frame(0).people[1]
    assert.equal(state.buys[item], cap)
    game.controls(1, { order: [++seq, item], seq }, seq * 50)
    assert.equal(game.frame(0).people[1].coins, state.coins)
  }
  const [a, b] = game.frame(0).people
  assert.equal(b.maxhp, 250 + 14 * 30)
  assert.equal(b.speed, 225)
  assert(Math.abs(b.armor - 0.88 ** 12) < 0.00001)
  assert.equal(a.maxhp, 275)
  assert.equal(a.coins, 0)
})
test('50-zombie requests have a one-second cooldown and solo requests are delivered once', () => {
  const r = roomRelay({}),
    runKey = '44-22-11'
  r.status('solo', { playing: true, active: true, currentWave: 4, runKey }, 100)
  const req = { kind: 0, count: 50, runKey, wave: 4 }
  assert.equal(r.spawn('solo', req, 101).count, 50)
  assert(r.spawn('solo', req, 1100).error)
  assert.equal(r.spawn('solo', req, 1101).count, 50)
  assert.deepEqual(
    r.command('solo', 1200).groups.map((m) => m.count),
    [50, 50],
  )
  assert.equal(r.command('solo', 1201), undefined)
  assert.equal(r.coins('solo', 999, 1300).queued, true)
  assert.deepEqual(r.credit('solo'), { runKey, total: 999 })
  r.status('solo', { playing: true, currentWave: 1, active: true, runKey: '11-11-11' }, 1500)
  assert.equal(r.credit('solo'), undefined)
})
test('Star upgrades and training apply exactly once per player on a party server', () => {
  const game = createSimulation(roster, options, createMovement())
  const old = game.frame(0).people[1]
  for (let seq = 1; seq <= 3; seq++) game.controls(1, { seq, skills: [2, 1, 1, 0, 1, 1, 2, 3] }, seq * 30)
  const [host, guest] = game.frame(0).people
  assert.equal(guest.maxhp, old.maxhp + 10)
  assert.equal(guest.speed, 105 + 8.4)
  assert.equal(guest.coins, 30)
  assert.equal(host.coins, 0)
})

test('Three rapid purchases survive retransmission and only charge the guest once', () => {
  const game = createSimulation(roster, options, createMovement())
  game.grantCoins(1, 10000)
  const orders = [
    [1, 0],
    [2, 0],
    [3, 6],
  ]
  for (let seq = 1; seq <= 4; seq++) game.controls(1, { orders, wave: 1, seq }, seq * 30)
  const [host, guest] = game.frame(0).people
  assert.equal(guest.ack, 3)
  assert.equal(guest.tier, 2)
  assert.equal(guest.buys[6], 1)
  assert.equal(guest.coins, 10000 - 235)
  assert.equal(host.tier, 0)
  assert.equal(host.coins, 0)
})
test('An owner who spectates a server match can move but cannot fight or buy', () => {
  const game = createSimulation(roster, options, createMovement())
  assert(game.addOwner({ slot: 4, name: 'jasem', hero: 24, observer: true }))
  game.controls(4, { seq: 1, wave: 1, fire: true, order: [1, 0], skills: [3, 3, 3, 3, 3, 3, 3, 3] }, 100)
  const q = game.frame(0).people.find((q) => q.slot === 4)
  assert(q.ghost && q.observer)
  assert.equal(q.hp, 0)
  assert.equal(q.tier, 0)
  assert(!q.shotNo)
})

test('Holding Hellgate clears ten real waves, and releasing stops the next one', () => {
  const g = createSimulation(
    [{ slot: 0, name: 'jasem', hero: 29, sovereign: true }, roster[1]],
    options,
    createMovement(),
  )
  let now = 0
  let kills = 0
  for (let wave = 1; wave <= 10; wave++) {
    for (let i = 0; g.phase === 'play' && i < 600; i++) {
      g.controls(0, { gate: true, wave }, now)
      g.tick((now += 25), 0.025)
    }
    const f = g.frame(0)
    assert.equal(g.phase, 'rest')
    assert.equal(f.cleared, wave)
    assert.equal(f.kills - kills, f.need)
    assert.equal(f.people[0].energy, 100)
    kills = f.kills
    g.controls(0, { advance: true, wave }, now)
  }
  for (let i = 0; i < 49; i++) g.tick((now += 25), 0.025)
  const f = g.frame(0)
  assert.equal(f.wave, 11)
  assert.equal(f.people[0].powerT, 0)
  assert(f.zs.length > 0)
})
test('Only sealed owner has Colossus and normal characters cannot recast, including as a guest', () => {
  const g = createSimulation(
    [
      { slot: 0, name: 'Fake', hero: 29 },
      { slot: 1, name: 'jasem', sovereign: true, hero: 20 },
    ],
    options,
    createMovement(),
  )
  for (let i = 1; i < 3; i++) {
    for (let slot = 0; slot <= 1; slot++)
      g.controls(slot, { cast: i, colossus: true, fire: true, a: 1 }, i * 100)
    for (let j = 0; j < 4; j++) g.tick(i * 100 + j * 25, 0.025)
    const [fake, admin] = g.frame(0).people
    assert.equal(fake.id, 1)
    assert(!fake.colossus && !fake.powerT)
    assert(admin.colossus && admin.energy === 0)
    assert(Math.abs(admin.powerAge - i * 0.1) < 0.001)
  }
  g.controls(1, { colossus: false }, 400)
  assert.equal(g.frame(0).people[1].colossus, false)
})
test('Fifty bosses spawn with intact armor and advance the correct wave budget', () => {
  const g = createSimulation(roster, options, createMovement())
  const need = g.frame(0).need
  assert.equal(g.extraHorde(6, 50), 50)
  const f = g.frame(0)
  assert.equal(f.need, need + 50)
  assert.equal(f.zs.length, 50)
  assert(f.zs.every((z) => (z[3] & 31) === 6 && z[3] >> 15 === 3))
  assert.equal(g.extraHorde(6, 49), 0)
})
test('Endless Hellgate follows the held button beyond ten seconds, stops on release and times out on lost input', () => {
  const g = createSimulation(
    [{ slot: 0, name: 'jasem', hero: 29, sovereign: true }],
    { ...options, hard: 3 },
    createMovement(),
  )
  let now = 0
  for (let i = 0; i < 460; i++) {
    g.controls(0, { gate: true }, now)
    g.tick((now += 25), 0.025)
  }
  assert(g.frame(0).people[0].powerAge > 11)
  g.controls(0, { gate: false }, now)
  for (let i = 0; i < 18; i++) g.tick((now += 25), 0.025)
  const f = g.frame(0)
  g.controls(0, { gate: true }, now)
  g.tick((now += 25), 0.025)
  assert(g.frame(0).people[0].powerT > 0)
  for (let i = 0; i < 30; i++) g.tick((now += 25), 0.025)
  assert.equal(g.frame(0).people[0].powerT, 0)
  assert.equal(f.wave, 1)
  assert.equal(f.cleared, 0)
  assert.equal(f.timeBonus, 150)
  assert(f.kills > 150 && f.zs.length && f.people[0].powerT <= 0)
})

test('Every character above 25M gets one ten-second clock, even with repeated inputs or a stalled tick', () => {
  for (let hero = 21; hero <= 28; hero++) {
    const g = createSimulation(
      [roster[0], { slot: 1, name: 'jasem', hero, sovereign: true }],
      options,
      createMovement(),
    )
    g.controls(1, { cast: 1 }, 0)
    g.tick(25, 0.025)
    const guest = () => g.frame(0).people[1]
    assert.equal(guest().powerT, 10)
    g.controls(1, { cast: 2 }, 5000)
    g.tick(5025, 0.025)
    assert.equal(guest().powerT, 5)
    g.tick(10000, 0.025)
    assert(guest().powerT > 0)
    g.tick(10025, 0.025)
    assert.equal(guest().powerT, 0)
    g.controls(1, { cast: 3 }, 10040)
    g.tick(10050, 0.025)
    assert.equal(guest().powerT, 0)
    assert.equal(guest().energy, 0)
    assert.equal(guest().cooldown, 14.975)
    g.tick(25025, 0.025)
    assert.equal(guest().cooldown, 0)
    assert.equal(guest().energy, 0)
  }
})

test('The timer counts wave clear and intermission, then carries only the remaining time into play', () => {
  const g = createSimulation(
    [{ slot: 0, name: 'jasem', hero: 28, sovereign: true }],
    options,
    createMovement(),
  )
  const player = () => g.frame(0).people[0]
  let now = 0
  for (let i = 0; i < 1300 && g.active; i++) {
    g.controls(0, { colossus: true, fire: true, a: i * 0.53 }, now)
    if (g.frame(0).done >= 20) g.controls(0, { cast: 1, colossus: true, fire: true, a: i * 0.53 }, now)
    g.tick((now += 25), 0.025)
  }
  const left = player().powerT
  assert(left > 2 && !g.active)
  for (let i = 0; i < 60; i++) g.tick((now += 25), 0.025)
  assert.equal(g.phase, 'rest')
  assert(Math.abs(player().powerT - (left - 1.5)) < 0.001)
  g.controls(0, { advance: true, wave: 1 }, now)
  g.tick((now += 25), 0.025)
  assert.equal(g.wave, 2)
  assert(Math.abs(player().powerT - (left - 1.525)) < 0.001)
  g.tick(now + 10000, 0.025)
  assert.equal(player().powerT, 0)
})

test('All 29 public characters lock out charge during their effect and the next 15 seconds', () => {
  for (let hero = 0; hero < 29; hero++) {
    const game = createSimulation(
      [{ slot: 0, name: 'jasem', hero, sovereign: true }],
      options,
      createMovement(),
    )
    const unit = () => game.frame(0).people[0]
    game.controls(0, { cast: 1 }, 0)
    game.tick(25, 0.025)
    assert(unit().powerT > 0, 'initial cast ' + hero)
    let now = 25
    while (unit().powerT > 0 && now < 11000) {
      game.controls(0, { cast: 2, fire: true, a: 0 }, now)
      game.tick((now += 25), 0.025)
      assert.equal(unit().energy, 0, 'blocked charge ' + hero)
    }
    assert(unit().cooldown > 14.9, 'full cooldown ' + hero)
    game.controls(0, { cast: 3, fire: true, a: 0 }, now + 14000)
    game.tick(now + 14000, 0.025)
    assert.equal(unit().powerT, 0)
    assert.equal(unit().energy, 0)
    game.tick(now + 15025, 0.025)
    assert.equal(unit().cooldown, 0)
  }
})

test('Match gifts reach only their player by socket and recover on sync without crossing runs', () => {
  const db = { prepare: () => ({ bind: () => ({ run: async () => ({}) }) }) }
  const r = roomRelay(db),
    now = Date.now(),
    room = 'ABCDEF'
  const members = roster.map((p) => ({ ...p, user: p.name }))
  const packets = [[], []]
  r.launch(room, 'Leader', members, now, options)
  for (const { user, slot } of members) {
    r.status(user, { playing: true, active: true, currentWave: 1, room, runKey: '1-2-' + slot }, now)
    r.pull(room, user, { seq: 1 }, now, {
      open: () => true,
      arena: () => true,
      send: (packet) => packets[slot].push(packet),
    })
  }
  r.notifyPlayer('Guest')
  assert.deepEqual(packets[1].shift(), { inboxChanged: true })
  assert(r.coins('Guest', -1, now).error)
  assert.equal(packets[1].length, 0)
  assert(r.coins('Guest', 333, now).ok)
  assert.equal(packets[0].length, 0)
  const first = r.matchNotices('Guest', 0, now)
  assert.deepEqual(packets[1][0], { matchNotices: first })
  assert.equal(first[0].amount, 333)
  assert.equal(first[0].runKey, '1-2-1')
  assert.equal(r.matchNotices('Leader', 0, now), undefined)
  assert.equal(r.matchNotices('Guest', first[0].seq, now), undefined)
  assert(r.coins('Guest', 555, now).ok)
  r.status('Guest', { playing: true, active: true, currentWave: 1, room, runKey: '1-2-3' }, now)
  assert.equal(r.matchNotices('Guest', 0, now), undefined)
  r.leave(room, 'Guest')
  r.leave(room, 'Leader')
})
