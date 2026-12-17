import { duelColors as colors, duelGuns, duelDelay, duelPattern, duelContact } from './duel-kit.mjs'
const validGun = (i) => Number.isInteger(i) && i >= 0 && i < duelGuns.length
const validStake = (v) => Number.isSafeInteger(v) && v >= 0 && v <= Math.floor(Number.MAX_SAFE_INTEGER / 2)
// A challenge lives only on the game server. Each account can be involved
// in one pending invitation, and only the addressed user can accept.
export function challenges(actors, launch, busy, canPay = async () => false) {
  const offers = new Map(),
    occupied = new Map(),
    sent = new Map()
  function here(id, now) {
    const a = actors.get(id)?.self
    if (a && now - a.ts < 5400 && a.zone === 'lobby' && !busy(id)) return a
  }
  function close(o, status) {
    o.status = status
    for (const id of [o.from, o.to]) if (occupied.get(id) === o) occupied.delete(id)
  }
  function leave(id) {
    const o = occupied.get(id)
    if (o?.status === 'waiting') close(o, 'left')
  }
  function sweep(now) {
    for (const [key, o] of offers) {
      if (o.status === 'waiting' && now >= o.until) close(o, 'expired')
      if (now >= o.until + 20000) offers.delete(key)
    }
    for (const [id, until] of sent) if (now >= until) sent.delete(id)
  }
  function inbox(id, now) {
    const o = occupied.get(id)
    if (o?.to !== id || o.status !== 'waiting' || now >= o.until || !here(o.from, now)) return
    return {
      duel: true,
      code: o.code,
      name: o.name,
      ts: o.ts,
      until: o.until,
      rules: o.rules,
      remaining: o.until - now,
    }
  }
  function member(id, slot, now) {
    const a = here(id, now)
    if (!a) return null
    const [, , , , hero, skin, hat, pet, , , aura] = JSON.parse(a.pose)
    return { user: id, slot, name: a.name, hero, skin, hat, pet, aura, effect: 0 }
  }
  async function action(id, b, now) {
    sweep(now)
    if (b.action === 'challenge') {
      const from = here(id, now)
      if (!from) return { error: 'Step into the lobby to challenge someone.' }
      const to = [...actors].find(
        ([key, a]) => key !== id && a.self.name === b.target && here(key, now),
      )?.[0]
      if (!to) return { error: 'That player has left the lobby.' }
      if (occupied.has(id) || occupied.has(to)) return { error: 'There’s already a challenge waiting.' }
      if (sent.has(id)) return { error: 'Give them a moment before challenging again.' }
      const { targetScore = 1, rounds = 3, gun = 0, stake = 0 } = b
      if (
        !Number.isInteger(targetScore) ||
        targetScore < 1 ||
        targetScore > 10 ||
        ![1, 3, 5, 7, 9].includes(rounds) ||
        !validGun(gun)
      )
        return { error: 'Choose a score, match length and gun.' }
      if (!validStake(stake) || (stake && b.confirmStake !== stake))
        return { error: 'Confirm the exact trophy amount.' }
      if (stake) {
        if (!(await canPay([id], stake, now))) return { error: 'You don’t have enough trophies.' }
        if (occupied.has(id) || occupied.has(to) || sent.has(id) || !here(id, now) || !here(to, now))
          return { error: 'This player is no longer available.' }
      }
      const code = crypto.randomUUID()
      const rules = { targetScore, rounds, stake }
      const o = {
        from: id,
        to,
        name: from.name,
        ts: now,
        until: now + (b.gun === undefined ? 30000 : 60000),
        code,
        status: 'waiting',
        rules,
        gun,
      }
      offers.set(code, o)
      occupied.set(id, o)
      occupied.set(to, o)
      sent.set(id, now + 5000)
      return { code, status: o.status }
    }
    const o = offers.get(b.code)
    if (!o || (id !== o.to && id !== o.from)) return { error: 'This challenge has expired.' }
    const slot = id === o.from ? 0 : 1
    if (o.status === 'waiting') {
      if (!slot && b.action === 'cancel') close(o, 'cancelled')
      else if (slot && b.action === 'decline') close(o, 'declined')
      else if (slot && b.action === 'accept') {
        if (!validGun(b.gun ?? 0)) return { error: 'Choose a gun.' }
        if ((b.confirmStake ?? 0) !== o.rules.stake || (b.stake ?? 0) !== o.rules.stake)
          return { error: 'Both players must agree to the same trophy amount.' }
        const players = [member(o.from, 0, now), member(o.to, 1, now)]
        if (players.some((q) => !q)) close(o, 'left')
        else {
          o.status = 'starting'
          try {
            if (o.rules.stake && !(await canPay([o.from, o.to], o.rules.stake, now))) {
              close(o, 'funds')
              return { status: o.status }
            }
            players[0].duelGun = o.gun
            players[1].duelGun = b.gun ?? 0
            o.room = await launch(players, now, o.rules)
            o.players = players.map(({ user, ...q }) => q)
            close(o, 'matched')
          } catch {
            close(o, 'left')
          }
        }
      } else if (b.action !== 'status') return { error: 'Only the invited player can accept.' }
    }
    if (o.status === 'matched')
      return { status: 'matched', room: o.room, slot, players: o.players, rules: o.rules }
    return { status: o.status }
  }
  return { action, inbox, leave, sweep }
}

