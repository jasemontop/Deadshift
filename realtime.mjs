// Keep a single connection during a run. Reuse the party membership and
// frame checks from the HTTP API so both transports play by the same rules.
import { handle } from './service.mjs'

export async function enableRealtime(server, db) {
  let WebSocketServer
  try {
    ;({ WebSocketServer } = await import('ws'))
  } catch (e) {
    if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e
    console.warn('Using HTTP for parties. Run npm ci to enable WebSockets.')
    return
  }
  const sockets = new WebSocketServer({
    noServer: true,
    maxPayload: 106000,
    perMessageDeflate: {
      threshold: 1800,
      serverNoContextTakeover: true,
      clientNoContextTakeover: true,
      zlibDeflateOptions: { level: 1 },
      concurrencyLimit: 6,
    },
  })
  server.on('upgrade', (req, socket, head) => {
    try {
      if (req.url !== '/live' || new URL(req.headers.origin).host !== req.headers.host)
        return socket.destroy()
      sockets.handleUpgrade(req, socket, head, (ws) => sockets.emit('connection', ws))
    } catch {
      socket.destroy()
    }
  })
  // Forward host updates immediately to authenticated guests. Their controls
  // still go through the regular membership and input checks with each packet.
  const listeners = new Map(),
    plaza = new Map()
  sockets.on('connection', (ws) => {
    let last = Date.now(),
      windowStart = last,
      count = 0
    ws.on('error', () => ws.terminate())
    ws.on('message', async (raw, binary) => {
      try {
        last = Date.now()
        if (last - windowStart >= 1000) {
          count = 0
          windowStart = last
        }
        if (binary || ++count > 50) return ws.close(1008)
        const b = JSON.parse(raw.toString())
        if (b.op === 'presence') {
          const { self } = await handle(db, { ...b, stream: true })
          if (!self || ws.readyState !== 1) return
          const previous = plaza.get(ws)
          plaza.set(ws, self)
          const data = JSON.stringify(self)
          if (!previous || previous.zone !== self.zone || previous.pose !== self.pose) {
            for (const [peer, sub] of plaza) {
              if (
                peer !== ws &&
                sub.zone === self.zone &&
                sub.name !== self.name &&
                last - sub.ts < 4000 &&
                peer.readyState === 1 &&
                peer.bufferedAmount < 8000
              )
                peer.send(data)
            }
          }
          return
        }
        if ((b.op !== 'push' && b.op !== 'pull') || b.end) return ws.close(1008)
        const result = await handle(db, b)
        if (ws.readyState !== 1) return
        if (b.op === 'pull') {
          const first = !listeners.has(ws)
          if (result.error || result.mode !== 'play') listeners.delete(ws)
          else listeners.set(ws, { room: b.room, at: Date.now() })
          if (!first && listeners.has(ws)) return
        } else if (result.inputs) {
          const frame = JSON.stringify({ frame: b.frame })
          for (const [other, sub] of listeners) {
            if (
              sub.room === b.room &&
              Date.now() - sub.at < 1600 &&
              other.readyState === 1 &&
              other.bufferedAmount < 60000
            )
              other.send(frame)
          }
        }
        if (ws.bufferedAmount < 120000) ws.send(JSON.stringify(result))
      } catch {
        ws.close(1011)
      }
    })
    const timer = setInterval(() => {
      if (Date.now() - last > 15000) ws.terminate()
    }, 5000)
    ws.on('close', () => {
      listeners.delete(ws)
      plaza.delete(ws)
      clearInterval(timer)
    })
  })
  db.realtime = true
}
