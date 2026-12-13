// Original sixteen-bar lobby theme. Schedule short steps against the audio
// clock so game frame rate never determines the tempo.
mixer.music ??= 40
mixer.volume ??= 76
mixer.shots ??= 68
mixer.voices ??= true
mixer.zombies ??= 52
let nextBeat = 0,
  beat = 0,
  songBus = null,
  wasPlaying = false
function lobbyScore() {
  const play =
    ac && sound && scene === 'home' && mixer.music > 0 && !document.hidden && ac.state === 'running'
  if (!play) {
    if (wasPlaying && songBus) {
      songBus.gain.setTargetAtTime(0, ac.currentTime, 0.06)
      nextBeat = 0
    }
    wasPlaying = false
    return
  }
  if (!songBus) {
    songBus = ac.createGain()
    songBus.connect(master)
    songBus.gain.value = 0
  }
  if (!wasPlaying || songBus.vol !== mixer.music) {
    songBus.gain.cancelScheduledValues(ac.currentTime)
    songBus.vol = mixer.music
    songBus.gain.setTargetAtTime(mixer.music / 100, ac.currentTime, 0.12)
  }
  wasPlaying = true
  const step = 60 / 102 / 4
  if (nextBeat < ac.currentTime) nextBeat = ac.currentTime + 0.02
  const progression = [45, 41, 48, 43, 45, 41, 38, 40, 45, 48, 41, 43, 38, 41, 43, 40]
  const leads = [
    [12, null, 19, null, 24, null, null, 22, 19, null, 15, null, null, 19, null, null],
    [null, null, 12, 16, 19, null, 24, null, null, 19, null, 16, 14, null, null, null],
    [19, null, null, null, 12, null, 16, null, 19, null, null, 24, 26, null, 24, null],
    [12, null, 19, null, null, null, 16, null, 12, null, null, null, null, null, null, null],
  ]
  while (nextBeat < ac.currentTime + 0.095) {
    const n = beat % 16,
      bar = floor(beat / 16) % 16,
      root = progression[bar],
      third = [45, 38].includes(root) ? 3 : 4
    function note(midi, len, volume, type = 'triangle', delay = 0) {
      const osc = ac.createOscillator(),
        amp = ac.createGain(),
        t = nextBeat + delay
      osc.type = type
      osc.frequency.value = 440 * 2 ** ((midi - 69) / 12)
      if (type === 'sine' && midi === 40) osc.frequency.exponentialRampToValueAtTime(39, t + 0.096)
      amp.gain.setValueAtTime(0.0001, t)
      amp.gain.linearRampToValueAtTime(volume, t + 0.012)
      amp.gain.exponentialRampToValueAtTime(0.0001, t + len)
      osc.connect(amp)
      amp.connect(songBus)
      osc.start(t)
      osc.stop(t + len + 0.01)
    }
    if ([0, 6, 8, 14].includes(n)) note(root + (n === 14 ? 7 : 0), 0.56, 0.22)
    if (n % 4 === 2) note(root + 12 + [0, third, 7, third][floor(n / 4)], 0.28, 0.038, 'square')
    if (n === 0 || n === 8 || (n === 11 && bar % 2)) note(40, 0.22, 0.26, 'sine')
    if (n % 4 === 2 || n % 8 === 4) {
      const hi = ac.createBufferSource(),
        a = ac.createGain(),
        filter = ac.createBiquadFilter()
      hi.buffer = noise
      filter.type = 'highpass'
      filter.frequency.value = n % 8 === 4 ? 1900 : 7200
      a.gain.setValueAtTime(n % 8 === 4 ? 0.078 : 0.034, nextBeat)
      a.gain.exponentialRampToValueAtTime(0.0001, nextBeat + 0.092)
      hi.connect(filter)
      filter.connect(a)
      a.connect(songBus)
      hi.start(nextBeat, 0, 0.1)
    }
    let m = leads[bar % 4][n]
    if (m != null && bar !== 7) {
      if (m === 16 || m === 15) m = 12 + third
      note(root + m, 0.48, 0.086)
      note(root + m + 12, 0.36, 0.025, 'sine', 0.19)
    }
    nextBeat += step
    beat = (beat + 1) % 256
  }
}
document.addEventListener('visibilitychange', lobbyScore)
function ambientMap() {
  const palette = ['#ffa75f', '#80edff', '#fc4e76', '#b8f6ff', '#c2ff6b', '#ff7926']
  const c = palette[stage]
  for (let j = 0; j < 8; j++) {
    let x = j % 2 ? W - 10 : 9,
      y = 58 + (floor(j / 2) * (H - 91)) / 3
    const a = 0.54 + 0.33 * sin(time * 2.8 + j)
    ctx.globalAlpha = a
    glow(x, y, 14, c + 'a4')
    box(x - 2, y - 1, 5, 3, c)
    box(x - 1, y, 3, 1, white)
  }
  ctx.globalAlpha = 1
  for (let k = 0; k < 20; k++) {
    const t = (time * 0.13 + k * 0.45) % 1
    let x = (W + k * 155 + sin(k + time * 0.6) * 16) % W,
      y = H - t * (H - 32)
    ctx.globalAlpha = 0.62 * sin(t * 3.14159)
    if (stage === 0) box(x, y, 2, 2, c)
    if (stage === 1) ring(k % 2 ? 6 : W - 7, y, 2 + t * 3, c)
    if (stage === 2) line(x, y, x + 6, y, c)
    if (stage === 3 || stage === 4 || stage === 5) star(x, y, (k % 2) + 1, c)
  }
  ctx.globalAlpha = 1
}
