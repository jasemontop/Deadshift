import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const read = (name) => readFileSync(new URL('../src/' + name + '.js', import.meta.url), 'utf8')
function game() {
  const p = { x: 100, y: 160, hp: 100, tier: 0, damage: 1 },
    G = { shots: [], zs: [], bits: [], fields: [], orbs: [], buys: Array(8).fill(0) }
  const api = vm.createContext({
    G,
    p,
    W: 600,
    H: 360,
    busyScreen: false,
    heroes: [{ base: 1 }],
    sel: 0,
    TAU: 2 * Math.PI,
    rand: () => 0.9,
    chargeSpecial() {},
    tint: () => null,
    fx() {},
    burst() {},
    circleFX() {},
    ray() {},
    damage: (z, n) => {
      z.hp -= n
    },
    near: (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r,
  })
  const play = read('play')
  const code =
    read('arcade') +
    '\n' +
    read('shop') +
    '\n' +
    read('fire') +
    '\n' +
    play.slice(play.indexOf('function stepItems('), play.indexOf('function animateParticles('))
  vm.runInContext(
    'const {min,max,hypot,abs,sin,cos,atan2,round,floor}=Math,clamp=(v,a,b)=>min(b,max(a,v));' + code,
    api,
  )
  return api
}

test('Run coin prices rise through all ten additions and the endless path continues', () => {
  const g = game()
  const found = []
  let price = 0
  for (let i = 1; i <= 70; i++) {
    const w = g.weapon(i)
    assert.ok(w.cost > price)
    assert.equal(w.cost, g.quote(0, g.G.buys, i - 1))
    price = w.cost
    if (g.shotPattern(i) < 0) found.push(w.cost)
  }
  assert.deepEqual(found, [105, 235, 425, 740, 1200, 1850, 4000, 5500, 24000, 25200])
  assert.equal(g.weapon(26).name, 'Vortex 2')
})

for (const tier of [2, 4, 6, 8, 10, 12, 15, 17, 24, 25])
  test('Manual attack, tier ' + tier + ' hits, then clears its effects', () => {
    const g = game(),
      z = { x: 178, y: 160, hp: 1e6, r: 9, slow: 0 }
    g.p.tier = tier
    g.G.zs.push(z)
    g.stepItems(0.016)
    assert.equal(z.hp, 1e6)
    g.shoot(0)
    let petals = 0,
      zones = 0
    for (let i = 0; i < 300; i++) {
      g.stepItems(1 / 120)
      petals = Math.max(petals, g.G.shots.filter((s) => s.tier === -7).length)
      zones = Math.max(zones, g.G.fields.length)
    }
    assert.ok(z.hp < 1e6 && Number.isFinite(z.hp))
    if (tier === 2) assert.ok(z.slow > 0)
    if (tier === 4) assert.equal(petals, 8)
    if (tier >= 10) assert.equal(zones, 1)
    assert.equal(g.G.fields.length, 0)
    assert.equal(g.G.shots.length, 0)
  })
