// Shared by the portable Node server and the hosted Worker.
// Authentication uses private random device keys. Scores are casual client reports.
function bound(n, lo, hi) {
  return Math.max(lo, Math.min(hi, Math.trunc(Number(n) || 0)))
}
function safeName(s) {
  return (
    String(s || 'Player')
      .replace(/[^\p{L}\p{N}_ .-]/gu, '')
      .trim()
      .slice(0, 14) || 'Player'
  )
}
const fail = (error) => ({ error })
const age = 36000
const encode = (s) => new TextEncoder().encode(s)
async function checkPass(pass, salt) {
  const material = await crypto.subtle.importKey('raw', encode(pass), 'PBKDF2', false, ['deriveBits'])
  const hash = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: encode(salt), iterations: 65000 },
    material,
    256,
  )
  return Array.from(new Uint8Array(hash))
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')
}

export async function handle(db, b) {
  const now = Date.now()
  if (b.op === 'ping') return { live: true }
  const sq = (s, ...params) => db.prepare(s).bind(...params)
  const all = async (...args) => (await sq(...args).all()).results
  if (b.op === 'board') {
    const sort = ['wave', 'kills', 'wins', 'earned'].includes(b.sort) ? b.sort : 'wave'
    return {
      list: await all(
        'SELECT name,wave,kills,wins,earned FROM players WHERE ' +
          sort +
          '>0 ORDER BY ' +
          sort +
          ' DESC, ts ASC LIMIT 30',
      ),
    }
  }
  if (!/^[a-f0-9]{48}$/.test(String(b.key))) return fail('Profile not found.')
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(b.key))
  const id = Array.from(new Uint8Array(hash))
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')
  const name = safeName(b.name)
  if (b.op === 'unlist') {
    await sq('DELETE FROM players WHERE id=?', id).run()
    return { ok: true }
  }
  if (b.op === 'stats') {
    let wave = bound(b.wave, 0, 5000),
      wins = bound(b.wins, 0, 100000),
      kills = bound(b.kills, 0, 100000000),
      earned = bound(b.earned, 0, 200000000)
    if ((wins > 0 && wave < 20) || earned < wins * 500) return fail('Stats could not be verified.')
    await sq(
      'INSERT INTO players (id,name,wave,kills,wins,earned,ts) VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name, wave=max(players.wave,excluded.wave), kills=max(players.kills,excluded.kills), wins=max(players.wins,excluded.wins), earned=max(players.earned,excluded.earned), ts=excluded.ts',
      id,
      name,
      wave,
      kills,
      wins,
      earned,
      now,
    ).run()
    return { ok: true }
  }
  let room = String(b.room || '').toUpperCase(),
    hero = bound(b.hero, 0, 8),
    skin = bound(b.skin, 0, 7),
    pet = bound(b.pet, 0, 7)
  const pass = String(b.password || '').slice(0, 48),
    effect = bound(b.effect, 0, 7)
  if (b.op === 'list') {
    let list = await all(
      "SELECT r.code,r.title,r.stage,(r.secret!='') AS locked,m.name AS host,(SELECT count(*) FROM members u WHERE u.room=r.code AND u.ts>?) AS size FROM rooms r JOIN members m ON m.room=r.code AND m.slot=0 WHERE r.mode='lobby' AND r.ts>? ORDER BY r.ts DESC LIMIT 40",
      now - 16000,
      now - 12000,
    )
    return { list }
  }
  if (b.op === 'create') {
    if (b.locked && pass.trim().length < 4) return fail('Choose a room password of 4 to 48 characters.')
    let title = String(b.title || '')
      .replace(/[^\p{L}\p{N} ._'-]/gu, '')
      .trim()
      .slice(0, 22)
    if (!title) return fail('Give your party a name.')
    let count = await sq(
      "SELECT count(*) n FROM rooms WHERE owner=? AND mode='lobby' AND ts>?",
      id,
      now - 12000,
    ).first()
    if (count.n >= 1) return fail('Another party is active. Close it or wait a few seconds.')
    await sq('DELETE FROM messages WHERE ts<?', now - 600000).run()
    await sq(
      "DELETE FROM members WHERE ts<? AND room NOT IN (SELECT code FROM rooms WHERE ts>=? AND mode='play')",
      now - 90000,
      now - 90000,
    ).run()
    await sq('DELETE FROM rooms WHERE ts<?', now - 90000).run()
    let letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    room = Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => letters[n % letters.length]).join(
      '',
    )
    let secret = b.locked ? await checkPass(pass, room) : ''
    await sq(
      "INSERT INTO rooms (code,owner,ts,mode,frame,title,secret,stage) VALUES (?,?,?,'lobby','',?,?,?)",
      room,
      id,
      now,
      title,
      secret,
      bound(b.stage, 0, 5),
    ).run()
    await sq(
      "INSERT INTO members (room,slot,user,name,hero,skin,pet,effect,ts,input) VALUES (?,0,?,?,?,?,?,?,?,'{}')",
      room,
      id,
      name,
      hero,
      skin,
      pet,
      effect,
      now,
    ).run()
    return { room, slot: 0 }
  }
  if (!/^[A-Z2-9]{6}$/.test(room)) return fail('Enter a six-character party code.')
  if (b.op === 'push') {
    let data = typeof b.frame === 'string' ? b.frame : ''
    if (!data || data.length > 96000) return fail('Frame too large.')
    let mode = b.end ? 'end' : 'play'
    const changed = await sq(
      "UPDATE rooms SET ts=?,mode=?,frame=? WHERE code=? AND owner=? AND mode!='end' AND ts>?",
      now,
      mode,
      data,
      room,
      id,
      now - age,
    ).run()
    if (!changed.meta.changes) return fail('This party has closed.')
    return {
      inputs: await all(
        'SELECT slot,input,ts FROM members WHERE room=? AND slot>0 AND ts>?',
        room,
        now - 14000,
      ),
    }
  }
  if (b.op === 'pull') {
    const input = b.input || {}
    let safe = {
      x: bound(input.x * 100, -100, 100) / 100,
      y: bound(input.y * 100, -100, 100) / 100,
      fire: !!input.fire,
      a: Number.isFinite(input.a) ? input.a : 0,
      dash: bound(input.dash, 0, 999999),
      cast: bound(input.cast, 0, 999999),
      tap: bound(input.tap, 0, 999999),
    }
    let change = await sq(
      'UPDATE members SET ts=?,input=? WHERE room=? AND user=? AND slot>0',
      now,
      JSON.stringify(safe),
      room,
      id,
    ).run()
    if (!change.meta.changes) return fail('You left this party.')
    let row = await sq('SELECT mode,frame FROM rooms WHERE code=? AND ts>?', room, now - age).first()
    return row || fail('The host is offline.')
  }
  let r = await sq('SELECT owner,mode,ts,secret,title,stage FROM rooms WHERE code=?', room).first()
  if (!r || r.ts < now - age) return fail('Party expired or code not found.')
  const host = r.owner === id
  if (b.op === 'chat') {
    const me = await sq(
      'SELECT slot,name FROM members WHERE room=? AND user=? AND (slot=0 OR ts>?)',
      room,
      id,
      now - age,
    ).first()
    if (!me) return fail('This is a party-only chat.')
    let text = String(b.text || '')
      .replace(/[\u0000-\u001f\u202a-\u202e]/g, ' ')
      .trim()
      .slice(0, 120)
    if (text) {
      const last = await sq(
        'SELECT ts FROM messages WHERE room=? AND slot=? ORDER BY seq DESC LIMIT 1',
        room,
        me.slot,
      ).first()
      if (last && now - last.ts < 600) return fail('Wait a second to send again.')
      await sq(
        'INSERT INTO messages(room,slot,name,message,ts) VALUES(?,?,?,?,?)',
        room,
        me.slot,
        me.name,
        text,
        now,
      ).run()
    }
    return {
      messages: (
        await all(
          'SELECT seq,slot,name,message FROM messages WHERE room=? AND seq>? AND ts>? ORDER BY seq DESC LIMIT 30',
          room,
          bound(b.after, 0, Number.MAX_SAFE_INTEGER),
          now - 600000,
        )
      ).reverse(),
    }
  }
  if (b.op === 'leave') {
    if (host) {
      await sq('DELETE FROM messages WHERE room=?', room).run()
      await sq('DELETE FROM rooms WHERE code=?', room).run()
      await sq('DELETE FROM members WHERE room=?', room).run()
    } else await sq('DELETE FROM members WHERE room=? AND user=?', room, id).run()
    return { ok: true }
  }
  if (b.op === 'join') {
    if (r.mode !== 'lobby') return fail('That run has already started.')
    if (r.secret && (await checkPass(pass, room)) !== r.secret) return fail('Incorrect party password.')
    if (host) return fail('Use a different browser or device to join your own room.')
    await sq('DELETE FROM members WHERE room=? AND slot>0 AND ts<?', room, now - 16000).run()
    let occupied = await all('SELECT user,slot FROM members WHERE room=?', room)
    let found = occupied.find((x) => x.user === id)
    if (found) return { room, slot: found.slot }
    let slot = [1, 2, 3].find((n) => !occupied.some((m) => m.slot === n))
    if (!slot) return fail('This party is full.')
    let joined = await sq(
      "INSERT OR IGNORE INTO members (room,slot,user,name,hero,skin,pet,effect,ts,input) SELECT ?,?,?,?,?,?,?,?,?,'{}' WHERE EXISTS(SELECT code FROM rooms WHERE code=? AND mode='lobby')",
      room,
      slot,
      id,
      name,
      hero,
      skin,
      pet,
      effect,
      now,
      room,
    ).run()
    if (!joined.meta.changes) return fail('Party changed. Try joining again.')
    return { room, slot }
  }
  if (b.op === 'launch') {
    if (!host || r.mode !== 'lobby') return fail('Only the host can start the run.')
    let changed = await sq(
      "UPDATE rooms SET mode='loading',ts=? WHERE code=? AND mode='lobby' AND EXISTS(SELECT 1 FROM members WHERE room=? AND slot>0 AND ts>?)",
      now,
      room,
      room,
      now - 16000,
    ).run()
    if (!changed.meta.changes) return fail('Wait for a second player to join.')
    let players = await all(
      'SELECT slot,name,hero,skin,pet,effect FROM members WHERE room=? AND ts>? ORDER BY slot',
      room,
      now - 16000,
    )
    return { players }
  }
  if (b.op !== 'lobby') return fail('Unknown request.')
  let ok = await sq('UPDATE members SET ts=? WHERE room=? AND user=?', now, room, id).run()
  if (!ok.meta.changes) return fail('Please rejoin this party.')
  if (host) await sq('UPDATE rooms SET ts=? WHERE code=?', now, room).run()
  let players = await all(
    'SELECT slot,name,hero,skin,pet,effect FROM members WHERE room=? AND ts>? ORDER BY slot',
    room,
    now - 16000,
  )
  return { players, mode: r.mode, title: r.title, stage: r.stage, locked: !!r.secret }
}
export async function api(request, db) {
  const send = (body) => Response.json(body, { headers: { 'Cache-Control': 'no-store' } })
  if (request.method !== 'POST' || !request.headers.get('content-type')?.startsWith('application/json'))
    return send(fail('Use the game client.'))
  try {
    if (Number(request.headers.get('content-length')) > 106000) return send(fail('Request too large.'))
    let raw = await request.text()
    if (raw.length > 105000) return send(fail('Request too large.'))
    return send(await handle(db, JSON.parse(raw)))
  } catch {
    return send(fail('Server busy. Please retry.'))
  }
}
