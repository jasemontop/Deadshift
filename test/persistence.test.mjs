import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { storagePlan, portableSaves } from '../storage.mjs'
import { handle } from '../service.mjs'

test('Render does not use a working-directory file or a temporary path for accounts', async () => {
  const mounts = '21 11 1:22 / / rw - ext4 /dev/root rw\n22 11 1:23 / /tmp rw - tmpfs tmpfs rw'
  for (const path of [undefined, 'deadshift.sqlite', ':memory:', '/tmp/disappears.sqlite']) {
    const plan = storagePlan({ RENDER: 'true', DEADSHIFT_DB: path }, mounts)
    assert.equal(plan.storage, 'device')
    assert.equal(plan.file, ':memory:')
    assert.equal((await handle(plan, { op: 'saves' })).storage, 'device')
  }
  assert.equal(storagePlan({ RENDER_EXTERNAL_HOSTNAME: 'example.test' }, mounts).storage, 'device')
  assert.equal(
    storagePlan(
      { RENDER: 'true', DEADSHIFT_DB: '/tmp/game.db' },
      mounts.replace('tmpfs tmpfs', 'ext4 /dev/sdb'),
    ).storage,
    'disk',
  )
  assert.equal(storagePlan({}).storage, 'sqlite')
})
test('Database choice survives redeploys and broken configuration never selects local storage', () => {
  const env = { RENDER: 'true', DATABASE_URL: 'postgresql://example.invalid/pg' }
  assert.equal(storagePlan(env).storage, 'postgres')
  assert.equal(
    storagePlan({ ...env, SUPABASE_DB_URL: 'postgresql://example.invalid/original' }).storage,
    'supabase',
  )
  assert.equal(storagePlan({ SUPABASE_DB_PASSWORD: 'incomplete-test' }).cloud, true)
  assert.equal(storagePlan({ DATABASE_URL: 'bad' }).cloud, true)
})
test('Restore one browser save, discard the session cache, then sign in from a fresh device', async () => {
  const sql = new DatabaseSync(':memory:')
  sql.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'))
  const db = {
    pin: randomBytes(20).toString('hex'),
    sessions: new Map(),
    prepare(s) {
      const q = sql.prepare(s)
      return {
        bind(...args) {
          return {
            first: () => q.get(...args),
            run: () => ({ meta: q.run(...args) }),
            all: () => ({ results: q.all(...args) }),
          }
        },
      }
    },
  }
  const a = randomBytes(24).toString('hex'),
    b = randomBytes(24).toString('hex')
  const name = 'River',
    pin = '0061',
    claim = {
      op: 'claim',
      mode: 'restore',
      name,
      sourceName: name,
      pin,
      progress: {
        waveBest: 61,
        kills: 2073,
        sel: 19,
        gear: [1, 2, 0],
        collection: { owned: [0, 1, 2, 19], earned: 4000, spent: 1500, balance: 3000 },
      },
    }
  const send = (key, body) => handle(db, { key, ...body })
  assert.equal((await send(a, { op: 'resume', name })).exists, false)
  assert.ok((await send(a, { ...claim, name: 'Wrong' })).error)
  assert.ok((await send(a, { ...claim, name: 'jasem', sourceName: 'jasem' })).error)
  assert.equal((await send(a, claim)).created, true)
  db.sessions.clear()
  const saved = await send(a, { op: 'resume' })
  assert.equal(saved.name, name)
  assert.deepEqual(saved.progress, claim.progress)
  assert.deepEqual(saved.stats, { wave: 61, kills: 2073, balance: 3000, earned: 4000, spent: 1500 })
  assert.equal((await send(b, { op: 'resume', name })).exists, true)
  assert.ok((await send(b, { ...claim, pin: '1234' })).error)
  assert.ok((await send(b, { op: 'claim', mode: 'login', name, pin: '1234' })).error)
  assert.equal((await send(b, { op: 'claim', mode: 'login', name, pin })).name, name)
  const update = { op: 'sync', earned: 4000, spent: 1500, kills: 2073, wave: 61 }
  assert.equal((await send(b, update)).balance, 3000)
  assert.equal((await send(a, update)).balance, 3000)
  assert.equal((await send(b, { op: 'board' })).list.length, 1)
  sql.close()
})

test('Browser tickets restore after a cold start, keep the login code and require a verified owner', async () => {
  const owner = randomBytes(32).toString('hex')
  function cold() {
    const sql = new DatabaseSync(':memory:')
    sql.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'))
    const db = {
      storage: 'device',
      pin: owner,
      portable: portableSaves(owner),
      sessions: new Map(),
      prepare(s) {
        const q = sql.prepare(s)
        return {
          bind(...args) {
            return {
              first: () => q.get(...args),
              run: () => ({ meta: q.run(...args) }),
              all: () => ({ results: q.all(...args) }),
            }
          },
        }
      },
    }
    return (key, request) => handle(db, { key, ...request })
  }
  const a = randomBytes(24).toString('hex'),
    b = randomBytes(24).toString('hex')
  for (const name of ['Player_1', 'jasem']) {
    let send = cold()
    const ownerMode = name === 'jasem'
    const code = ownerMode ? owner : undefined
    const progress = {
      collection: { owned: [0, 1, 2, 12], balance: 5300, earned: 5700, spent: 400 },
      waveBest: 71,
      kills: 999,
    }
    const create = { op: 'claim', name, pin: '4251', code }
    assert.equal((await send(a, create)).created, true)
    const { ticket } = await send(a, { op: 'resume' })
    assert.ok(ticket)
    assert.equal(portableSaves(owner).read(b, name.toLowerCase(), ticket), null)
    send = cold()
    const back = {
      op: 'claim',
      mode: 'restore',
      name,
      sourceName: name,
      automatic: true,
      progress,
      ticket,
      daily: { last: 140, count: 4 },
    }
    if (ownerMode) assert.equal((await send(b, back)).code, 'OWNER_CHECK')
    assert.equal((await send(a, back)).admin, ownerMode)
    const restored = await send(a, { op: 'resume' })
    assert.deepEqual(restored.progress, progress)
    assert.equal(restored.daily.count, 4)
    assert.equal(restored.needsPin, false)
    assert.ok((await send(b, back)).error)
    assert.ok((await send(b, { ...create, mode: 'login', pin: '5468' })).error)
    assert.equal((await send(b, { ...create, mode: 'login' })).name, name)
    assert.equal((await send(b, { op: 'resume' })).stats.balance, 5300)
  }
})
