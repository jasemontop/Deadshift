import { createSimulation } from './simulation.mjs'

// WebSockets deliver ordered frames. A missed base requests a full update.
// Each compressed message is shared across all viewers of the same room.
const serialize = (value) =>
  JSON.stringify(value, (k, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v))
const same = (a, b) => a === b || (typeof a === 'object' && JSON.stringify(a) === JSON.stringify(b))
function changed(now, old) {
  const patch = {}
  for (const k in now) if (!same(now[k], old[k])) patch[k] = now[k]
  for (const k in old) if (!(k in now)) patch[k] = null
  return patch
}
export function encodeFrame(current, previous) {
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
    put = []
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
    else if (x !== r[1] || y !== r[2] || b !== r[3]) move.push(id, x, y, b)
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
  return JSON.stringify({ base: previous.serial, delta, move, put, gone: [...old.keys()], flying })
}
const tick = 1000 / 60
export function startArena(players, options, motion, now) {
  const game = createSimulation(players, options, motion)
  const begin = now + 1900
  let cursor = begin,
    steps = 0,
    previous,
    packet,
    refresh = 0
  function publish(at) {
    const data = JSON.parse(serialize(game.frame(Math.max(0, begin - at))))
    const delta = encodeFrame(data, previous)
    let full
    packet = {
      serial: data.serial,
      base: previous?.serial,
      delta,
      data,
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
      if (++steps % 2 === 0) due = true
    }
    if (due || previous.phase !== game.phase) {
      limits(at)
      if (game.phase !== 'rest' || previous.phase !== 'rest' || at - refresh >= 145) publish(at)
    }
  }
  function controls(slot, input, at) {
    if (at < begin) input = { skills: input.skills, seq: input.seq }
    game.controls(slot, input, at)
    if (previous.wave !== game.wave || (game.phase === 'rest' && input.order)) {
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
