const random = Math.random
const tau = Math.PI * 2
const stars = Array.from({ length: 110 }, () => [random(), random(), random()])
const petals = Array.from({ length: 24 }, () => [random(), random(), random()])
const ring = Array.from({ length: 510 }, () => [
  random() * tau,
  random() - 0.5,
  random(),
])
const sparks = []

export function burst(x, y) {
  for (let i = 0; i < 52; i++) {
    const a = random() * tau,
      speed = 70 + random() * 240
    sparks.push({
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - 90,
      life: 1,
      heart: i % 3 === 0,
    })
  }
}

function star(c, x, y, r) {
  c.fillStyle = '#ffdfb6'
  c.beginPath()
  for (let i = 0; i < 8; i++) {
    const d = i % 2 ? r * 0.17 : r
    c.lineTo(
      x + Math.sin((i * tau) / 8) * d * 0.75,
      y + Math.cos((i * tau) / 8) * d,
    )
  }
  c.fill()
}

const leaf = new Path2D('M-1 0Q-.6 -1.2 1 -.4Q.5 .8 -1 0')
const tinyHeart = new Path2D('M0 1C-2 -.7 -.5 -1.4 0 -.5C.5 -1.4 2 -.7 0 1')
function petal(c, x, y, size, angle, heart = false) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(size, size * (heart ? 1 : 0.75 + 0.35 * Math.sin(angle * 2)))
  const g = c.createLinearGradient(-0.5, -0.5, 0.4, 0.5)
  g.addColorStop(0, '#ffb8af')
  g.addColorStop(0.4, '#fb6485')
  g.addColorStop(1, '#932150')
  c.fillStyle = g
  c.fill(heart ? tinyHeart : leaf)
  c.restore()
}

export function paintDust(c, w, h, t, dt, progress, mouse) {
  c.clearRect(0, 0, w, h)
  for (const [x, y, z] of stars) {
    c.globalAlpha = 0.5 + 0.46 * Math.sin(t * 1.6 + x * 89)
    star(
      c,
      x * w + mouse.x * 10 * z,
      y * h * 0.86 + mouse.y * 8 * z,
      1 + z ** 4 * 6,
    )
  }
  const cy = h * (0.5 - (w / h < 0.75 ? 0.17 : 0.15) * progress)
  const radius = Math.min(0.46 * w, 0.39 * h)
  // Передняя дуга проходит перед письмом, задняя скрыта за бумагой.
  c.save()
  c.translate(w / 2, cy)
  c.rotate(-0.24 + 0.15 * progress)
  for (const [phase, jitter, z] of ring) {
    const a = phase + t * 0.085,
      x = Math.cos(a),
      y = Math.sin(a)
    if (progress < 0.7 && y < 0 && Math.abs(x) < 0.57) continue
    const px = x * radius * (1 + jitter * 0.12),
      py =
        radius *
        (y * 0.245 +
          jitter * jitter * jitter * 1.2 +
          0.034 * Math.sin(3 * a + t * 0.5))
    c.globalAlpha =
      (0.55 + 0.44 * Math.sin(phase * 80 + t * 2)) * (1 - progress * 0.6)
    if (z > 0.966) star(c, px, py, 3 + z * 2)
    else {
      c.fillStyle = z > 0.65 ? '#fff5cd' : '#ffaf89'
      c.beginPath()
      c.arc(px, py, 0.35 + z * 1.15, 0, tau)
      c.fill()
    }
  }
  c.restore()
  for (const [x, y, z] of petals) {
    const u = (x + 0.04 * Math.sin(t * 0.38 + y * 33) + 1) % 1
    const v = (y + t * (0.017 + 0.018 * z)) % 1
    c.globalAlpha = (0.5 + 0.45 * z) * Math.min(1, Math.abs(u - 0.5) * 3.1)
    petal(
      c,
      u * (w + 50) - 25 + mouse.x * z * 19,
      v * (h + 60) - 30,
      5 + z ** 2 * 16,
      t * (0.33 + z) + x * 52,
    )
  }
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i]
    s.life -= dt * 0.62
    if (s.life <= 0) {
      sparks.splice(i, 1)
      continue
    }
    s.x += s.vx * dt
    s.y += s.vy * dt
    s.vy += dt * 210
    c.globalAlpha = Math.min(1, s.life * 2)
    petal(
      c,
      s.x,
      s.y,
      6 + s.life * 6,
      s.heart ? 0.4 * Math.sin(i) : i + s.life * 6,
      s.heart,
    )
  }
  c.globalAlpha = 1
}
