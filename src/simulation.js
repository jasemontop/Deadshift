import { cashValue, cashAdd, cashSub, readCash, cashShort } from './money.mjs'
// One isolated game per Node party. The build inserts the same rules used in solo.
export function createSimulation(roster, options, motion) {
  const { sin, cos, abs, floor, ceil, round, max, min, sqrt, atan2, hypot } = Math
  const TAU = Math.PI * 2,
    white = '#fff7e8',
    sun = '#ffda48'
  const { w: W, h: H, hard } = options
  let stage = options.stage,
    scene = 'play',
    G,
    p,
    sel,
    hitNoise = 0,
    clock = 0,
    win = false,
    quit = false
  const busyScreen = false,
    touch = false,
    drills = Array(5).fill(0)
  // The browser handles audio, tiny particles, account saves and HUD changes.
  function burst() {}
  function resetInput() {}
  function bankTrophies() {}
  function updateHUD() {}
  function creditWave() {}
  function tally() {}
  function account() {
    return p
  }
  function isGuest() {
    return true
  }
  let sounds = []
  function fx(name) {
    if (['boom', 'level', 'goal', 'power', 'gem'].includes(name) && !sounds.includes(name))
      sounds.push(name)
  }

  /* SHARED RULES */

  function makePlayer(row) {
    const sovereign = row.sovereign === true && row.name === 'jasem' && !row.observer
    const id = row.hero === 29 && !sovereign && !row.demon && !row.observer ? 1 : row.hero,
      bonus = heroes[id].bonus,
      hp = 100 + bonus
    return {
      ...initialPlayer(),
      name: row.name,
      sovereign,
      demon: id === 29 && !row.observer,
      energy: sovereign || id === 29 ? 100 : 0,
      slot: row.slot,
      id,
      human: true,
      skin: row.skin,
      hat: row.hat,
      pet: row.pet,
      effect: row.effect,
      aura: row.aura,
      damage: 1 + bonus / 100,
      hp,
      maxhp: hp,
      spent: 0,
      starting: 0,
      buys: Array(8).fill(0),
      ack: 0,
      rx: {},
      lastTap: 0,
      lastCast: 0,
      lastDash: 0,
    }
  }
  G = initialRun(0, 0)
  const everyone = new Map(roster.map((q) => [q.slot, makePlayer(q)]))
  p = G.host = everyone.get(0)
  sel = p.id
  G.coop = true
  G.friends = [...everyone.values()].filter((q) => q !== p)
  G.buys = p.buys
  prepareWave()
  function controls(slot, input, now) {
    const q = everyone.get(slot)
    if (!q || scene === 'ended') return
    if (input.seq && q.sequence >= input.seq) return
    q.sequence = input.seq || q.sequence
    if (input.wave && input.wave !== G.wave) return
    q.rx = input
    q.lastInput = now
    applyGear(q, input)
    if (slot === 0) {
      G.coins = cashSub(cashAdd(q.starting, G.earned), q.spent)
      if (scene === 'rest' && input.wave === G.wave) {
        if (G.wave % 5 === 0 && input.map != null && input.map !== stage) {
          stage = input.map
          G.builds = []
        }
        if (input.advance) {
          scene = 'play'
          prepareWave()
          for (const unit of everyone.values()) {
            unit.rx = {}
            unit.dashWait = 0
          }
        }
      }
    }
  }
  function updateHero(dt) {
    const host = p
    for (const q of everyone.values()) {
      if (q.hp <= 0) {
        const ghost = motion.read(q.slot, clock)
        if (ghost) {
          q.x = ghost.x
          q.y = ghost.y
          q.dir = ghost.dir
        }
        q.lastTap = q.rx.tap || q.lastTap
        q.lastCast = q.rx.cast || q.lastCast
        q.lastDash = q.rx.dash || q.lastDash
        continue
      }
      const i = clock - q.lastInput < 650 ? q.rx : {}
      q.gun -= dt
      q.dashWait -= dt
      q.inv -= dt
      q.dash -= dt
      q.kick = max(0, q.kick - 9 * dt)
      const pose = motion.read(q.slot, clock)
      if (pose) {
        q.x = pose.x
        q.y = pose.y
        q.dir = pose.dir
        q.face = pose.face
        q.move = !!(pose.vx || pose.vy)
      } else q.move = false
      if (i.dash > q.lastDash) {
        q.lastDash = i.dash
        if (q.dashWait <= 0.075) {
          q.dash = 0.17
          q.inv = max(q.inv, 0.31)
          q.dashWait = 2.45 - 0.15 * (q.skills?.[4] || 0)
          circleFX(q.x, q.y, 24, heroes[q.id].color)
        }
      }
      q.step += dt * (q.move ? 1.04 : 0.88)
      try {
        p = q
        sel = q.id
        if (sel === 29) channelGate(i.gate === true)
        else if (i.cast > q.lastCast) {
          q.lastCast = i.cast
          castSpecial()
        }
        if (q.gun <= 0 && (i.fire || i.tap > q.lastTap)) {
          q.lastTap = i.tap
          shoot(i.a || 0)
        }
        pulseSpecial(dt)
      } finally {
        p = host
        sel = p.id
      }
    }
    stepBuilds(dt)
    assistPets(dt)
  }
  function endWave() {
    settleWave()
    scene = 'rest'
  }
  function finish(v = false, leave = false) {
    scene = 'ended'
    win = v
    quit = leave
  }
  function specialClock() {
    return clock
  }
  function tick(now, dt) {
    clock = now
    for (const q of everyone.values()) tickSpecialClock(q, now)
    if (scene === 'play') update(dt)
    else if (scene === 'rest') {
      G.total += dt
      G.toastT -= dt
      animateParticles(dt)
    }
  }
  function frame(loading) {
    const data = worldFrame(win, quit, loading)
    data.sounds = sounds
    sounds = []
    return data
  }
  function addOwner(row) {
    if (scene === 'ended' || everyone.has(4) || row.slot !== 4) return false
    const unit = makePlayer(row)
    const near = [...everyone.values()].find((q) => q.hp > 0) || p
    unit.x = clamp(near.x + (near.x < W / 2 ? 42 : -42), 22, W - 22)
    unit.y = near.y
    if (row.observer) Object.assign(unit, { observer: true, ghost: true, hp: 0, pet: 0, energy: 0 })
    unit.inv = 2.4
    everyone.set(4, unit)
    G.friends.push(unit)
    notice(row.observer ? 'jasem is spectating' : 'jasem joined the match')
    return true
  }
  function remove(slot) {
    if (!slot) {
      finish(G.cleared === 20 && scene === 'rest', true)
      return
    }
    if (slot === 4) notice('jasem left the match')
    everyone.delete(slot)
    G.friends = G.friends.filter((q) => q.slot !== slot)
    motion.remove(slot)
  }
  return {
    controls,
    tick,
    frame,
    remove,
    addOwner,
    arenaState,
    finish,
    extraHorde,
    grantCoins(slot, amount) {
      const q = everyone.get(slot)
      if (!q || scene === 'ended' || readCash(amount) === null || amount < 1) return false
      q.starting = cashAdd(q.starting, amount)
      if (slot === 0) G.coins = cashAdd(G.coins, amount)
      return true
    },
    get phase() {
      return scene
    },
    get wave() {
      return G.wave
    },
    get active() {
      return scene === 'play' && !G.won
    },
  }
}
