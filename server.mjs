import { enableRealtime } from './realtime.mjs'
// Run with Node.js 22.13+ or 24+. Use npm ci before connecting Supabase.
import { DatabaseSync } from 'node:sqlite'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { api } from './service.mjs'
import { cloudScores } from './supabase.mjs'
const file = (name) => readFileSync(new URL(name, import.meta.url))
const db = new DatabaseSync(process.env.DEADSHIFT_DB || 'deadshift.sqlite')
db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=2000;')
db.exec(file('schema.sql').toString())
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
const cloud = !!(process.env.SUPABASE_DB_URL || process.env.SUPABASE_DB_PASSWORD)
const ephemeral = !!process.env.RENDER && !process.env.DEADSHIFT_DB
const scores = cloud ? cloudScores() : null
const storage = scores?.kind || (ephemeral ? 'temporary' : 'sqlite')
if (scores) scores.check().catch(() => {})
if (!scores && ephemeral)
  console.warn('Temporary leaderboard only. Configure Supabase in Render to keep scores.')
const statements = new Map()
const adapter = {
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
        else db.prepare('SELECT 1 FROM players LIMIT 1').get()
      } catch {
        connected = false
      }
      res.writeHead(connected ? 200 : 503, { 'Content-Type': 'application/json' })
      res.end(
        JSON.stringify({
          leaderboard: storage,
          connected,
          realtime: !!adapter.realtime,
          motion: !!adapter.realtime,
          version: '7.8',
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
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.end(file('index.html'))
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
