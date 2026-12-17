import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { createMovement } from '../movement.mjs'
import { createSimulation } from '../simulation.mjs'

const roster = [
  { slot: 0, hero: 1, name: 'First' },
  { slot: 1, hero: 19, name: 'Second' },
]
const options = { w: 600, h: 360, stage: 0, hard: 0 }
const rules = ['rush', 'fire', 'spirits', 'quasar', 'shade']
  .map((name) => readFileSync(new URL('../src/' + name + '.js', import.meta.url), 'utf8'))
  .join('\n')
function spell(id, skills = []) {
  const p = { x: 150, y: 180, damage: 1, dir: 1, energy: 100, hp: 20, maxhp: 100, inv: -8, slot: 1, skills }
  const G = { total: 12, wave: 1, zs: [], shots: [], bits: [], builds: [], friends: [] }
  const api = vm.createContext({
    p,
    G,
    sel: id,
    W: 600,
    H: 360,
    TAU: Math.PI * 2,
    heroes: Array.from({ length: 23 }, () => ({ color: '#ff008a', power: 'Skill', base: 1 })),
    rand: () => 0.9,
    weapon: () => ({ power: 25, cd: 0.3 }),
    shotSound() {},
    shotPattern: () => 1,
    tint: () => null,
    near: (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r,
    damage: (z, n) => (z.hp -= n),
    heal: (n, q = p) => (q.hp = Math.min(q.maxhp, q.hp + n)),
    notice() {},
    fx() {},
    burst() {},
    shock() {},
    circleFX() {},
    explode() {},
  })
  vm.runInContext(
    'const {min,max,cos,sin,hypot,atan2,abs,ceil,round,floor,sqrt}=Math,clamp=(v,a,b)=>min(b,max(a,v));\n' +
      rules,
    api,
  )
  return api
}

test('Star training boosts the casting player and stays inactive outside the ability', () => {
  const a = spell(1, [0, 0, 0, 0, 0, 0, 0, 0, 4, 4, 4, 4])
  const near = { x: 200, y: 160, r: 6, hp: 100 },
    far = { x: 540, y: 162, r: 6, hp: 100 }
  a.G.zs.push(near, far)
  a.castSpecial()
  assert.equal(a.p.hp, 44)
  assert.equal(a.p.inv, 2)
  assert.equal(near.hp, 60.4)
  assert.equal(far.hp, 100)
  a.shoot(0)
  assert.equal(a.G.shots[0].n, 33)
  a.endSpecial(a.p, 0)
  a.shoot(0)
  assert.equal(a.G.shots.at(-1).n, 25)
  a.chargeSpecial(a.p, 100)
  assert.equal(a.p.energy, 0)
  a.tickSpecialClock(a.p, 14999)
  a.chargeSpecial(a.p, 100)
  assert.equal(a.p.energy, 0)
  a.tickSpecialClock(a.p, 15000)
  a.chargeSpecial(a.p, 1)
  assert.equal(a.p.energy, 1)
  a.chargeSpecial(a.p, 98)
  a.castSpecial()
  assert.equal(a.p.powerT, 0)
  a.chargeSpecial(a.p, 1)
  a.castSpecial()
  assert(a.p.powerT > 0)
})
test('Seraph finishes with one global strike and Shade slows distant groups', () => {
  for (const id of [20, 22]) {
    const a = spell(id)
    for (let j = 0; j < 5; j++) a.G.zs.push({ x: 40 + j * 125, y: 40, r: 6, hp: 500 - j, slow: 0 })
    a.castSpecial()
    a.p.powerAge = 7.1
    a.spiritPulse(1)
    const z = a.G.zs.at(-1)
    if (id === 20) {
      assert.equal(z.hp, 328)
      a.spiritPulse(1)
      assert.equal(z.hp, 328)
    } else {
      assert.equal(z.hp, 496)
      assert.ok(z.slow > 0)
    }
  }
})
test('Solar pulls ordinary enemies toward the beam without dragging a boss', () => {
  const a = spell(21)
  a.castSpecial()
  a.G.zs.push({ x: 300, y: 310, hp: 500, r: 6 }, { x: 300, y: 310, hp: 500, r: 6, boss: true })
  a.spiritPulse(1)
  assert.ok(a.G.zs[0].y < 310)
  assert.equal(a.G.zs[1].y, 310)
})
test('Party server accepts extended levels and sends all new attack patterns to guests', () => {
  const game = createSimulation(roster, options, createMovement())
  game.grantCoins(1, 1000000)
  const skills = [0, 0, 0, 0, 0, 0, 1, 3, 4, 4, 4, 4]
  let now = 0
  for (let i = 1; i <= 25; i++) {
    const target = { 6: -8, 10: -9, 17: -10, 25: -11 }[i]
    game.controls(1, { skills, seq: i, tap: target ? i : 0, order: [i, 0], a: 0 }, now)
    game.tick((now += 16), 0.016)
    const f = game.frame(0)
    assert.equal(f.people[1].tier, i)
    assert.equal(f.people[1].maxhp, 200)
    assert.equal(f.people[0].tier, 0)
    if (target)
      assert(
        f.shots.some((row) => row[5] === target) || f.bits.some((b) => b.kind === target),
        'attack ' + i,
      )
  }
})
