// Offline, one-time importer for an owner with a copy of the original SQLite DB.
// Never put a player database, connection URI or password in the repository.
import { DatabaseSync } from 'node:sqlite'
import { cloudScores } from './supabase.mjs'

async function migrate() {
  const file = process.env.DEADSHIFT_DB
  if (!file || file === ':memory:' || !(process.env.DATABASE_URL || process.env.SUPABASE_DB_URL)) {
    throw Error(
      'Set DEADSHIFT_DB to the existing SQLite backup and configure the destination PostgreSQL connection.',
    )
  }
  const db = new DatabaseSync(file, { readOnly: true })
  const pg = cloudScores()
  try {
    db.exec('BEGIN')
    const rows = db
      .prepare(
        'SELECT id,handle,name,seal,wave,kills,balance,earned,spent,updated,banned,reason,daily_day,daily_count FROM survivors',
      )
      .all()
    if (!rows.length) throw Error('No profiles in this file.')
    const auth = db
      .prepare('SELECT id,salt,verifier,progress,revision,failures,attempts_at FROM accounts75')
      .all()
    const sessions = db.prepare('SELECT token,player,created FROM sessions75').all()
    const known = new Set(rows.map((r) => r.id))
    if (auth.some((r) => !known.has(r.id)) || sessions.some((r) => !known.has(r.player)))
      throw Error('Incomplete backup. Check your source database.')
    db.exec('COMMIT')
    await pg.transaction(async (query) => {
      await query('LOCK TABLE survivors,accounts75,sessions75 IN ACCESS EXCLUSIVE MODE')
      for (const name of ['survivors', 'accounts75', 'sessions75']) {
        if ((await query('SELECT 1 FROM ' + name + ' LIMIT 1')).length)
          throw Error('Destination has existing saves. No accounts were imported.')
      }
      for (const [name, list] of [
        ['survivors', rows],
        ['accounts75', auth],
        ['sessions75', sessions],
      ]) {
        for (const row of list) {
          const fields = Object.keys(row)
          await query(
            'INSERT INTO ' +
              name +
              '(' +
              fields.join(',') +
              ') VALUES(' +
              fields.map(() => '?').join(',') +
              ')',
            Object.values(row),
          )
        }
      }
    })
    console.log(
      'Imported ' + rows.length + ' profiles with account codes, sessions, balances, scores and inventory.',
    )
  } finally {
    db.close()
    await pg.close()
  }
}
migrate().catch((err) => {
  const safe = ['Set DEADSHIFT_DB', 'No profiles', 'Incomplete backup', 'Destination has']
  console.error(
    safe.some((t) => err.message?.startsWith(t))
      ? err.message
      : 'Import failed. Check the SQLite backup, database connection and destination permissions. The source file was opened read-only.',
  )
  process.exitCode = 1
})
