import './styles.css'
import { gsap } from 'gsap'
import { createHeart } from './scene.js'
import { paintSky } from './sky.js'
import { paintDust, burst } from './effects.js'

const get = (selector) => document.querySelector(selector)
const cover = get('#cover'),
  open = get('#open'),
  heart = get('#heart')
const message = get('section'),
  again = get('#again'),
  aura = get('#aura')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const dust = get('#dust').getContext('2d')
const state = { progress: 0, pulse: 0, field: 0, x: 0, y: 0 }
const pointer = { x: 0, y: 0 },
  mouse = { x: 0, y: 0 }
let w,
  h,
  world,
  time = 0,
  dirty = true,
  started = false
try {
  world = createHeart(get('#cosmos'))
} catch {
  world = null
}
function fallback() {
  world = null
  document.body.classList.add('fallback')
  get('#cosmos').hidden = true
}
if (!world) fallback()
get('#cosmos').addEventListener('webglcontextlost', fallback)

function resize() {
  w = document.body.clientWidth
  h = document.body.clientHeight
  const ratio = Math.min(devicePixelRatio, 1.5)
  dust.canvas.width = w * ratio
  dust.canvas.height = h * ratio
  dust.setTransform(ratio, 0, 0, ratio, 0, 0)
  paintSky(get('#sky'), w, h)
  world?.resize(w, h)
  dirty = true
}
resize()
window.addEventListener('resize', resize)
// Координаты в пространстве экрана остаются точными при вращении сердца.
function interact(e) {
  if (reduced.matches || heart.hidden) return
  state.x = (2 * e.clientX) / w - 1
  state.y = 1 - (2 * e.clientY) / h
  gsap.to(state, { field: 1, duration: 0.12, overwrite: 'auto' })
}
function release() {
  gsap.to(state, { field: 0, duration: 0.65, delay: 0.09, overwrite: 'auto' })
}
heart.onpointerdown = interact
heart.onpointermove = interact
heart.onpointerleave = release
heart.onpointercancel = release
heart.onpointerup = (e) => {
  if (e.pointerType !== 'mouse') release()
}
window.addEventListener('blur', release)
window.addEventListener('pointermove', (e) => {
  pointer.x = (e.clientX / w) * 2 - 1
  pointer.y = (e.clientY / h) * 2 - 1
})
reduced.addEventListener('change', () => {
  dirty = true
})
gsap.ticker.add((_, ms) => {
  if (document.hidden || (reduced.matches && !dirty)) return
  dirty = false
  const dt = Math.min(0.05, ms / 1000)
  if (!reduced.matches) time += dt
  for (const key of ['x', 'y'])
    mouse[key] += ((reduced.matches ? 0 : pointer[key]) - mouse[key]) * 0.05
  if (started) world?.draw(time, state, mouse)
  paintDust(dust, w, h, time, dt, state.progress, mouse)
})

function reveal() {
  open.disabled = true
  const quiet = reduced.matches
  const countdown = get('#countdown')
  const command = countdown.querySelector('code')
  const digit = command.querySelector('b')
  countdown.hidden = false
  gsap.set(command, { opacity: 0 })
  const length = quiet ? 0.12 : world ? 2.45 : 0.48
  const tl = gsap.timeline({
    onUpdate: () => {
      dirty = true
    },
  })
  tl.to(cover, {
    autoAlpha: 0,
    scale: quiet ? 1 : 0.86,
    duration: quiet ? 0.1 : 0.55,
  }).fromTo(
    countdown,
    { opacity: 0 },
    { opacity: 1, duration: quiet ? 0.1 : 0.55 },
    0,
  )

  // Одна команда в секунду. При повторе начинаем с единицы.
  const beat = quiet ? 0.45 : 1
  for (const n of [1, 2, 3]) {
    tl.call(() => {
      digit.textContent = String(n)
    })
      .fromTo(
        command,
        { opacity: 0, y: quiet ? 0 : 7 },
        { opacity: 1, y: 0, duration: beat * 0.18 },
      )
      .to(command, { opacity: 0, delay: beat * 0.66, duration: beat * 0.16 })
  }
  tl.addLabel('assemble')
    .call(() => {
      started = true
    })
    .to(countdown, { opacity: 0, duration: quiet ? 0.1 : 0.65 })
    .call(() => {
      countdown.hidden = true
    })
    .to(
      state,
      { progress: 1, duration: length, ease: 'sine.inOut' },
      'assemble',
    )
    .call(() => {
      heart.hidden = message.hidden = false
      if (!quiet)
        gsap.fromTo(
          aura,
          { opacity: 1, scale: 1.55 },
          { opacity: 0.65, scale: 0.88, duration: 1.35 },
        )
    })
    .fromTo(heart, { opacity: world ? 1 : 0 }, { opacity: 1, duration: 0.15 })
    .fromTo(
      'h2',
      { opacity: 0, y: quiet ? 0 : 19 },
      { opacity: 1, y: 0, duration: quiet ? 0.1 : 0.95, ease: 'power2.out' },
    )
    .fromTo(
      'p',
      { opacity: 0 },
      { opacity: 1, duration: quiet ? 0.1 : 0.8 },
      quiet ? '>' : '-=.36',
    )
    .call(() => {
      again.hidden = false
      heart.focus({ preventScroll: true })
    })
    .fromTo(again, { opacity: 0 }, { opacity: 1, duration: 0.35 })
}
open.onclick = reveal
again.onclick = () => {
  gsap.killTweensOf(state)
  state.field = state.pulse = 0
  again.hidden = message.hidden = heart.hidden = true
  state.progress = 0
  dirty = true
  gsap.set(cover, { autoAlpha: 1, scale: 1 })
  gsap.set(aura, { clearProps: 'all' })
  open.disabled = false
  open.focus({ preventScroll: true })
}
heart.onclick = (e) => {
  if (reduced.matches) {
    gsap.fromTo(aura, { opacity: 1 }, { opacity: 0.45, duration: 0.4 })
    return
  }
  const rect = heart.getBoundingClientRect()
  burst(
    e.detail ? e.clientX : w / 2,
    e.detail ? e.clientY : rect.y + rect.height / 2,
  )
  gsap.fromTo(
    state,
    { pulse: 0.115 },
    { pulse: 0, duration: 0.78, ease: 'elastic.out(1,.55)', overwrite: 'auto' },
  )
}

// Музыка остаётся на устройстве. После выбора повторные нажатия ставят её на паузу.
const sound = get('#sound')
const track = new Audio()
track.loop = true
track.volume = 0.45
const picker = document.createElement('input')
picker.type = 'file'
picker.accept = 'audio/*'
function label(title, playing = false) {
  sound.title = title
  sound.setAttribute('aria-label', title)
  sound.setAttribute('aria-pressed', String(playing))
}
label('Выбрать музыку с устройства')
async function play() {
  try {
    await track.play()
    label('Выключить музыку', true)
  } catch {
    URL.revokeObjectURL(track.src)
    track.removeAttribute('src')
    label('Выбрать другой аудиофайл')
  }
}
picker.onchange = () => {
  if (picker.files.length) {
    track.src = URL.createObjectURL(picker.files[0])
    play()
  }
}
sound.onclick = () => {
  if (!track.src) {
    picker.value = ''
    picker.click()
  } else if (track.paused) play()
  else {
    track.pause()
    label('Включить музыку')
  }
}
