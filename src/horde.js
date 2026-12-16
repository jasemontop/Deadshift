/* SIM START */
function isBoss(i) {
  return i >= 6 && i <= 9
}
const groups = [
  [1, 0, 0, 0, 1, 0, 0],
  [0, 1, 10, 0],
  [1, 10, 0, 2],
  [3, 2, 1, 0],
  [1, 10, 5, 0, 0, 3],
  [11, 1, 0, 5, 2],
  [4, 1, 2, 12, 0],
  [0, 13, 10, 5, 3],
  [1, 11, 14, 2, 0],
]
const mutations = [
  ['Crossfire', [2, 15, 1, 2, 0]],
  ['Runaway pack', [10, 1, 10, 11, 0]],
  ['First responders', [12, 3, 0, 1, 4]],
  ['Breach', [13, 3, 5, 4, 1]],
  ['Afterimage', [14, 11, 1, 0, 2]],
  ['Echo swarm', [4, 16, 10, 1, 2]],
  ['Static storm', [15, 17, 10, 0, 2]],
  ['Rush hour', [1, 10, 10, 11, 1, 0, 3]],
  ['Med squad', [12, 1, 3, 5, 1, 0]],
  ['Blink swarm', [14, 0, 14, 10, 5, 1]],
  ['Demolition crew', [13, 11, 13, 0, 1, 3]],
  ['Long range', [2, 15, 0, 17, 1, 10]],
]
function specialMove(z, a, d, s, dt) {
  let i = z.id
  if (i === 10) a += sin(z.walk * 0.72) * 0.94
  if (i === 11) {
    if (z.timer <= 0 && d < 175) {
      z.timer = 3.1
      z.wind = 0.53
      z.tx = cos(a)
      z.ty = sin(a)
      hazard(z.x, z.y, 7, 0.53, z.d, 'charge', { z, tx: z.tx, ty: z.ty })
    }
  }
  if (i === 12 && z.timer <= 0) {
    z.timer = 2.8
    circleFX(z.x, z.y, 84, '#7afdaf')
    for (let o of G.zs)
      if (o !== z && o.hp > 0 && !o.boss && !o.nest && near(o, z, 84) && o.hp < o.maxhp) {
        o.hp = min(o.maxhp, o.hp + o.maxhp * 0.3)
        textPop(o.x, o.y - 29, '+', '#87ff75')
      }
  }
  if (i === 13) {
    let best = 180
    for (let b of G.builds)
      if (b.hp > 0 && dist(z, b) < best) {
        a = angle(z, b)
        best = dist(z, b)
      }
  }
  if (i === 14) {
    if (!z.warp && z.timer <= 0 && d > 74) {
      z.warp = {
        x: clamp(p.x + sin(z.walk) * 75, 28, W - 24),
        y: clamp(p.y + cos(z.walk) * 75, 65, H - 29),
      }
      z.timer = 0.74
    }
    if (z.warp) {
      s = 0
      if (z.timer <= 0) {
        burst(z.x, z.y, '#76cbff')
        Object.assign(z, z.warp)
        z.warp = null
        z.timer = 3.6
        burst(z.x, z.y, '#ef9bff')
      }
    }
  }
  if (i === 15 && d < 175) {
    s = d < 80 ? -16 : 0
    if (z.timer <= 0) {
      for (let k = -1; k <= 1; k++) spit(z, a + k * 0.28, 108)
      z.timer = 2.35
    }
  }
  if (i === 16 && z.timer <= 0) {
    z.timer = 4.8
    if (G.zs.length < 49) {
      for (let f of [-1, 1]) spawn(1, z.x + 15 * f, z.y, false, true)
      circleFX(z.x, z.y, 34, '#cc7dff')
    }
  }
  if (i === 17 && z.timer <= 0 && d < 182) {
    z.timer = 3.15
    hazard(p.x, p.y, 32, 1.06, z.d)
    z.wind = 0.38
  }
  return [a, s]
}
/* SIM END */
function specialLook(id, f, c) {
  if (id === 10) {
    for (let t of [-1, 1]) {
      line(-4, -11, -12, -14 + 2 * t, '#ffd550', 2)
      box(-11, -10, 4, 2, '#fef38a')
    }
    box(-7, -9, 16, 2, '#f24939')
  }
  if (id === 11) {
    poly('#21254c', -9, -8, -8, -16, 2, -19, 10, -14, 10, -8)
    line(-6, -14, 6, -14, c, 2)
    box(-8, -8, 17, 5, '#25375c')
    box(-2, -7, 11, 2, '#ff6147')
  }
  if (id === 12) {
    box(-6, -17, 14, 7, '#fff4de')
    box(-1, -18, 3, 8, '#dc3754')
    box(-3, -15, 7, 3, '#dc3754')
    box(-8, -10, 17, 1, '#258267')
  }
  if (id === 13) {
    oval(0, -12, 9, 5, '#ed7e29')
    box(-10, -10, 21, 3, '#ffbd39')
    box(-3, -17, 7, 6, '#35334f')
    box(-2, -16, 5, 4, '#fff598')
    box(-10, -6, 4, 5, '#30344d')
  }
  if (id === 14) {
    for (let t of [-1, 1]) line(6 * t, -10, 10 * t, -17 - (f % 3), c, 2)
    box(-7, -9, 16, 1, '#d8ffff')
    box(-3, -5, 12, 1, '#6cefff')
  }
  if (id === 15) {
    for (let k = 0; k < 3; k++) {
      oval(-6 + 5 * k, -14, 3, 3, '#1a4761')
      oval(-6 + 5 * k, -15, 2, 2, c)
    }
    box(-7, -3, 16, 5, '#3d295e')
    for (let u = 1; u < 8; u += 3) box(u, -2, 2, 3, '#fc6cca')
  }
  if (id === 16) {
    for (let k = 0; k < 4; k++) box(-8 + k * 4, -16 - (k % 2) * 2, 3, 7, '#f577e5')
    box(-8, -12, 17, 3, '#5c397e')
    box(-7, -3, 15, 5, '#28213f')
    box(-2, -2, 7, 3, c)
  }
  if (id === 17) {
    oval(1, -17 + round(sin(f)), 8, 2, c)
    oval(1, -17 + round(sin(f)), 6, 1, '#541436')
    box(-6, -8, 14, 2, '#541436')
    star(2, -10, 3, '#ffe274')
  }
}
