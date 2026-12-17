import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { randomBytes, createHash } from 'node:crypto'
import { handle } from '../service.mjs'
const token = () => randomBytes(24).toString('hex')
function server() {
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
            run: () => ({ meta: stmt.run(...a) }),
            first: () => stmt.get(...a),
            all: () => ({ results: stmt.all(...a) }),
          }
        },
      }
    },
  }
  return { sql, ownerCode: db.pin, send: (key, op, fields = {}) => handle(db, { op, key, ...fields }) }
}
test('A returning player can protect the same save, sign in elsewhere and sign out independently', async () => {
  const { send, sql } = server()
  const a = token(),
    b = token(),
    name = 'Old_Name',
    pin = '0632'
  const id = createHash('sha256').update(a).digest('hex')
  sql
    .prepare(
      'INSERT INTO survivors(id,handle,name,balance,earned,wave,updated) VALUES(?,?,?,5000,5000,45,0)',
    )
    .run(id, name.toLowerCase(), name)
  assert.equal((await send(a, 'resume')).bind, true)
  assert((await send(b, 'claim', { name, pin })).error)
  const progress = { collection: { found: ['aura1'], aura: 1 }, drills: [2, 0, 0, 1, 0] }
  assert.equal((await send(a, 'claim', { name, pin, progress })).name, name)
  assert((await send(a, 'claim', { name: 'Renamed', pin })).error)
  assert((await send(b, 'claim', { name, pin: '7780', mode: 'login' })).error)
  assert.equal((await send(b, 'claim', { name: name.toUpperCase(), pin, mode: 'login' })).name, name)
  let result = await send(b, 'resume')
  assert.equal(result.stats.balance, 5000)
  assert.equal(result.stats.wave, 45)
  assert.deepEqual(result.progress, progress)
  assert.equal(
    (await send(a, 'sync', { progress: { ...progress, stars: 6 }, revision: 0, earned: 5000 })).revision,
    1,
  )
  assert.equal((await send(b, 'sync', { progress, revision: 0, earned: 5000 })).conflict, true)
  assert((await send(b, 'logout')).ok)
  assert((await send(b, 'sync')).error)
  assert.equal((await send(a, 'resume')).progress.stars, 6)
  assert.equal((await send(a, 'board')).list.length, 1)
})
test('Only the owner can inspect, mute and unmute online players', async () => {
  const { send, ownerCode } = server()
  const a = token(),
    b = token(),
    name = 'Pear',
    pin = '9013'
  assert((await send(a, 'claim', { name: 'jasem', pin })).error)
  assert((await send(a, 'claim', { name: 'jasem', pin, code: ownerCode })).admin)
  await send(b, 'claim', { name, pin })
  await send(b, 'sync', { wave: 21, kills: 13 })
  assert((await send(b, 'admin', { action: 'online' })).error)
  assert.equal((await send(a, 'admin', { action: 'online' })).people[0].name, name)
  const admin = (action) => send(a, 'admin', { action, target: name, amount: 1 })
  assert.equal((await admin('inspect')).wave, 21)
  await send(b, 'presence', { zone: 'lobby' })
  assert((await admin('mute')).ok)
  assert.match((await send(b, 'say', { text: 'test' })).error, /muted/)
  assert.match((await send(b, 'chat', { text: 'test' })).error, /muted/)
  assert((await admin('unmute')).ok)
  assert.equal((await send(b, 'say', { text: 'test' })).body, 'test')
})

test('Lobby peers see both rooftop extensions and the shop keeps separate boundaries', async () => {
  const { send } = server()
  const a = token(),
    b = token()
  for (const [name, key] of [
    ['Poppy', a],
    ['Nova', b],
  ]) {
    await send(key, 'claim', { name, pin: '7142' })
    await send(key, 'sync', {})
  }
  for (const [zone, x, y, expected] of [
    ['lobby', -175, 397, [-175, 397]],
    ['lobby', 775, 207, [775, 207]],
    ['lobby', 900, 100, [900, 207]],
    ['lobby', -500, 397, [-375, 397]],
    ['lobby', 1200, 397, [975, 397]],
    ['shop', -175, 397, [48, 303]],
    ['shop', 775, 207, [552, 207]],
  ]) {
    await send(a, 'presence', { zone, x, y })
    const visible = await send(b, 'presence', { zone, x: 300, y: 218 })
    assert.equal(visible.people[0].name, 'Poppy')
    assert.deepEqual(JSON.parse(visible.people[0].pose).slice(0, 2), expected)
  }
})

