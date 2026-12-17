import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { readCash, cashAdd, cashSub, cashShort } from '../money.mjs'
import { createMovement } from '../movement.mjs'
import { createSimulation } from '../simulation.mjs'

test('Compact balance input and leaderboard display preserve currency units', () => {
  for (const [v, n] of [
    ['1k', 1000],
    ['10K', 10000],
    ['1m', 1000000],
    ['10.1m', 10100000],
    ['1b', 1000000000],
    ['0.001K', 1],
    ['9,999,001', 9999001],
  ]) {
    assert.equal(readCash(v), n)
  }
  for (const v of ['-1M', '1e5', '1..1K', 'Infinity', '', '1,23', '0.0009k', '10mb', '2.1'])
    assert.equal(readCash(v), null)
  assert.equal(cashShort(10100000), '10.1M')
  assert.equal(cashShort('12345000000'), '12.34B')
  const n = '100000000000000000000000000000001'
  assert.equal(cashSub(cashAdd(n, 103), 103), n)
  assert.equal(cashSub(cashAdd(Number.MAX_SAFE_INTEGER, 1), 1), Number.MAX_SAFE_INTEGER)
})
test('All twelve added defenses place independently on the party server with exact large balances', () => {
  const roster = [
    { name: 'Leader', hero: 25, slot: 0 },
    { name: 'Guest', hero: 22, slot: 1 },
  ]
  const game = createSimulation(roster, { w: 600, h: 360, stage: 2, hard: 0 }, createMovement())
  const money = '123456789012345678901234567890'
  assert(game.grantCoins(1, money))
  let seq = 0
  for (let kind = 1; kind <= 3; kind++)
    for (let mod = 9; mod <= 12; mod++) {
      const order = [++seq, kind, kind, mod, 90 + (mod - 9) * 100, kind * 90, false]
      game.controls(1, { seq, wave: 1, order }, seq * 30)
      const last = game.frame(0).builds.at(-1)
      assert.equal(last.kind, kind)
      assert.equal(last.mod, mod)
      assert.equal(last.owner, 1)
    }
  const bill = [18, 65, 28].reduce((v, base, i) => v + 4 * base + 6 * [7, 38, 10][i] + 5, 0)
  const frame = game.frame(0)
  assert.equal(frame.builds.length, 12)
  assert.equal(frame.people[0].coins, 0)
  assert.equal(frame.people[1].coins, cashSub(money, bill))
})
function rules(name, context) {
  const src = readFileSync(new URL('../src/' + name + '.js', import.meta.url), 'utf8')
  vm.runInNewContext(src.split('/* SIM START */')[1].split('/* SIM END */')[0], context)
}
test('Daybreak sweeps enemies on the ray and applies exactly one final burst, clearing only enemy shots', () => {
  const p = { powerAge: 0, x: 0, y: 0, powerDir: 1 }
  const a = { x: 250 * Math.cos(0.25), y: 250 * Math.sin(0.25), hp: 10000, r: 10 }
  const b = { x: 250, y: 0, hp: 10000, r: 10, boss: true }
  const G = { zs: [a, b], shots: [{ enemy: true, life: 3 }, { life: 4 }] }
  const context = { G, p, damage: (z, n) => (z.hp -= n), fx: () => {} }
  for (const key of ['round', 'max', 'hypot', 'abs', 'atan2', 'sin']) context[key] = Math[key]
  rules('light', context)
  context.daybreakPulse(1)
  assert.equal(a.hp, 9931)
  assert.equal(b.hp, 10000)
  p.powerAge = 7.2
  context.daybreakPulse(1)
  context.daybreakPulse(1)
  assert.equal(a.hp, 9456)
  assert.equal(b.hp, 9120)
  assert.deepEqual(
    G.shots.map((s) => s.life),
    [0, 4],
  )
})
test('Optional goals reward the team and never add enemies to the wave', () => {
  for (const kind of [6, 7, 8, 9]) {
    const p = { hp: 50, inv: 0, x: 100, y: 100 },
      G = {
        wave: 3,
        need: 50,
        done: 4,
        zs: [{ hp: 8, x: 500, y: 300 }],
        friends: [],
        coins: 0,
        earned: 0,
        builds: [],
        t: 6,
        total: 6,
        jobBag: [kind],
      }
    const noop = () => {}
    const ctx = {
      G,
      p,
      TAU: Math.PI * 2,
      W: 600,
      H: 360,
      cashAdd,
      clamp: (v, a, b) => Math.min(b, Math.max(v, a)),
      near: (a, b, d) => Math.hypot(a.x - b.x, a.y - b.y) <= d,
      rand: () => 0,
      fx: noop,
      notice: noop,
      burst: noop,
      coolSeconds: noop,
      gainScore: noop,
      heal: noop,
      circleFX: noop,
    }
    for (const key of ['min', 'round', 'max', 'sin', 'cos', 'ceil']) ctx[key] = Math[key]
    rules('events', ctx)
    ctx.runMission(0.01)
    for (let j = 0; j < 130 && G.mission; j++) {
      p.x = G.mission.x
      p.y = G.mission.y
      if (kind === 7) G.done++
      ctx.runMission(0.04)
    }
    assert.equal(G.need, 50)
    assert.equal(G.coins, 48)
    assert.equal(G.missionDone, true)
  }
})

