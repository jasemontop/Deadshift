import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { enableRealtime } from './realtime.mjs'
// Run with Node.js 22.13+ or 24+. Use npm ci before connecting Supabase.
import { DatabaseSync } from 'node:sqlite'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { api } from './service.mjs'
import { cloudScores } from './supabase.mjs'
import { storagePlan, portableSaves } from './storage.mjs'
const file = (name) => readFileSync(new URL(name, import.meta.url))
// The page is identical for all players. Revalidate it on each navigation.
// Account data and API responses are never cached.
const page = file('index.html'),
  compressed = gzipSync(page, { level: 5 })
const tag = 'W/"' + createHash('sha256').update(page).digest('hex').slice(0, 24) + '"'
const plan = storagePlan()
const db = new DatabaseSync(plan.file)
db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=2000;')
const schema = file('schema.sql').toString()
db.exec(schema)
if (
  db
    .prepare("SELECT sql FROM sqlite_master WHERE name='player_gifts94'")
    .get()
    .sql.includes('BETWEEN 0 AND 29')
) {
  db.exec('BEGIN IMMEDIATE; ALTER TABLE player_gifts94 RENAME TO old_gifts94;')
  db.exec(
    schema.slice(
      schema.indexOf('CREATE TABLE IF NOT EXISTS player_gifts94('),
      schema.indexOf('-- Private receipts.'),
    ),
  )
  db.exec('INSERT INTO player_gifts94 SELECT * FROM old_gifts94; DROP TABLE old_gifts94; COMMIT;')
}
// Upgrade existing SQLite profiles without resetting any scores.
const columns = new Set(
  db
    .prepare('PRAGMA table_info(survivors)')
    .all()
    .map((c) => c.name),
)
if (!columns.has('daily_day'))
  db.exec('ALTER TABLE survivors ADD COLUMN daily_day INTEGER NOT NULL DEFAULT -1')
if (!columns.has('daily_count'))
  db.exec('ALTER TABLE survivors ADD COLUMN daily_count INTEGER NOT NULL DEFAULT 0')
if (
  !db
    .prepare('PRAGMA table_info(live6)')
    .all()
    .some((c) => c.name === 'place')
)
  db.exec("ALTER TABLE live6 ADD COLUMN place TEXT NOT NULL DEFAULT 'Lobby'")
const { storage } = plan
const scores = plan.cloud ? cloudScores() : null
if (scores) scores.check().catch(() => {})
if (storage === 'device')
  console.warn(
    'Automatic browser saves enabled. Players restore on return. Connect PostgreSQL for permanent cross-device accounts and rankings.',
  )
const statements = new Map()
const adapter = {
  portable: portableSaves(process.env.DEADSHIFT_ADMIN_CODE),
  sessions: new Map(),
  pin: process.env.DEADSHIFT_ADMIN_CODE,
  scores,
  storage,
  prepare(sql) {
    if (!statements.has(sql)) statements.set(sql, db.prepare(sql))
    const q = statements.get(sql)
    return {
      bind(...args) {
        return {
          first: async () => q.get(...args),
          run: async () => ({ meta: q.run(...args) }),
          all: async () => ({ results: q.all(...args) }),
        }
      },
    }
  },
}

const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname
    res.setHeader('Cache-Control', 'no-store')
    if (
      [
        '/manifest.webmanifest',
        '/apple-touch-icon.png',
        '/app-512.png',
        '/app-192.png',
        '/favicon.png',
        '/favicon.ico',
      ].includes(path)
    ) {
      res.writeHead(200, {
        'Content-Type': path.endsWith('webmanifest') ? 'application/manifest+json' : 'image/png',
      })
      res.end(file(path.endsWith('.ico') ? 'favicon.png' : path.slice(1)))
      return
    }
    if (path === '/health' && req.method === 'GET') {
      let connected = true
      try {
        if (scores) await scores.check()
        else if (connected) db.prepare('SELECT 1 FROM accounts75 LIMIT 1').get()
      } catch {
        connected = false
      }
      const persistent = connected && (!!scores || plan.file !== ':memory:')
      const message =
        storage === 'device'
          ? 'Automatic saves on the same device. A shared PostgreSQL database keeps all accounts and rankings across devices.'
          : !connected
            ? 'Cannot reach the save database. Check the Render logs.'
            : undefined
      res.writeHead(connected ? 200 : 503, { 'Content-Type': 'application/json' })
      res.end(
        JSON.stringify({
          leaderboard: storage === 'device' ? 'temporary' : storage,
          accounts: storage,
          autoRestore: true,
          connected,
          persistent,
          message,
          realtime: !!adapter.realtime,
          motion: !!adapter.realtime,
          dedicated: true,
          duels: true,
          ownerJoin: true,
          version: '8.9.6',
        }),
      )
      return
    }
    if (path === '/api/game' && req.method === 'POST') {
      let n = 0,
        buffers = []
      for await (let b of req) {
        if ((n += b.length) > 106000) {
          res.writeHead(413)
          res.end()
          return
        }
        buffers.push(b)
      }
      let data = await api(
        new Request('http://localhost/api/game', {
          method: 'POST',
          headers: { 'Content-Type': req.headers['content-type'] || '' },
          body: Buffer.concat(buffers),
        }),
        adapter,
      )
      res.setHeader('Content-Type', 'application/json')
      res.end(await data.text())
      return
    }
    if (path === '/' || path === '/index.html') {
      res.setHeader('Cache-Control', 'private, no-cache')
      res.setHeader('Vary', 'Accept-Encoding')
      res.setHeader('ETag', tag)
      if (req.headers['if-none-match'] === tag) {
        res.writeHead(304)
        res.end()
        return
      }
      const zip = String(req.headers['accept-encoding'] || '')
        .split(',')
        .some((s) => /^gzip(?:\s*;\s*q=(?:1(?:\.0+)?|0?\.\d*[1-9]\d*))?$/i.test(s.trim()))
      const content = zip ? compressed : page
      if (zip) res.setHeader('Content-Encoding', 'gzip')
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.setHeader('Content-Length', content.length)
      res.end(content)
      return
    }
    res.writeHead(404)
    res.end()
  } catch {
    res.writeHead(400)
    res.end()
  }
})
await enableRealtime(server, adapter)
server.listen(Number(process.env.PORT) || 3000, '0.0.0.0', () =>
  console.log('Deadshift running on port ' + server.address().port),
)
