import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const code = ['night', 'spirits']
  .map((name) => readFileSync(new URL('../src/' + name + '.js', import.meta.url), 'utf8'))
  .join('\n')
function events(choose = (items) => items[0]) {
  const game = { friends: [], bits: [], zs: [] }
  const player = { slot: 0, hp: 180, maxhp: 200, inv: 0, powerAge: 0, x: 300, y: 190 }
  const env = {
    p: player,
    G: game,
    sel: 18,
    W: 600,
    H: 380,
    one: choose,
    near: (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r,
    heal: (n, q) => {
      q.hp = Math.min(q.maxhp, n + q.hp)
    },
    damage: (z, n) => (z.hp -= n),
    burst() {},
    circleFX() {},
    shock() {},
    fx() {},
    explode(...args) {
      game.blasts.push(args)
    },
  }
  vm.createContext(env)
  vm.runInContext('const {min,max,sin,cos,abs,ceil,sqrt}=Math,clamp=(x,a,b)=>min(b,max(a,x))\n' + code, env)
  return env
}
test('Special waves alternate without overlapping bosses or running back to back', () => {
  for (let i = 0; i < 6; i++) {
    const { nightWave } = events((a) => a[i % a.length]),
      run = {}
    let last = 0,
      prior
    for (let wave = 1; wave <= 300; wave++) {
      const event = nightWave(run, wave)
      if (!event) continue
      if (!last) assert.equal(wave, 4)
      assert.ok(['blackout', 'bloodmoon'].includes(event))
      assert.notEqual(event, prior)
      assert.notEqual(wave % 5, 0)
      assert.ok(wave - last >= 4 && wave - last <= 6)
      prior = event
      last = wave
    }
    assert.ok(last >= 294)
  }
})
test('A lamp lights the front, has limited reach, turns with the player and vanishes on defeat', () => {
  const { p, G, lamps, inLamp } = events()
  Object.assign(p, { face: 0, dir: 1 })
  G.friends = [{ x: 100, y: 190, hp: 100, dir: -1, face: 0 }]
  const [me, friend] = lamps()
  assert.equal(inLamp(me, 401, 179), true)
  assert.equal(inLamp(me, 462, 179), false)
  assert.equal(inLamp(me, 205, 179), false)
  assert.equal(inLamp(me, 311, 230), false)
  assert.equal(inLamp(me, 291, 179), true)
  assert.equal(inLamp(friend, 29, 179), true)
  p.face = Math.PI * 0.5
  assert.equal(inLamp(lamps()[0], 300, 248), true)
  p.hp = 0
  assert.equal(lamps().length, 1)
})
test('Bloodmoon buffs stats on the zombie and leaves the template untouched', () => {
  const { moonBoost } = events()
  const base = { hp: 100, maxhp: 100, d: 20, speed: 40 },
    z = { ...base }
  moonBoost(z)
  assert.deepEqual(z, { hp: 135, maxhp: 135, d: 25, speed: 48 })
  assert.equal(base.hp, 100)
})
test('Icefall strikes once per pass and shatters frozen targets on return', () => {
  const e = events(),
    z = { x: 300, y: 150, r: 8, hp: 500, freeze: 0 }
  e.G.zs.push(z)
  e.beginSpiritPower()
  e.p.powerAge = 1.4
  e.spiritPulse(1)
  e.spiritPulse(1)
  assert.equal(z.hp, 452)
  assert.ok(z.freeze > 0)
  e.p.powerAge = 4.2
  e.spiritPulse(1)
  e.spiritPulse(1)
  assert.equal(z.hp, 177)
  assert.equal(z.freeze, 0)
})
test('Both dragons have independent paths and explode once each', () => {
  const e = events()
  e.G.blasts = []
  e.sel = 19
  e.p.powerDir = 1
  const a = e.dragon(e.p, 0, 1),
    b = e.dragon(e.p, 1, 1)
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 100)
  e.p.powerAge = 6.13
  e.spiritPulse(1)
  e.spiritPulse(1)
  assert.equal(e.G.blasts.length, 2)
})
test('A guest casting Ascension revives the host and heals each survivor once', () => {
  const e = events()
  e.sel = 20
  const host = { maxhp: 200, hp: 0, x: 0, y: 0 }
  e.G.host = host
  e.G.friends = [e.p]
  e.p.hp = 30
  e.beginSpiritPower()
  assert.equal(host.hp, 100)
  assert.ok(host.inv > 0)
  assert.equal(e.p.hp, 100)
})