test('Helper permissions are limited at the server and revocation applies to an open session', async () => {
  const { send, ownerCode } = server(),
    owner = token(),
    helper = token(),
    player = token(),
    pin = '6431'
  await send(owner, 'claim', { name: 'jasem', code: ownerCode, pin })
  await send(helper, 'claim', { name: 'Skye', pin })
  await send(player, 'claim', { name: 'Sky_Blue', pin })
  const cmd = (key, action, target = 'Sky_Blue', amount = 2) =>
    send(key, 'admin', { action, target, amount, text: 'test' })
  assert((await cmd(owner, 'grantHelper', 'Skye')).ok)
  assert.equal((await send(helper, 'resume')).helper, true)
  assert.equal((await send(helper, 'sync')).admin, false)
  assert.deepEqual((await send(player, 'sync')).badges, ['Skye'])
  assert((await cmd(helper, 'broadcast')).ok)
  const message = (await send(player, 'news')).news
  assert.equal(message.sender, 'Skye')
  assert.equal(message.body, 'test')
  assert((await cmd(player, 'broadcast')).error)
  assert(
    (await send(helper, 'admin', { action: 'broadcast', photo: 'data:image/svg+xml;base64,AAAA' })).error,
  )
  assert.deepEqual((await cmd(owner, 'staff')).names, ['Skye'])
  assert.deepEqual((await send(helper, 'admin', { action: 'suggest', prefix: 'SKY_' })).names, ['Sky_Blue'])
  for (const action of [
    'ban',
    'unban',
    'pay',
    'remove',
    'set',
    'grantHelper',
    'revokeHelper',
    'staff',
    'matchCoins',
    'restart',
    'spawn',
    'visit',
    'watch',
    'list',
  ])
    assert.equal((await cmd(helper, action)).error, 'Owner only.')
  assert((await cmd(helper, 'mute', 'jasem')).error)
  assert((await cmd(helper, 'mute', 'Sky_ Blue')).error)
  assert((await cmd(helper, 'mute', 'Sky_Blue', 6)).error)
  assert((await cmd(helper, 'mute')).ok)
  assert((await cmd(helper, 'unmute')).ok)
  assert((await cmd(owner, 'mute')).ok)
  assert((await cmd(helper, 'unmute')).error)
  assert.equal((await cmd(helper, 'inspect')).muted, 2)
  assert((await cmd(owner, 'revokeHelper', 'Skye')).ok)
  assert.equal((await send(helper, 'sync')).helper, false)
  assert.deepEqual((await send(player, 'sync')).badges, [])
  assert((await cmd(helper, 'broadcast')).error)
  assert((await cmd(helper, 'inspect')).error)
})
test('Global roster publishes only names and game locations, with no stale rows', async () => {
  const { send, sql } = server(),
    a = token(),
    b = token()
  for (const [key, name] of [
    [a, 'Cloud'],
    [b, 'Sky'],
  ])
    await send(key, 'claim', { name, pin: '7913' })
  await send(a, 'sync', { zone: 'shop' })
  assert.deepEqual(
    (await send(b, 'sync', { playing: true, room: 'XYZ', currentWave: 33, roster: true })).roster,
    [
      ['Cloud', 'Shop'],
      ['Sky', 'Party · W33'],
    ],
  )
  sql.exec("UPDATE live6 SET ts=0 WHERE name='Cloud'")
  assert.deepEqual((await send(b, 'sync', { playing: true, duel: true, roster: true })).roster, [
    ['Sky', '1v1'],
  ])
})
test('Direct messages stay between two accounts and respect blocks across devices', async () => {
  const { send } = server()
  const [a, b, c, d] = [token(), token(), token(), token()]
  const pin = '1818'
  for (const [key, name] of [
    [a, 'Aqua'],
    [b, 'Lilac'],
    [c, 'Rose'],
  ])
    await send(key, 'claim', { name, pin })
  const m = (key, action, target, text = 'Hey!') => send(key, 'mail', { action, target, text })
  assert((await m(a, 'send', 'Aqua')).error)
  assert.equal((await m(a, 'send', 'LILAC')).lines[0].mine, true)
  assert.equal((await m(b, 'inbox')).threads[0].unread, 1)
  assert.deepEqual((await m(c, 'read', 'Lilac')).lines, [])
  assert.deepEqual((await m(c, 'read', 'Aqua')).lines, [])
  await send(d, 'claim', { mode: 'login', name: 'lilac', pin })
  const [line] = (await m(d, 'read', 'Aqua')).lines
  assert.equal(line.body, 'Hey!')
  assert.equal(line.mine, false)
  assert.equal((await m(b, 'inbox')).threads[0].unread, 0)
  assert((await m(b, 'block', 'Aqua')).blocked)
  assert((await m(d, 'send', 'Aqua')).error)
  assert((await m(a, 'read', 'Lilac')).locked)
  assert.equal((await m(d, 'unblock', 'Aqua')).blocked, false)
  assert.equal((await m(b, 'send', 'Aqua', 'Hi!')).lines.length, 2)
})
test('Conflicting or unaffordable saves cannot replace a valid inventory and balance', async () => {
  const { send } = server(),
    a = token(),
    b = token(),
    name = 'Kay',
    pin = '9998'
  await send(a, 'claim', { name, pin })
  await send(b, 'claim', { name, pin, mode: 'login' })
  const good = { progress: { sel: 21 }, revision: 0, earned: 10000, spent: 5000, kills: 20, wave: 5 }
  assert.equal((await send(a, 'sync', good)).balance, 5000)
  assert((await send(b, 'sync', { ...good, progress: { sel: 1 }, spent: 9900 })).conflict)
  assert((await send(b, 'sync', { ...good, revision: 1, spent: 13000, progress: { sel: 2 } })).conflict)
  assert((await send(b, 'sync', { revision: 0, earned: 10000, spent: 6000 })).conflict)
  const actual = await send(b, 'resume')
  assert.equal(actual.stats.balance, 5000)
  assert.equal(actual.progress.sel, 21)
  assert.equal(actual.stats.wave, 5)
  assert.equal(actual.stats.kills, 20)
})

