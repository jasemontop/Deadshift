// Amounts on the wire stay numbers for existing clients while they are safe.
// Beyond that, canonical decimal strings preserve every coin through JSON.
export function cashValue(value) {
  const x = BigInt(value)
  return x <= 9007199254740991n && x >= -9007199254740991n ? Number(x) : x.toString()
}
export function cashAdd(a, b) {
  if (typeof a === 'number' && typeof b === 'number' && Number.isSafeInteger(a + b)) return a + b
  return cashValue(BigInt(a) + BigInt(b))
}
export function cashSub(a, b) {
  if (typeof a === 'number' && typeof b === 'number' && Number.isSafeInteger(a - b)) return a - b
  return cashValue(BigInt(a) - BigInt(b))
}
export function readCash(input) {
  if (typeof input === 'number') return Number.isSafeInteger(input) && input >= 0 ? input : null
  if (typeof input !== 'string') return null
  const m = /^(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?\s*([kmbtq]?)$/i.exec(input.trim())
  if (!m) return null
  const shift = ['', 'k', 'm', 'b', 't', 'q'].indexOf(m[3].toLowerCase()) * 3
  const fraction = (m[2] || '').replace(/0+$/, '')
  if (fraction.length > shift) return null
  return cashValue(m[1].replaceAll(',', '') + fraction.padEnd(shift, '0'))
}
export function cashShort(v) {
  const s = String(v)
  if (!/^\d{4,}$/.test(s)) return s
  const group = Math.floor((s.length - 1) / 3)
  const head = s.length - group * 3
  const rest = s.slice(head, head + 2).replace(/0+$/, '')
  return (
    s.slice(0, head) +
    (rest ? '.' + rest : '') +
    (['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'][group] || 'e' + group * 3)
  )
}
// Lifetime XP thresholds are shared by the game and both score backends.
export function playerLevel(xp = 0) {
  return 1 + Math.floor((Math.sqrt(36100 + 40 * Math.max(0, Number(xp) || 0)) - 190) / 20)
}
