// This module runs only in the Node server. The browser never receives DB credentials.
import { readFileSync } from 'node:fs'
const schema = readFileSync(new URL('./leaderboard.sql', import.meta.url), 'utf8')

function connection(env) {
  const existing = !!(env.SUPABASE_DB_URL?.trim() || env.SUPABASE_DB_PASSWORD)
  const url = new URL((existing ? env.SUPABASE_DB_URL : env.DATABASE_URL).trim())
  const user = decodeURIComponent(url.username)
  const password = (existing && env.SUPABASE_DB_PASSWORD) || decodeURIComponent(url.password)
  if (
    !['postgresql:', 'postgres:'].includes(url.protocol) ||
    !user ||
    !password ||
    !url.hostname ||
    password === '[YOUR-PASSWORD]'
  )
    throw Error('Incomplete connection')
  // Ignore weakening sslmode options from copied URIs. Verify the host certificate.
  const ssl = { rejectUnauthorized: true }
  if (env.SUPABASE_CA_CERT) ssl.ca = env.SUPABASE_CA_CERT.replace(/\\n/g, '\n')
  return {
    host: url.hostname,
    port: Number(url.port || 5432),
    user,
    password,
    database: decodeURIComponent(url.pathname.slice(1)) || 'postgres',
    ssl,
    max: 3,
    connectionTimeoutMillis: 4000,
    idleTimeoutMillis: 20000,
    query_timeout: 5200,
    application_name: 'deadshift',
  }
}
async function run(client, sql, params) {
  let n = 0
  const statement = sql
    .replace(
      /\b(survivors|sessions75|accounts75|letters85|blocks85|helper_payments87|player_gifts94|player_notices95)\b/g,
      'deadshift_private.$1',
    )
    .replace(/\?/g, () => '$' + ++n)
  const rows = (await client.query(statement, params)).rows
  for (const row of rows) {
    for (const key of ['balance', 'earned', 'spent']) {
      if (typeof row[key] === 'string' && Number.isSafeInteger(Number(row[key])))
        row[key] = Number(row[key])
    }
  }
  return rows
}
export function cloudScores(env = process.env) {
  const kind = env.SUPABASE_DB_URL?.trim() || env.SUPABASE_DB_PASSWORD ? 'supabase' : 'postgres'
  let ready,
    pool,
    retryAfter = 0
  async function ensure() {
    if (!ready) {
      if (Date.now() < retryAfter) throw Error('Retry later')
      ready = (async () => {
        if (!pool) {
          const { Pool } = await import('pg')
          pool = new Pool(connection(env))
          pool.on('error', () => {
            console.warn('Save database connection lost. Retrying on demand.')
          })
        }
        await pool.query(schema)
        console.log('PostgreSQL account storage initialized.')
        return pool
      })().catch((err) => {
        ready = null
        retryAfter = Date.now() + 5000
        const why =
          err.code === '28P01'
            ? 'Verify the database username and password.'
            : err.code === '42501'
              ? 'The database role needs permission to initialize the leaderboard.'
              : err.code === 'ERR_MODULE_NOT_FOUND'
                ? 'Install packages with npm ci.'
                : 'Check the PostgreSQL URI, database status and TLS configuration.'
        console.warn('Save database setup failed. ' + why)
        throw Error('Leaderboard unavailable')
      })
    }
    return ready
  }
  return {
    kind,
    async check() {
      const db = await ensure()
      await db.query(
        'SELECT s.id,a.revision,t.created FROM deadshift_private.survivors s LEFT JOIN deadshift_private.accounts75 a ON a.id=s.id LEFT JOIN deadshift_private.sessions75 t ON t.player=s.id LIMIT 1',
      )
    },
    async query(sql, params) {
      return run(await ensure(), sql, params)
    },
    async transaction(work) {
      const client = await (await ensure()).connect()
      let destroy = false
      try {
        await client.query('BEGIN')
        const result = await work((sql, params) => run(client, sql, params))
        await client.query('COMMIT')
        return result
      } catch (err) {
        try {
          await client.query('ROLLBACK')
        } catch {
          destroy = true
        }
        throw err
      } finally {
        client.release(destroy)
      }
    },
    async close() {
      if (pool) await pool.end()
    },
  }
}
