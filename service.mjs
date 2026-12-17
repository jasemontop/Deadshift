import { cashValue, cashAdd, cashSub, readCash, cashShort, playerLevel } from './money.mjs'
import dailyValues from './daily.json' with { type: 'json' }
const dailyStatus = (row, now) => ({ last: row.daily_day, count: row.daily_count, now })
// Shared by the portable Node server and the hosted Worker.
// Authentication uses private random device keys. Scores are casual client reports.
function bound(n, lo, hi) {
  return Math.max(lo, Math.min(hi, Math.trunc(Number(n) || 0)))
}
function safeName(s) {
  return (
    String(s || 'Player')
      .replace(/[^\p{L}\p{N}_ .'-]/gu, '')
      .trim()
      .slice(0, 14) || 'Player'
  )
}
const fail = (error) => ({ error })
// The sync endpoint sends a timestamp only. Fetch the current picture once,
// outside simulation traffic. Only a bounded JPEG from the owner is accepted.
function validBulletin(data) {
  if (typeof data !== 'string' || data.length > 98000 || !data.startsWith('data:image/jpeg;base64,'))
    return false
  let s
  try {
    s = atob(data.slice(23))
  } catch {
    return false
  }
  const word = (i) => s.charCodeAt(i) * 256 + s.charCodeAt(i + 1)
  if (word(0) !== 0xffd8 || word(s.length - 2) !== 0xffd9) return false
  let frame = false
  for (let i = 2; i + 4 < s.length; ) {
    if (s.charCodeAt(i) !== 255) return false
    const tag = s.charCodeAt(i + 1),
      len = word(i + 2)
    if (len < 2 || i + len + 2 > s.length) return false
    if (tag === 218) return frame
    if (tag >= 192 && tag <= 207 && tag !== 196) {
      if (frame || ![192, 194].includes(tag) || len < 11) return false
      const w = word(i + 7),
        h = word(i + 5)
      if (!w || !h || w > 1024 || h > 1024) return false
      frame = true
    }
    i += len + 2
  }
  return false
}
const age = 36000
const encode = (s) => new TextEncoder().encode(s)
async function checkPass(pass, salt, iterations = 65000) {
  const material = await crypto.subtle.importKey('raw', encode(pass), 'PBKDF2', false, ['deriveBits'])
  const hash = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: encode(salt), iterations },
    material,
    256,
  )
  return Array.from(new Uint8Array(hash))
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')
}

