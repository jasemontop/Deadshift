// Transient state belongs to the running Node process, on the same single
// instance as the game. The HTTP transport and WebSockets share this relay.
import { createMovement } from './movement.mjs'
import { handle } from './service.mjs'

function roomRelay(db) {
  const actors = new Map(),
    rooms = new Map()
  const run = (sql, ...args) =>
    db
      .prepare(sql)
      .bind(...args)
      .run()
  function fresh(room, now) {
    const r = rooms.get(room)
    if (!r || now - r.at > 36000) return
    return r
  }
  function leave(room, id) {
    const r = rooms.get(room)
    if (!r) return
    if (r.owner === id) rooms.delete(room)
    else {
      r.motion.remove(r.guests.get(id)?.slot)
      r.guests.delete(id)
    }
  }
  function checkpoint(row, now, sql, ...args) {
    if (row.saved && now - row.saved < 2200) return
    row.saved = now
    run(sql, ...args).catch(() => {
      row.saved = 0
    })
  }
  function depart(id) {
    const a = actors.get(id)
    actors.delete(id)
    if (a) broadcast(a.self, id, true)
  }
  // One bundle of changed positions per viewer per tick. Stationary players
  // keep a heartbeat but don't generate repeated movement messages.
  const changed = new Map()
  function broadcast(self, id, gone = false) {
    const data = { ...self, gone }
    changed.set(self.zone + id, { id, data })
  }
  setInterval(() => {
    if (!changed.size) return
    const groups = { lobby: [], shop: [] }
    for (const { data } of changed.values()) groups[data.zone].push(data)
    changed.clear()
    const text = {}
    for (const actor of actors.values()) {
      const zone = actor.self.zone
      if (!groups[zone].length || !actor.link?.open()) continue
      if (!text[zone]) text[zone] = JSON.stringify({ poses: groups[zone] })
      actor.link.pose(text[zone])
    }
  }, 10).unref()
  setInterval(() => {
    const now = Date.now()
    for (const [id, a] of actors) if (now - a.self.ts > 5400) depart(id)
    for (const [room, r] of rooms) if (now - r.at > 36000) rooms.delete(room)
  }, 1000).unref()
  return {
    depart,
    leave,
    chat(zone, name, body, ts) {
      const text = JSON.stringify({ zone, line: { name, body, ts } })
      for (const a of actors.values()) if (a.self.zone === zone && ts - a.self.ts < 5400) a.link?.pose(text)
    },
    kick(id) {
      depart(id)
      for (const room of rooms.keys()) leave(room, id)
    },
    presence(id, self, link, sequence) {
      let a = actors.get(id)
      if (a && sequence && a.seq && sequence < a.seq && a.self.ts > self.ts - 2000) return a.self
      if (a && a.self.zone !== self.zone) {
        depart(id)
        a = null
      }
      if (!a) {
        a = {}
        actors.set(id, a)
      }
      if (link) a.link = link
      if (!a.self || a.self.pose !== self.pose || a.self.name !== self.name) broadcast(self, id)
      a.self = self
      a.seq = sequence
      checkpoint(
        a,
        self.ts,
        'INSERT OR REPLACE INTO plaza7 (id,name,zone,pose,ts) VALUES(?,?,?,?,?)',
        id,
        self.name,
        self.zone,
        self.pose,
        self.ts,
      )
      return self
    },
    people(id, zone, now) {
      const out = []
      for (const [other, a] of actors) {
        if (id !== other && a.self.zone === zone && now - a.self.ts < 5400) out.push(a.self)
        if (out.length === 80) break
      }
      return out
    },
    launch(room, owner, members, now) {
      const guests = new Map()
      for (const { user, slot } of members) if (slot) guests.set(user, { slot, input: '{}', ts: now })
      rooms.set(room, { owner, guests, motion: createMovement(), at: now, frame: '', mode: 'loading' })
    },
    move(room, id, msg, now, link) {
      const r = fresh(room, now)
      if (!r || r.mode !== 'play') return
      const slot = id === r.owner ? 0 : r.guests.get(id)?.slot
      if (slot !== undefined) return r.motion.input(slot, msg, now, link)
    },
    push(room, id, frame, mode, now, link, meta) {
      const r = fresh(room, now)
      if (!r || id !== r.owner || r.mode === 'end') return { error: 'This party has closed.' }
      // Ignore a delayed upload from a replaced connection. End frames
      // intentionally do not carry movement metadata.
      if (mode === 'play' && Number.isSafeInteger(meta?.serial)) {
        if (meta.serial <= (r.serial || 0)) return {}
        r.serial = meta.serial
      }
      r.at = now
      r.frame = frame
      r.mode = mode
      if (mode === 'play') r.motion.update(meta, now)
      if (link) r.host = link
      if (mode === 'end') r.saved = 0
      checkpoint(r, now, 'UPDATE rooms SET ts=?,mode=? WHERE code=? AND owner=?', now, mode, room, id)
      const inputs = []
      let payload
      for (const [key, g] of r.guests) {
        if (now - g.ts > 14000) {
          r.motion.remove(g.slot)
          r.guests.delete(key)
          continue
        }
        if (g.link?.open() && now - g.ts < 3000) {
          payload ??= JSON.stringify({ frame })
          g.link.world(payload)
        }
        inputs.push({ slot: g.slot, input: g.input, ts: g.order || g.ts })
      }
      return { inputs }
    },
    pull(room, id, input, now, link) {
      const r = fresh(room, now),
        g = r?.guests.get(id)
      if (!r || !g) return { error: 'The host is offline or you left this party.' }
      const first = link !== g.link
      g.ts = now
      g.order = Math.max(now, (g.order || 0) + 1)
      g.input = JSON.stringify(input)
      g.link = link
      checkpoint(g, now, 'UPDATE members SET ts=? WHERE room=? AND user=?', now, room, id)
      if (r.mode === 'play') {
        // Don't wait for the host's next snapshot to deliver the guest's input.
        r.host?.send({ control: { slot: g.slot, input: g.input, ts: g.order } })
        if (link && !first) return null
      }
      return { mode: r.mode, frame: r.frame }
    },
  }
}

