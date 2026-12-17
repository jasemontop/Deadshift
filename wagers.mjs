// No entry charge. Transfer only once, after a server-decided win. If the
// process stops mid-game both players still have their original balances.
export function wagerDesk(db) {
  const held = new Map()
  const query = (sql, args) =>
    db.scores
      ? db.scores.query(sql, args)
      : db
          .prepare(sql)
          .bind(...args)
          .all()
          .then((r) => r.results)
  async function canPay(ids, amount, now) {
    const rows = await query('SELECT id,balance FROM survivors WHERE id IN (?,?) AND banned<=?', [
      ids[0],
      ids.at(-1),
      now,
    ])
    return (
      rows.length === ids.length &&
      rows.every((r) => !held.has(r.id) && BigInt(r.balance) >= BigInt(amount))
    )
  }
  function reserve(players, amount) {
    if (players.some((q) => held.has(q.user))) throw Error('Busy')
    for (const q of players) held.set(q.user, amount)
    const connected = new Set()
    let closed = false
    return {
      join: (id) => connected.add(id),
      async close(winner) {
        if (closed) return
        closed = true
        try {
          const valid = connected.size === 2 && [0, 1].includes(winner)
          async function transfer(run) {
            let paid = false
            if (valid) {
              const win = players[winner].user,
                lose = players[1 - winner].user
              const lock = db.scores ? ' FOR UPDATE' : ''
              const rows = await run(
                'WITH wallets AS MATERIALIZED (SELECT id,balance FROM survivors WHERE id IN (?,?) ORDER BY id' +
                  lock +
                  ') UPDATE survivors SET balance=CASE WHEN id=? THEN balance+? ELSE balance-? END WHERE id IN (?,?) AND (SELECT count(*) FROM wallets WHERE balance>=?)=2 AND (SELECT balance FROM wallets WHERE id=?)<=? RETURNING id',
                [
                  win,
                  lose,
                  win,
                  amount,
                  amount,
                  win,
                  lose,
                  amount,
                  win,
                  db.scores ? 'Infinity' : Number.MAX_SAFE_INTEGER - amount,
                ],
              )
              paid = rows.length === 2
            }
            for (const q of players) {
              const receipt = {
                action: 'duelResult',
                sender: players[1 - q.slot].name,
                stamp: Date.now(),
                amount: paid ? (winner === q.slot ? amount : -amount) : 0,
              }
              await run('INSERT INTO player_notices95(recipient,payload) VALUES(?,?) RETURNING seq', [
                q.user,
                JSON.stringify(receipt),
              ])
              await run(
                'DELETE FROM player_notices95 WHERE recipient=? AND seq < (SELECT seq FROM player_notices95 WHERE recipient=? ORDER BY seq DESC LIMIT 1 OFFSET 31) RETURNING seq',
                [q.user, q.user],
              )
            }
          }
          if (db.scores) await db.scores.transaction(transfer)
          else await transfer(query)
          for (const q of players) db.relay?.notifyPlayer?.(q.user)
        } catch {
          console.error('Could not settle duel. Check account storage.')
        } finally {
          for (const q of players) held.delete(q.user)
        }
      },
    }
  }
  return { canPay, reserve, held: (id) => held.get(id) || 0 }
}
