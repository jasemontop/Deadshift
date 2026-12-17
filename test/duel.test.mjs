import { test } from 'node:test'
import assert from 'node:assert/strict'
import { challenges, createDuel } from '../duel.mjs'
import { createMovement } from '../movement.mjs'
import { encodeFrame, startArena } from '../arena.mjs'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
const users = [
  { slot: 0, hero: 1, name: 'Cloud' },
  { slot: 1, hero: 20, name: 'Nova' },
]

test('Only the challenged player can accept, and an offer can launch only once', async () => {
  const actors = new Map(
    users.map((q) => [
      q.name,
      {
        self: {
          name: q.name,
          ts: 500,
          zone: 'lobby',
          pose: JSON.stringify([30, 90, 1, 0, q.hero, 2, 1, 3]),
        },
      },
    ]),
  )
  let games = 0
  const offers = challenges(
    actors,
    async () => {
      games++
      return 'ABCDEF'
    },
    () => false,
  )
  const ask = () => offers.action('Cloud', { action: 'challenge', target: 'Nova' }, 505)
  const { code } = await ask()
  assert.equal(offers.inbox('Nova', 510).code, code)
  assert((await ask()).error)
  const command = { code, action: 'accept' }
  assert((await offers.action('Third', command, 520)).error)
  assert((await offers.action('Cloud', command, 525)).error)
  const join = await offers.action('Nova', command, 530)
  assert.equal(join.slot, 1)
  assert.equal(join.players[0].user, undefined)
  assert.equal(join.players[1].hero, 20)
  assert.equal((await offers.action('Cloud', { code, action: 'status' }, 532)).room, join.room)
  await offers.action('Nova', command, 534)
  assert.equal(games, 1)
})
test('Cancelled, declined and expired invitations cannot be reused', async () => {
  for (const action of ['cancel', 'decline', 'expired']) {
    const actors = new Map(
      users.map((q) => [q.name, { self: { name: q.name, ts: 500, zone: 'lobby', pose: '[]' } }]),
    )
    const offers = challenges(
      actors,
      async () => assert.fail(),
      () => false,
    )
    const { code } = await offers.action('Cloud', { action: 'challenge', target: 'Nova' }, 501)
    if (action === 'expired') offers.sweep(30502)
    else await offers.action(action === 'cancel' ? 'Cloud' : 'Nova', { action, code }, 502)
    assert(!offers.inbox('Nova', 505))
    assert(!(await offers.action('Nova', { action: 'accept', code }, 30503)).room)
  }
})
test('Duel uses equal stats, two round wins, and no survival earnings', () => {
  const duel = createDuel(users, {}, createMovement())
  assert.deepEqual(
    duel.frame(0).people.map((q) => [q.hp, q.speed]),
    [
      [200, 115],
      [200, 115],
    ],
  )
  for (let i = 0; i < 1500 && duel.phase !== 'ended'; i++) {
    const t = (i * 1000) / 60
    duel.controls(0, { seq: i + 1, wave: duel.wave, fire: true, a: duel.wave === 1 ? 0 : Math.PI }, t)
    duel.tick(t, 1 / 60)
  }
  const f = duel.frame(0)
  assert.equal(f.phase, 'ended')
  assert.deepEqual(f.duel.score, [2, 0])
  assert.equal(f.duel.winner, 0)
  assert.equal(f.earned + f.kills + f.score + f.cleared, 0)
  const quit = createDuel(users, {}, createMovement())
  quit.remove(0)
  assert.equal(quit.frame(0).duel.winner, 1)
})
test('Roster-only ghost movement never grants a dash or increased speed', () => {
  const m = createMovement()
  const players = Array.from({ length: 5 }, (_, slot) => [
    slot,
    100,
    90,
    slot === 4 ? 0 : 100,
    250,
    2200,
    slot === 4 ? 1 : 0,
  ])
  m.update({ w: 500, h: 342, wave: 1, play: true, players }, 100)
  const data = m.input(4, { t: 15, seq: 1, world: '1/500/342', steps: [[100, 423, 0, 1]] }, 105)
  assert.equal(data[0][3], 111.5)
  assert.equal(data[0][11], 0)
})
test('Compact and original updates reconstruct the same scene for large swarms', () => {
  const api = vm.createContext({ performance })
  vm.runInContext(readFileSync(new URL('../src/stream.js', import.meta.url), 'utf8'), api)
  const state = {
    serial: 1,
    phase: 'play',
    wave: 10,
    people: [{ slot: 0 }],
    shots: [],
    bits: [],
    zs: Array.from({ length: 145 }, (_, i) => [i + 1, 50, 80, 0, 100, 400]),
  }
  const next = {
    ...state,
    serial: 2,
    zs: state.zs.map(([uid, x, y, b, r, hp], i) => [uid, x + (i % 7) - 3, y + 2, b, r, hp]),
  }
  next.zs[0][1] = 1700
  next.zs[3][3] = 64
  const small = encodeFrame(next, state, true),
    legacy = encodeFrame(next, state, false)
  assert.ok(small.length < legacy.length * 0.75)
  for (const update of [small, legacy]) {
    const s = {}
    api.receiveState(s, { state })
    api.receiveState(s, JSON.parse(update))
    assert.deepEqual(JSON.parse(JSON.stringify(s.latest.zs)), next.zs)
  }
})