export async function enableRealtime(server, db) {
  db.relay = roomRelay(db)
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
      threshold: 1000,
      zlibDeflateOptions: { level: 1, memLevel: 6 },
      concurrencyLimit: 6,
    },
  })
  server.on('upgrade', (req, socket, head) => {
    try {
      const origin = new URL(req.headers.origin).host
      if (
        req.url !== '/live' ||
        (origin !== req.headers.host && origin !== process.env.RENDER_EXTERNAL_HOSTNAME)
      )
        return socket.destroy()
      sockets.handleUpgrade(req, socket, head, (ws) => sockets.emit('connection', ws))
    } catch {
      socket.destroy()
    }
  })
  sockets.on('connection', (ws) => {
    let last = Date.now(),
      windowStart = last,
      count = 0,
      busy = false,
      pending = null
    const open = () => ws.readyState === 1
    function write(text, zip = false, callback) {
      if (open()) ws.send(text, { compress: zip }, callback)
    }
    function world(text) {
      if (!open()) return
      if (busy) {
        pending = text
        return
      }
      busy = true
      write(text, text.length > 950, () => {
        busy = false
        if (pending) {
          const next = pending
          pending = null
          world(next)
        }
      })
    }
    const link = {
      open,
      world,
      send(data) {
        if (open() && ws.bufferedAmount < 18000) write(JSON.stringify(data))
      },
      pose(text) {
        if (open() && ws.bufferedAmount < 6000) write(text, text.length > 1200)
      },
    }
    ws.on('error', () => ws.terminate())
    ws.on('message', async (raw, binary) => {
      try {
        last = Date.now()
        if (last - windowStart >= 1000) {
          count = 0
          windowStart = last
        }
        if (binary || ++count > (link.kind === 'move' ? 86 : 65)) return ws.close(1008)
        const b = JSON.parse(raw.toString())
        if (
          !['presence', 'push', 'pull', 'move'].includes(b.op) ||
          b.end ||
          (b.op === 'move' && raw.length > 2900)
        )
          return ws.close(1008)
        // Bind this connection to one operation, one profile and one room.
        if (link.kind && (link.kind !== b.op || link.room !== b.room || link.key !== b.key))
          return ws.close(1008)
        if (!link.kind) {
          link.kind = b.op
          link.room = b.room
          link.key = b.key
        }
        const result = await handle(db, b, link)
        if (
          Number.isFinite(b.probe) &&
          open() &&
          !result?.error &&
          (!link.probed || last - link.probed > 900)
        ) {
          link.probed = last
          link.send({ pong: b.probe })
        }
        if (!result || !open() || b.op === 'presence') return
        if (result.inputs && Number.isFinite(b.stamp)) result.received = b.stamp
        if (result.frame) world(JSON.stringify(result))
        else link.send(result)
      } catch {
        ws.close(1011)
      }
    })
    const timer = setInterval(() => {
      if (Date.now() - last > 15000) ws.terminate()
    }, 5000)
    ws.on('close', () => {
      pending = null
      clearInterval(timer)
    })
  })
  db.realtime = true
}
