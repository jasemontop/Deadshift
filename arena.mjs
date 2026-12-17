import { createDuel } from './duel.mjs'
import { createSimulation } from './simulation.mjs'

// WebSockets deliver ordered frames. A missed base requests a full update.
// Each compressed message is shared across all viewers of the same room.
// Make one independent wire snapshot. Equivalent to a JSON round trip
// with two-decimal precision for the simulation's plain data.
function wireSnapshot(value) {
  if (typeof value === 'number') {
    const n = Math.round(value * 100) / 100
    return Number.isFinite(n) ? n || 0 : null
  }
  if (!value || typeof value !== 'object') return value
  if (Array.isArray(value)) {
    const result = new Array(value.length)
    for (let i = 0; i < result.length; i++) {
      const x = value[i]
      if (typeof x === 'number') {
        const n = Math.round(x * 100) / 100
        result[i] = Number.isFinite(n) ? n || 0 : null
      } else result[i] = wireSnapshot(x) ?? null
    }
    return result
  }
  const result = {}
  for (const key of Object.keys(value)) {
    const item = value[key]
    if (item !== undefined) result[key] = wireSnapshot(item)
  }
  return result
}
function same(a, b) {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return false
    for (let i = 0; i < a.length; i++) if (!same(a[i], b[i])) return false
    return true
  }
  if (Array.isArray(b)) return false
  let count = 0
  for (const k in a) {
    if (!Object.hasOwn(b, k) || !same(a[k], b[k])) return false
    count++
  }
  for (const k in b) if (--count < 0) return false
  return true
}
function changed(now, old) {
  const patch = {}
  for (const k in now) if (!same(now[k], old[k])) patch[k] = now[k]
  for (const k in old) if (!(k in now)) patch[k] = null
  return patch
}
export function encodeFrame(current, previous, compact = true) {
  if (
    !previous ||
    current.wave !== previous.wave ||
    current.phase !== previous.phase ||
    current.serial % 30 === 1 ||
    current.people.length !== previous.people.length
  )
    return null
  const { zs, people, shots, ...state } = current
  const { zs: before, people: team, shots: last, ...prior } = previous
  const delta = changed(state, prior)
  delta.people = people.map((q, i) => changed(q, team[i]))
  // The type, scale and maximum health seldom change. Keep a zombie's
  // stable wave ID while recycling its last unchanged attributes.
  const old = new Map(before.map((r) => [r[0], r]))
  const move = [],
    put = [],
    steps = []
  for (const row of zs) {
    const [id, x, y, b] = row,
      r = old.get(id)
    old.delete(id)
    if (
      !r ||
      r.length !== row.length ||
      r[4] !== row[4] ||
      r[5] !== row[5] ||
      r[6] !== row[6] ||
      row.length > 7
    )
      put.push(row)
    else if (x !== r[1] || y !== r[2] || b !== r[3]) {
      // Positions already use quarter pixels. Encode short relative steps
      // as a single exact integer without changing resolution or cadence.
      const dx = x - r[1],
        dy = y - r[2]
      if (compact && b === r[3] && dx >= -64 && dx < 64 && dy >= -64 && dy < 64)
        steps.push(id * 16384 + (dx + 64) * 128 + dy + 64)
      else move.push(id, x, y, b)
    }
  }
  // Shots retain their velocity, palette, owner effect and ID in flight.
  const prevShots = new Map(last.map((r) => [r[8], r]))
  const flying = shots.map((row) => {
    const r = prevShots.get(row[8])
    if (
      !r ||
      row.length !== 10 ||
      r[2] !== row[2] ||
      r[3] !== row[3] ||
      r[4] !== row[4] ||
      r[5] !== row[5] ||
      r[7] !== row[7]
    )
      return row
    return [row[8], row[0], row[1]]
  })
  return JSON.stringify({
    base: previous.serial,
    delta,
    move,
    put,
    steps: steps.length ? steps : undefined,
    gone: [...old.keys()],
    flying,
  })
}
const tick = 1000 / 60
export function startArena(players, options, motion, now) {
  const game = options.duel
    ? createDuel(players, options, motion)
    : createSimulation(players, options, motion)
  const begin = now + 1000
  let cursor = begin,
    steps = 0,
    previous,
    packet,
    refresh = 0
  function publish(at) {
    const data = wireSnapshot(game.frame(Math.max(0, begin - at)))
    const prior = previous,
      delta = encodeFrame(data, prior)
    let full, legacy
    packet = {
      serial: data.serial,
      base: previous?.serial,
      delta,
      data,
      get legacy() {
        return (legacy ??= encodeFrame(data, prior, false))
      },
      get full() {
        return (full ??= JSON.stringify({ state: data }))
      },
    }
    previous = data
    refresh = at
  }
  function limits(at) {
    const m = game.arenaState()
    if (at < begin) m.play = false
    motion.update(m, at)
  }
  limits(now)
  publish(now)
  function run(at) {
    if (previous.phase === 'ended') return
    let due = game.phase !== previous.phase || game.wave !== previous.wave
    if (at < begin) {
      if (at - refresh > 160) publish(at)
      return
    }
    // Limit catch-up work after a server stall. Always publish the newest
    // completed tick, never a backlog of old positions.
    cursor = Math.max(cursor, at - 150)
    while (cursor + tick <= at && game.phase !== 'ended') {
      cursor += tick
      game.tick(cursor, tick / 1000)
      // Send a duel shot and its impact on the first possible tick.
      // Keep the lower rate for quiet periods and large survival games.
      if (
        ++steps % 2 === 0 ||
        (options.duel && (game.inCombat || previous.shots.length || previous.duel.status !== game.status))
      )
        due = true
    }
    if (due || previous.phase !== game.phase) {
      limits(at)
      if (game.phase !== 'rest' || previous.phase !== 'rest' || at - refresh >= 145) publish(at)
    }
  }
  const acknowledgements = new Map()
  function controls(slot, input, at) {
    if (at < begin) input = { skills: input.skills, seq: input.seq }
    game.controls(slot, input, at)
    const lastOrder = input.orders?.at(-1)?.[0] ?? input.order?.[0] ?? 0
    const purchase = lastOrder > (acknowledgements.get(slot) || 0)
    if (previous.wave !== game.wave || (purchase && (game.phase === 'rest' || at - refresh >= 9))) {
      if (purchase) acknowledgements.set(slot, lastOrder)
      limits(at)
      publish(at)
    }
  }
  return {
    game,
    run,
    controls,
    get packet() {
      return packet
    },
    get ready() {
      return cursor > begin && game.active
    },
  }
}
