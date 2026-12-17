import { cashValue, cashAdd, cashSub, readCash, cashShort } from './money.mjs'
// Transient state belongs to the running Node process, on the same single
// instance as the game. The HTTP transport and WebSockets share this relay.
import { wagerDesk } from './wagers.mjs'
import { challenges } from './duel.mjs'
import { startArena } from './arena.mjs'
import { createMovement } from './movement.mjs'
import { handle } from './service.mjs'

export function roomRelay(db) {
  const actors = new Map(),
    rooms = new Map()
  const run = (sql, ...args) =>
    db
      .prepare(sql)
      .bind(...args)
      .run()
  const first = (sql, ...args) =>
    db
      .prepare(sql)
      .bind(...args)
      .first()
  const joining = new Set()
  function busy(id) {
    for (const r of rooms.values())
      if (r.mode !== 'end' && (r.clients?.has(id) || r.guests?.has(id) || r.owner === id)) return true
    return false
  }
  function launchServer(room, owner, members, now, options) {
    const motion = createMovement(),
      clients = new Map()
    for (const q of members) clients.set(q.user, { slot: q.slot, ts: now })
    const arena = startArena(members, options, motion, now)
    rooms.set(room, { owner, clients, motion, at: now, arena, mode: 'play' })
  }
  const wagers = wagerDesk(db)
  const duel = challenges(
    actors,
    async (players, now, rules) => {
      const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
      const owner = players[0].user
      const code = Array.from(
        crypto.getRandomValues(new Uint8Array(6)),
        (n) => letters[n % letters.length],
      ).join('')
      // Private from the start. There is no joinable room before acceptance.
      await run(
        "INSERT INTO rooms (code,owner,ts,mode,frame,title,secret,stage) VALUES (?,?,?,'play','','1v1','closed',0)",
        code,
        owner,
        now,
      )
      for (const q of players)
        await run(
          "INSERT INTO members (room,slot,user,name,hero,skin,pet,effect,ts,input) VALUES (?,?,?,?,?,?,?,?,?,'{}')",
          code,
          q.slot,
          q.user,
          q.name,
          q.hero,
          q.skin,
          q.pet,
          0,
          now,
        )
      launchServer(code, owner, players, Date.now(), { duel: true, ...rules })
      if (rules.stake) rooms.get(code).wager = wagers.reserve(players, rules.stake)
      return code
    },
    busy,
    wagers.canPay,
  )
  function fresh(room, now) {
    const r = rooms.get(room)
    if (!r || now - r.at > 36000) return
    return r
  }
  function leave(room, id) {
    const r = rooms.get(room)
    if (!r) return
    if (r.arena) {
      const peer = r.clients.get(id)
      if (!peer) return
      r.clients.delete(id)
      if (r.mode !== 'end') r.arena.game.remove(peer.slot)
      if (!r.clients.size) {
        r.wager?.close(-1)
        rooms.delete(room)
      }
      return
    }
    if (r.owner === id) rooms.delete(room)
    else {
      r.motion.remove(r.guests.get(id)?.slot)
      r.guests.delete(id)
      if (r.visitOnly && r.mode === 'loading' && !r.guests.size) {
        const owner = active.get(r.owner)
        if (owner?.visit?.room === room) delete owner.visit
        rooms.delete(room)
      }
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
    duel.leave(id)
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
    duel.sweep(now)
    for (const [id, a] of actors) if (now - a.self.ts > 5400) depart(id)
    for (const [room, r] of rooms)
      if (now - r.at > 36000) {
        r.wager?.close(-1)
        rooms.delete(room)
      }
  }, 1000).unref()
  const active = new Map()
  const localSpawns = new Map()
  // Match receipts are short-lived. Push to the intended socket immediately
  // and let the account heartbeat cover a dropped packet or HTTP-only party.
  let noticeSerial = 0
  function notifyMatch(room, now, details, recipient) {
    for (const [id, peer] of room.clients) {
      if ((recipient && recipient !== id) || (!recipient && peer.slot === 4)) continue
      const a = active.get(id)
      if (!a || rooms.get(a.room) !== room) continue
      const event = { ...details, seq: ++noticeSerial, stamp: now, runKey: a.key }
      a.notices = [...(a.notices || []).slice(-15), event]
      peer.link?.send({ matchNotices: [event] })
    }
  }
  // End game sessions only. Do not restart the process or delete profiles.
  let reboot = null
  function restarting(now) {
    if (reboot && reboot.until > now) return { id: reboot.id, ms: reboot.until - now }
  }
  function scheduleRestart(now) {
    if (reboot) return { error: 'A restart is already in progress.' }
    reboot = { id: crypto.randomUUID(), until: now + 10000 }
    const restart = restarting(now)
    const send = (peer) => peer?.link?.send({ restart })
    for (const person of actors.values()) send(person)
    for (const room of rooms.values()) {
      for (const person of (room.clients || room.guests)?.values() || []) send(person)
    }
    setTimeout(async () => {
      try {
        for (const id of actors.keys()) duel.leave(id)
        for (const r of rooms.values()) r.wager?.close(-1)
        rooms.clear()
        active.clear()
        actors.clear()
        changed.clear()
        for (const table of [
          'members',
          'invites7',
          'rooms',
          'messages',
          'plaza7',
          'speech7',
          'chatter71',
          'live6',
        ])
          await run('DELETE FROM ' + table)
      } finally {
        reboot = null
      }
    }, 10000).unref()
    return { restart }
  }
  // Both the leader and their friends are input-only clients. Neither
  // upload rate nor rendering performance drives the simulation clock.
  function deliver(r, g, now) {
    if (!g.link?.open() || now - g.ts > 5000) return
    const packet = r.arena.packet
    if (g.serial === packet.serial) return
    const small = g.serial === packet.base && packet.delta && (g.compact ? packet.delta : packet.legacy)
    if (g.link.arena(small || packet.full, packet.data.phase === 'ended')) g.serial = packet.serial
  }
  const pump = setInterval(() => {
    const now = Date.now()
    for (const [room, r] of rooms) {
      if (!r.arena || r.mode === 'end') continue
      try {
        for (const [id, peer] of r.clients)
          if (now - peer.ts > 15500) {
            leave(room, id)
            if (peer.slot === 4)
              run('DELETE FROM members WHERE room=? AND user=? AND slot=4', room, id).catch(() => {})
          }
        r.arena.run(now)
        const packet = r.arena.packet
        if (packet.data.phase === 'ended') {
          r.mode = 'end'
          const winner = packet.data.duel?.winner
          const present = [...r.clients.values()].some((q) => q.slot === winner && now - q.ts < 15500)
          r.wager?.close(present ? winner : -1)
          r.saved = 0
        }
        if (packet.serial !== r.serial) {
          r.serial = packet.serial
          for (const peer of r.clients.values()) deliver(r, peer, now)
          checkpoint(
            r,
            now,
            'UPDATE rooms SET ts=?,mode=? WHERE code=? AND owner=?',
            now,
            r.mode,
            room,
            r.owner,
          )
        }
      } catch (error) {
        r.wager?.close(-1)
        console.error('Party simulation stopped', error)
        for (const peer of r.clients.values()) peer.link?.send({ closed: true })
        rooms.delete(room)
      }
    }
  }, 8)
  pump.unref()
  setInterval(() => {
    for (const [id, a] of active) if (Date.now() - a.at > 13500) active.delete(id)
  }, 5000).unref()
  function target(id, now) {
    const a = active.get(id)
    if (!a || now - a.at > 12000) return
    if (a.room) {
      const r = fresh(a.room, now)
      if (!r?.arena?.ready || !r.clients.has(id)) return
      return { key: a.key, wave: r.arena.game.wave, room: r }
    }
    if (a.play) return a
  }
  function command(id, now) {
    const a = active.get(id)
    if (!a?.pending || a.room || !a.play) return
    const valid = a.pending.filter((e) => e.until >= now && e.wave === a.wave)
    a.pending = null
    if (valid.length) return valid.length === 1 ? valid[0] : { groups: valid }
  }
  return {
    duel,
    held: wagers.held,
    scheduleRestart,
    restarting,
    command,
    status(id, b, now) {
      if (
        !b.playing ||
        !Number.isInteger(b.currentWave) ||
        b.currentWave < 1 ||
        b.currentWave > 5000 ||
        (b.room && !/^[A-Z2-9]{6}$/.test(b.room)) ||
        typeof b.runKey !== 'string' ||
        !/^\d{1,10}-\d{1,10}-\d{1,10}$/.test(b.runKey)
      ) {
        active.delete(id)
        return
      }
      let a = active.get(id)
      if (a?.key !== b.runKey) {
        a = { key: b.runKey }
        active.set(id, a)
      }
      Object.assign(a, { at: now, room: b.room || '', wave: b.currentWave, play: !!b.active })
      return command(id, now)
    },
    // Only the verified owner action can call this method. Slot 4 is
    // reserved for an announced visit, even if all four party seats are taken.
    async visit(targetPlayer, key, admin, player, now) {
      const id = targetPlayer.id,
        a = target(id, now)
      if (!a || a.key !== key) return { error: 'The match changed. Refresh the list.' }
      if (busy(admin) || joining.has(admin)) return { error: 'Leave the other match first.' }
      joining.add(admin)
      let code,
        solo = false,
        created = false
      try {
        let room = a.room
        if (room) {
          if (!room.arena.game.addOwner || room.mode !== 'play')
            return { error: 'That match is watch-only.' }
          code = active.get(id).room
        } else {
          if (busy(id)) return { error: 'This match has already changed.' }
          const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
          code = Array.from(
            crypto.getRandomValues(new Uint8Array(6)),
            (n) => letters[n % letters.length],
          ).join('')
          solo = true
          await run(
            "INSERT INTO rooms (code,owner,ts,mode,frame,title,secret,stage) VALUES (?,?,?,'play','','Live visit','closed',0)",
            code,
            id,
            now,
          )
          created = true
          await run(
            "INSERT INTO members (room,slot,user,name,hero,skin,pet,effect,ts,input) VALUES (?,0,?,?,0,0,0,0,?,'{}')",
            code,
            id,
            targetPlayer.name,
            now,
          )
          room = {
            owner: id,
            mode: 'loading',
            motion: createMovement(),
            at: now,
            frame: '',
            guests: new Map(),
            visitOnly: true,
          }
        }
        const last = await first('SELECT MAX(seq) AS seq FROM messages WHERE room=?', code)
        const after = last?.seq || 0
        const guest = { slot: 4, ts: now, input: '{}', chatAfter: after }
        await run(
          "INSERT INTO members (room,slot,user,name,hero,skin,pet,effect,ts,input) VALUES (?,4,?,?,?,?,?,?,?,'{}')",
          code,
          admin,
          player.name,
          player.hero,
          player.skin,
          player.pet,
          player.effect,
          now,
        )
        const latest = target(id, Date.now())
        if (!latest || latest.key !== key || latest.room !== a.room || busy(admin)) throw Error()
        if (solo) {
          if (busy(id)) throw Error()
          room.guests.set(admin, guest)
          rooms.set(code, room)
          a.visit = { key, room: code, player, until: now + 12500 }
        } else {
          if (!room.arena.game.addOwner(player)) throw Error()
          room.clients.set(admin, guest)
        }
        depart(admin)
        return { room: code, slot: 4, players: [player], after, dedicated: !solo }
      } catch {
        if (code) await run('DELETE FROM members WHERE room=? AND user=? AND slot=4', code, admin)
        if (created) {
          await run('DELETE FROM members WHERE room=?', code)
          await run('DELETE FROM rooms WHERE code=?', code)
        }
        return { error: 'Could not join. Refresh the match list.' }
      } finally {
        joining.delete(admin)
      }
    },
    visitRequest(id, now) {
      const a = active.get(id),
        v = a?.visit
      if (!v || a.room || !a.play || v.until < now || !rooms.get(v.room)?.guests?.size) return
      return v
    },
    chatFloor(room, id) {
      const r = rooms.get(room)
      return (r?.clients || r?.guests)?.get(id)?.chatAfter || 0
    },
    inspect(id, now) {
      const a = target(id, now)
      return a ? { runKey: a.key, wave: a.wave, party: !!a.room } : {}
    },
    coins(id, amount, now) {
      const a = active.get(id)
      if (!a || now - a.at > 12000) return { error: 'Choose a player in a survival run.' }
      if (readCash(amount) === null || amount < 1)
        return { error: 'Enter a positive whole amount, like 10.1M.' }
      if (a.room) {
        const r = fresh(a.room, now)
        if (r?.arena) {
          if (!r.arena.game.grantCoins?.(r.clients.get(id)?.slot, amount))
            return { error: 'Match unavailable.' }
          notifyMatch(r, now, { action: 'matchCoins', amount }, id)
          return { ok: true, coins: amount }
        }
        if (r?.owner !== id) return { error: 'Choose a player in a live survival run.' }
      }
      a.credit = cashAdd(a.credit || 0, amount)
      return { ok: true, coins: amount, queued: true }
    },
    notifyPlayer(id) {
      const peer = rooms.get(active.get(id)?.room)?.clients?.get(id) || actors.get(id)
      peer?.link?.send({ inboxChanged: true })
    },
    matchNotices(id, after, now) {
      const a = active.get(id)
      if (!a?.notices?.length) return
      a.notices = a.notices.filter(
        (e) => e.stamp > now - 15000 && e.seq > (Number.isSafeInteger(after) ? after : 0),
      )
      if (a.notices.length) return a.notices
    },
    credit(id) {
      const a = active.get(id)
      if (a?.credit) return { runKey: a.key, total: a.credit }
    },
    spawnHere(id, b, now) {
      if (
        !Number.isInteger(b.wave) ||
        b.wave < 1 ||
        !Number.isInteger(b.kind) ||
        b.kind < 0 ||
        b.kind > 17 ||
        (b.kind >= 6 && b.kind <= 9 && b.count !== 1 && b.count !== 50) ||
        ![1, 5, 10, 20, 50].includes(b.count)
      )
        return { error: 'Choose a live wave and group size.' }
      const r = b.room && fresh(b.room, now)
      if (b.room) {
        if (!r || r.mode !== 'play') return { error: 'That match has ended.' }
        if (r.arena) {
          if (
            !r.clients.has(id) ||
            !r.arena.game.extraHorde ||
            !r.arena.ready ||
            r.arena.game.wave !== b.wave
          )
            return { error: 'Refresh the wave and try again.' }
          if (now - (r.sentAt ?? -Infinity) < 1000) return { error: 'Wait one second between groups.' }
          const count = r.arena.game.extraHorde(b.kind, b.count)
          if (!count) return { error: 'The wave is full.' }
          r.sentAt = now
          notifyMatch(r, now, { action: 'spawn', kind: b.kind, count })
          return { count }
        }
        if (r.owner !== id) {
          if (!r.visitOnly || !r.guests.has(id)) return { error: 'This is not your match.' }
          const host = target(r.owner, now)
          if (!host || host.room) return { error: 'Wait for the next active wave.' }
          return this.spawn(r.owner, { ...b, runKey: host.key }, now)
        }
      }
      if (now - (localSpawns.get(id) ?? -Infinity) < 1000)
        return { error: 'Wait one second between groups.' }
      localSpawns.set(id, now)
      return { local: true, count: b.count }
    },
    spawn(id, b, now) {
      const a = target(id, now)
      if (!a || a.key !== b.runKey || a.wave !== b.wave)
        return { error: 'That wave is over. Refresh live matches.' }
      if (
        !Number.isInteger(b.kind) ||
        b.kind < 0 ||
        b.kind > 17 ||
        (b.kind >= 6 && b.kind <= 9 && b.count !== 1 && b.count !== 50) ||
        ![1, 5, 10, 20, 50].includes(b.count)
      )
        return { error: 'Choose a zombie and group size.' }
      const scope = a.room || a
      if (scope.sentAt != null && now - scope.sentAt < 1000)
        return { error: 'Wait one second between groups.' }
      let count = b.count
      if (a.room) {
        count = a.room.arena.game.extraHorde(b.kind, count)
        if (!count) return { error: 'The wave is full. Try again in a moment.' }
        notifyMatch(a.room, now, { action: 'spawn', kind: b.kind, count })
      } else {
        ;(a.pending ??= []).push({ runKey: a.key, wave: a.wave, kind: b.kind, count, until: now + 8500 })
      }
      scope.sentAt = now
      return { count, queued: !a.room }
    },
    refresh(room, id, now) {
      const r = fresh(room, now)
      const g = r?.arena && r.clients.get(id)
      if (!g) return { closed: true }
      g.serial = 0
      return { state: r.arena.packet.data }
    },
    dedicated(room) {
      return !!rooms.get(room)?.arena
    },
    depart,
    leave,
    partyChat(room, messages) {
      const r = rooms.get(room)
      if (!r || r.mode === 'end') return
      const event = { partyChat: messages }
      if (!r.arena) r.host?.send(event)
      for (const q of (r.clients || r.guests).values()) {
        if (q.chatAfter) q.link?.send({ partyChat: messages.filter((m) => m.seq > q.chatAfter) })
        else q.link?.send(event)
      }
    },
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
    launch(room, owner, members, now, options) {
      if (options) return launchServer(room, owner, members, now, options)
      const guests = new Map()
      for (const { user, slot } of members) if (slot) guests.set(user, { slot, input: '{}', ts: now })
      rooms.set(room, { owner, guests, motion: createMovement(), at: now, frame: '', mode: 'loading' })
    },
    move(room, id, msg, now, link) {
      const r = fresh(room, now)
      if (!r || r.mode !== 'play') return
      const slot = r.arena ? r.clients.get(id)?.slot : id === r.owner ? 0 : r.guests.get(id)?.slot
      if (slot !== undefined) return r.motion.input(slot, msg, now, link)
    },
    push(room, id, frame, mode, now, link, meta) {
      const r = fresh(room, now)
      if (!r || r.arena || id !== r.owner || r.mode === 'end') return { error: 'This party has closed.' }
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
      const r = fresh(room, now)
      if (r?.arena) {
        const g = r.clients.get(id)
        if (!g) return { closed: true }
        r.wager?.join(id)
        g.compact = input.compact
        if (link !== g.link || input.resync) {
          g.serial = 0
          g.link = link
        }
        if (r.mode !== 'end') {
          g.ts = now
          r.at = now
          checkpoint(g, now, 'UPDATE members SET ts=? WHERE room=? AND user=?', now, room, id)
          r.arena.controls(g.slot, input, now)
        }
        if (!link) return { state: r.arena.packet.data }
        deliver(r, g, now)
        return null
      }
      const g = r?.guests?.get(id)
      if (!r || !g) return { error: 'The host is offline or you left this party.' }
      const first = link !== g.link
      if (r.visitOnly && r.mode === 'loading' && now - r.at > 12500) {
        rooms.delete(room)
        return { closed: true }
      }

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
      serverNoContextTakeover: true,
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
      pending = null,
      inFlight = false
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
      arena(text, last) {
        // Skip stale frames if the receiver is congested. Its next frame will
        // be complete. Never queue a delta with a missing predecessor.
        if (!open() || (!last && (inFlight || ws.bufferedAmount > 12000))) return false
        // One outstanding write per viewer. A slow client skips to a fresh
        // keyframe instead of making every client wait for a compression queue.
        inFlight = true
        write(text, text.length > 1500, () => {
          inFlight = false
        })
        return true
      },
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
        if (binary || ++count > (link.kind === 'move' ? 100 : link.kind === 'pull' ? 85 : 65))
          return ws.close(1008)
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
