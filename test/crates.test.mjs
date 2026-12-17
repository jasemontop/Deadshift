import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { readCash } from '../money.mjs'

const source = ['vault', 'collection']
  .map((file) => readFileSync(new URL('../src/' + file + '.js', import.meta.url), 'utf8'))
  .join('\n')

function setup(balance = 0, found = []) {
  const inventory = { earned: balance, balance, spent: 0, found }
  const sandbox = {
    readCash,
    account: () => inventory,
    save: () => {},
    spendTrophies: (cost) => {
      if (cost > inventory.balance) return false
      inventory.spent += cost
      inventory.balance -= cost
      return true
    },
    floor: Math.floor,
    max: Math.max,
    min: Math.min,
    rand: () => 50,
    one: (items) => items[0],
  }
  return vm.runInNewContext(
    source + '\n;({inventory, boxes, cratePool, crateCatalog, collectCrate, availableCrate})',
    sandbox,
  )
}

test('Each crate unlocks one new cosmetic using the current balance and can be reused', () => {
  const prices = [15000, 45000, 120000, 320000, 750000, 2000000, 4500000]
  for (const [i, price] of prices.entries()) {
    const g = setup(price * 2, ['hat1'])
    g.inventory.openedCrates = Array(7).fill(1)
    assert.equal(g.boxes[i][1], price)
    const first = g.collectCrate(i)
    assert.notEqual(first.key, 'hat1')
    assert.equal(g.inventory.balance, price)
    const second = g.collectCrate(i)
    assert.notEqual(second.key, first.key)
    assert.equal(g.inventory.found.length, 3)
    assert.equal(g.inventory.balance, 0)
    assert.equal(g.inventory.spent, 2 * price)
    assert.equal(g.collectCrate(i), null)
    assert.equal(g.inventory.found.length, 3)
    assert.equal(g.inventory.spent, 2 * price)
    assert.equal(g.availableCrate(), -1)
  }
})

test('A short balance and an invalid tier leave the profile unchanged', () => {
  const g = setup(14999)
  g.inventory.earned = 5000000
  const old = JSON.stringify(g.inventory)
  for (const i of [-1, 0, 6, 7]) assert.equal(g.collectCrate(i), null)
  assert.equal(JSON.stringify(g.inventory), old)
})

test('All tiers share all five categories and each tier improves the chance of rarer items', () => {
  const g = setup()
  let prev
  const keys = g.crateCatalog.map((item) => item.key).sort()
  assert.equal(keys.length, 137)
  const extra = g.crateCatalog.filter((q) => q.id > [23, 23, 23, 13, 20][q.cat])
  for (let tier = 0; tier < 7; tier++) {
    const items = extra.filter((q) => q.rarity === tier)
    assert.equal(items.length, 5)
    assert.equal(new Set(items.map((q) => q.cat)).size, 5)
  }
  assert.ok(keys.includes('aura17'))
  assert.equal(g.cratePool(0).chances[6], 0.01)
  assert.equal(new Set(g.crateCatalog.map((item) => item.cat)).size, 5)
  for (let i = 0; i < g.boxes.length; i++) {
    const { groups, chances } = g.cratePool(i)
    assert.deepEqual(
      groups
        .flat()
        .map((item) => item.key)
        .sort(),
      keys,
    )
    assert.ok(Math.abs(chances.reduce((a, b) => a + b) - 100) < 1e-8)
    const tails = chances.map((_, k) => chances.slice(k).reduce((a, b) => a + b))
    if (prev) for (let k = 1; k < tails.length; k++) assert.ok(tails[k] > prev[k])
    prev = tails
  }
  assert.equal(g.cratePool(6).chances[6], 1)
})

test('Completed rarities leave the pool and completing the catalog stops all openings', () => {
  const g = setup(137 * 4500000)
  for (let n = 0; n < g.crateCatalog.length; n++) {
    const { groups, chances } = g.cratePool(n % 7)
    assert.ok(Math.abs(chances.reduce((a, b) => a + b) - 100) < 1e-8)
    groups.forEach((items, rank) => assert.equal(chances[rank] > 0, items.length > 0))
    assert.ok(g.collectCrate(n % 7))
    assert.equal(new Set(g.inventory.found).size, n + 1)
  }
  assert.equal(g.availableCrate(), -1)
  const before = g.inventory.balance
  assert.equal(g.collectCrate(0), null)
  assert.equal(g.inventory.balance, before)
})
