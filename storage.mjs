import { readFileSync, realpathSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { createCipheriv, createDecipheriv, randomBytes, createHash } from 'node:crypto'

// Render can discard the service filesystem, including a custom SQLite path.
// Only use SQLite there when the file is on a separate, non-temporary mount.
export function mountedSave(file, mounts) {
  if (!file || file === ':memory:') return false
  try {
    const path = resolve(file)
    let actual
    try {
      actual = realpathSync(path)
    } catch {
      actual = realpathSync(dirname(path))
    }
    const rows = (mounts ?? readFileSync('/proc/self/mountinfo', 'utf8')).trim().split('\n')
    let match = '',
      kind = ''
    for (const row of rows) {
      const [metadata, storage] = row.split(' - ')
      const dir = metadata
        .split(' ')[4]
        ?.replace(/\\([0-7]{3})/g, (_, s) => String.fromCharCode(parseInt(s, 8)))
      if (
        !dir ||
        dir === '/' ||
        dir.length <= match.length ||
        !(actual === dir || actual.startsWith(dir + '/'))
      )
        continue
      match = dir
      kind = storage?.split(' ')[0]
    }
    return !!kind && !['tmpfs', 'ramfs', 'overlay', 'devtmpfs', 'squashfs', 'proc', 'sysfs'].includes(kind)
  } catch {
    return false
  }
}
export function storagePlan(env = process.env, mounts) {
  const render = !!(env.RENDER || env.RENDER_SERVICE_ID || env.RENDER_EXTERNAL_HOSTNAME)
  const path = env.DEADSHIFT_DB?.trim() || 'deadshift.sqlite'
  // Prioritize an existing Supabase deployment. A partial or broken configuration
  // must not silently move players into a new database.
  const provider =
    env.SUPABASE_DB_URL?.trim() || env.SUPABASE_DB_PASSWORD
      ? 'supabase'
      : env.DATABASE_URL?.trim()
        ? 'postgres'
        : null
  if (provider) return { storage: provider, file: ':memory:', cloud: true }
  if (render && (!env.DEADSHIFT_DB?.trim() || !mountedSave(path, mounts)))
    return { storage: 'device', file: ':memory:', cloud: false }
  return { storage: render ? 'disk' : 'sqlite', file: path, cloud: false }
}

// The device copy is a fallback for a missing name only. It never signs
// anyone into an existing account. A shared database is still required
// for authoritative names and progress across computers.
// Wrap the salted game-code verifier for the returning browser. Never return
// the PIN or the server owner code. Only a verified owner gets an owner ticket.
export function portableSaves(ownerCode) {
  function key(device, handle) {
    const owner = handle === 'jasem'
    if (owner && !ownerCode) throw Error('Owner not configured')
    return createHash('sha256')
      .update(JSON.stringify(['deadshift-device-1', device, handle, owner ? ownerCode : '']))
      .digest()
  }
  return {
    issue(device, handle, auth, isOwner) {
      if (!auth || (handle === 'jasem' && !isOwner)) return
      const nonce = randomBytes(12)
      const cipher = createCipheriv('aes-256-gcm', key(device, handle), nonce)
      const payload = cipher.update(JSON.stringify([auth.salt, auth.verifier]))
      return Buffer.concat([nonce, payload, cipher.final(), cipher.getAuthTag()]).toString('base64url')
    },
    read(device, handle, ticket) {
      if (typeof ticket !== 'string' || ticket.length > 512) return null
      try {
        const raw = Buffer.from(ticket, 'base64url')
        const cipher = createDecipheriv('aes-256-gcm', key(device, handle), raw.subarray(0, 12))
        cipher.setAuthTag(raw.subarray(-16))
        const [salt, verifier] = JSON.parse(
          Buffer.concat([cipher.update(raw.subarray(12, -16)), cipher.final()]).toString(),
        )
        if (
          typeof salt !== 'string' ||
          !/^([a-f0-9-]{36}|device:[a-f0-9-]{36})$/.test(salt) ||
          typeof verifier !== 'string' ||
          !/^[a-f0-9]{64}$/.test(verifier)
        )
          return null
        return { salt, verifier }
      } catch {
        return null
      }
    },
  }
}