test('Contested duel boosts, wall bounces and split volleys follow the round', () => {
  let pose,
    now = 0,
    seq = 0
  const duel = createDuel(users, {}, { read: (i) => (i === 0 ? pose : null) })
  const tick = (n) => {
    for (let i = 0; i < n; i++) duel.tick((now += 1000 / 60), 1 / 60)
  }
  const fire = (slot, a) => duel.controls(slot, { seq: ++seq, wave: duel.wave, tap: seq, a }, now)
  const state = () => duel.frame(0)
  tick(309)
  assert.equal(state().duel.pickup.kind, 'guard')
  pose = { x: 270, y: 185, dir: 1, face: 0 }
  tick(1)
  pose = null
  assert(state().people[0].barrier)
  fire(1, Math.PI)
  tick(28)
  assert.equal(state().people[0].hp, 200)
  assert(!state().people[0].barrier)
  for (let i = 0; i < 10; i++) {
    fire(0, 0)
    tick(16)
  }
  tick(20)
  assert.equal(state().duel.point, 0)
  tick(250)
  assert.equal(state().duel.modifier, 'bounce')
  fire(0, 0)
  tick(27)
  assert(state().shots[0][2] < 0)
  tick(140)
  assert.equal(state().duel.pickup.kind, 'burst')
  pose = { x: 270, y: 185, dir: -1, face: 0 }
  tick(1)
  pose = null
  assert(state().people[0].burstTime > 3)
  for (let i = 0; i < 10; i++) {
    fire(1, 0)
    tick(16)
  }
  tick(20)
  assert.equal(state().duel.point, 1)
  tick(250)
  assert.equal(state().duel.modifier, 'split')
  fire(0, 0)
  tick(16)
  fire(0, 0)
  tick(16)
  fire(0, 0)
  tick(1)
  assert.equal(state().shots.length, 5)
  assert.equal(state().earned, 0)
})