function unpack(q) {
  return { ...q, aura: Math.floor(q.skin / 10000), hat: Math.floor(q.skin / 100) % 100, skin: q.skin % 100 }
}
// The device token only identifies a session. The stable profile owns progress.
// name collisions, including two players racing to claim the same spelling.
async function digestId(raw) {
  const bytes = await crypto.subtle.digest('SHA-256', encode(raw))
  return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, '0')).join('')
}
const validTag = (s) => typeof s === 'string' && /^[A-Za-z0-9_]{1,14}$/.test(s)
const bannedReply = (row) => ({ error: 'Banned', until: Number(row.banned), reason: row.reason })
function selectedHero(input, canUseDemon = false) {
  const id = bound(input, 0, 30)
  return id === 29 && !canUseDemon ? 1 : id
}
function progressText(data, demon = false) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null
  const copy = {}
  for (const field of 'sel stage collection belt blueprints gear drills hard impossible waveBest waveRecord high stars giftStars kills tutorialDone visitedPlaza best quests trail xp endless autoStart'.split(
    ' ',
  )) {
    if (Object.hasOwn(data, field)) copy[field] = data[field]
  }
  if ('sel' in copy) copy.sel = selectedHero(copy.sel, demon)
  if (Array.isArray(copy.collection?.owned))
    copy.collection = {
      ...copy.collection,
      owned: copy.collection.owned.filter(
        (i) => Number.isInteger(i) && i >= 0 && (i < 29 || i === 30 || (i === 29 && demon)),
      ),
    }
  if (copy.trail)
    copy.trail = {
      done: bound(copy.trail.done, 0, Number.MAX_SAFE_INTEGER),
      value: bound(copy.trail.value, 0, Number.MAX_SAFE_INTEGER),
    }
  for (const k of ['xp', 'endless']) if (k in copy) copy[k] = bound(copy[k], 0, Number.MAX_SAFE_INTEGER)
  const value = JSON.stringify(copy)
  return value.length <= 28000 ? value : null
}
// Names are display hints only. Each privileged action checks the account seal.
const staffBadges = new WeakMap()
const recentLevels = new WeakMap()
// The floor is a live server setting, independent of expiring announcements.
// Heartbeats carry only a version. Clients fetch the image once when it changes.
async function floorState(sq, now) {
  const row = await sq("SELECT stamp FROM news6 WHERE k='arena-floor'").first()
  return { stamp: row?.stamp || 0, checked: now }
}
async function currentAnnouncement(sq, now) {
  const row = await sq(
    "SELECT stamp,body,(SELECT stamp FROM news6 WHERE k='picture') AS photo FROM news6 WHERE k='world' AND stamp>? ",
    now - 45000,
  ).first()
  if (row?.body?.startsWith('\u001e')) {
    const [sender, body, bang] = JSON.parse(row.body.slice(1))
    return { ...row, body, sender, ...(bang === true ? { bang: true } : {}) }
  }
  return row
}
async function profileRequest(db, b, id, now, sq, all, changes) {
  const query = async (sql, ...args) => (db.scores ? db.scores.query(sql, args) : all(sql, ...args))
  const first = async (sql, ...args) => (await query(sql, ...args))[0]
  const write = async (sql, ...args) => (db.scores ? db.scores.query(sql, args) : sq(sql, ...args).run())
  const stored = (v) => {
    const n = readCash(v)
    if (n === null) return 0
    return db.scores ? n : Math.min(n, Number.MAX_SAFE_INTEGER)
  }
  // The gift ledger never overwrites a player's in-flight save. A single
  // indexed lookup returns permanent unlocks and the lifetime star credit.
  const heroList = db.scores ? "string_agg(CAST(hero AS TEXT), ',')" : "group_concat(hero, ',')"
  const giftFields = `(SELECT ${heroList} FROM player_gifts94 WHERE recipient=s.id) AS giftlist,
    (SELECT COALESCE(SUM(stars),0) FROM player_gifts94 WHERE recipient=s.id) AS giftstars`
  const gifts = (row) => ({
    heroes: row.giftlist ? row.giftlist.split(',').map(Number) : [],
    stars: Number(row.giftstars || 0),
  })
  const lookup = () =>
    b.op === 'sync'
      ? first(
          'SELECT s.*,a.revision AS currentrev,(SELECT MAX(seq) FROM player_notices95 WHERE recipient=s.id) AS lastnotice,' +
            giftFields +
            ' FROM survivors s JOIN accounts75 a ON a.id=s.id WHERE s.id=?' +
            (db.scores && b.progress ? ' FOR UPDATE OF s,a' : ''),
          id,
        )
      : first(
          'SELECT s.*' +
            (b.op === 'resume' || b.hero === 29 ? ',' + giftFields : '') +
            ' FROM survivors s WHERE s.id=?',
          id,
        )
  const adminSeal = () => digestId('owner/' + id + '/' + db.pin)
  const owner = async (u) => !!(db.pin && u?.handle === 'jasem' && u.seal && u.seal === (await adminSeal()))
  // The role lives on the account. It is never restored from a player's
  // progress blob, name, or device backup. Changing the server key revokes it.
  const helperSeal = async (player) => 'mod84:' + (await digestId('mod84/' + player + '/' + db.pin))
  const helper = async (row) =>
    !!(
      db.pin &&
      row &&
      row.handle !== 'jasem' &&
      row.seal?.startsWith('mod84:') &&
      row.seal === (await helperSeal(row.id))
    )
  async function badgeNames() {
    const scope = db.sessions || db
    const old = staffBadges.get(scope)
    if (old?.until > now) return old.names
    const rows = await query(
      "SELECT id,name,handle,seal FROM survivors WHERE seal LIKE 'mod84:%' ORDER BY handle",
    )
    const names = []
    for (const row of rows) if (await helper(row)) names.push(row.name)
    if (staffBadges.get(scope) === old) staffBadges.set(scope, { names, until: now + 12000 })
    return names
  }
  const staffInfo = async (row) => ({
    admin: await owner(row),
    helper: await helper(row),
    badges: await badgeNames(),
  })
  if (b.op === 'board') {
    const sort = ['wave', 'balance', 'kills', 'quests', 'level', 'endless'].includes(b.sort)
      ? b.sort
      : 'wave'
    const page = bound(b.page, 0, 1000000)
    // Sort by lifetime XP, which also breaks ties within a level. The
    // allowlist above prevents user input from becoming SQL syntax.
    if (['quests', 'endless', 'level'].includes(sort)) {
      const field = sort === 'quests' ? 'trail.done' : sort === 'level' ? 'xp' : 'endless'
      const expr = db.scores
        ? "a.progress::jsonb#>>'{" + field.replace('.', ',') + "}'"
        : "json_extract(a.progress,'$." + field + "')"
      const total = 'COALESCE(CAST((' + expr + ') AS BIGINT),0)'
      const rows = await query(
        'SELECT s.name,' +
          total +
          ' AS metric FROM survivors s LEFT JOIN accounts75 a ON a.id=s.id ORDER BY metric DESC,s.handle ASC LIMIT 26 OFFSET ?',
        page * 25,
      )
      const list = rows.slice(0, 25).map(({ name, metric }) => ({
        name,
        [sort]: sort === 'level' ? playerLevel(metric) : Number(metric),
      }))
      return { list, more: rows.length > 25, storage: db.storage || 'hosted' }
    }
    const rows = await query(
      (sort === 'wave'
        ? 'SELECT s.name,s.wave,s.kills,s.balance,a.progress FROM survivors s LEFT JOIN accounts75 a ON a.id=s.id ORDER BY s.'
        : 'SELECT name,wave,kills,balance FROM survivors ORDER BY ') +
        sort +
        ' DESC,handle ASC LIMIT 26 OFFSET ?',
      page * 25,
    )
    const list = rows.slice(0, 25).map(({ name, wave, kills, balance, progress }) => {
      const score = { name, wave, kills, balance }
      if (sort === 'wave' && progress)
        try {
          const record = JSON.parse(progress).waveRecord
          if (record?.wave === wave && [0, 1, 2].includes(record.mode)) score.mode = record.mode
        } catch {}
      return score
    })
    return { list, more: rows.length > 25, page, storage: db.storage || 'hosted' }
  }
  let u = await lookup()
  if (Number(u?.banned) > now) return bannedReply(u)
  if (b.op === 'claim') {
    if (!validTag(b.name)) return fail('Use 1–14 letters, numbers or underscores.')
    const handle = b.name.toLowerCase(),
      login = b.mode === 'login',
      recover = b.mode === 'restore',
      token = await digestId(b.key)
    const found = await first('SELECT * FROM survivors WHERE handle=?', handle)
    if (b.session) return fail('Log out to switch accounts.')
    // A browser left behind by a lost legacy database has no original PIN hash.
    // It may seed an unclaimed name only. Never merge with an existing account.
    if (recover && (found || u)) return fail('This account already exists. Use Log in to load its save.')
    if (
      recover &&
      (!b.progress?.collection ||
        !progressText(b.progress) ||
        !validTag(b.sourceName) ||
        b.sourceName.toLowerCase() !== handle)
    )
      return fail('This device has no matching save.')
    const automatic = !!(db.portable && recover && b.automatic === true)
    const ticket = automatic ? db.portable.read(b.key, handle, b.ticket) : null
    if (automatic && handle === 'jasem' && !ticket)
      return { error: 'Verify the owner once on this device.', code: 'OWNER_CHECK' }
    if (!automatic && (!/^\d{4}$/.test(b.pin) || typeof b.pin !== 'string'))
      return fail('Enter a four-digit game code.')
    if (u && u.handle !== handle && !login)
      return fail('This player name is permanent. Sign in to switch accounts.')
    if (login && !found) return { error: 'Check your username and code.', code: 'NO_ACCOUNT' }
    if (!login && found && found.id !== id) return fail('That username is taken. Try Log in.')
    const player = found?.id || id
    const auth = await first('SELECT * FROM accounts75 WHERE id=?', player)
    if (auth && !login) return fail('That username is taken. Try Log in.')
    if (login && (!auth || auth.salt.startsWith('device:')))
      return fail('Set a code on the original device first.')
    if (auth) {
      // Reserve an attempt before checking the code, including simultaneous attempts.
      const attempt = await first(
        'UPDATE accounts75 SET failures=CASE WHEN attempts_at<=? THEN 1 ELSE failures+1 END,attempts_at=CASE WHEN attempts_at<=? THEN ? ELSE attempts_at END WHERE id=? AND (attempts_at<=? OR failures<5) RETURNING failures',
        now - 900000,
        now - 900000,
        now,
        player,
        now - 900000,
      )
      if (!attempt) return fail('Too many tries. Wait 15 minutes.')
      if ((await checkPass(b.pin, auth.salt, 100000)) !== auth.verifier)
        return fail('Check your username and code.')
    }
    let name = found?.name || b.name,
      seal = ''
    if (handle === 'jasem') {
      if (!db.pin) return fail('The owner needs to set the server code first.')
      if (!ticket && !(found?.id === id && !auth && (await owner(found)))) {
        const rate = await sq("SELECT * FROM news6 WHERE k='tries'").first()
        if (rate && now - rate.stamp < 900000 && +rate.body >= 5)
          return fail('Too many attempts. Wait 15 minutes.')
        if (typeof b.code !== 'string' || b.code !== db.pin) {
          await sq(
            "INSERT INTO news6(k,stamp,body) VALUES ('tries',?, '1') ON CONFLICT(k) DO UPDATE SET stamp=CASE WHEN stamp<? THEN excluded.stamp ELSE stamp END,body=CASE WHEN stamp<? THEN '1' ELSE CAST(body AS INTEGER)+1 END",
            now,
            now - 900000,
            now - 900000,
          ).run()
          return fail('Enter the owner code from your server settings.')
        }
        await sq("DELETE FROM news6 WHERE k='tries'").run()
      }
      name = 'jasem'
      seal = await digestId('owner/' + player + '/' + db.pin)
    }
    if (Number(found?.banned) > now) return bannedReply(found)
    if (!auth) {
      // v7.8 and earlier left no PIN verifier in the browser. Keep that
      // player signed in locally, with no guessable default PIN.
      const salt = ticket?.salt || (automatic ? 'device:' : '') + crypto.randomUUID()
      const verifier =
        ticket?.verifier ||
        (automatic ? await digestId(crypto.randomUUID()) : await checkPass(b.pin, salt, 100000))
      if (!found) {
        const c = recover ? b.progress.collection : {}
        const wave = recover ? bound(b.progress.waveBest, 0, 5000) : 0
        const kills = recover ? bound(b.progress.kills, 0, 100000000) : 0
        const earned = stored(c.earned),
          spent = stored(c.spent),
          balance = stored(c.balance)
        const day = recover ? bound(b.daily?.last ?? -1, -1, Math.floor(now / 86400000)) : -1
        const count = day < 0 ? 0 : bound(b.daily?.count, 0, 100000)
        const inserted = await first(
          'INSERT INTO survivors(id,handle,name,seal,updated,wave,kills,earned,spent,balance,daily_day,daily_count) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING id',
          player,
          handle,
          name,
          seal,
          now,
          wave,
          kills,
          earned,
          spent,
          balance,
          day,
          count,
        )
        if (!inserted) return fail('That username is taken. Try Log in.')
      }
      const added = await first(
        'INSERT INTO accounts75(id,salt,verifier,progress) VALUES(?,?,?,?) ON CONFLICT DO NOTHING RETURNING id',
        player,
        salt,
        verifier,
        progressText(b.progress, !!seal) || '{}',
      )
      if (!added) return fail('Code already saved. Use Log in.')
    } else await write('UPDATE accounts75 SET failures=0,attempts_at=0 WHERE id=?', player)
    if (seal && found && seal !== found.seal)
      await write('UPDATE survivors SET seal=? WHERE id=?', seal, player)
    await write(
      'INSERT INTO sessions75(token,player,created) VALUES(?,?,?) ON CONFLICT DO NOTHING',
      token,
      player,
      now,
    )
    return { name, admin: !!seal, created: !auth, browserSave: db.storage === 'device' }
  }
  if (b.op === 'resume') {
    if (!b.session) {
      // Two browsers can hold tickets from the old device-only server.
      // Relink only if both the salt and verifier match the database account.
      // The database always wins. No progress or role is imported by relinking.
      if (db.portable && validTag(b.name) && b.ticket && !u) {
        const handle = b.name.toLowerCase()
        const previous = db.portable.read(b.key, handle, b.ticket)
        if (previous && !previous.salt.startsWith('device:')) {
          const row = await first(
            'SELECT s.id,s.banned,s.reason,a.salt,a.verifier FROM survivors s JOIN accounts75 a ON a.id=s.id WHERE s.handle=?',
            handle,
          )
          if (row && previous.salt === row.salt && previous.verifier === row.verifier) {
            if (Number(row.banned) > now) return bannedReply(row)
            await write(
              'INSERT INTO sessions75(token,player,created) VALUES(?,?,?) ON CONFLICT DO NOTHING',
              id,
              row.id,
              now,
            )
            return { relinked: true }
          }
        }
      }
      const existing = validTag(b.name)
        ? await first('SELECT id FROM survivors WHERE handle=?', b.name.toLowerCase())
        : null
      return {
        storage: db.storage || 'hosted',
        bind: !!u && !(await first('SELECT id FROM accounts75 WHERE id=?', id)),
        name: u?.name,
        exists: !!(existing || u),
        automatic: !!db.portable && !existing && !u,
      }
    }
    if (!u) return fail('Choose your username first.')
    const a = await first('SELECT revision,progress,salt,verifier FROM accounts75 WHERE id=?', id)
    const admin = await owner(u)
    const ticket = db.storage === 'device' ? db.portable?.issue(b.key, u.handle, a, admin) : undefined
    return {
      name: u.name,
      ticket,
      needsPin: a.salt.startsWith('device:'),
      storage: db.storage || 'hosted',
      daily: dailyStatus(u, now),
      admin,
      helper: await helper(u),
      badges: await badgeNames(),
      gifts: gifts(u),
      progress: JSON.parse(a.progress),
      revision: a.revision,
      stats: { balance: u.balance, kills: u.kills, wave: u.wave, earned: u.earned, spent: u.spent },
    }
  }
  if (!u) return fail('Choose your username first.')
  // Never expose profile keys. Authorize each conversation from the session.
  if (b.op === 'mail') {
    if (b.action === 'search') {
      const prefix = String(b.prefix || '')
        .trim()
        .toLowerCase()
      if (!validTag(prefix)) return { names: [] }
      const rows = await query(
        'SELECT name FROM survivors WHERE substr(handle,1,?)=? AND id<>? ORDER BY handle LIMIT 20',
        prefix.length,
        prefix,
        id,
      )
      return { names: rows.map((r) => r.name) }
    }
    if (b.action === 'inbox') {
      const rows = await query(
        `SELECT s.name, max(m.seq) AS latest,
        SUM(CASE WHEN m.recipient=? AND m.seen=0 THEN 1 ELSE 0 END) AS unread
        FROM letters85 m JOIN survivors s ON s.id=CASE WHEN m.sender=? THEN m.recipient ELSE m.sender END
        WHERE (m.sender=? OR m.recipient=?) GROUP BY s.name ORDER BY latest DESC`,
        id,
        id,
        id,
        id,
      )
      const blocked = await query(
        'SELECT s.name FROM blocks85 b JOIN survivors s ON b.blocked=s.id WHERE b.player=?',
        id,
      )
      return {
        threads: rows.map((r) => ({ name: r.name, unread: Number(r.unread) })),
        blocked: blocked.map((r) => r.name),
      }
    }
    if (!validTag(b.target)) return fail('Choose a player on the leaderboard.')
    const person = await first('SELECT id,name FROM survivors WHERE handle=?', b.target.toLowerCase())
    if (!person || person.id === id) return fail('Choose another player.')
    const peer = person.id
    if (b.action === 'block') {
      await write('INSERT INTO blocks85(player,blocked) VALUES(?,?) ON CONFLICT DO NOTHING', id, peer)
      await write('UPDATE letters85 SET seen=1 WHERE recipient=? AND sender=? AND seen=0', id, peer)
      return { blocked: true }
    }
    if (b.action === 'unblock') {
      await write('DELETE FROM blocks85 WHERE player=? AND blocked=?', id, peer)
      return { blocked: false }
    }
    const locks = await query(
      'SELECT player FROM blocks85 WHERE (player=? AND blocked=?) OR (player=? AND blocked=?)',
      id,
      peer,
      peer,
      id,
    )
    if (b.action === 'send') {
      if (locks.length) return fail('Messaging is unavailable for this conversation.')
      const muted = await sq('SELECT stamp FROM news6 WHERE k=?', 'mute/' + id).first()
      if (muted?.stamp > now)
        return fail('Chat muted for ' + Math.ceil((muted.stamp - now) / 60000) + ' more min.')
      const text = String(b.text || '')
        .replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g, ' ')
        .trim()
        .slice(0, 240)
      if (!text) return fail('Type a message.')
      const last = await first('SELECT sent FROM letters85 WHERE sender=? ORDER BY seq DESC LIMIT 1', id)
      if (last && now - Number(last.sent) < 900) return fail('Wait a second before sending again.')
      const made = await first(
        `INSERT INTO letters85(sender,recipient,body,sent)
        SELECT ?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM blocks85 WHERE (player=? AND blocked=?) OR (player=? AND blocked=?)) RETURNING seq`,
        id,
        peer,
        text,
        now,
        id,
        peer,
        peer,
        id,
      )
      if (!made) return fail('Messaging is unavailable for this conversation.')
    } else if (b.action !== 'read') return fail('Unknown action.')
    const before = bound(b.before, 0, Number.MAX_SAFE_INTEGER),
      after = bound(b.after, 0, Number.MAX_SAFE_INTEGER)
    const rows = await query(
      `SELECT seq,sender,body,sent FROM letters85 WHERE
         ((sender=? AND recipient=?) OR (sender=? AND recipient=?))
         AND seq>? AND seq<? ORDER BY seq ` +
        (after ? 'ASC' : 'DESC') +
        ' LIMIT 41',
      id,
      peer,
      peer,
      id,
      after,
      before || Number.MAX_SAFE_INTEGER,
    )
    const page = rows.slice(0, 40)
    if (!after) page.reverse()
    if (page.length && !before && page.some((r) => r.sender === peer))
      await write(
        'UPDATE letters85 SET seen=1 WHERE recipient=? AND sender=? AND seen=0 AND seq<=?',
        id,
        peer,
        page.at(-1).seq,
      )
    return {
      name: person.name,
      blocked: locks.some((r) => r.player === id),
      locked: !!locks.length,
      more: rows.length > 40,
      lines: page.map((r) => ({
        seq: Number(r.seq),
        mine: r.sender === id,
        body: r.body,
        sent: Number(r.sent),
      })),
    }
  }
  if (b.op === 'firstPin') {
    if (!b.session || typeof b.pin !== 'string' || !/^\d{4}$/.test(b.pin)) return fail('Enter four digits.')
    const salt = crypto.randomUUID(),
      verifier = await checkPass(b.pin, salt, 100000)
    const updated = await first(
      "UPDATE accounts75 SET salt=?,verifier=? WHERE id=? AND salt LIKE 'device:%' RETURNING id",
      salt,
      verifier,
      id,
    )
    if (!updated) return fail('Your code is already set.')
    const ticket =
      db.storage === 'device'
        ? db.portable.issue(b.key, u.handle, { salt, verifier }, await owner(u))
        : undefined
    return { ok: true, ticket }
  }
  if (b.op === 'daily') {
    // One conditional write covers both progress and the balance, even across tabs.
    // Keep these deposits separate from lifetime match earnings, just like owner grants.
    const day = Math.floor(now / 86400000)
    let paid = 0
    if (b.day === day && u.daily_day < day) {
      const reward = dailyValues[u.daily_count % dailyValues.length]
      const updated = await first(
        'UPDATE survivors SET daily_day=?,daily_count=daily_count+1,balance=balance+?,updated=? WHERE id=? AND daily_day<? AND daily_count=? AND balance<=? AND banned<=? RETURNING *',
        day,
        reward,
        now,
        id,
        day,
        u.daily_count,
        db.scores ? 'Infinity' : Number.MAX_SAFE_INTEGER - reward,
        now,
      )
      u = updated || (await lookup())
      if (u.banned > now) return bannedReply(u)
      if (updated) paid = reward
      else if (u.daily_day < day) return fail('Spend some trophies to make room for this reward.')
    }
    return { daily: dailyStatus(u, now), paid, balance: u.balance, earned: u.earned, spent: u.spent }
  }
  if (b.op === 'admin') {
    // Only successful staff actions can produce a receipt. Never serialize
    // the request, which may include credentials or other private details.
    async function notify(recipient, details = {}) {
      await write(
        'INSERT INTO player_notices95(recipient,payload) VALUES(?,?)',
        recipient,
        JSON.stringify({ action: b.action, sender: u.name, stamp: now, ...details }),
      )
      await write(
        'DELETE FROM player_notices95 WHERE recipient=? AND seq < (SELECT seq FROM player_notices95 WHERE recipient=? ORDER BY seq DESC LIMIT 1 OFFSET 31)',
        recipient,
        recipient,
      )
      changes.recipient = recipient
    }
    const isOwner = await owner(u)
    const isHelper = !isOwner && (await helper(u))
    if (isHelper && ['allowance', 'helperPay'].includes(b.action)) {
      const limit = 5000000,
        hour = 3600000
      async function allowance() {
        const row = await first(
          'SELECT COALESCE(SUM(amount),0) AS spent, MIN(stamp) AS oldest FROM helper_payments87 WHERE helper=? AND stamp>?',
          id,
          now - hour,
        )
        return {
          remaining: Math.max(0, limit - Number(row.spent)),
          nextIn: row.oldest == null ? 0 : Math.max(1, Number(row.oldest) + hour - now),
        }
      }
      if (b.action === 'allowance') return allowance()
      const n = b.amount
      if (!Number.isInteger(n) || n < 1 || n > limit) return fail('Give between 1 and 5,000,000 trophies.')
      if (typeof b.receipt !== 'string' || !/^[a-f0-9]{32}$/.test(b.receipt))
        return fail('Please reopen the helper desk.')
      if (!validTag(b.target)) return fail('Choose a player first.')
      const other = await first('SELECT id,name FROM survivors WHERE handle=?', b.target.toLowerCase())
      if (!other) return fail('Player not found.')
      if (other.id === id) return fail('Choose someone other than yourself.')
      // Lock both rows in a stable order. A later payment then sees any newly
      // committed receipt, even when the helper has two signed-in devices.
      if (db.scores) {
        await query('SELECT id FROM survivors WHERE id IN (?,?) ORDER BY id FOR UPDATE', id, other.id)
      }
      // SQLite serializes the conditional insert and its credit trigger.
      // PostgreSQL credits the recipient inside the same transaction below.
      const sent = await first(
        `INSERT INTO helper_payments87(helper,receipt,recipient,stamp,amount)
        SELECT ?,?,?,?,?
        WHERE EXISTS (SELECT 1 FROM survivors WHERE id=? AND seal=? AND banned<=?)
          AND EXISTS (SELECT 1 FROM survivors WHERE id=? AND balance<=?)
          AND (SELECT COALESCE(SUM(amount),0) FROM helper_payments87 WHERE helper=? AND stamp>?)<=?
        ON CONFLICT(helper,receipt) DO NOTHING RETURNING amount`,
        id,
        b.receipt,
        other.id,
        now,
        n,
        id,
        u.seal,
        now,
        other.id,
        db.scores ? 'Infinity' : Number.MAX_SAFE_INTEGER - n,
        id,
        now - hour,
        limit - n,
      )
      if (sent && db.scores) await write('UPDATE survivors SET balance=balance+? WHERE id=?', n, other.id)
      if (sent) await notify(other.id, { amount: n })
      const state = await allowance()
      if (!sent) {
        const prior = await first(
          'SELECT recipient,amount FROM helper_payments87 WHERE helper=? AND receipt=?',
          id,
          b.receipt,
        )
        if (!prior) {
          if (n > state.remaining)
            return fail(
              'You have ' + state.remaining.toLocaleString('en-US') + ' trophies left to give this hour.',
            )
          return fail('Check your helper role or choose a smaller amount.')
        }
        if (prior.recipient !== other.id || prior.amount !== n)
          return fail('This payment was already used.')
      }
      return { ok: true, paid: n, recipient: other.name, ...state }
    }
    if (
      !isOwner &&
      !(isHelper && ['suggest', 'online', 'inspect', 'mute', 'unmute', 'broadcast'].includes(b.action))
    )
      return fail('Owner only.')
    if (b.action === 'accounts') {
      // Only show account protection state. Never return or log a credential.
      const attempt = await first(
        'UPDATE accounts75 SET failures=CASE WHEN attempts_at<=? THEN 1 ELSE failures+1 END,attempts_at=CASE WHEN attempts_at<=? THEN ? ELSE attempts_at END WHERE id=? AND (attempts_at<=? OR failures<5) RETURNING failures',
        now - 900000,
        now - 900000,
        now,
        id,
        now - 900000,
      )
      if (!attempt) return fail('Too many tries. Wait 15 minutes.')
      if (typeof b.code !== 'string' || b.code !== db.pin) return fail('Enter your owner code again.')
      await write('UPDATE accounts75 SET failures=0 WHERE id=?', id)
      const rows = await query(
        "SELECT s.name, CASE WHEN a.id IS NULL OR a.salt LIKE 'device:%' THEN 0 WHEN a.failures>=5 AND a.attempts_at>? THEN 2 ELSE 1 END AS state FROM survivors s LEFT JOIN accounts75 a ON a.id=s.id ORDER BY s.handle",
        now - 900000,
      )
      return { players: rows.map((r) => ({ name: r.name, state: Number(r.state) })) }
    }
    if (b.action === 'suggest') {
      const q = String(b.prefix || '')
        .trim()
        .toLowerCase()
      if (!validTag(q)) return { names: [] }
      // Prefix bounds keep underscores literal and let the index serve the lookup.
      const rows = await query(
        'SELECT name FROM survivors WHERE handle>=? AND handle<? ORDER BY handle LIMIT 8',
        q,
        q + '~',
      )
      return { names: rows.map((r) => r.name) }
    }
    if (b.action === 'staff') {
      const rows = await query(
        "SELECT id,name,handle,seal FROM survivors WHERE seal LIKE 'mod84:%' ORDER BY handle",
      )
      const names = []
      for (const row of rows) if (await helper(row)) names.push(row.name)
      return { names }
    }
    const clean = (v) =>
      String(v || '')
        .replace(/[\x00-\x1f\u202a-\u202e]/g, ' ')
        .trim()
        .slice(0, 140)
    const target = String(b.target || '').toLowerCase()
    const n = ['set', 'pay', 'remove', 'matchCoins'].includes(b.action)
      ? readCash(b.amount)
      : Number(b.amount)
    if (b.action === 'restart') {
      if (b.confirm !== true) return fail('Confirm the restart first.')
      return db.relay?.scheduleRestart?.(now) || fail('Use your Render server to restart games.')
    }
    if (b.action === 'colossus') return { ok: true }
    if (b.action === 'setFloor' || b.action === 'resetFloor') {
      if (!isOwner) return fail('Owner only.')
      if (b.action === 'resetFloor') {
        await sq("DELETE FROM news6 WHERE k='arena-floor'").run()
      } else {
        if (!validBulletin(b.photo)) return fail('Choose a picture first.')
        await sq(
          "INSERT INTO news6(k,stamp,body) VALUES('arena-floor',?,?) ON CONFLICT(k) DO UPDATE SET stamp=max(news6.stamp+1,excluded.stamp),body=excluded.body",
          now,
          b.photo,
        ).run()
      }
      return { ok: true, floor: await floorState(sq, Date.now()) }
    }
    if (b.action === 'broadcast') {
      if (b.bang && !isOwner) return fail('Only the owner can send a Bang.')
      const msg = clean(b.text)
      if (b.photo) {
        if (!validBulletin(b.photo)) return fail('Pick a smaller picture and try again.')
        await sq(
          "INSERT INTO news6(k,stamp,body) VALUES('picture',?,?) ON CONFLICT(k) DO UPDATE SET stamp=excluded.stamp,body=excluded.body",
          now,
          b.photo,
        ).run()
      } else {
        if (!msg) return fail('Enter a message or paste a picture.')
        await sq("DELETE FROM news6 WHERE k='picture'").run()
      }
      await sq(
        "INSERT INTO news6(k,stamp,body) VALUES('world',?,?) ON CONFLICT(k) DO UPDATE SET stamp=excluded.stamp,body=excluded.body",
        now,
        '\u001e' + JSON.stringify([b.photo ? '' : u.name, b.photo ? '' : msg, b.bang === true]),
      ).run()
      return { ok: true }
    }
    if (b.action === 'online')
      return {
        people: await all(
          'SELECT name,playing,place FROM live6 WHERE ts>? ORDER BY playing DESC,name',
          now - 12000,
        ),
      }
    if (b.action === 'spawnHere') {
      if (!db.relay?.spawnHere) return fail('Open the Render game to send zombies.')
      return db.relay.spawnHere(id, b, now)
    }
    if (b.action === 'list') {
      const rows = await all(
        'SELECT id,name FROM live6 WHERE playing=1 AND ts>? AND id<>? ORDER BY name LIMIT 100',
        now - 12000,
        id,
      )
      return { live: rows.map((q) => ({ name: q.name, ...db.relay?.inspect(q.id, now) })) }
    }
    if (!validTag(target)) return fail('Enter a player name.')
    if (b.action === 'visit') {
      if (!db.relay?.visit) return fail('Use the Render game for live matches.')
      const row = await sq(
        'SELECT id,name FROM live6 WHERE lower(name)=? AND playing=1 AND ts>? AND id<>?',
        target,
        now - 12000,
        id,
      ).first()
      if (!row) return fail('That player has left the match.')
      const player = {
        name: u.name,
        slot: 4,
        observer: b.observer === true,
        hero: selectedHero(b.hero, true),
        sovereign: !b.observer,
        skin: bound(b.skin, 0, 30),
        hat: bound(b.hat, 0, 20),
        aura: bound(b.aura, 0, 27),
        pet: bound(b.pet, 0, 30),
        effect: bound(b.effect, 0, 30),
      }
      const joined = await db.relay.visit(row, b.runKey, id, player, now)
      return { ...joined, realtime: !!db.realtime }
    }
    if (b.action === 'matchCoins') {
      if (!db.relay?.coins) return fail('Open the Render game for live matches.')
      const row = await sq(
        'SELECT id FROM live6 WHERE lower(name)=? AND playing=1 AND ts>?',
        target,
        now - 12000,
      ).first()
      return row ? db.relay.coins(row.id, n, now) : fail('Choose a player in a live survival run.')
    }
    if (b.action === 'spawn') {
      if (!db.relay) return fail('Open the Node game server to send zombies.')
      const row = await sq(
        'SELECT id FROM live6 WHERE lower(name)=? AND playing=1 AND ts>?',
        target,
        now - 12000,
      ).first()
      return row ? db.relay.spawn(row.id, b, now) : fail('That player is no longer in a match.')
    }
    const other = await first(
      'SELECT id,handle,seal,wave,kills,balance,banned FROM survivors WHERE handle=?' +
        (db.scores && b.action !== 'inspect' ? ' FOR UPDATE' : ''),
      target,
    )
    if (!other) return fail('Player not found.')
    if (b.action === 'giftStars' || b.action === 'giftHero') {
      if (!isOwner) return fail('Owner only.')
      if (!/^[a-f0-9]{32}$/.test(b.receipt || '')) return fail('Reopen the gift panel.')
      const hero = b.action === 'giftHero' ? b.hero : null
      const stars = b.action === 'giftStars' ? b.amount : 0
      if (b.action === 'giftHero' && (!Number.isInteger(hero) || hero < 0 || hero > 30))
        return fail('Choose a character.')
      if (b.action === 'giftStars' && (!Number.isSafeInteger(stars) || stars < 1))
        return fail('Enter a positive whole number of stars.')
      const account = await first('SELECT progress FROM accounts75 WHERE id=?', other.id)
      if (!account) return fail('That player needs to create an account first.')
      const progress = JSON.parse(account.progress)
      if (
        hero !== null &&
        (hero < 3 || (hero === 29 && target === 'jasem') || progress.collection?.owned?.includes(hero))
      )
        return { already: true }
      const added = await first(
        'INSERT INTO player_gifts94(recipient,receipt,stars,hero) SELECT ?,?,?,? WHERE (SELECT COALESCE(SUM(stars),0) FROM player_gifts94 WHERE recipient=?)<=? ON CONFLICT DO NOTHING RETURNING receipt',
        other.id,
        b.receipt,
        stars,
        hero,
        other.id,
        Number.MAX_SAFE_INTEGER - stars,
      )
      if (!added) {
        const old = await first(
          'SELECT stars,hero FROM player_gifts94 WHERE recipient=? AND receipt=?',
          other.id,
          b.receipt,
        )
        if (!old && hero !== null) return { already: true }
        if (!old || Number(old.stars) !== stars || old.hero !== hero)
          return fail('Check the gift amount or reopen Gifts.')
      }
      if (added) await notify(other.id, hero === null ? { amount: stars } : { hero })
      return { ok: true, stars, hero }
    }
    if (b.action === 'grantHelper' || b.action === 'revokeHelper') {
      if (target === 'jasem') return fail('The owner role is permanent.')
      const grant = b.action === 'grantHelper'
      const hadRole = await helper(other)
      await write(
        'UPDATE survivors SET seal=? WHERE id=?',
        grant ? await helperSeal(other.id) : '',
        other.id,
      )
      if (hadRole !== grant) await notify(other.id)
      staffBadges.delete(db.sessions || db)
      return { ok: true, helper: grant }
    }
    if (b.action === 'inspect') {
      const muted = await sq('SELECT stamp FROM news6 WHERE k=?', 'mute/' + other.id).first()
      return {
        role: target === 'jasem' ? 'Owner' : (await helper(other)) ? 'Helper' : 'Player',
        wave: other.wave,
        kills: other.kills,
        balance: other.balance,
        muted: Math.max(0, Math.ceil(((muted?.stamp || 0) - now) / 60000)),
        banned: Math.max(0, Math.ceil((other.banned - now) / 60000)),
      }
    }
    if (b.action === 'mute' || b.action === 'unmute') {
      if (target === 'jasem') return fail('Cannot mute the owner.')
      if (isHelper) {
        if (target === u.handle || (await helper(other))) return fail('Choose a regular player.')
        const k = 'mute/' + other.id
        if (b.action === 'unmute') {
          const ok = await sq('DELETE FROM news6 WHERE k=? AND body=?', k, id).run()
          if (ok.meta.changes) await notify(other.id)
          return ok.meta.changes ? { ok: true } : fail('You can only undo your own mute.')
        }
        if (!Number.isInteger(n) || n < 1 || n > 5) return fail('Choose 1 to 5 minutes.')
        const limited = await sq(
          "INSERT INTO news6(k,stamp,body) VALUES(?,?,'') ON CONFLICT(k) DO UPDATE SET stamp=excluded.stamp WHERE news6.stamp<=?",
          'helper-limit/' + id,
          now + 30000,
          now,
        ).run()
        if (!limited.meta.changes) return fail('Wait 30 seconds between mutes.')
        const ok = await sq(
          'INSERT INTO news6(k,stamp,body) VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET stamp=excluded.stamp,body=excluded.body WHERE news6.stamp<=?',
          k,
          now + n * 60000,
          id,
          now,
        ).run()
        if (ok.meta.changes) await notify(other.id, { minutes: n })
        return ok.meta.changes ? { ok: true } : fail('That player is already muted.')
      }
      if (b.action === 'mute' && (!Number.isInteger(n) || n < 1 || n > 10080))
        return fail('Choose 1 to 10,080 minutes.')
      if (b.action === 'unmute') {
        const ok = await sq('DELETE FROM news6 WHERE k=?', 'mute/' + other.id).run()
        if (ok.meta.changes) await notify(other.id)
      } else {
        await sq(
          "INSERT INTO news6(k,stamp,body) VALUES(?,?,'') ON CONFLICT(k) DO UPDATE SET stamp=excluded.stamp,body=''",
          'mute/' + other.id,
          now + n * 60000,
        ).run()
        await notify(other.id, { minutes: n })
      }
      return { ok: true }
    }
    if (['set', 'pay', 'remove'].includes(b.action)) {
      if (n === null) return fail('Enter a whole amount, like 10.1M.')
      const op = b.action
      if (!db.scores && typeof n === 'string' && op !== 'remove')
        return fail('Use PostgreSQL for amounts over 9 quadrillion.')
      const expr =
        op === 'set'
          ? '?'
          : op === 'remove'
            ? 'CASE WHEN balance < ? THEN 0 ELSE balance-? END'
            : 'balance+?'
      const v = !db.scores && op === 'remove' ? Math.min(Number.MAX_SAFE_INTEGER, n) : n
      const guard = op === 'pay' && !db.scores
      const a = await first(
        'UPDATE survivors SET balance=' +
          expr +
          ' WHERE id=?' +
          (guard ? ' AND balance<=?' : '') +
          ' RETURNING balance',
        ...(op === 'remove' ? [v, v] : [v]),
        other.id,
        ...(guard ? [Number.MAX_SAFE_INTEGER - n] : []),
      )
      if (!a) return fail('Use PostgreSQL for amounts over 9 quadrillion.')
      const delta = cashSub(a.balance, other.balance)
      if (delta !== 0)
        await notify(other.id, {
          amount: op === 'remove' ? cashSub(0, delta) : op === 'set' ? a.balance : n,
        })
      return { ok: true, balance: a.balance }
    }
    if (b.action === 'ban' || b.action === 'unban') {
      if (target === 'jasem') return fail('Cannot ban the owner.')
      if (b.action === 'ban' && (!clean(b.text) || !Number.isInteger(n) || n < 1 || n > 525600))
        return fail('Enter a reason and 1 to 525600 minutes.')
      const until = b.action === 'ban' ? now + n * 60000 : 0
      await write(
        'UPDATE survivors SET banned=?,reason=? WHERE id=?',
        until,
        until ? clean(b.text) : '',
        other.id,
      )
      // Active bans have their own full-screen reason and return time.
      if (!until && Number(other.banned) > now) await notify(other.id)
      await sq('DELETE FROM live6 WHERE id=?', other.id).run()
      await sq('DELETE FROM plaza7 WHERE id=?', other.id).run()
      if (until) {
        db.relay?.kick(other.id)
        await sq('DELETE FROM rooms WHERE owner=?', other.id).run()
        await sq('DELETE FROM members WHERE user=?', other.id).run()
      }
      return { ok: true }
    }
    return fail('Unknown action.')
  }
  if (b.op === 'sync') {
    const held = db.relay?.held?.(id) || 0
    if (
      held &&
      cashSub(b.spent == null ? u.spent : stored(b.spent), u.spent) > 0 &&
      cashSub(u.balance, cashSub(stored(b.spent), u.spent)) < held
    )
      return fail('These trophies are reserved for your 1v1.')
    // Reject stale spends before committing inventory. Keep lifetime earnings,
    // daily grants and owner balance edits independent.
    if (b.progress && b.earned != null && b.spent != null) {
      const earn = stored(b.earned),
        spent = stored(b.spent)
      const next = cashSub(cashAdd(u.balance, cashSub(earn, u.earned)), cashSub(spent, u.spent))
      if (
        cashSub(earn, u.earned) < 0 ||
        cashSub(spent, u.spent) < 0 ||
        next < 0 ||
        (!db.scores && !Number.isSafeInteger(next))
      )
        return { conflict: true }
    }
    // Record paid Hellgate access in the same durable entitlement ledger
    // as owner gifts. Never infer the privilege from a selected skin alone.
    const buyingDreadlord =
      b.progress &&
      Array.isArray(b.progress.collection?.owned) &&
      b.progress.collection.owned.includes(29) &&
      !gifts(u).heroes.includes(29) &&
      u.handle !== 'jasem' &&
      cashSub(stored(b.spent), u.spent) >= 10000000000
    let revision
    if (!b.progress && Number.isInteger(b.revision) && b.revision !== u.currentrev)
      return { conflict: true }
    if (b.progress) {
      const body = progressText(
        b.progress,
        buyingDreadlord || (await owner(u)) || gifts(u).heroes.includes(29),
      )
      if (!body) return fail('Save too large.')
      const updated = await first(
        'UPDATE accounts75 SET progress=?,revision=revision+1 WHERE id=? AND revision=? RETURNING revision',
        body,
        id,
        b.revision,
      )
      if (!updated) {
        const a = await first('SELECT progress,revision FROM accounts75 WHERE id=?', id)
        if (a?.progress !== body) return { conflict: true }
        revision = a.revision
      } else revision = updated.revision
    }
    // Monotone lifetime counters make a retry idempotent. Owner balance edits
    // stay separate from client earnings so a stale tab cannot reverse them.
    const wave = bound(b.wave, 0, 5000),
      kills = bound(b.kills, 0, 100000000),
      earned = stored(b.earned),
      spent = stored(b.spent)
    if (wave > u.wave || kills > u.kills || cashSub(earned, u.earned) > 0 || cashSub(spent, u.spent) > 0) {
      await write(
        'UPDATE survivors SET wave=CASE WHEN wave<? THEN ? ELSE wave END,kills=CASE WHEN kills<? THEN ? ELSE kills END,balance=balance+(?-earned)-(?-spent),earned=?,spent=?,updated=? WHERE id=? AND earned<=? AND spent<=? AND balance+(?-earned)>=(?-spent) AND balance+(?-earned)-(?-spent)<=?',
        wave,
        wave,
        kills,
        kills,
        earned,
        spent,
        earned,
        spent,
        now,
        id,
        earned,
        spent,
        earned,
        spent,
        earned,
        spent,
        db.scores ? 'Infinity' : Number.MAX_SAFE_INTEGER,
      )
      if (buyingDreadlord)
        await write(
          "INSERT INTO player_gifts94(recipient,receipt,stars,hero) SELECT id,'purchase-29',0,29 FROM survivors WHERE id=? AND spent=? ON CONFLICT DO NOTHING",
          id,
          spent,
        )
      u = await lookup()
    }
    // Optional public badges ride on the existing roster heartbeat.
    const scope = db.sessions || db
    if (!recentLevels.has(scope)) recentLevels.set(scope, new Map())
    const badges = recentLevels.get(scope)
    if (b.showLevels) {
      if (badges.size > 500) for (const [name, rec] of badges) if (rec.expires < now) badges.delete(name)
      badges.set(u.name, {
        demon: gifts(u).heroes.includes(29),
        level: bound(b.level, 1, Number.MAX_SAFE_INTEGER),
        expires: now + 15000,
      })
    }
    const playing = b.playing ? 1 : 0
    const place = playing
      ? b.duel
        ? '1v1'
        : (b.room ? 'Party' : 'Solo') + ' · W' + bound(b.currentWave || 1, 1, 5000)
      : b.room
        ? 'Party lobby'
        : b.zone === 'shop'
          ? 'Shop'
          : b.zone === 'inventory'
            ? 'Inventory'
            : b.zone === 'training'
              ? 'Training'
              : 'Lobby'
    await sq(
      'INSERT INTO live6(id,name,ts,playing,place) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET ts=excluded.ts,name=excluded.name,playing=excluded.playing,place=excluded.place',
      id,
      u.name,
      now,
      playing,
      place,
    ).run()
    const news = await currentAnnouncement(sq, now)
    // Reuse the account sync. On ordinary frames there is no inbox round trip.
    const cursor = Number.isSafeInteger(b.afterNotice) && b.afterNotice >= 0 ? b.afterNotice : 0
    let notices
    if (b.ackNotices === true && cursor > 0 && cursor <= Number(u.lastnotice))
      await write('UPDATE player_notices95 SET seen=1 WHERE recipient=? AND seq<=? AND seen=0', id, cursor)
    if (Number(u.lastnotice) > cursor) {
      const rows = await query(
        'SELECT seq,payload,seen FROM player_notices95 WHERE recipient=? AND seq>? AND seq<=? ORDER BY seq DESC LIMIT 32',
        id,
        cursor,
        u.lastnotice,
      )
      notices = rows
        .reverse()
        .map((row) => ({ ...JSON.parse(row.payload), seq: Number(row.seq), seen: !!row.seen }))
    }
    const newest =
      b.inbox === true
        ? await first(
            'SELECT m.seq,s.name FROM letters85 m JOIN survivors s ON s.id=m.sender WHERE m.recipient=? AND m.seen=0 ORDER BY m.seq DESC LIMIT 1',
            id,
          )
        : null
    return {
      name: u.name,
      revision,
      gifts: gifts(u),
      ...(await staffInfo(u)),
      storage: db.storage || 'hosted',
      mail: b.inbox === true ? !!newest : undefined,
      notices,
      newMail: newest ? { seq: Number(newest.seq), name: newest.name } : undefined,
      roster:
        b.roster === true
          ? (await all('SELECT name,place FROM live6 WHERE ts>? ORDER BY lower(name)', now - 12500)).map(
              (r) => (b.showLevels ? [r.name, r.place, badges.get(r.name)?.level || 1] : [r.name, r.place]),
            )
          : undefined,
      daily: dailyStatus(u, now),
      balance: u.balance,
      earned: u.earned,
      spent: u.spent,
      wave: u.wave,
      kills: u.kills,
      news,
      floor: await floorState(sq, now),
      spawn: db.relay?.status(id, b, now),
      restart: db.relay?.restarting?.(now),
      credit: db.relay?.credit?.(id),
      matchNotices: db.relay?.matchNotices?.(id, b.afterMatchNotice, now),
      visit: db.relay?.visitRequest(id, now),
    }
  }
  return { verified: u.name, sovereign: await owner(u), demon: gifts(u).heroes.includes(29) }
}