test('Search and owner status return only public names and protection states', async () => {
  const { send, ownerCode } = server()
  const a = token(),
    b = token()
  await send(a, 'claim', { name: 'jasem', pin: '9944', code: ownerCode })
  await send(b, 'claim', { name: 'Sky_Sea', pin: '7791' })
  assert.deepEqual((await send(a, 'mail', { action: 'search', prefix: 'sKy_' })).names, ['Sky_Sea'])
  assert.deepEqual((await send(b, 'mail', { action: 'search', prefix: 'sky' })).names, [])
  assert((await send(b, 'admin', { action: 'accounts', code: ownerCode })).error)
  assert((await send(a, 'admin', { action: 'accounts', code: 'wrong' })).error)
  const status = await send(a, 'admin', { action: 'accounts', code: ownerCode })
  assert.deepEqual(status, {
    players: [
      { name: 'jasem', state: 1 },
      { name: 'Sky_Sea', state: 1 },
    ],
  })
})
test('Best wave exposes only its corresponding difficulty and leaves older scores unlabeled', async () => {
  const { send } = server()
  const a = token()
  await send(a, 'claim', { name: 'Reef', pin: '9320' })
  await send(a, 'sync', {
    wave: 24,
    progress: { waveRecord: { wave: 24, mode: 1 }, stars: 3 },
    revision: 0,
  })
  const row = (await send(a, 'board')).list[0]
  assert.equal(row.mode, 1)
  assert.equal(row.wave, 24)
  assert(!('progress' in row))
  await send(a, 'sync', { wave: 25 })
  assert(!('mode' in (await send(a, 'board')).list[0]))
})

