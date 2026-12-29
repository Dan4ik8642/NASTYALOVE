// Неподвижный дальний план перерисовывается только при смене размера.
export function paintSky(canvas, w, h) {
  const c = canvas.getContext('2d')
  const d = Math.min(devicePixelRatio, 1.5, 2100 / w)
  canvas.width = w * d
  canvas.height = h * d
  c.scale(d, d)
  let seed = 365
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const grad = c.createLinearGradient(0, 0, 0, h)
  ;['#070714', '#10102e', '#29205a', '#754479', '#f59998', '#2e234e'].forEach(
    (col, i) => grad.addColorStop([0, 0.21, 0.45, 0.62, 0.75, 1][i], col),
  )
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  // Несколько масштабов шума дают мягкую дымку вдоль диагонали.
  const tile = document.createElement('canvas'),
    t = tile.getContext('2d')
  c.globalCompositeOperation = 'screen'
  for (let n = 6; n < 600; n *= 2) {
    tile.width = tile.height = n
    const pixels = t.createImageData(n, n)
    for (let i = 0; i < n * n; i++) {
      const x = (i % n) / n,
        y = Math.floor(i / n) / n
      const band = y - 0.57 + 0.44 * x + 0.08 * Math.sin(6 * x)
      pixels.data.set(
        [
          144,
          95,
          214,
          rand() ** 3 *
            (14 + 95 * Math.exp(-band * band * 62)) *
            (6 / n) ** 0.36,
        ],
        4 * i,
      )
    }
    t.putImageData(pixels, 0, 0)
    c.drawImage(tile, 0, 0, w, h)
  }
  function glow(x, y, r, col) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, col)
    g.addColorStop(1, 'transparent')
    c.fillStyle = g
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }
  glow(w * 0.5, h * 0.65, h * 0.44, '#e55f695f')
  glow(w * 0.85, h * 0.24, h * 0.35, '#5947cb50')
  glow(w * 0.07, h * 0.45, h * 0.4, '#9944b755')
  for (let i = 0; i < (w * h) / 450; i++) {
    const x = rand() * w,
      y = rand() * h * 0.76,
      r = 0.25 + rand() ** 6 * 1.1
    if (r > 1) glow(x, y, r * 7, '#ffc39777')
    c.fillStyle = 'rgba(255,230,219,' + (0.24 + 0.76 * rand()) + ')'
    c.beginPath()
    c.arc(x, y, r, 0, 7)
    c.fill()
  }
  c.globalCompositeOperation = 'source-over'
  const horizon = Math.floor(h * 0.762)
  // Разные профили хребтов сходятся к свету на горизонте.
  ;['#8d527d', '#633f73', '#382858', '#21193d', '#110f2b'].forEach((col, j) => {
    c.beginPath()
    c.moveTo(0, horizon)
    for (let x = 0; x <= w; x++) {
      const u = x / w,
        edge = Math.abs(2 * u - 1)
      let ridge = 0.13 - 0.014 * j
      for (let f = 1; f < 180; f *= 2)
        ridge += (Math.sin(u * f * 16 + j * 32 + f) * 0.032) / f ** 0.82
      c.lineTo(
        x,
        horizon -
          h * (edge ** 1.25 * ridge * 1.45 + 0.013 * (4 - j) + rand() * 0.003),
      )
    }
    c.lineTo(w, horizon)
    c.fillStyle = col
    c.fill()
  })
  // Зеркало воды с горизонтальным смещением каждой строки.
  for (let y = horizon; y < h; y++) {
    const v = (y - horizon) / h
    const offset = (rand() - 0.5) * (3 + v * 130)
    c.drawImage(
      canvas,
      0,
      Math.floor((horizon - 2 - v * h * 0.84) * d),
      canvas.width,
      2,
      offset - 20,
      y,
      w + 40,
      1.2,
    )
  }
  const shade = c.createLinearGradient(0, horizon, 0, h)
  shade.addColorStop(0, '#1d103f66')
  shade.addColorStop(1, '#060617f7')
  c.fillStyle = shade
  c.fillRect(0, horizon, w, h - horizon)
  for (let i = 0; i < 1800; i++) {
    const v = rand(),
      x = 0.5 + (rand() + rand() - 1) * (0.08 + 0.45 * v)
    c.fillStyle = 'rgba(255,185,158,' + rand() * (1 - v) * 0.55 + ')'
    c.fillRect(
      w * x,
      horizon + v * (h - horizon),
      rand() * (5 + v * 26),
      rand() * 1.5,
    )
  }
}