// Equal starting stats. Survival perks, equipment and rewards never enter
// the duel. The server checks movement, hits, timers and the round score.
export function createDuel(roster, options, motion) {
  const W = 540,
    H = 342
  const { targetScore = 1, rounds = 3, stake = 0 } = options
  const needed = (rounds + 1) / 2
  const people = roster.map(({ slot, name, hero, skin, hat, pet, aura, duelGun = 0 }) => ({
    slot,
    id: hero,
    name,
    skin,
    hat,
    pet,
    aura,
    human: true,
    maxhp: 200,
    speed: 115,
    duelGun,
    tier: duelGuns[duelGun].tier,
    armor: 1,
    energy: 0,
    powerT: 0,
    step: 0,
    shotNo: 0,
    lastDash: 0,
    lastTap: 0,
    coins: 0,
    buys: Array(8).fill(0),
  }))
  let serial = 0,
    total = 0,
    wave = 0,
    phase = 'play',
    status,
    clock,
    point = -1,
    winner = -1,
    reason = ''
  let shots = [],
    bits = [],
    uid = 0,
    shake = 0
  let pickup = null,
    nextPickup = 0,
    pickupNumber = 0,
    modifier = ''
  const score = [0, 0],
    kos = [0, 0]
  let round = 1,
    roundWon = false
  const prior = [{}, {}]
  const inputs = [{}, {}],
    sequences = [0, 0]
  function reset() {
    wave++
    status = 'ready'
    const newRound = roundWon
    if (roundWon) {
      round++
      kos.fill(0)
      roundWon = false
    }
    clock = newRound || wave === 1 ? 2.5 : 1.15
    pickup = null
    nextPickup = 42.5
    pickupNumber = 0
    modifier = ['classic', 'bounce', 'split'][(wave - 1) % 3]
    point = -1
    shots = []
    bits = []
    shake = 0
    for (const q of people) {
      const side = (q.slot + wave) % 2 === 1 ? 1 : -1
      Object.assign(q, {
        x: W / 2 - side * 134,
        y: H / 2 + 14,
        dir: side,
        face: 0,
        hp: 200,
        move: false,
        gun: 0,
        kick: 0,
        dashWait: 0,
        inv: 0,
        barrier: false,
        burstTime: 0,
        volley: 0,
      })
      inputs[q.slot] = {}
    }
  }
  reset()
  function controls(slot, i, now) {
    if (phase === 'ended' || i.wave !== wave || (i.seq && i.seq <= sequences[slot])) return
    if (i.seq) sequences[slot] = i.seq
    const q = people[slot]
    if (status !== 'fight') {
      q.lastTap = i.tap || 0
      q.lastDash = i.dash || 0
      return
    }
    const previous = inputs[slot]
    const tap = i.tap || 0
    inputs[slot] = {
      a: i.a || 0,
      tap,
      fire: i.fire,
      dash: i.dash || 0,
      at: now,
      tapAt: tap > (previous.tap || 0) ? now : previous.tapAt,
    }
  }
  function finish(slot, why) {
    phase = 'ended'
    status = 'ended'
    winner = slot
    reason = why
    shots = []
  }
  function endRound(slot) {
    point = slot
    if (slot >= 0 && ++kos[slot] >= targetScore) {
      score[slot]++
      roundWon = true
    }
    shots = []
    status = 'point'
    clock = roundWon ? 1.55 : 1.05
    for (const q of people) q.move = false
  }
  function tick(now, dt) {
    if (phase === 'ended') return
    total += dt
    clock -= dt
    shake = Math.max(0, shake - dt * 10)
    for (const b of bits) {
      b.l -= dt
      if (b.dy) b.y += dt * b.dy
    }
    bits = bits.filter((b) => b.l > 0)
    if (status === 'ready') {
      if (clock <= 0) {
        clock = 45
        status = 'fight'
      }
      return
    }
    if (status === 'point') {
      if (clock <= 0) {
        if (point >= 0 && score[point] >= needed) finish(point, 'score')
        else reset()
      }
      return
    }
    for (const q of people) {
      prior[q.slot].x = q.x
      prior[q.slot].y = q.y
      const i = inputs[q.slot],
        pose = motion.read(q.slot, now)
      q.gun -= dt
      q.burstTime = Math.max(0, q.burstTime - dt)
      q.dashWait = Math.max(0, q.dashWait - dt)
      q.inv = Math.max(0, q.inv - dt)
      q.kick = Math.max(0, q.kick - dt * 10)
      if (pose) {
        q.x = pose.x
        q.y = pose.y
        q.dir = pose.dir
        q.face = pose.face
        q.move = !!(pose.vx || pose.vy)
      } else q.move = false
      q.step += dt
      if (i.at == null || now - i.at > 550) continue
      if (i.dash > q.lastDash) {
        q.lastDash = i.dash
        if (q.dashWait <= 0.04) {
          q.inv = 0.22
          q.dashWait = 2.45
          bits.push({ type: 'ring', x: q.x, y: q.y - 8, c: colors[q.slot], r: 28, l: 0.26, life: 0.26 })
        }
      }
      // A click early in a long reload must not fire on its own half a second later.
      if (q.gun <= 0 && (i.fire || (i.tap > q.lastTap && now - i.tapAt <= 110))) {
        const gun = duelGuns[q.duelGun]
        q.gun = duelDelay(gun, q.burstTime)
        q.volley++
        q.kick = 1
        q.lastTap = i.tap
        q.shotNo++
        const u = Math.cos(i.a),
          v = Math.sin(i.a)
        q.dir = u < 0 ? -1 : 1
        q.face = Math.atan2(v, Math.abs(u))
        const c = colors[q.slot]
        const offsets = duelPattern(gun, modifier, q.volley)
        for (const offset of offsets) {
          const dx = Math.cos(i.a + offset),
            dy = Math.sin(i.a + offset)
          shots.push({
            x: q.x + dx * 6,
            y: q.y + dy * 6,
            vx: dx * gun.speed,
            vy: dy * gun.speed,
            owner: q.slot,
            c,
            id: ++uid,
            fresh: true,
            bounce: (gun.banks || 0) + Number(modifier === 'bounce'),
            splash: gun.splash,
            tier: gun.tier,
            damage: Math.abs(offset) > 0.3 ? Math.ceil(gun.power / 2) : gun.power,
          })
        }
        bits.push({ type: 'flash', x: q.x + u * 12, y: q.y - 10 + v * 12, t: i.a, l: 0.08, c })
      }
    }
    // Pickups are resolved only after both players move. A tie gives both the same boost.
    if (clock <= nextPickup && clock > 1) {
      pickup = {
        x: W / 2,
        y: H / 2 + [14, -71, 87][pickupNumber % 3],
        kind: (pickupNumber + wave) % 2 ? 'guard' : 'burst',
      }
      pickupNumber++
      nextPickup -= 8
    }
    if (pickup) {
      const d = people.map((q) => Math.hypot(q.x - pickup.x, q.y - pickup.y))
      if (Math.min(...d) <= 22) {
        for (const q of people) {
          if (d[q.slot] > Math.min(...d) + 0.01) continue
          const guard = pickup.kind === 'guard',
            c = guard ? '#65ffea' : '#ffbe50'
          if (guard) q.barrier = true
          else q.burstTime = 4
          bits.push(
            { type: 'ring', x: q.x, y: q.y - 9, c, r: 41, l: 0.34, life: 0.34 },
            {
              type: 'txt',
              str: guard ? 'SHIELD!' : 'RAPID FIRE!',
              x: q.x,
              y: q.y - 32,
              c,
              dy: -24,
              l: 0.85,
            },
          )
        }
        pickup = null
      }
    }
    // Resolve both players' shots before deciding a round. A trade is a draw.
    shots = shots.filter((s) => {
      const q = people[1 - s.owner],
        start = s.fresh ? q : prior[q.slot]
      s.fresh = false
      // Split at each wall so a bank shot tests both legs and never cuts the corner.
      let elapsed = 0,
        hit = false,
        outside = false
      while (elapsed < dt) {
        const tx = s.vx ? Math.max(0, ((s.vx > 0 ? W : 0) - s.x) / s.vx) : Infinity
        const ty = s.vy ? Math.max(0, ((s.vy > 0 ? H : 35) - s.y) / s.vy) : Infinity
        const step = Math.min(dt - elapsed, tx, ty)
        const ux = (q.x - start.x) / dt,
          uy = (q.y - start.y) / dt
        const contact = duelContact(
          s.x - start.x - ux * elapsed,
          s.y - start.y - uy * elapsed,
          (s.vx - ux) * step,
          (s.vy - uy) * step,
        )
        const travel = step * Math.min(1, contact)
        s.x += s.vx * travel
        s.y += s.vy * travel
        if (contact <= 1) {
          hit = true
          break
        }
        if (step < tx && step < ty) break
        if (!s.bounce) {
          outside = true
          break
        }
        if (step === tx) s.vx *= -1
        if (step === ty) s.vy *= -1
        elapsed += step
        s.bounce--
        bits.push({ type: 'ring', x: s.x, y: s.y - 8, c: s.c, r: 12, l: 0.16, life: 0.16 })
      }
      // Dashing into an incoming shot sends it back in the player's color.
      if (hit && q.inv > 0 && !s.returned) {
        s.owner = q.slot
        s.c = colors[q.slot]
        s.returned = true
        s.vx *= -1
        s.vy *= -1
        bits.push({ type: 'txt', str: 'PARRY!', x: q.x, y: q.y - 32, c: s.c, dy: -24, l: 0.52 })
        return true
      }
      if (hit && q.inv > 0) {
        bits.push({ type: 'ring', x: s.x, y: s.y - 9, c: colors[q.slot], r: 16, l: 0.16, life: 0.16 })
        return false
      }
      const explode = s.splash && (hit || outside)
      if (explode) bits.push({ type: 'shock', x: s.x, y: s.y - 10, c: s.c, r: s.splash, l: 0.32 })
      if (q.inv <= 0 && (hit || (explode && Math.hypot(s.x - q.x, s.y - q.y) <= s.splash))) {
        const damage = q.barrier ? 0 : Math.ceil(s.damage * (hit ? 1 : 0.5)) * (clock <= 10 ? 2 : 1)
        q.barrier = false
        q.hp = Math.max(0, q.hp - damage)
        shake = 2
        bits.push(
          { type: 'ring', x: q.x, y: q.y - 11, c: s.c, r: 27, l: 0.23, life: 0.23 },
          {
            type: 'txt',
            str: damage ? '−' + damage : 'BLOCK!',
            x: q.x,
            y: q.y - 33,
            dy: -30,
            c: s.c,
            l: 0.55,
          },
        )
        if (!q.hp) bits.push({ type: 'shock', x: q.x, y: q.y - 10, c: s.c, r: 42, l: 0.32 })
        return false
      }
      return !outside
    })
    const [a, b] = people
    if (!a.hp || !b.hp || clock <= 0) endRound(a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1)
  }
  function frame(loading) {
    return {
      serial: ++serial,
      wave,
      t: total,
      total,
      tick: Math.round(total * 1000),
      phase,
      loading,
      stage: 0,
      hard: 0,
      W,
      H,
      duel: {
        modifier,
        pickup: status === 'fight' ? pickup : null,
        status,
        clock: Math.max(0, clock),
        point,
        winner,
        score: [...score],
        kos: [...kos],
        round,
        roundWon,
        rounds,
        targetScore,
        stake,
        reason,
      },
      people: people.map(({ lastTap, ...q }) => q),
      score: 0,
      kills: 0,
      cleared: 0,
      chainTime: 0,
      won: false,
      coins: 0,
      earned: 0,
      night: '',
      shake,
      red: 0,
      packed: 2,
      zs: [],
      drops: [],
      orbs: [],
      danger: [],
      builds: [],
      bits: bits.map((b) => ({ ...b })),
      shots: shots.map((s) => [s.x, s.y, s.vx, s.vy, s.c, s.tier, 0, 0, s.id, 0]),
    }
  }
  return {
    controls,
    tick,
    frame,
    arenaState() {
      return {
        w: W,
        h: H,
        wave,
        play: status === 'fight',
        players: people.map((q) => [q.slot, q.x, q.y, q.hp, q.speed, 2450]),
      }
    },
    remove(slot) {
      if (phase !== 'ended') finish(1 - slot, 'left')
    },
    get status() {
      return status
    },
    get inCombat() {
      return status === 'fight' && (shots.length > 0 || people.some((q) => q.inv > 0 || q.kick > 0.85))
    },
    get phase() {
      return phase
    },
    get wave() {
      return wave
    },
    get active() {
      return false
    },
  }
}
