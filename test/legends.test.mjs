import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
const code = readFileSync(new URL('../src/legends.js', import.meta.url), 'utf8').split('/* SIM END */')[0]
function run() {
  const p = {
    cx: 300,
    cy: 180,
    slot: 1,
    refraction: 3,
    landings: Array(12).fill(0),
    arcHits: Array.from({ length: 12 }, () => new WeakMap()),
  }
  const G = { zs: [] }
  const env = {
    p,
    G,
    W: 600,
    H: 360,
    TAU: Math.PI * 2,
    clamp: (x, a, b) => Math.min(b, Math.max(a, x)),
    near: (a, b, d) => Math.hypot(a.x - b.x, a.y - b.y) <= d,
    fx: () => {},
    damage: (z, n) => z.hits.push(n),
  }
  for (const f of ['max', 'abs', 'floor', 'cos', 'sin', 'hypot']) env[f] = Math[f]
  vm.runInNewContext(code, env)
  return env
}
test('Full Court has exactly seven landings per ball at high and low refresh rates', () => {
  for (const dt of [1 / 144, 0.05, 0.38]) {
    const { p, G, reboundPulse, ballAt } = run()
    const z = { x: 300, y: 180, r: 1000, hp: 1e8, hits: [] }
    G.zs.push(z)
    for (p.powerAge = 0; p.powerAge <= 7.5; p.powerAge += dt) {
      reboundPulse(1)
      for (let i = 0; i < 12; i++) {
        const pos = ballAt(p, i, p.powerAge)
        assert(pos.x >= 20 && pos.x <= 580 && pos.y >= 50 && pos.y <= 339 && pos.height >= 0)
      }
    }
    assert.deepEqual(p.landings, Array(12).fill(7))
    for (const [dmg, n] of [
      [86, 72],
      [174, 12],
      [60, 84],
    ])
      assert.equal(z.hits.filter((hit) => hit === dmg).length, n)
  }
})
test('Refraction marks enemies with a single hit per tick and shatters once', () => {
  const { p, G, refractPulse } = run()
  const center = { x: 300, y: 180, r: 5, hp: 5000, hits: [] }
  const edge = { x: 1, y: 1, r: 5, hp: 5000, hits: [] }
  G.zs.push(center, edge)
  p.powerAge = 0.25
  refractPulse(1)
  p.powerAge = 6.35
  refractPulse(1)
  refractPulse(1)
  assert.deepEqual(center.hits, [46, 362])
  assert.deepEqual(edge.hits, [196])
  assert.equal(center.freeze, 1.35)
})
