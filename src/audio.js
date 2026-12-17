// All voice clips ship in the game. See voices/CREDITS.md for the sources.
const recordings = 'VOICE_BANK'
let ac,
  master,
  gunBus,
  voiceBus,
  noise,
  lastAudio = {},
  voiceBuffers = [],
  voicePreview = 0
const mixer = (saved.mixer ??= { volume: 76, shots: 68, zombies: 52, voices: true })
const playingVoices = new Set()
function applyMix() {
  if (!master) return
  const ramp = (node, value) => {
    node.gain.cancelScheduledValues(ac.currentTime)
    node.gain.setTargetAtTime(value, ac.currentTime, 0.012)
  }
  ramp(master, sound ? mixer.volume * 0.0058 : 0)
  ramp(gunBus, mixer.shots * 0.012)
  ramp(voiceBus, mixer.voices ? mixer.zombies * 0.0078 : 0)
  if (!sound || !mixer.voices) stopVoices()
}
function prepareAudio() {
  if (!sound) return
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)()
      let limiter = ac.createDynamicsCompressor()
      limiter.threshold.value = -17
      limiter.ratio.value = 5
      master = ac.createGain()
      master.connect(limiter)
      limiter.connect(ac.destination)
      gunBus = ac.createGain()
      gunBus.connect(master)
      voiceBus = ac.createGain()
      voiceBus.connect(master)
      applyMix()
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate)
      let samples = noise.getChannelData(0)
      // Short, band-limited bursts give the arcade shots their percussive edge.
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      // Keep the first interaction responsive, especially on tablets.
      const warm = () => {
        for (const i of [0, 1, 18, 19]) decodeVoice(i)
      }
      if (window.requestIdleCallback) window.requestIdleCallback(warm, { timeout: 850 })
      else setTimeout(warm, 160)
    }
    if (ac.state === 'suspended' || ac.state === 'interrupted')
      ac.resume()
        .then(lobbyScore)
        .catch(() => {})
  } catch {}
}
function wakeMusic() {
  if (!sound || document.hidden) return
  prepareAudio()
  if (ac?.state === 'running' && scene === 'home' && !wasPlaying) lobbyScore()
}
for (const event of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'])
  document.addEventListener(event, wakeMusic, { capture: true, passive: true })
document.addEventListener('visibilitychange', () => {
  if (ac && !document.hidden) wakeMusic()
})
window.addEventListener('pageshow', () => {
  if (ac) wakeMusic()
})
function stopVoices() {
  for (let s of playingVoices) {
    try {
      s.stop(ac.currentTime + 0.025)
    } catch {}
  }
  playingVoices.clear()
}
// Signature recording, two alternate takes and a pitch range for each enemy.
const voices = [
  [0, 18, 19, 0.96],
  [1, 20, 21, 1.13],
  [2, 15, 23, 0.91],
  [3, 18, 6, 0.78],
  [4, 2, 19, 0.9],
  [5, 23, 8, 0.93],
  [6, 3, 18, 0.69],
  [7, 11, 3, 0.72],
  [8, 22, 5, 0.78],
  [9, 6, 0, 0.76],
  [10, 1, 20, 1.21],
  [11, 21, 7, 0.96],
  [12, 0, 9, 1.02],
  [13, 7, 4, 0.85],
  [14, 1, 10, 1.06],
  [15, 5, 22, 1.09],
  [16, 3, 12, 0.87],
  [17, 23, 9, 0.91],
]
function decodeVoice(i) {
  if (voiceBuffers[i]) return voiceBuffers[i]
  const binary = atob(recordings[i]),
    bytes = new Uint8Array(binary.length)
  for (let j = 0; j < binary.length; j++) bytes[j] = binary.charCodeAt(j)
  return (voiceBuffers[i] = ac.decodeAudioData(bytes.buffer).catch(() => null))
}
async function voiceClip(index, rate, level, pan, preview = false, limit = 5) {
  const owner = G
  if (!sound || !ac || !mixer.voices || !mixer.zombies) return
  let buffer = await decodeVoice(index)
  if (
    !buffer ||
    !sound ||
    !mixer.voices ||
    !mixer.zombies ||
    (!preview && (scene !== 'play' || owner !== G || G.won)) ||
    playingVoices.size >= limit
  )
    return
  let s = ac.createBufferSource(),
    gain = ac.createGain()
  s.buffer = buffer
  s.playbackRate.value = rate
  let t = ac.currentTime,
    len = buffer.duration / rate
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(level, t + 0.046)
  gain.gain.setValueAtTime(level, t + max(0.05, len - 0.125))
  gain.gain.linearRampToValueAtTime(0, t + len)
  s.connect(gain)
  if (ac.createStereoPanner) {
    let stereo = ac.createStereoPanner()
    stereo.pan.value = pan
    gain.connect(stereo)
    stereo.connect(voiceBus)
  } else gain.connect(voiceBus)
  playingVoices.add(s)
  s.onended = () => playingVoices.delete(s)
  s.start()
}
function zombieVoices() {
  if (
    scene !== 'play' ||
    G.won ||
    !sound ||
    !mixer.voices ||
    !mixer.zombies ||
    !ac ||
    ac.state !== 'running'
  )
    return
  if (G.voiceWave !== G.wave) {
    G.voiceWave = G.wave
    G.lastCall = -10
    G.callGap = 1
    G.voices = new Map()
    G.listenAt = 0.12
    G.recentVoices = []
  }
  if (G.t < G.listenAt || playingVoices.size >= 5) return
  G.listenAt = G.t + 0.07
  let best = -Infinity,
    source,
    crowd = 0
  for (let z of G.zs) {
    if (z.hp <= 0 || z.freeze > 0 || !voices[z.id]) continue
    let distToPlayer = dist(p, z)
    crowd += clamp(1.25 - distToPlayer / 470, 0.38, 1)
    let channel = G.voices.get(z.uid)
    if (!channel) {
      channel = { next: G.t + rand(0.025, 0.39), rate: voices[z.id][3] * rand(0.91, 1.07), count: 0 }
      G.voices.set(z.uid, channel)
    }
    if (G.t < channel.next) continue

    let weight =
      (z.boss ? 1.7 : 0) +
      (z.lunge > 0 ? 0.36 : 0) +
      (channel.count === 0 ? 0.27 : 0) +
      rand(0.3) -
      distToPlayer / 200
    if (weight > best) {
      source = { z, channel, distToPlayer }
      best = weight
    }
  }
  // Alternate nearby voices with the quieter horde around them.
  const layers = min(5, 1 + ceil(crowd / 10))
  const gap = (0.13 + 4.6 / (crowd + 1.15)) * G.callGap
  if (!source || playingVoices.size >= layers || G.t - G.lastCall < gap) return
  let { z, channel, distToPlayer } = source
  let set = voices[z.id].slice(0, 3)
  let fresh = set.filter((i) => !G.recentVoices.includes(i))
  let clip =
    channel.count === 0 && fresh.includes(z.id)
      ? z.id
      : one(fresh.length ? fresh : set.filter((n) => n !== G.recentVoices[0]))
  let level =
    ((z.boss ? 1.16 : 1) * clamp(1.15 - distToPlayer / 300, 0.24, 1)) / sqrt(1 + 0.58 * playingVoices.size)
  voiceClip(
    clip,
    channel.rate * rand(0.96, 1.045),
    level,
    clamp((z.x - p.x) / 205, -0.76, 0.76),
    false,
    layers,
  )
  G.recentVoices = [clip, ...G.recentVoices.slice(0, 3)]
  channel.next = G.t + rand(3.1, 5.1)
  channel.count++
  // Recheck often so new arrivals can immediately speed up a quiet wave.
  G.lastCall = G.t
  G.callGap = rand(0.76, 1.24)
}
// Pitch steps, tail length, wave shape, noise color and level, in weapon order.
// The three starter attacks have their own sounds before the first upgrade.
const shotSounds = {
  shot0: [[630, 470, 315, 213, 158], 0.155, 'sine', 2900, 0.047],
  shot1: [[345, 224, 154, 99], 0.089, 'triangle', 1950, 0.118],
  shot2: [[535, 333, 414, 230, 157], 0.158, 'triangle', 3200, 0.078],
  bubble: [[197, 258, 369, 545, 312], 0.115, 'sine', 2090, 0.052],
  bloom: [[464, 349, 554, 698, 360], 0.168, 'triangle', 3030, 0.082],
  helix: [[384, 512, 350, 456, 252], 0.117, 'sine', 2260, 0.079],
  fence: [[212, 318, 424, 636, 318], 0.177, 'triangle', 2440, 0.085],
  fault: [[262, 165, 124, 98, 73, 48], 0.228, 'triangle', 1070, 0.189],
  crescent: [[395, 592, 790, 528, 264], 0.16, 'triangle', 2400, 0.074],
  echoGun: [[293, 146, 370, 185, 293, 146], 0.24, 'sine', 1990, 0.102],
  crossfire: [[330, 440, 660, 220, 110], 0.18, 'triangle', 2540, 0.093],
  meteor: [[557, 330, 174, 110, 55, 44], 0.27, 'triangle', 1310, 0.151],
  loom: [[392, 494, 587, 784, 988, 587], 0.227, 'sine', 3300, 0.064],
  tier1: [[390, 258, 198, 138], 0.105, 'triangle', 2170, 0.094],
  tier2: [[239, 154, 103, 77], 0.158, 'square', 1390, 0.22],
  tier3: [[492, 598, 323, 230, 157], 0.132, 'triangle', 3100, 0.09],
  tier4: [[597, 411, 272, 174, 97, 65], 0.218, 'triangle', 1970, 0.145],
  tier5: [[236, 193, 121, 84, 61], 0.204, 'triangle', 1090, 0.205],
  tier6: [[498, 376, 301, 246, 184], 0.135, 'sine', 2600, 0.09],
  tier7: [[359, 235, 152, 112], 0.075, 'triangle', 2030, 0.11],
  tier8: [[183, 254, 151, 103, 78, 54], 0.2, 'triangle', 1040, 0.15],
}
function fx(name) {
  if (!sound || !ac || ac.state !== 'running') return
  let t = ac.currentTime,
    firing = !!shotSounds[name],
    tag = firing ? 'shot' : name
  let cool = firing ? 0.056 : { pop: 0.14, boom: 0.16, coin: 0.5, level: 0.28, gem: 0.25 }[name] || 0.04
  if (lastAudio[tag] != null && t - lastAudio[tag] < cool) return
  lastAudio[tag] = t
  function shape(node, l, v, delay = 0, attack = 0.004) {
    let out = ac.createGain(),
      a = t + delay
    out.gain.setValueAtTime(0.0001, a)
    out.gain.exponentialRampToValueAtTime(v, a + attack)
    out.gain.exponentialRampToValueAtTime(0.0001, a + l)
    node.connect(out)
    out.connect(firing ? gunBus : master)
  }
  function tone(f, end, l, v, type = 'sine', delay = 0) {
    let src = ac.createOscillator()
    src.type = type
    src.frequency.setValueAtTime(f, t + delay)
    src.frequency.exponentialRampToValueAtTime(end, t + delay + l)
    shape(src, l, v, delay)
    src.start(t + delay)
    src.stop(t + delay + l)
  }
  function hiss(f, end, l, v, delay = 0) {
    let src = ac.createBufferSource(),
      filter = ac.createBiquadFilter()
    src.buffer = noise
    filter.type = 'bandpass'
    filter.Q.value = 0.65
    filter.frequency.setValueAtTime(f, t + delay)
    filter.frequency.exponentialRampToValueAtTime(end, t + delay + l)
    src.connect(filter)
    shape(filter, l, v, delay)
    src.start(t + delay, rand(0, 0.4), l)
  }
  if (firing) {
    if (mixer.shots === 0) return
    let [notes, duration, type, color, grain] = shotSounds[name]
    let pitch = rand(0.959, 1.042),
      v = rand(0.94, 1.04),
      heavy = duration > 0.15 && name.startsWith('tier')
    function chip(delay, ratio, level) {
      let src = ac.createOscillator(),
        amp = ac.createGain(),
        low = ac.createBiquadFilter()
      src.type = type
      low.type = 'lowpass'
      low.frequency.value = type === 'square' ? 1400 : 3400
      let at = t + delay
      notes.forEach((f, i) =>
        src.frequency.setValueAtTime(f * ratio * pitch, at + (duration * 0.77 * i) / notes.length),
      )
      amp.gain.setValueAtTime(0, at)
      amp.gain.linearRampToValueAtTime(level * v, at + 0.003)
      amp.gain.exponentialRampToValueAtTime(level * 0.42, at + duration * 0.37)
      amp.gain.linearRampToValueAtTime(0, at + duration)
      src.connect(low)
      low.connect(amp)
      amp.connect(gunBus)
      src.start(at)
      src.stop(at + duration + 0.005)
    }
    chip(0, 1, type === 'square' ? 0.075 : type === 'sine' ? 0.117 : 0.175)
    if (name === 'tier1') chip(0.033, 1.25, 0.069)
    if (name === 'tier6') chip(0.01, 1.5, 0.065)
    if (name === 'shot0' || name === 'shot2' || name === 'tier3') chip(0.016, 0.505, 0.074)
    hiss(color * pitch, 480, heavy ? 0.145 : 0.076, grain * 1.5)
    tone(heavy ? 144 : 176, heavy ? 46 : 78, heavy ? 0.238 : 0.093, heavy ? 0.305 : 0.144, 'sine')
    return
  }
  if (name === 'bang') {
    // Original bass hit with a short attack and a descending, reverberant tail.
    // It goes through the same mute, master gain and limiter as every other sound.
    tone(220, 47, 0.19, 0.57, 'triangle')
    tone(87, 35, 1.6, 0.95)
    tone(129, 57, 1.04, 0.47, 'triangle', 0.021)
    hiss(1600, 115, 0.55, 0.58)
    for (let i = 1; i <= 4; i++) {
      tone(86, 32, 1.2, 0.4 / i, 'sine', 0.13 * i)
      hiss(440, 80, 0.88, 0.23 / i, 0.12 * i)
    }
    return
  }
  if (name === 'boom' || name === 'power') {
    tone(126, 27, 0.53, 0.32)
    hiss(1150, 125, 0.46, 0.39)
    return
  }
  if (name === 'dash') {
    hiss(850, 2600, 0.24, 0.21)
    return
  }
  if (name === 'pop' || name === 'hurt') {
    hiss(980, 120, 0.2, 0.17)
    tone(name === 'pop' ? rand(121, 166) : 101, 41, 0.17, name === 'pop' ? 0.081 : 0.24, 'triangle')
    return
  }
  if (name === 'deny') {
    tone(180, 109, 0.14, 0.12)
    return
  }
  let notes = {
    goal: [392, 494, 587, 784],
    start: [294, 440],
    end: [330, 262, 196, 130],
    level: [392, 587, 784],
    coin: one([
      [523, 659],
      [659, 784],
      [587, 740],
      [494, 622],
    ]),
    gem: [650, 780],
  }[name] || [420, 594]
  notes.forEach((f, i) => tone(f, f * 0.985, 0.22, name === 'coin' ? 0.034 : 0.091, 'sine', i * 0.065))
}
function soundSettings(back = closeModal) {
  let rows = [
    ['volume', 'Game volume'],
    ['music', 'Lobby music'],
    ['shots', 'Gun sounds'],
    ['zombies', 'Zombie voices'],
  ]
  modal(
    '<h1>SETTINGS</h1><div class="stack" id="mixer"><div class="stat">Reduce effects <button class="pixel mode" id="lowFX"></button></div><div class="stat">Game audio<button class="pixel mode" id="masterToggle"></button></div>' +
      rows
        .map(
          ([key, label]) =>
            '<div class="mixrow"><div class="row"><label for="mix-' +
            key +
            '">' +
            label +
            '</label><em id="read-' +
            key +
            '"></em>' +
            (key === 'zombies' ? '<button class="pixel mode" id="groanToggle"></button>' : '') +
            '</div><input type="range" id="mix-' +
            key +
            '" min="0" max="100" step="1" value="' +
            mixer[key] +
            '"></div>',
        )
        .join('') +
      '<div class="row"><button class="pixel" id="hearGun">Test shot</button><button class="pixel" id="hearVoice">Test groan</button></div><small id="netStatus">' +
      netStatus() +
      '</small><button class="pixel gold" id="soundDone">DONE</button>' +
      (accountReady && inTown() && !party
        ? '<button class="pixel" id="accountBtn">Account & log out</button>'
        : '') +
      '</div>',
    back,
  )
  if ($('accountBtn')) $('accountBtn').onclick = playerAccount
  function sync() {
    for (let [id, on] of [
      ['lowFX', reducedFX],
      ['masterToggle', sound],
      ['groanToggle', mixer.voices],
    ]) {
      let button = $(id)
      button.textContent = on ? 'ON' : 'OFF'
      button.classList.toggle('active', on)
      button.setAttribute('aria-pressed', on)
    }
    for (let [key] of rows) {
      $('read-' + key).textContent = mixer[key] + '%'
      $('mix-' + key).style.setProperty('--meter', mixer[key] + '%')
      $('mix-' + key).disabled = !sound || (key === 'zombies' && !mixer.voices)
    }
    $('hearGun').disabled = !sound || !mixer.shots || !mixer.volume
    $('hearVoice').disabled = !sound || !mixer.voices || !mixer.zombies || !mixer.volume
    saved.sound = sound
    applyMix()
    save()
  }
  for (let [key] of rows)
    $('mix-' + key).oninput = (e) => {
      mixer[key] = +e.target.value
      sync()
    }
  $('lowFX').onclick = () => {
    reducedFX = !reducedFX
    try {
      localStorage.setItem('deadshiftLowFx', reducedFX ? '1' : '0')
    } catch {}
    document.body.classList.toggle('lowFX', reducedFX)
    busyScreen = reducedFX
    fitView()
    sync()
  }
  $('masterToggle').onclick = () => {
    sound = !sound
    prepareAudio()
    sync()
    fx('pick')
  }
  $('groanToggle').onclick = () => {
    mixer.voices = !mixer.voices
    sync()
  }
  $('hearVoice').onclick = () => {
    stopVoices()
    voiceClip([0, 6, 9, 18][voicePreview++ % 4], 1, 0.9, 0, true)
  }
  $('hearGun').onclick = () => {
    let tier = scene === 'home' ? 0 : p.tier
    fx(shotSound(tier, sel))
  }
  $('soundDone').onclick = back
  sync()
}