test('Endless never advances or clears, grows the survival bonus and sends a boss after 30 seconds', () => {
  const g = { t: 0, wave: 1, pattern: 0, score: 0, zs: [] }
  const ctx = {
    G: g,
    hard: 3,
    floor: Math.floor,
    mutations: [0],
    rushPlans: [0, 1],
    one: (a) => a[0],
    notice: () => {},
    spawn: (id) => ({ id }),
  }
  rules('endless', ctx)
  ctx.gainScore = (n) => (g.score += n)
  for (let t = 0; t <= 61; t++) {
    g.t = t
    ctx.survivalClock()
    ctx.survivalClock()
    if (t === 29) assert(!g.boss)
    if (t === 30) {
      assert.equal(g.boss.id, 6)
      g.boss = null
    }
    if (t === 10) assert.equal(g.score, 150)
    if (t === 20) assert.equal(g.score, 350)
  }
  assert.equal(g.wave, 1)
  assert.equal(g.timeBonus, 1650)
  assert.equal(g.boss.id, 7)
  assert.equal(ctx.threat(), 13)
  const game = createSimulation(
    [{ slot: 0, name: 'Lux', hero: 26 }],
    { w: 550, h: 300, stage: 0, hard: 3 },
    createMovement(),
  )
  for (let t = 0; t < 420; t++) game.tick(t * 25, 0.025)
  const f = game.frame(0)
  assert.equal(f.wave, 1)
  assert.equal(f.cleared, 0)
  assert.equal(f.timeBonus, 150)
  assert(f.spawned > 80 && f.zs.length <= 145)
})
test('XP counts each boss, normal kill, and cleared wave once even across repeated snapshots', async () => {
  const { playerLevel } = await import('../money.mjs')
  const ctx = {
    floor: Math.floor,
    max: Math.max,
    playerLevel,
    saved: {},
    G: { wave: 4, kills: 4, bossKills: 1 },
    isGuest: () => false,
    marathon: () => false,
    addAlert() {},
    alertCard() {},
    fmt: String,
  }
  vm.runInNewContext(readFileSync(new URL('../src/levels.js', import.meta.url), 'utf8'), ctx)
  ctx.earnXP(true)
  ctx.earnXP(true)
  assert.equal(ctx.saved.xp, 144 + 60)
  assert.equal(playerLevel(ctx.saved.xp), 2)
  for (const n of [1, 49, 99, 249, 999]) {
    const t = n * (190 + 10 * n)
    assert.equal(playerLevel(t - 1), n)
    assert.equal(playerLevel(t), n + 1)
  }
})
test('Quests keep increasing in difficulty and reward, including long after the first 100 chapters', () => {
  const ctx = {
    ...Object.fromEntries(['floor', 'ceil', 'min', 'max'].map((k) => [k, Math[k]])),
    exactCash: String,
    survivalTime: String,
  }
  vm.runInNewContext(readFileSync(new URL('../src/quests.js', import.meta.url), 'utf8'), ctx)
  const last = new Map()
  let prev = { stars: 0, pay: 0 }
  for (let i = 0; i < 1800; i++) {
    const plan = ctx.questPlan(i)
    assert(plan.count > (last.get(plan.key) || 0))
    assert(plan.pay > prev.pay && plan.stars > prev.stars)
    assert.notEqual(plan.key, prev.key)
    last.set(plan.key, plan.count)
    prev = plan
  }
  assert.equal(last.size, 12)
})
test('Lux sweeps once per pass, blocks hostile shots, finishes once and heals both teammates', () => {
  const ally = { hp: 25, maxhp: 100 },
    p = { hp: 50, maxhp: 100, powerAge: 1, nextPower: 15, inv: 0 }
  const target = { x: 70, y: 40, r: 8, hp: 20000 }
  const ctx = {
    p,
    G: {
      friends: [ally],
      zs: [target],
      shots: [
        { enemy: true, x: 30, life: 3 },
        { enemy: false, life: 3 },
      ],
    },
    W: 500,
    H: 300,
    damage: (z, d) => (z.hp -= d),
    heal: (n, q) => (q.hp += n),
    fx() {},
    ...Object.fromEntries(['max', 'min', 'floor', 'cos', 'ceil'].map((k) => [k, Math[k]])),
  }
  rules('lux', ctx)
  ctx.luxPulse(1)
  ctx.luxPulse(1)
  assert.equal(target.hp, 19830)
  assert.equal(ctx.G.shots[0].life, 0)
  assert.equal(ctx.G.shots[1].life, 3)
  p.powerAge = 7.4
  ctx.luxPulse(1)
  ctx.luxPulse(1)
  assert.equal(target.hp, 19210)
  assert.equal(ally.hp, 65)
  assert.equal(p.hp, 90)
})
test('Fourth defense slot is priced and placed independently for a party guest', () => {
  const game = createSimulation(
    [
      { slot: 0, name: 'Host', hero: 0 },
      { slot: 1, name: 'Guest', hero: 1 },
    ],
    { w: 600, h: 360, stage: 0, hard: 0 },
    createMovement(),
  )
  assert(game.grantCoins(1, 250))
  for (let n = 1; n <= 2; n++) {
    const order = [n, 4, 1, 13, 100 * n, 90, false]
    game.controls(1, { seq: n, wave: 1, order }, n * 30)
  }
  const f = game.frame(0)
  assert.equal(f.builds.length, 2)
  assert(f.builds.every((i) => i.owner === 1 && i.kind === 1 && i.mod === 13))
  assert.equal(f.people[1].buys[4], 2)
  assert.equal(f.people[1].coins, 207)
  assert.equal(f.people[0].buys[4], 0)
})
