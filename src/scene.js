import * as THREE from 'three'

const lines = [
  'const you = "Nastya"; ',
  'let love = Infinity; ',
  'if (you) return home; ',
  'while (true) { love++; } ',
  'heart.beat(you); ',
  'await sunset(); ',
  'dreams.map(share); ',
  'const us = [you, me]; ',
  'time.pause(); ',
  'for (;;) { hug(); } ',
  'you && me; ',
  'return "forever"; ',
  'heart.on("love", glow); ',
  'const me = "Danya"; ',
  'stars.forEach(shine); ',
]
const alphabet = [...new Set(lines.join(''))]

// Общая текстура глифов. Каждый символ остаётся отдельной 3D-частицей.
function atlas() {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 512
  const c = sheet.getContext('2d')
  c.font = 'bold 52px Consolas, monospace'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = 'white'
  alphabet.forEach((char, i) =>
    c.fillText(char, (i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 32),
  )
  const texture = new THREE.CanvasTexture(sheet)
  texture.flipY = false
  return texture
}

function rows(columns) {
  const mask = new Path2D(
    'M0 -0.5 C0.48 -1.32 1.34 -0.57 0.87 0.06 C0.68 0.34 0.23 0.64 0 0.91 C-0.23 0.64 -0.68 0.34 -0.87 0.06 C-1.34 -0.57 -0.48 -1.32 0 -0.5Z',
  )
  const ctx = document.createElement('canvas').getContext('2d')
  const position = [],
    origin = [],
    data = []
  const step = 2 / columns
  for (let row = 0; row * step * 1.72 < 1.8; row++) {
    const y = -0.854 + row * step * 1.72
    let index = 0
    const code = (
      lines[row % lines.length] + lines[(row + 4) % lines.length]
    ).repeat(3)
    for (let i = 0; i < columns; i++) {
      const x = (i - (columns - 1) / 2) * step
      if (!ctx.isPointInPath(mask, x, y)) continue
      const char = code[index++ % code.length]
      if (char === ' ') continue
      const z = 0.38 * Math.sqrt(Math.max(0, 1 - x * x - y * y))
      position.push(x, -y, z)
      const a = Math.random() * 6.28,
        r = 1 + Math.random() * 3
      origin.push(r * Math.cos(a), r * Math.sin(a), Math.random() * 4 - 2)
      data.push(alphabet.indexOf(char), Math.random(), Math.random())
    }
  }
  const geo = new THREE.BufferGeometry()
  for (const [key, items] of Object.entries({ position, origin, data }))
    geo.setAttribute(key, new THREE.Float32BufferAttribute(items, 3))
  return geo
}

export function createHeart(canvas) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: false })
  if (!context) return null
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true })
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80)
  camera.position.z = 6
  const uniforms = {
    letters: { value: atlas() },
    time: { value: 0 },
    progress: { value: 0 },
    size: { value: 1 },
    field: { value: 0 },
    cursor: { value: new THREE.Vector2() },
    viewport: { value: new THREE.Vector2() },
    radius: { value: 0 },
  }
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec3 origin,data;
      uniform float progress,time,size,field,radius;
      uniform vec2 cursor,viewport;
      varying vec2 cell;
      varying float glow,opacity;
      void main(){
        float p=smoothstep(0.,1.,progress*1.42-data.y*.42);
        vec3 pos=mix(origin,position,p);
        float a=(1.-p)*(1.2+data.z*2.);
        pos.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*pos.xy;
        vec4 mv=modelViewMatrix*vec4(pos,1.);
        vec4 clip=projectionMatrix*mv;
        // Отталкивание рассчитываем в пикселях, чтобы область касания была круглой.
        vec2 delta=(clip.xy/clip.w-cursor)*viewport*.5;
        float force=field*(1.-smoothstep(0.,radius,length(delta)));
        clip.xy+=delta/max(length(delta),1.)*force*radius*.68/viewport*clip.w;
        gl_Position=clip;
        gl_PointSize=size*6./(-mv.z)*(1.+force*.3);
        cell=vec2(mod(data.x,8.),floor(data.x/8.));
        glow=.14+.25*data.z+.12*sin(time*2.+position.y*7.+position.x*3.)+force*.65;
        opacity=smoothstep(0.,.2,p);
      }`,
    fragmentShader: `
      uniform sampler2D letters;
      varying vec2 cell;
      varying float glow,opacity;
      void main(){
        vec2 uv=gl_PointCoord;
        float ink=texture2D(letters,(cell+.04+.92*uv)/8.).a;
        vec2 d=uv-.5;
        float halo=.65*exp(-dot(d,d)*10.);
        vec3 col=mix(vec3(.43,.0,.035),vec3(1.,.04+glow*.42,.10+glow*.34),smoothstep(.0,.48,ink));
        gl_FragColor=vec4(col,max(halo,min(1.,ink*1.5))*opacity);
      }`,
  })
  let columns = 37,
    scale
  const heart = new THREE.Points(rows(columns), material)
  scene.add(heart)
  const span = 12 * Math.tan((21 * Math.PI) / 180)
  return {
    resize(w, h) {
      const ratio = Math.min(devicePixelRatio, 2)
      renderer.setPixelRatio(ratio)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      const width = Math.min(w * 0.75, h * 0.51)
      const count = width < 320 ? 37 : width < 450 ? 45 : 53
      if (columns !== count) {
        columns = count
        heart.geometry.dispose()
        heart.geometry = rows(columns)
      }
      scale = ((width / h) * span) / 2
      heart.position.y = (w / h < 0.75 ? 0.17 : 0.15) * span
      uniforms.size.value = ((ratio * width) / columns) * 1.8
      uniforms.viewport.value.set(w, h)
      uniforms.radius.value = width * 0.24
    },
    draw(t, state, mouse) {
      uniforms.time.value = t
      uniforms.progress.value = state.progress
      uniforms.field.value = state.field
      uniforms.cursor.value.set(state.x, state.y)
      heart.rotation.set(
        0.055 * Math.sin(t * 0.72) - mouse.y * 0.09,
        0.22 * Math.sin(t * 0.55) + mouse.x * 0.19,
        0.018 * Math.sin(t * 0.4),
      )
      heart.scale.setScalar(scale * (1 + 0.024 * Math.sin(t * 3) + state.pulse))
      renderer.render(scene, camera)
    },
  }
}
