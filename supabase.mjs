// This module runs only in the Node server. The browser never receives DB credentials.
import { readFileSync } from 'node:fs'
const schema = readFileSync(new URL('./leaderboard.sql', import.meta.url), 'utf8')

function connection(env) {
  const url = new URL(env.SUPABASE_DB_URL.trim())
  const user = decodeURIComponent(url.username)
  const password = env.SUPABASE_DB_PASSWORD || decodeURIComponent(url.password)
  if (
    !['postgresql:', 'postgres:'].includes(url.protocol) ||
    !user ||
    !password ||
    !url.hostname ||
    password === '[YOUR-PASSWORD]'
  )
    throw Error('Incomplete connection')
  // Use verified TLS even when the copied URI has an sslmode query parameter.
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
export function cloudScores(env = process.env) {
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
            console.warn('Leaderboard connection lost. Retrying on demand.')
          })
        }
        await pool.query(schema)
        console.log('Supabase leaderboard connected.')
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
                : 'Check the Supabase Session pooler URL, project status and TLS configuration.'
        console.warn('Leaderboard setup failed. ' + why)
        throw Error('Leaderboard unavailable')
      })
    }
    return ready
  }
  return {
    kind: 'supabase',
    async check() {
      await (await ensure()).query('SELECT 1 FROM deadshift_private.survivors LIMIT 1')
    },
    async query(sql, params) {
      let n = 0
      const statement = sql
        .replace(/\b(survivors|sessions75|accounts75)\b/g, 'deadshift_private.$1')
        .replace(/\?/g, () => '$' + ++n)
      return (await (await ensure()).query(statement, params)).rows
    },
    async close() {
      if (pool) await pool.end()
    },
  }
}