export async function handle(db, b, link = null) {
  const now = Date.now()
  if (b.op === 'ping') return { live: true }
  // Database failures are handled separately from an empty device relay.
  if (b.op === 'saves') {
    if (db.scores) await db.scores.check()
    return { ready: true, storage: db.storage || 'hosted' }
  }
  const sq = (s, ...params) => db.prepare(s).bind(...params)
  const all = async (...args) => (await sq(...args).all()).results
  if (b.op === 'picture') {
    if (!Number.isSafeInteger(b.stamp) || b.stamp < now - 45000) return {}
    const row = await sq("SELECT body FROM news6 WHERE k='picture' AND stamp=?", b.stamp).first()
    return row ? { photo: row.body } : {}
  }
  if (b.op === 'news')
    return {
      restart: db.relay?.restarting?.(now),
      news: await currentAnnouncement(sq, now),
    }
  if (!/^[a-f0-9]{48}$/.test(String(b.key))) return fail('Profile not found.')
  const token = link?.token || (await digestId(b.key))
  const cache = db.sessions
  const entry = cache?.get(token)
  let session = entry?.until > now ? entry.id : null
  if (session) entry.until = now + 60000
  if (!session && b.op !== 'board') {
    const sql = 'SELECT player FROM sessions75 WHERE token=?'
    const row = db.scores ? (await db.scores.query(sql, [token]))[0] : await sq(sql, token).first()
    session = row?.player
    if (session && cache) {
      if (cache.size > 5000) cache.clear()
      cache.set(token, { id: session, until: now + 60000 })
    }
  }
  b.session = !!session
  if (!session && !['board', 'resume', 'claim'].includes(b.op)) return fail('Choose your username first.')
  const id = session || token
  if (link) link.token = token
  if (b.op === 'logout') {
    const sql = 'DELETE FROM sessions75 WHERE token=?'
    if (db.scores) await db.scores.query(sql, [token])
    else await sq(sql, token).run()
    cache?.delete(token)
    db.relay?.depart(id)
    await sq('DELETE FROM live6 WHERE id=?', id).run()
    await sq('DELETE FROM plaza7 WHERE id=?', id).run()
    return { ok: true }
  }
  // Presence is short lived. Only verified profile syncs supply display names.
  if (b.op === 'depart') {
    db.relay?.depart(id)
    await sq('DELETE FROM plaza7 WHERE id=?', id).run()
    return { ok: true }
  }
  if (b.op === 'floorPicture') {
    if (!Number.isSafeInteger(b.stamp) || b.stamp <= 0) return {}
    const row = await sq("SELECT body FROM news6 WHERE k='arena-floor' AND stamp=?", b.stamp).first()
    return row ? { photo: row.body } : {}
  }
  if (b.op === 'refresh' && db.relay) return db.relay.refresh(String(b.room), id, now)
  if (b.op === 'duel') {
    if (!db.relay?.duel) return fail('Use the Render game link for 1v1.')
    return db.relay.duel.action(id, b, now)
  }
  if (b.op === 'decline') {
    await sq('DELETE FROM invites7 WHERE recipient=? AND room=?', id, String(b.room)).run()
    return { ok: true }
  }
  if (b.op === 'say' || (b.op === 'chat' && b.text)) {
    const row = await sq('SELECT stamp FROM news6 WHERE k=?', 'mute/' + id).first()
    if (row?.stamp > now)
      return fail('Chat muted for ' + Math.ceil((row.stamp - now) / 60000) + ' more min.')
  }
  if (b.op === 'say') {
    const body = String(b.text || '')
      .replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g, ' ')
      .trim()
      .slice(0, 72)
    const source = await sq('SELECT zone,name FROM plaza7 WHERE id=? AND ts>?', id, now - 5500).first()
    if (!source || !body || (b.zone && b.zone !== source.zone))
      return fail('Connecting to chat. Try again in a moment.')
    await sq('DELETE FROM speech7 WHERE ts<?', now - 30000).run()
    const ok = await sq(
      'INSERT INTO speech7(id,zone,body,ts) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body,ts=excluded.ts,zone=excluded.zone WHERE speech7.ts<?',
      id,
      source.zone,
      body,
      now,
      now - 1300,
    ).run()
    if (!ok.meta.changes) return fail('Give it a second before chatting again.')
    await sq('DELETE FROM chatter71 WHERE ts<?', now - 30000).run()
    await sq(
      'INSERT INTO chatter71(zone,name,body,ts) VALUES(?,?,?,?)',
      source.zone,
      source.name,
      body,
      now,
    ).run()
    db.relay?.chat(source.zone, source.name, body, now)
    return { body, ts: now }
  }
  if (b.op === 'presence') {
    const person =
      link?.verifiedUntil > now
        ? link.person
        : await sq('SELECT name FROM live6 WHERE id=? AND ts>? AND playing=0', id, now - 14500).first()
    if (!person) return { waiting: true }
    if (link && !(link.verifiedUntil > now)) {
      link.person = person
      link.verifiedUntil = now + 1000
    }
    const zone = b.zone === 'shop' ? 'shop' : 'lobby'
    // Mirror townBounds in the canvas for both HTTP and live presence.
    const [left, right, bottom] = zone === 'shop' ? [48, 552, 303] : [-375, 975, 397]
    const pose = JSON.stringify([
      bound(b.x * 100, left * 100, right * 100) / 100,
      bound(b.y * 100, 20700, bottom * 100) / 100,
      b.dir === -1 ? -1 : 1,
      b.run ? 1 : 0,
      selectedHero(
        b.hero,
        person.name === 'jasem' || recentLevels.get(db.sessions || db)?.get(person.name)?.demon,
      ),
      bound(b.skin, 0, 30),
      bound(b.hat, 0, 20),
      bound(b.pet, 0, 30),
      bound(b.vx, -430, 430),
      bound(b.vy, -430, 430),
      bound(b.aura, 0, 27),
      bound(b.dashLeft, 0, 170),
    ])
    const self = {
      name: person.name,
      zone,
      pose,
      ts: now,
      clock: bound(b.stamp, 0, Number.MAX_SAFE_INTEGER),
    }
    if (db.relay) db.relay.presence(id, self, link, bound(b.stamp, 0, Number.MAX_SAFE_INTEGER))
    else
      await sq(
        'INSERT OR REPLACE INTO plaza7 (id,name,zone,pose,ts) VALUES(?,?,?,?,?)',
        id,
        person.name,
        zone,
        pose,
        now,
      ).run()
    if (link) return null
    const people = db.relay
      ? db.relay.people(id, zone, now)
      : await all(
          'SELECT name,pose,ts FROM plaza7 WHERE zone=? AND ts>? AND id<>? ORDER BY ts DESC LIMIT 80',
          zone,
          now - 5400,
          id,
        )
    const lines = (
      await all(
        'SELECT seq,name,body,ts FROM chatter71 WHERE zone=? AND seq>? AND ts>? ORDER BY seq DESC LIMIT 24',
        zone,
        bound(b.after, 0, Number.MAX_SAFE_INTEGER),
        now - 30000,
      )
    ).reverse()
    const invite = await sq(
      "SELECT i.room,i.inviter AS name,r.title,r.stage,i.ts FROM invites7 i JOIN rooms r ON i.room=r.code AND i.sender=r.owner WHERE i.recipient=? AND i.ts>? AND r.mode='lobby' AND r.ts>? ORDER BY i.ts DESC LIMIT 1",
      id,
      now - 30000,
      now - 12000,
    ).first()
    return {
      people,
      lines,
      now,
      invite: db.relay?.duel?.inbox(id, now) || invite,
      duels: !!db.relay?.duel,
      realtime: !!db.realtime,
    }
  }
  let name = '',
    sovereign = false,
    demon = false
  if (!['push', 'pull', 'move', 'leave', 'lobby', 'chat', 'list', 'launch', 'invite'].includes(b.op)) {
    // Commit a new identity and its session together. Inventory and spending
    // are also a unit on PostgreSQL, even if the web process is interrupted.
    const atomic =
      db.scores?.transaction &&
      (b.op === 'claim' ||
        (b.op === 'sync' && b.progress) ||
        (b.op === 'admin' &&
          [
            'helperPay',
            'giftStars',
            'giftHero',
            'pay',
            'remove',
            'set',
            'grantHelper',
            'revokeHelper',
            'ban',
            'unban',
            'mute',
            'unmute',
          ].includes(b.action)))
    const changes = {}
    const result = atomic
      ? await db.scores.transaction((query) =>
          profileRequest({ ...db, scores: { query } }, b, id, now, sq, all, changes),
        )
      : await profileRequest(db, b, id, now, sq, all, changes)
    // Ping after commit so the next sync can read both the reward and its receipt.
    if (changes.recipient) db.relay?.notifyPlayer?.(changes.recipient)
    if (!result.verified) return result
    name = result.verified
    sovereign = result.sovereign
    demon = result.demon
  }
  let room = String(b.room || '').toUpperCase(),
    hero = selectedHero(b.hero, sovereign || demon),
    skin = bound(b.skin, 0, 30),
    pet = bound(b.pet, 0, 30)
  skin += 100 * bound(b.hat, 0, 20) + 10000 * bound(b.aura, 0, 27)
  const pass = String(b.password || '').slice(0, 48),
    effect = bound(b.effect, 0, 30)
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
    await sq('DELETE FROM invites7 WHERE ts<?', now - 65000).run()
    await sq('DELETE FROM plaza7 WHERE ts<?', now - 90000).run()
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
    db.relay?.depart(id)
    await sq('DELETE FROM plaza7 WHERE id=?', id).run()
    return { realtime: !!db.realtime, room, slot: 0 }
  }
  if (!/^[A-Z2-9]{6}$/.test(room)) return fail('Enter a six-character party code.')
  if (b.op === 'move') {
    if (!db.relay) return fail('Movement requires a live party.')
    const moves = db.relay.move(room, id, b, now, link)
    return link ? null : { moves: moves || [] }
  }
  if (b.op === 'push') {
    let data = typeof b.frame === 'string' ? b.frame : ''
    if (!data || data.length > 96000) return fail('Frame too large.')
    let mode = b.end ? 'end' : 'play'
    if (db.relay) return db.relay.push(room, id, data, mode, now, link, b.arena)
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
      wave: bound(input.wave, 0, 5000),
      px: bound(input.px * 100, 0, 360000) / 100,
      py: bound(input.py * 100, 0, 110000) / 100,
      x: bound(input.x * 100, -100, 100) / 100,
      y: bound(input.y * 100, -100, 100) / 100,
      fire: !!input.fire,
      colossus: input.colossus === true,
      a: Number.isFinite(input.a) ? input.a : 0,
      dash: bound(input.dash, 0, 999999),
      cast: bound(input.cast, 0, 999999),
      tap: bound(input.tap, 0, 999999),
    }
    function validatedOrder(order) {
      if (!Array.isArray(order) || order.length !== 7 || !order.slice(0, 6).every(Number.isFinite)) return
      const [seq, slot, kind, mod, x, y, rot] = order
      return [
        bound(seq, 1, 1e6),
        bound(slot, 0, 7),
        bound(kind, 1, 3),
        bound(mod, 0, kind === 1 ? 13 : 12),
        bound(x, 0, 3600),
        bound(y, 0, 1100),
        !!rot,
      ]
    }
    safe.order = validatedOrder(input.order)
    if (Array.isArray(input.orders) && input.orders.length <= 8) {
      safe.orders = input.orders.map(validatedOrder).filter(Boolean)
      if (safe.orders.length) safe.order = safe.orders[0]
    }
    if (Array.isArray(input.skills) && [8, 12].includes(input.skills.length))
      safe.skills = input.skills.map((v, i) => bound(v, 0, i < 5 ? 3 : Number.MAX_SAFE_INTEGER))
    safe.seq = bound(input.seq, 0, Number.MAX_SAFE_INTEGER)
    safe.compact = input.codec === 1
    safe.advance = !!input.advance
    safe.resync = !!input.resync
    if (Number.isInteger(input.map)) safe.map = bound(input.map, 0, 5)
    if (db.relay) return db.relay.pull(room, id, safe, now, link)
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
    // Include elapsed age so older history never appears as live speech.
    // The clock on the player's device need not match the server.
    const visibleLine = ({ seq, slot, name, message, ts }) => ({
      seq,
      slot,
      name,
      message,
      age: Math.max(0, now - ts),
    })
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
      if (db.relay?.partyChat) {
        const lines = await all(
          'SELECT seq,slot,name,message,ts FROM messages WHERE room=? AND ts>? ORDER BY seq DESC LIMIT 4',
          room,
          now - 600000,
        )
        db.relay.partyChat(room, lines.reverse().map(visibleLine))
      }
    }
    return {
      messages: (
        await all(
          'SELECT seq,slot,name,message,ts FROM messages WHERE room=? AND seq>? AND ts>? ORDER BY seq DESC LIMIT 30',
          room,
          Math.max(db.relay?.chatFloor?.(room, id) || 0, bound(b.after, 0, Number.MAX_SAFE_INTEGER)),
          now - 600000,
        )
      )
        .reverse()
        .map(visibleLine),
    }
  }
  if (b.op === 'invite') {
    const member = await sq(
      'SELECT name FROM members WHERE user=? AND room=? AND (slot=0 OR ts>?)',
      id,
      room,
      now - 16000,
    ).first()
    if (r.mode !== 'lobby' || !member) return fail('Join the party before inviting players.')
    const target = await sq(
      'SELECT id FROM plaza7 WHERE name=? AND ts>? AND id<>?',
      String(b.target),
      now - 5400,
      id,
    ).first()
    if (!target) return fail('Player left the lobby.')
    const recent = await sq(
      'SELECT ts FROM invites7 WHERE recipient=? AND sender=?',
      target.id,
      r.owner,
    ).first()
    if (recent && recent.ts > now - 10000) return fail('Already invited. Give them a moment.')
    await sq(
      'INSERT OR REPLACE INTO invites7(recipient,sender,inviter,room,ts) VALUES(?,?,?,?,?)',
      target.id,
      r.owner,
      member.name,
      room,
      now,
    ).run()
    return { ok: true }
  }
  if (b.op === 'leave') {
    db.relay?.leave(room, id)
    if (host) {
      await sq('DELETE FROM messages WHERE room=?', room).run()
      await sq('DELETE FROM rooms WHERE code=?', room).run()
      await sq('DELETE FROM members WHERE room=?', room).run()
    } else await sq('DELETE FROM members WHERE room=? AND user=?', room, id).run()
    return { ok: true }
  }
  if (b.op === 'join') {
    if (r.mode !== 'lobby') return fail('That run has already started.')
    const ticket = await sq(
      'SELECT ts FROM invites7 WHERE recipient=? AND sender=? AND room=? AND ts>?',
      id,
      r.owner,
      room,
      now - 30000,
    ).first()
    if (!ticket && r.secret && (await checkPass(pass, room)) !== r.secret)
      return fail('Incorrect party password.')
    if (host) return fail('Use a different browser or device to join your own room.')
    await sq('DELETE FROM members WHERE room=? AND slot>0 AND ts<?', room, now - 16000).run()
    let occupied = await all('SELECT user,slot FROM members WHERE room=?', room)
    let found = occupied.find((x) => x.user === id)
    if (found) {
      await sq(
        'UPDATE members SET name=?,hero=?,skin=?,pet=?,effect=?,ts=? WHERE room=? AND user=?',
        name,
        hero,
        skin,
        pet,
        effect,
        now,
        room,
        id,
      ).run()
      return { realtime: !!db.realtime, room, slot: found.slot }
    }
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
    if (ticket) await sq('DELETE FROM invites7 WHERE recipient=? AND room=?', id, room).run()
    db.relay?.depart(id)
    await sq('DELETE FROM plaza7 WHERE id=?', id).run()
    return { realtime: !!db.realtime, room, slot }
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
      'SELECT user,slot,name,hero,skin,pet,effect FROM members WHERE room=? AND ts>? ORDER BY slot',
      room,
      now - 16000,
    )
    const options =
      db.relay && b.dedicated === 1
        ? {
            stage: r.stage,
            hard: bound(b.hard, 0, 3),
            w: bound(b.w || 600, 260, 1280),
            h: bound(b.h || 360, 342, 650),
          }
        : null
    // Only the database-backed owner seal can grant special powers. No
    // privilege is read from the player's profile, loadout, or input packet.
    const crown = players.find((q) => q.name === 'jasem')
    if (crown && db.pin) {
      const sql = 'SELECT seal FROM survivors WHERE id=? AND handle=?'
      const row = db.scores
        ? (await db.scores.query(sql, [crown.user, 'jasem']))[0]
        : await sq(sql, crown.user, 'jasem').first()
      crown.sovereign = !!row?.seal && row.seal === (await digestId('owner/' + crown.user + '/' + db.pin))
    }
    for (const q of players) {
      if (q.hero !== 29) continue
      const sql = 'SELECT hero FROM player_gifts94 WHERE recipient=? AND hero=29'
      q.demon =
        !!q.sovereign ||
        !!(db.scores ? (await db.scores.query(sql, [q.user]))[0] : await sq(sql, q.user).first())
      q.hero = selectedHero(q.hero, q.demon)
    }
    db.relay?.launch(room, id, players.map(unpack), now, options)
    return { dedicated: !!options, players: players.map(({ user, ...q }) => unpack(q)) }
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
  const nearby =
    players.length < 4
      ? await all(
          'SELECT name,zone FROM plaza7 WHERE ts>? AND id NOT IN(SELECT user FROM members WHERE room=?) ORDER BY name',
          now - 5400,
          room,
        )
      : []
  return {
    nearby,
    dedicated: !!db.relay?.dedicated(room),
    players: players.map(unpack),
    mode: r.mode,
    title: r.title,
    stage: r.stage,
    locked: !!r.secret,
  }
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
    return send(
      db.scores
        ? { code: 'SAVE_DOWN', error: 'Could not reach your saves. Reconnect and retry.' }
        : fail('Server busy. Please retry.'),
    )
  }
}
