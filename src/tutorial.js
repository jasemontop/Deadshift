// Training uses normal controls, shop prices and combat, but an isolated wave.
function playFromLobby(replay = false) {
  $('username').blur()
  saved.name = $('username').value = $('username').value.trim() || randomName()
  save()
  const veteran = saved.tutorialDone || saved.kills || saved.waveBest || saved.best?.length
  start(replay || !veteran)
}
function beginPractice() {
  Object.assign(G, {
    practice: { step: 0, distance: 0 },
    wave: 1,
    need: 16,
    spawned: 0,
    done: 0,
    coins: 0,
    intro: 0,
    hint: 'Take your time. These zombies cannot hurt you.',
    hudTime: -1,
    won: false,
  })
  const card = document.createElement('section')
  card.id = 'lesson'
  html(
    card,
    '<div class="lessonTop"><span id="stepNo"></span><div id="pips"></div><button class="pixel" id="skipTraining">Skip</button></div><div id="instruction" aria-live="polite"></div>',
  )
  $('hud').append(card)
  $('hud').classList.add('training')
  $('skipTraining').onclick = () => leavePractice(true)
  showLesson(1)
}
function lessonCopy() {
  const small = document.body.classList.contains('narrow')
  const text = [
    ['Move around', touch ? 'Drag your thumb on the left side.' : 'Hold W, A, S, D or an arrow key.'],
    [
      'Defeat the marked zombie',
      touch ? 'Drag FIRE toward the zombie and hold.' : 'Aim at the zombie and hold left click.',
    ],
    [
      'Spend ' + price(0) + ' practice coins',
      small
        ? 'Open SHOP and tap Upgrade gun.'
        : touch
          ? 'Tap Upgrade gun on the left.'
          : 'Click Upgrade gun on the left or press 1.',
    ],
    [
      'Dash out of danger',
      touch ? 'Tap Dash to dodge through enemies.' : 'Press Space to dash past zombies.',
    ],
    [
      'Try ' + heroes[sel].power,
      touch
        ? 'Tap the flame at the bottom right. Recharge starts after 15 seconds.'
        : 'Press E to use your special. Recharge starts after 15 seconds.',
    ],
    ['Nice work!', 'Training complete.'],
  ][G.practice.step - 1]
  $('instruction').innerHTML = '<strong>' + text[0] + '</strong><span>' + text[1] + '</span>'
}
function showLesson(n) {
  const lesson = G.practice
  lesson.step = n
  if (n > 1 && n < 6) fx('pick')
  const hud = $('hud')
  hud.dataset.step = n
  $('stepNo').textContent = 'TUTORIAL  ' + min(5, n) + '/5'
  $('pips').innerHTML = Array.from(
    { length: 5 },
    (_, i) => '<i class="' + (i + 1 < n ? 'done' : i + 1 === n ? 'now' : '') + '"></i>',
  ).join('')
  lessonCopy()
  for (const id of ['item0', 'shopToggle', 'dash', 'super', 'firePad']) {
    const el = $(id)
    el.classList.toggle('teach', { item0: 3, shopToggle: 3, dash: 4, super: 5, firePad: 2 }[id] === n)
  }
  if (n === 1) fx('start')
  if (n === 2) {
    G.shots = []
    pending = null
    p.gun = 0
    const sign = p.x < W * 0.62 ? 1 : -1
    const x = clamp(p.x + sign * min(105, W * 0.31), 32, W - 32)
    const z = spawn(0, x, p.y)
    z.hp = z.maxhp = 21
    circleFX(x, p.y, 24, sun)
  }
  if (n === 3) {
    const bonus = price(0) - G.coins
    G.coins += bonus
    G.shots = []
    resetInput()
    textPop(p.x, p.y - 32, '+' + bonus + ' bonus', sun)
  }
  if (n === 4) {
    p.dashWait = 0
    G.toastT = 0
    $('itemTip').hidden = true
  }
  if (n === 5) {
    p.energy = 100
    // Leave a clear circle around the survivor even at the edge of the arena.
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12,
        r = sel === 3 ? 49 : 68
      let x = p.x + r * cos(a),
        y = p.y + r * sin(a)
      if (x < 16 || x > W - 16 || y < H * 0.3 || y > H * 0.8) continue
      const z = spawn(0, x, y)
      z.maxhp = z.hp = 12
      circleFX(x, y, 16, '#80fdd7')
    }
  }
  if (n === 6) {
    lesson.remaining = sel === 5 ? 4.05 : 1.65
    $('skipTraining').hidden = true
  }
  updateHUD(true)
}
function practiceTick(dt) {
  const lesson = G.practice
  let x = p.x,
    y = p.y
  updateHero(dt)
  p.y = clamp(p.y, H * 0.4, H * 0.69)
  if (lesson.step === 1) p.x = clamp(p.x, W * 0.23, W * 0.77)
  for (let z of G.zs) {
    z.flash -= dt
    z.walk += dt * 1.5
    z.dir = p.x > z.x ? 1 : -1
  }
  stepItems(dt)
  G.zs = G.zs.filter((z) => z.hp > 0)
  switch (lesson.step) {
    case 1:
      lesson.distance += hypot(p.x - x, p.y - y)
      if (lesson.distance >= 24) showLesson(2)
      break
    case 2:
      if (!G.zs.length) showLesson(3)
      else if (near(G.zs[0], p, 32)) {
        let z = G.zs[0]
        z.x = p.x < W / 2 ? W * 0.8 : W * 0.2
        z.y = p.y
        circleFX(z.x, z.y, 24, sun)
      }
      break
    case 3:
      if (p.tier > 0) showLesson(4)
      break
    case 4:
      if (p.dashWait > 0 && p.dash <= 0) showLesson(5)
      break
    case 5:
      if (p.energy < 100 || p.powerT > 0) showLesson(6)
      break
    case 6:
      if ((lesson.remaining -= dt) <= 0) practiceComplete()
      break
  }
  updateHUD()
}
function practiceMarker() {
  if (G.practice.step !== 2 || !G.zs[0]) return
  const z = G.zs[0],
    x = z.x,
    y = z.y - 41 + sin(G.t * 6) * 2
  ring(x, z.y + 1, 18 + sin(G.t * 6) * 2, ink, 0.32, 3)
  ring(x, z.y + 1, 18 + sin(G.t * 6) * 2, sun, 0.32, 1)
  poly(ink, x - 9, y - 6, x + 9, y - 6, x, y + 4)
  poly(sun, x - 6, y - 5, x + 6, y - 5, x, y + 1)
}
function practiceComplete() {
  scene = 'trained'
  resetInput()
  stopVoices()
  fx('goal')
  saved.tutorialDone = true
  save()
  modal(
    '<h1>READY TO PLAY</h1><p>Defeat every zombie to finish a wave. Watch the counter for how many are left.</p><div class="stack"><div class="lessonPay">' +
      icon('coin', 5) +
      '<div><em>Run coins</em>Spend these on upgrades, defenses and perks. They reset each run.</div></div><div class="lessonPay">' +
      ticket(5) +
      '<div><em>Trophies</em>Spend trophies on characters or crates. Each crate unlocks one new cosmetic. Visit Shop to train or swap any of your four defenses.</div></div><small>Tap Start Wave when you are ready. Auto-start is optional.</small><button class="gold pixel" id="startReal">START WAVE 1</button><button class="pixel" id="practiceHome">Lobby</button></div>',
    () => leavePractice(false),
  )
  $('startReal').onclick = () => leavePractice(true)
  $('practiceHome').onclick = () => leavePractice(false)
}
function practicePause() {
  modal(
    '<h1>TUTORIAL PAUSED</h1><p>' +
      G.hint +
      '</p><div class="stack"><button class="gold pixel" id="resume">RESUME</button><button class="pixel" id="muter">Settings</button><button class="pixel" id="practiceHome">Lobby</button></div>',
    resume,
  )
  $('resume').onclick = resume
  $('muter').onclick = () => soundSettings(pause)
  $('practiceHome').onclick = () => leavePractice(false)
}
function leavePractice(play) {
  if (!G?.practice) return
  closeShop()
  stopVoices()
  resetInput()
  $('hud').classList.remove('training')
  delete $('hud').dataset.step
  $('lesson')?.remove()
  G = null
  p = null
  if (play) {
    saved.tutorialDone = true
    save()
    start()
  } else home()
}
