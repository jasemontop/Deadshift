// Run with Node.js 22.13+ or 24+. No package installation needed.
import { DatabaseSync } from 'node:sqlite'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { api } from './service.mjs'
const file = (name) => readFileSync(new URL(name, import.meta.url))
const db = new DatabaseSync(process.env.DEADSHIFT_DB || 'deadshift.sqlite')
db.exec(file('schema.sql').toString())
const adapter = {
  prepare(sql) {
    const q = db.prepare(sql)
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
server.listen(Number(process.env.PORT) || 3000, '0.0.0.0', () =>
  console.log('Deadshift running on port ' + server.address().port),
)