test('Each helper has a rolling 5M grant allowance shared across recipients and devices', async () => {
  const { send, ownerCode, sql } = server()
  const owner = token(),
    helper = token(),
    alt = token(),
    second = token(),
    a = token(),
    b = token()
  const pin = '1982'
  await send(owner, 'claim', { name: 'jasem', pin, code: ownerCode })
  for (const [key, name] of [
    [helper, 'Sun'],
    [second, 'Rain'],
    [a, 'Red'],
    [b, 'Blue'],
  ])
    await send(key, 'claim', { name, pin })
  await send(alt, 'claim', { name: 'Sun', pin, mode: 'login' })
  const grant = (target, active = true) =>
    send(owner, 'admin', { action: active ? 'grantHelper' : 'revokeHelper', target })
  await grant('Sun')
  await grant('Rain')
  const give = (key, target, amount, receipt = token().slice(0, 32)) =>
    send(key, 'admin', { action: 'helperPay', amount, target, receipt })
  const check = async (key) => (await send(key, 'admin', { action: 'allowance' })).remaining
  assert((await give(a, 'Blue', 2)).error)
  assert((await give(helper, 'SUN', 1)).error)
  for (const n of [0, -1, 1.5, 5000001, NaN]) assert((await give(helper, 'Red', n)).error)
  assert.equal(await check(helper), 5000000)
  const id = token().slice(0, 32)
  const parallel = await Promise.all([give(helper, 'Red', 3000000, id), give(alt, 'Red', 3000000, id)])
  assert(parallel.every((row) => row.ok))
  assert.equal((await send(a, 'resume')).stats.balance, 3000000)
  assert((await give(alt, 'Blue', 3000000, id)).error)
  const both = await Promise.all([give(alt, 'Blue', 2000000), give(helper, 'Blue', 2000000)])
  assert.equal(both.filter((q) => q.ok).length, 1)
  assert.equal(await check(helper), 0)
  assert((await give(helper, 'Red', 1)).error)
  assert.equal((await send(b, 'resume')).stats.balance, 2000000)
  assert.equal((await send(helper, 'resume')).stats.balance, 0)
  assert((await give(second, 'Red', 5000000)).ok)
  await grant('Sun', false)
  assert((await give(helper, 'Red', 1)).error)
  await grant('Sun')
  assert.equal(await check(alt), 0)
  sql.prepare('UPDATE helper_payments87 SET stamp=? WHERE receipt=?').run(Date.now() - 3600001, id)
  assert.equal(await check(helper), 3000000)
  assert((await give(alt, 'Blue', 3000000)).ok)
  assert((await send(owner, 'admin', { action: 'pay', target: 'Blue', amount: 7000000 })).ok)
  assert.equal((await send(b, 'resume')).stats.balance, 12000000)
  assert.equal(await check(alt), 0)
})
test('Quest ranking keeps one row per account and saves the current objective across sessions', async () => {
  const { send } = server(),
    a = token(),
    b = token()
  for (const [key, name] of [
    [a, 'Blue'],
    [b, 'Red'],
  ])
    await send(key, 'claim', { name, pin: '1234' })
  const q = await send(a, 'resume')
  const trail = { done: 17, value: 3 }
  const result = await send(a, 'sync', {
    revision: q.revision,
    earned: 0,
    spent: 0,
    progress: { ...q.progress, trail },
  })
  assert(!result.error, result.error)
  const leaders = await send(b, 'board', { sort: 'quests' })
  assert.deepEqual(
    leaders.list.map(({ name, quests }) => [name, quests]),
    [
      ['Blue', 17],
      ['Red', 0],
    ],
  )
  const c = token()
  await send(c, 'claim', { name: 'Blue', pin: '1234', mode: 'login' })
  assert.deepEqual((await send(c, 'resume')).progress.trail, trail)
})

test('The admin seal gates Bang and owner gear. Helpers retain ordinary broadcasts.', async () => {
  const { send, ownerCode } = server(),
    owner = token(),
    helper = token(),
    player = token(),
    pin = '6841'
  await send(owner, 'claim', { name: 'jasem', code: ownerCode, pin })
  await send(helper, 'claim', { name: 'Luna', pin })
  await send(player, 'claim', {
    name: 'Sunny',
    pin,
    progress: { sel: 29, collection: { owned: [0, 1, 2, 29] } },
  })
  await send(owner, 'admin', { action: 'grantHelper', target: 'Luna' })
  for (const user of [player, helper]) {
    assert((await send(user, 'admin', { action: 'colossus' })).error)
    assert((await send(user, 'admin', { action: 'broadcast', text: 'test', bang: true })).error)
  }
  assert((await send(owner, 'admin', { action: 'colossus' })).ok)
  assert((await send(owner, 'admin', { action: 'broadcast', text: 'hello', bang: true })).ok)
  assert.equal((await send(helper, 'news')).news.bang, true)
  assert((await send(helper, 'admin', { action: 'broadcast', text: 'ordinary' })).ok)
  assert(!(await send(player, 'news')).news.bang)
  const data = await send(player, 'resume')
  assert.equal(data.progress.sel, 1)
  assert.deepEqual(data.progress.collection.owned, [0, 1, 2])
})

