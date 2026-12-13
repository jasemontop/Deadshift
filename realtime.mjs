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
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 106000, perMessageDeflate: false })
  server.on('upgrade', (req, socket, head) => {
    try {
      if (req.url !== '/live' || new URL(req.headers.origin).host !== req.headers.host)
        return socket.destroy()
      sockets.handleUpgrade(req, socket, head, (ws) => sockets.emit('connection', ws))
    } catch {
      socket.destroy()
    }
  })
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
        if ((b.op !== 'push' && b.op !== 'pull') || b.end) return ws.close(1008)
        const result = await handle(db, b)
        if (ws.readyState === 1 && ws.bufferedAmount < 220000) ws.send(JSON.stringify(result))
      } catch {
        ws.close(1011)
      }
    })
    const timer = setInterval(() => {
      if (Date.now() - last > 15000) ws.terminate()
    }, 5000)
    ws.on('close', () => clearInterval(timer))
  })
  db.realtime = true
}
