// Kept identical in the standalone browser and the authoritative arena.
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
