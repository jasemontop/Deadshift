// Kept identical in the standalone browser and the authoritative arena.
export const duelColors = ['#ffda58', '#63efff']
export const duelGuns = [
  {
    name: 'Pulse',
    tier: 1,
    power: 20,
    speed: 345,
    delay: 0.24,
    spread: [0],
    tip: 'Steady fire • Good at any range',
  },
  {
    name: 'Scatter',
    tier: 3,
    power: 10,
    speed: 325,
    delay: 0.56,
    spread: [0, -0.12, 0.12, -0.24, 0.24],
    tip: 'Five pellets • Get close for all five hits',
  },
  {
    name: 'Railgun',
    tier: 7,
    power: 43,
    speed: 715,
    delay: 0.66,
    spread: [0],
    tip: 'Fast, heavy shots • Aim between reloads',
  },
  {
    name: 'Ricochet',
    tier: 5,
    power: 11,
    speed: 390,
    delay: 0.14,
    spread: [0],
    banks: 1,
    tip: 'Rapid fire • Bank shots off one wall',
  },
  {
    name: 'Flare',
    tier: 9,
    power: 32,
    speed: 265,
    delay: 0.48,
    spread: [0],
    splash: 46,
    tip: 'Explodes on hits or walls • Half damage nearby',
  },
]
export function duelPattern(gun, modifier, volley) {
  return modifier === 'split' && volley % 3 === 0 ? [...gun.spread, -0.32, 0.32] : gun.spread
}
export function duelDelay(gun, boost) {
  return gun.delay * (boost > 0 ? 0.56 : 1)
}

// Sweep the projectile against a moving capsule. Positions use feet as the
// origin and bullets are drawn 9 px higher. Hats and auras don't affect hits.
// Return the first contact along this segment, or Infinity for a miss.
export function duelContact(x, y, dx, dy) {
  const radius = 15,
    height = 14
  if (x * x + Math.max(0, y, -height - y) ** 2 <= radius * radius) return 0
  const speed2 = dx * dx + dy * dy
  if (!speed2) return Infinity
  let hit = Infinity
  if (dx) {
    const side = ((dx > 0 ? -radius : radius) - x) / dx
    const h = y + side * dy
    if (side >= 0 && side <= 1 && h >= -height && h <= 0) hit = side
  }
  for (let i = 0; i <= height; i += height) {
    const v = y + i,
      dot = x * dx + v * dy
    if (dot >= 0) continue
    const disc = dot * dot - speed2 * (x * x + v * v - radius * radius)
    if (disc < 0) continue
    const t = (-dot - Math.sqrt(disc)) / speed2
    if (t >= 0 && t <= 1) hit = Math.min(hit, t)
  }
  return hit
}