test('Owner gifts reach offline profiles, survive a stale sync and never confer privileges', async () => {
  const { send, ownerCode } = server(),
    a = token(),
    b = token(),
    c = token(),
    pin = '1038'
  await send(a, 'claim', { name: 'jasem', code: ownerCode, pin })
  await send(b, 'claim', { name: 'Sky', pin })
  await send(c, 'claim', { name: 'Mod', pin })
  await send(a, 'admin', { action: 'grantHelper', target: 'Mod' })
  const stars = { action: 'giftStars', target: 'sky', amount: 900, receipt: 'a'.repeat(32) }
  const hero = { action: 'giftHero', target: 'Sky', hero: 29, receipt: 'b'.repeat(32) }
  for (const user of [b, c]) {
    assert((await send(user, 'admin', stars)).error)
    assert((await send(user, 'admin', hero)).error)
  }
  for (const amount of [0, -1, 1.2, '1K']) assert((await send(a, 'admin', { ...stars, amount })).error)
  assert((await send(a, 'admin', { ...hero, hero: 31 })).error)
  for (const gift of [stars, stars, hero, hero]) assert((await send(a, 'admin', gift)).ok)
  assert((await send(a, 'admin', { ...hero, receipt: 'c'.repeat(32) })).already)
  const r = await send(b, 'sync', {
    revision: 0,
    progress: { stars: 6, sel: 29, collection: { owned: [0, 1, 2, 29] } },
  })
  assert.deepEqual(r.gifts, { heroes: [29], stars: 900 })
  const other = token()
  await send(other, 'claim', { name: 'Sky', pin, mode: 'login' })
  const fresh = await send(other, 'resume')
  assert.deepEqual(fresh.gifts, r.gifts)
  assert.equal(fresh.progress.sel, 29)
  assert.equal(fresh.admin, false)
  assert((await send(other, 'admin', { action: 'colossus' })).error)
  assert((await send(other, 'admin', stars)).error)
})

test('Staff receipts are private, retry safe, and keep the correct sender, balance change and unlock', async () => {
  const { send, ownerCode } = server()
  const owner = token(),
    player = token(),
    mod = token(),
    stranger = token(),
    pin = '5226',
    target = 'Night'
  for (const [key, name] of [
    [owner, 'jasem'],
    [player, target],
    [mod, 'Dawn'],
    [stranger, 'Sky'],
  ])
    assert.equal(
      (await send(key, 'claim', { name, pin, ...(key === owner ? { code: ownerCode } : {}) })).name,
      name,
    )
  const act = (action, fields = {}, from = owner) => send(from, 'admin', { action, target, ...fields })
  assert((await act('grantHelper', { target: 'Dawn' })).ok)
  assert((await act('giftStars', { amount: 12, receipt: 'a'.repeat(32) }, stranger)).error)
  assert((await act('giftHero', { hero: 0, receipt: 'f'.repeat(32) })).already)
  for (let i = 0; i < 2; i++) {
    assert((await act('giftStars', { amount: 1200, receipt: 'a'.repeat(32) })).ok)
    assert((await act('giftHero', { hero: 28, receipt: 'b'.repeat(32) })).ok)
    assert((await act('helperPay', { amount: 30, receipt: 'c'.repeat(32), sender: 'fake' }, mod)).ok)
  }
  assert((await act('pay', { amount: '1.5k' })).ok)
  assert((await act('remove', { amount: 9999 })).ok)
  assert((await act('set', { amount: 150 })).ok)
  const sync = (fields = {}) => send(player, 'sync', fields)
  const { notices, balance, gifts } = await sync()
  assert.deepEqual(gifts, { heroes: [28], stars: 1200 })
  assert.equal(balance, 150)
  assert.deepEqual(
    notices.map((n) => [n.action, n.sender, n.hero ?? n.amount]),
    [
      ['giftStars', 'jasem', 1200],
      ['giftHero', 'jasem', 28],
      ['helperPay', 'Dawn', 30],
      ['pay', 'jasem', 1500],
      ['remove', 'jasem', 1530],
      ['set', 'jasem', 150],
    ],
  )
  assert(notices.every((n) => n.stamp > 0 && !n.seen && !n.receipt && !n.recipient))
  assert.equal((await send(stranger, 'sync', { target, afterNotice: 0 })).notices, undefined)
  assert.equal((await send(mod, 'sync')).notices[0].action, 'grantHelper')
  const afterNotice = notices.at(-1).seq
  assert.equal((await sync({ afterNotice, ackNotices: true })).notices, undefined)
  assert((await sync()).notices.every((n) => n.seen))
  assert((await act('mute', { amount: 3 }, mod)).ok)
  assert((await act('unmute', {}, mod)).ok)
  for (const action of ['grantHelper', 'grantHelper', 'revokeHelper']) assert((await act(action)).ok)
  assert.deepEqual(
    (await sync({ afterNotice })).notices.map((n) => n.action),
    ['mute', 'unmute', 'grantHelper', 'revokeHelper'],
  )
  for (let i = 1; i <= 33; i++) assert((await act('pay', { amount: i })).ok)
  const recent = await sync()
  assert.equal(recent.notices.length, 32)
  assert.equal(recent.notices[0].amount, 2)
  assert.equal(recent.notices.at(-1).amount, 33)
  assert.deepEqual(recent.gifts, gifts)
})