test('Host rules and individual guns survive acceptance only with an agreed bid', async () => {
  const actors = new Map(
    users.map((q) => [q.name, { self: { name: q.name, ts: 10, zone: 'lobby', pose: '[0,0,0,0,1]' } }]),
  )
  const games = []
  const d = challenges(
    actors,
    async (rows, now, rules) => {
      games.push({ rows, rules })
      return 'ABCDEF'
    },
    () => false,
    async () => true,
  )
  const rules = { rounds: 5, targetScore: 3, stake: 2000 }
  const challenge = { action: 'challenge', target: 'Nova', ...rules, gun: 4, confirmStake: 2000 }
  assert((await d.action('Cloud', { ...challenge, rounds: 2 }, 13)).error)
  assert((await d.action('Cloud', { ...challenge, confirmStake: 1 }, 13)).error)
  const { code } = await d.action('Cloud', challenge, 14)
  assert.deepEqual(d.inbox('Nova', 15).rules, rules)
  const join = { code, action: 'accept', gun: 2, targetScore: 10, stake: 2000 }
  assert((await d.action('Nova', join, 16)).error)
  assert.equal(games.length, 0)
  await d.action('Nova', { ...join, confirmStake: 2000 }, 17)
  assert.deepEqual(games[0].rules, rules)
  assert.deepEqual(
    games[0].rows.map((p) => p.duelGun),
    [4, 2],
  )
})

function fight(gun = 2) {
  let now = 0,
    seq = 0
  const actors = [
    { x: 136, y: 185, dir: 1, face: 0 },
    { x: 404, y: 185, dir: -1, face: 0 },
  ]
  const duel = createDuel(
    users.map((q) => ({ ...q, duelGun: gun })),
    {},
    { read: (slot) => actors[slot] },
  )
  const tick = (dt = 1 / 60) => duel.tick((now += dt * 1000), dt)
  while (duel.frame(0).duel.status !== 'fight') tick()
  const fire = (slot = 0, a = 0) => duel.controls(slot, { wave: 1, seq: ++seq, tap: seq, a }, now)
  return { duel, actors, tick, fire, frame: () => duel.frame(0) }
}

test('Railgun hits a player between frames, including the head, and ignores empty space above', () => {
  for (const [height, hp] of [
    [0, 157],
    [22, 157],
    [32, 200],
  ]) {
    const { actors, fire, tick, frame } = fight()
    actors[1].x = 185
    actors[1].y += height
    fire()
    tick(0.05)
    tick(0.05)
    assert.equal(frame().people[1].hp, hp)
    assert.equal(frame().shots.length, hp === 200 ? 1 : 0)
  }
})

test('Real 60 Hz ticks catch a grazing hit and a moving player crossing a projectile', () => {
  for (const moving of [false, true]) {
    const { actors, fire, tick, frame } = fight()
    actors[1].x = 142 + (715 * 1.5) / 60
    actors[1].y = moving ? 130 : 170.5
    fire()
    tick()
    assert.equal(frame().people[1].hp, 200)
    if (moving) actors[1].y = 230
    tick()
    assert.equal(frame().people[1].hp, 157)
    assert.equal(frame().shots.length, 0)
    tick()
    assert.equal(frame().people[1].hp, 157)
  }
})

test('A dash parries on the path, and early taps do not fire long after release', () => {
  const { actors, fire, tick, frame, duel } = fight()
  actors[1].x = 190
  duel.controls(1, { wave: 1, seq: 1, dash: 1 }, frame().total * 1000)
  fire()
  for (let i = 0; i < 4; i++) tick()
  assert(frame().shots[0][2] < 0)
  fire()
  for (let i = 0; i < 48; i++) tick()
  assert.deepEqual(
    frame().people.map((q) => q.hp),
    [157, 200],
  )
  assert.equal(frame().people[0].shotNo, 1)
})

test('Duel shots and impacts reach the outgoing packet on their simulation tick', () => {
  const room = startArena(users, { duel: true }, createMovement(), 0)
  let now = 1000
  const step = () => room.run((now += 1000 / 60 + 0.001))
  while (room.packet.data.duel.status !== 'fight') step()
  room.controls(0, { wave: 1, seq: 1, tap: 1, a: 0 }, now)
  step()
  assert.equal(room.packet.data.shots.length, 1)
  const first = room.packet.serial
  let n = 0
  while (room.packet.data.shots.length && n++ < 70) step()
  assert.equal(room.packet.serial, first + n)
  assert.equal(room.packet.data.people[1].hp, 180)
})
