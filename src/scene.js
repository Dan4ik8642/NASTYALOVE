import * as THREE from 'three'

const desktopCount = 7600,
  mobileCount = 5000
const palette = ['#ff608a', '#ff90a6', '#ffe3bd', '#ffafcf', '#ff4473']

export function createHeart(canvas) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: false })
  if (!context) return null
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true })
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80)
  camera.position.z = 6
  const geometry = new THREE.BufferGeometry()
  const positions = [],
    origins = [],
    colors = [],
    seeds = []
  const random = Math.random
  // Слои вдоль Z сужаются к зрителю и образуют выпуклую оболочку.
  for (let i = 0; i < desktopCount; i++) {
    // Убираем скопления точек в местах, где производная контура близка к нулю.
    let a
    do {
      a = random() * Math.PI * 2
    } while (random() > 0.19 + Math.abs(Math.sin(a)) * 1.5)
    const b = (random() - 0.5) * Math.PI
    const radius = (0.3 + 0.7 * Math.cos(b)) * (0.96 + 0.06 * random())
    const x = Math.sin(a) ** 3
    const y =
      (13 * Math.cos(a) -
        5 * Math.cos(2 * a) -
        2 * Math.cos(3 * a) -
        Math.cos(4 * a) +
        2.5) /
      16
    positions.push(x * radius, y * radius, 0.5 * Math.sin(b))
    const angle = random() * 6.28,
      dist = 1 + random() * 4
    origins.push(
      Math.sin(angle) * dist,
      Math.cos(angle) * dist,
      (random() - 0.5) * 5,
    )
    const color = new THREE.Color(
      palette[Math.floor(random() * palette.length)],
    )
    colors.push(color.r, color.g, color.b)
    seeds.push(random(), random(), random())
  }
  for (const [name, data] of Object.entries({
    position: positions,
    origin: origins,
    tint: colors,
    seed: seeds,
  })) {
    geometry.setAttribute(name, new THREE.Float32BufferAttribute(data, 3))
  }
  const uniforms = {
    time: { value: 0 },
    progress: { value: 0 },
    size: { value: 1 },
  }
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 origin, tint, seed;
      uniform float progress,time,size;
      varying vec3 hue;
      varying float strength;
      void main(){
        float p=smoothstep(0.,1.,progress*1.42-seed.x*.42);
        vec3 pos=mix(origin,position,p);
        float angle=(1.-p)*(1.2+seed.y*2.);
        pos.xy=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*pos.xy;
        pos+=.009*sin(time*1.6+seed*30.);
        vec4 mv=modelViewMatrix*vec4(pos,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=size*(.35+seed.z*seed.z)*6./(-mv.z);
        strength=(.68+.3*sin(time*2.+seed.y*32.))*smoothstep(0.,.16,p);
        hue=tint;
      }`,
    fragmentShader: `
      varying vec3 hue;
      varying float strength;
      void main(){
        vec2 uv=gl_PointCoord-.5;
        float r=dot(uv,uv);
        float light=exp(-r*96.)+.23*exp(-r*19.);
        gl_FragColor=vec4(hue,light*strength);
      }`,
  })
  const heart = new THREE.Points(geometry, material)
  scene.add(heart)
  let scale
  return {
    resize(w, h) {
      const small = w < 700 || navigator.hardwareConcurrency <= 4
      const ratio = Math.min(devicePixelRatio, small ? 1.5 : 2)
      renderer.setPixelRatio(ratio)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      geometry.setDrawRange(0, small ? mobileCount : desktopCount)
      const width = Math.min(w * 0.71, h * 0.49)
      scale = (width / h) * 6 * Math.tan((21 * Math.PI) / 180)
      heart.position.y =
        (w / h < 0.75 ? 0.17 : 0.15) * 12 * Math.tan((21 * Math.PI) / 180)
      uniforms.size.value = ratio * width * (small ? 0.039 : 0.032)
    },
    draw(t, state, mouse) {
      uniforms.time.value = t
      uniforms.progress.value = state.progress
      heart.rotation.set(
        0.09 * Math.sin(t * 0.72) - mouse.y * 0.1,
        0.34 * Math.sin(t * 0.55) + mouse.x * 0.22,
        0.035 * Math.sin(t * 0.4),
      )
      heart.scale.setScalar(scale * (1 + 0.024 * Math.sin(t * 3) + state.pulse))
      renderer.render(scene, camera)
    },
  }
}