test('A paid Dreadlord works after login without transferring owner powers', async () => {
  const { send, ownerCode } = server()
  const a = token(),
    b = token(),
    target = 'Hera',
    pin = '4567'
  await send(a, 'claim', { name: 'jasem', pin, code: ownerCode })
  await send(b, 'claim', { name: target, pin })
  await send(a, 'admin', { action: 'pay', target, amount: 10000000000 })
  const s = await send(b, 'sync', {
    spent: 10000000000,
    earned: 0,
    revision: 0,
    progress: { sel: 29, collection: { owned: [0, 1, 2, 29] } },
  })
  assert.equal(s.balance, 0)
  assert.deepEqual(s.gifts.heroes, [29])
  const fresh = await send(b, 'resume')
  assert.equal(fresh.progress.sel, 29)
  assert.equal(fresh.admin, false)
  assert((await send(a, 'admin', { action: 'giftHero', target, hero: 30, receipt: '7'.repeat(32) })).ok)
  assert((await send(b, 'sync')).gifts.heroes.includes(30))
})

test('Owner floor updates are versioned, independent of announcements, and resettable', async () => {
  const photo =
    'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAABAAEDAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAAB//EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAVAQEBAAAAAAAAAAAAAAAAAAAGCP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/ABo7So//2Q=='
  const { send, ownerCode } = server(),
    owner = token(),
    helper = token(),
    player = token()
  await send(owner, 'claim', { name: 'jasem', pin: '4138', code: ownerCode })
  await send(helper, 'claim', { name: 'Forest', pin: '3342' })
  await send(player, 'claim', { name: 'Snow', pin: '2253' })
  await send(owner, 'admin', { action: 'grantHelper', target: 'Forest' })
  for (const key of [helper, player]) {
    for (const action of ['setFloor', 'resetFloor'])
      assert((await send(key, 'admin', { action, photo })).error)
  }
  assert(
    (await send(owner, 'admin', { action: 'setFloor', photo: 'data:image/svg+xml;base64,AAAA' })).error,
  )
  const first = await send(owner, 'admin', { action: 'setFloor', photo })
  assert(first.ok)
  const { stamp } = first.floor
  await send(helper, 'admin', { action: 'broadcast', text: 'Test' })
  const sync = await send(player, 'sync')
  assert.equal(sync.floor.stamp, stamp)
  assert(!JSON.stringify(sync).includes('data:image'))
  assert.equal((await send(player, 'floorPicture', { stamp })).photo, photo)
  assert.equal((await send(player, 'news')).news.body, 'Test')
  const second = await send(owner, 'admin', { action: 'setFloor', photo })
  assert(second.floor.stamp > stamp)
  assert(!(await send(player, 'floorPicture', { stamp })).photo)
  assert((await send(owner, 'admin', { action: 'resetFloor' })).ok)
  assert.equal((await send(player, 'sync')).floor.stamp, 0)
  assert(!(await send(player, 'floorPicture', { stamp: second.floor.stamp })).photo)
})
