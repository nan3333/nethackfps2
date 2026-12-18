import { model } from './models.js'
import { crownRays } from './runes.js'
import { pose, rig } from './motion.js'
import * as T from 'three'
import { Batch } from './art.js'
import { heroModel } from './heroes.js'
import { rng } from './game.js'
import { sound } from './audio.js'

const tau = Math.PI * 2,
  { smoothstep: ease, lerp } = T.MathUtils
const oak = 0x522d21,
  timber = 0x864428,
  slate = 0x444261,
  stone = 0xaa9281
const gold = [1.65, 0.96, 0.21],
  sunlight = [1.64, 1.12, 0.54]

const daylight = `
uniform sampler2D surface;
varying vec3 pos,norm,tint;
varying vec2 tex;
void main(){
  vec3 n=normalize(norm),v=cameraPosition-pos;
  float d=length(v);
  v/=d;
  vec3 light=vec3(.73,.65,.73)+vec3(.61,.51,.39)*max(0.,dot(n,normalize(vec3(.6,.65,.5))));
  float rim=max(0.,dot(n,normalize(vec3(.45,.35,-.8))));
  vec3 base=texture2D(surface,tex).rgb*tint;
  vec3 col=base*(light+vec3(.88,.48,.24)*rim);
  col*=.68+.32*smoothstep(0.,.48,pos.y);
  col+=vec3(.68,.39,.14)*pow(1.-abs(dot(v,n)),3.)*(.27+rim);
  if(tint.r>1.1)col=max(base,col);
  col=mix(col,vec3(1.,.74,.53),smoothstep(4.,28.,d)*.94);
  gl_FragColor=vec4(floor(col*56.)/56.,1.);
}`
function sky() {
  const shader = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 dir;
    void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 dir;
    void main(){
      vec3 ray=normalize(dir);
      float h=smoothstep(-.1,.69,ray.y);
      vec3 color=mix(vec3(1.,.64,.37),vec3(.21,.35,.62),h);
      float r=distance(ray,normalize(vec3(.32,.28,-1.)));
      color+=vec3(1.,.81,.41)*(.64*exp(-6.*r)+step(r,.074));
      gl_FragColor=vec4(floor(color*72.)/72.,1.);
    }`,
  })
  return new T.Mesh(new T.SphereGeometry(50, 32, 20), shader)
}

function house(mat, i) {
  const b = new Batch()
  const wall = [0xeab178, 0xe3ceb2, 0xbf7054, 0xffd499][i % 4],
    roof = i % 3 ? slate : 0x983923
  const h = 4.25 + (i % 3) * 0.41
  b.box(0, h / 2, 0, 4.62, h, 4, wall, 4)
  b.box(0, 0.32, 0, 4.71, 0.66, 4.13, stone)
  for (const x of [-2.22, -0.98, 0, 0.98, 2.22]) {
    b.box(x, h / 2 + 1 - Math.abs(x) * 0.44, 2.04, 0.133, h + 2 - Math.abs(x) * 0.88, 0.14, oak, 3)
  }
  for (const y of [0.69, 2.39, h]) b.box(0, y, 2, 4.76, 0.186, 0.31, oak, 3)
  b.quad([-2.32, h, 2], [2.32, h, 2], [0, h + 2.26, 2], [-0.012, h + 2.26, 2], wall, 4)
  b.box(0, 1, 2.16, 1.4, 2.1, 0.17, oak, 3)
  for (let n = -2; n <= 2; n++) b.box(n * 0.22, 1, 2.26, 0.21, 1.89, 0.09, timber, 3)
  b.ball(0.4, 0.93, 2.35, 0.14, 0.14, 0.14, gold)
  for (const s of [-1, 1]) {
    b.box(s * 1.22, h + 1.02, 0, 3.77, 0.23, 4.68, roof, 1, 0, 0, -s * 0.77)
    b.rod([s * 2.57, h - 0.29, 2.34], [0, h + 2.29, 2.34], 0.128, 0.135, oak, 3)
    b.rod([s * 1, h, 2.09], [0, h + 1.65, 2.09], 0.072, 0.075, timber, 3)
    for (let j = 0; j < 9; j++)
      b.box(s * (j + 0.5) * 0.294, h + 2.265 - j * 0.29, 0, 0.42, 0.13, 4.71, roof, 1, 0, 0, -s * 0.69)
    for (const y of [1.49, h - 0.92]) {
      const x = s * 1.6
      b.box(x, y, 2.12, 0.95, 1.24, 0.17, oak, 3)
      b.box(x, y, 2.22, 0.72, 0.95, 0.08, sunlight, 5)
      b.box(x, y, 2.29, 0.072, 1, 0.08, oak, 3)
      b.box(x, y + 0.091, 2.29, 0.78, 0.062, 0.08, oak, 3)
      b.box(x, y - 0.62, 2.23, 1.07, 0.113, 0.33, timber, 3)
    }
  }
  b.box(1.48, h + 1, -0.72, 0.56, 2.93, 0.62, stone)
  b.box(1.48, h + 2.48, -0.72, 0.71, 0.22, 0.74, oak)
  b.box(0, h - 0.99, 2.17, 1.38, 1.91, 0.04, 0xffffff, i % 2 ? 6 : 7)
  return b.mesh(mat)
}

function square(scene, mat, random) {
  const b = new Batch()
  // Leave a real shaft down the middle of the paving.
  for (let x = -6; x <= 6; x++)
    for (let z = -6; z <= 6; z++) {
      if (!x && !z) continue
      b.box(x * 1.66, -0.105, z * 1.66, 1.66, 0.21, 1.66, random() < 0.5 ? 0xad938a : 0xc1a89c, 0)
    }
  for (const s of [-1, 1]) {
    b.box(s * 0.84, -1, 0, 0.16, 2, 1.66, oak)
    b.box(0, -1, s * 0.84, 1.66, 2, 0.16, oak)
    b.box(s * 0.87, 0.067, 0, 0.31, 0.18, 1.48, stone)
    b.box(0, 0.067, s * 0.87, 2.06, 0.18, 0.31, stone)
    b.box(s * 0.38, -0.68, 0.552, 0.091, 2.38, 0.096, timber, 3)
    b.box(s * 0.38, 0.45, 0.552, 0.118, 0.12, 0.123, gold, 2)
    for (let i = 0; i < 5; i++) {
      const home = house(mat, i + (s > 0 ? 3 : 0))
      home.position.set(s * 9.81, 0, (i - 2) * 4.82)
      home.rotation.y = (-s * Math.PI) / 2
      scene.add(home)
    }
    const home = house(mat, s > 0 ? 2 : 1)
    home.position.set(s * 8.58, 0, -11.7)
    scene.add(home)
  }
  for (let i = 0; i < 7; i++) b.box(0, 0.214 - i * 0.305, 0.55, 0.86, 0.064, 0.087, timber, 3)
  for (let i = 0; i < 30; i++) {
    const a = (i * tau) / 30
    b.rod(
      [22 * Math.cos(a), -3, 22 * Math.sin(a)],
      [23 * Math.cos(a), 3 + random() * 7, 23 * Math.sin(a)],
      5.1,
      0.1,
      slate,
      1,
      6
    )
  }
  for (let i = 0; i < 3; i++) {
    const home = house(mat, i + 2)
    home.position.set((i - 1) * 4.91, -1.39, -17)
    scene.add(home)
  }
  // Arched belfry and a suspended bronze bell.
  const tx = -4.57,
    tz = -8.8
  b.box(tx, 2.46, tz, 2.73, 4.92, 2.73, stone)
  for (const s of [-1, 1])
    for (const d of [-1, 1]) b.box(tx + s * 1.18, 5.85, tz + d * 1.18, 0.35, 2.75, 0.35, stone)
  for (const y of [4.8, 7.17]) b.box(tx, y, tz, 3.21, 0.38, 3.21, oak, 3)
  b.box(tx, 6.98, tz, 2.6, 0.24, 0.26, timber, 3)
  b.rod([tx, 7.24, tz], [tx, 10.63, tz], 2.27, 0.056, slate, 1, 4)
  b.ball(tx, 10.64, tz, 0.47, 0.51, 0.47, gold)
  const bell = new Batch()
  bell.rod([0, -0.34, 0], [0, 0, 0], 0.24, 0.16, oak)
  bell.rod([0, -1.28, 0], [0, -0.27, 0], 0.68, 0.37, 0xc67628)
  bell.rod([0, -1.41, 0], [0, -1.2, 0], 0.88, 0.65, gold)
  bell.ball(0, -1.52, 0, 0.38, 0.41, 0.38, oak)
  const chime = bell.mesh(mat)
  chime.position.set(tx, 6.88, tz)
  scene.add(chime)
  for (let i = 0; i < 2; i++) {
    const z = -3 - i * 3.9
    for (let j = 0; j < 24; j++) {
      const x = (j - 12) * 0.67
      const y = 3.16 + i * 0.46 + x * x * 0.027
      const next = 3.16 + i * 0.46 + (x + 0.67) ** 2 * 0.027
      b.rod([x, y, z], [x + 0.67, next, z], 0.018, 0.018, oak, 3, 4)
      b.quad(
        [x + 0.05, y, z],
        [x + 0.62, next, z],
        [x + 0.35, y - 0.63, z + 0.11],
        [x + 0.31, y - 0.63, z + 0.11],
        [0xbb1921, 0xf7ac29, 0x23576c][j % 3],
        4
      )
    }
  }
  scene.add(b.mesh(mat))
  return chime
}

function villager(mat, i) {
  const b = new Batch(),
    coat = [0x247472, 0xb43721, 0x414089, 0xbf882e, 0x57984e][i % 5]
  const skin = [0xcf8159, 0xf7b27e, 0x87412b][i % 3]
  for (const s of [-1, 1]) {
    b.rod([s * 0.13, 0, 0], [s * 0.11, 0.67, 0], 0.103, 0.115, oak, 3)
    b.box(0.13 * s, 0.078, 0.05, 0.19, 0.15, 0.32, oak, 3)
  }
  b.rod([0, 0.34, 0], [0, 0.84, 0], 0.334, 0.213, coat, 4)
  b.rod([0, 0.83, 0], [0, 1.26, 0], 0.211, 0.298, coat, 4)
  b.rod([0, 0.77, 0], [0, 0.868, 0], 0.268, 0.251, oak, 3)
  b.ball(0, 1.465, 0, 0.44, 0.529, 0.465, skin, 4, 0, 0, 0, 1)
  b.ball(0, 1.62, -0.04, 0.533, 0.39, 0.512, i % 2 ? oak : coat, 4)
  b.box(0, 1.46, 0.222, 0.073, 0.084, 0.059, skin, 4)
  b.box(0, 1.37, 0.203, 0.093, 0.031, 0.037, oak)
  for (const s of [-1, 1]) b.box(0.077 * s, 1.51, 0.207, 0.043, 0.051, 0.028, oak)
  const scarf = [0x65312b, 0x3b4453, 0x9a7541][i % 3]
  b.rod([0, 1.212, 0], [0, 1.327, 0], 0.294, 0.225, scarf, 4, 9)
  b.rod([-0.164, 1.25, 0.204], [0.066, 0.926, 0.228], 0.082, 0.041, scarf, 4, 5)
  b.box(0, 0.814, 0.269, 0.108, 0.071, 0.024, gold)
  if (i % 3 === 0) b.rod([0, 1.404, 0.112], [0, 1.151, 0.237], 0.176, 0.03, oak, 4, 7)
  if (i % 3 === 1) b.rod([0, 1.555, -0.037], [0, 1.602, -0.037], 0.352, 0.328, scarf, 4, 10)
  for (const s of [-1, 1]) b.rod([s * 0.032, 1.554, 0.215], [s * 0.153, 1.561, 0.166], 0.014, 0.021, oak)
  const root = b.mesh(mat)
  const arms = []
  for (const side of [-1, 1]) {
    const arm = new Batch()
    arm.rod([0, 0, 0], [0, 0.45, 0.092], 0.123, 0.086, coat, 4)
    arm.rod([0, 0.45, 0.092], [0, 0.652, 0.18], 0.077, 0.06, skin, 4)
    arm.ball(0, 0.68, 0.18, 0.156, 0.19, 0.168, skin, 4)
    const pivot = arm.mesh(mat)
    pivot.position.set(side * 0.26, 1.16, 0)
    arms.push(pivot)
    root.add(pivot)
  }
  return { root, arms }
}

export function townSquare(view, game) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(46, 1, 0.035, 68)
  const random = rng(531)
  const mat = new T.ShaderMaterial({
    uniforms: { surface: view.mat.uniforms.surface },
    vertexShader: view.mat.actor.vertexShader,
    fragmentShader: daylight,
    side: T.DoubleSide,
  })
  const dome = sky()
  scene.add(dome)
  const bell = square(scene, mat, random)
  const hero = heroModel(game.s.role, mat, false)
  hero.wear('fist', game.equipped('body')?.kind)
  scene.add(hero.root)
  const crown = model('crown', mat)
  const rays = crownRays(crown, 2.58)
  rays.position.y = 0.14
  crown.position.y = 0.095
  hero.palm.add(crown)
  const glint = view.sprite(crown, 0xffbf43, 1.58, 1.52, 0.52)
  glint.position.y = 0.19
  const star = view.sprite(crown, 0xffffce, 0.54, 0.53, 1)
  star.position.set(-0.21, 0.31, 0.139)
  const shade = (x, z) => {
    const mesh = new T.Mesh(view.plane, view.shadow)
    mesh.rotation.x = -Math.PI / 2
    mesh.position.set(x, 0.018, z)
    mesh.scale.set(1.97, 2.8, 1)
    scene.add(mesh)
    return mesh
  }
  const shadow = shade(0, 0)
  // A recruited hound also makes it home, even if it rode in the pack.
  let pet
  if (game.companion) {
    const body = model('hound', mat),
      group = new T.Group()
    group.add(body, shade(0, 0))
    group.scale.setScalar(0.77)
    scene.add(group)
    pet = { kind: 'hound', body, group, ...rig(body, 2) }
  }
  const crowd = []
  for (let i = 0; i < 18; i++) {
    const actor = villager(mat, i)
    const side = i % 2 ? 1 : -1
    const x = side * (2.73 + random() * 1.04),
      z = -4 + Math.floor(i / 2) * 0.87
    actor.root.position.set(x, 0, z)
    actor.root.rotation.y = Math.atan2(-x, 1 - z)
    actor.root.scale.setScalar(0.81 + random() * 0.25)
    scene.add(actor.root)
    shade(x, z)
    crowd.push(actor)
  }
  const petals = new T.InstancedMesh(
    new T.PlaneGeometry(0.067, 0.13),
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
    164
  )
  const ribbon = new T.Object3D()
  const wind = Array.from({ length: petals.count }, (_, i) => {
    petals.setColorAt(i, new T.Color([0xffba2e, 0xfff5a1, 0xff5523, 0xf6353c][i % 4]))
    return [(random() - 0.5) * 11, random() * 9, random() * 9 - 6]
  })
  petals.frustumCulled = false
  scene.add(petals)
  let last = 0
  return {
    duration: 9.35,
    dispose() {
      scene.traverse((o) => {
        if (o.isInstancedMesh) o.dispose()
        if (!o.isSprite && o.geometry !== view.plane) o.geometry?.dispose()
        if (o.material && o.material !== view.shadow && o.material !== mat) o.material.dispose()
      })
      mat.dispose()
    },
    render(t) {
      const step = ease(t, 1.13, 2.17),
        walk = ease(t, 1.86, 4.31),
        salute = ease(t, 4.21, 5.38)
      const z = step * 1.21 + walk * 1.42
      const climb = 1 - ease(t, 1.05, 1.74)
      const stride = ease(t, 1.12, 1.59) - ease(t, 3.83, 4.34)
      hero.root.position.set(0, -1.94 * (1 - ease(t, 0, 1.64)) + 0.305 * Math.sin(step * Math.PI), z)
      hero.pose(t, {
        cinematic: true,
        angle: 0,
        climb,
        stride,
        phase: Math.min(t, 1.3) * 8 + z * 5.39,
        landing: Math.sin(step * Math.PI),
        salute,
      })
      shadow.visible = step > 0.72
      shadow.position.z = z + 0.12
      if (pet) {
        const run = ease(t, 2.03, 4.31)
        pet.group.visible = t >= 2.03
        pet.group.position.set(
          -0.9 * run,
          -1.16 + 1.16 * ease(t, 2.03, 2.54) + 0.44 * Math.sin(Math.PI * ease(t, 2.23, 3.24)),
          2.7 * run
        )
        pet.group.rotation.y = -0.43 + 0.88 * ease(t, 3.21, 4.78)
        pose(pet, t, 1 - ease(t, 3.73, 4.31))
      }
      crown.scale.setScalar(ease(t, 3.49, 4.26))
      crown.rotation.y = 0.19 * t
      rays.material.uniforms.time.value = t
      rays.material.uniforms.intensity.value = salute * (0.52 + 0.23 * Math.cos(t * 2.4))
      star.material.opacity = 0.3 + 0.7 * Math.sin(t * 5) ** 4
      glint.material.opacity = 0.24 + 0.61 * Math.exp(-((t - 5.34) ** 2) / 0.128)
      bell.rotation.z = Math.sin(((t - 1.87) * Math.PI) / 1.42) * 0.59 * ease(t, 1, 1.95)
      for (const [i, at] of [2.58, 4, 5.42, 6.84, 8.26].entries()) {
        if (last < at && t >= at && t - at < 0.5)
          sound({ type: 'peal', pitch: [147, 196, 293.66, 220, 293.66][i], pan: i % 2 ? 0.36 : -0.45 })
      }
      last = t
      crowd.forEach(({ root, arms }, i) => {
        const cheer = ease(t, 1.81 + i * 0.115, 2.37 + i * 0.115)
        root.position.y = cheer * 0.081 * Math.max(0, Math.cos(i + t * 5))
        arms.forEach((arm, n) => {
          arm.rotation.x = lerp(2.67, 0.21, cheer)
          arm.rotation.z = (n ? 1 : -1) * (0.19 + 0.21 * cheer) + 0.26 * Math.sin(i + n + t * 6) * cheer
        })
      })
      petals.visible = t > 3
      if (petals.visible) {
        wind.forEach(([x, y, z], i) => {
          ribbon.position.set(
            x + 0.61 * Math.sin(t * 2 + i),
            8 - ((y + t * 1.33) % 9) + Math.max(0, 5.55 - t) * 2.6,
            z
          )
          ribbon.rotation.set(i + t * 3, i * 2 + t * 4, t * 1.62)
          ribbon.updateMatrix()
          petals.setMatrixAt(i, ribbon.matrix)
        })
        petals.instanceMatrix.needsUpdate = true
      }
      // Follow the last few rungs, sweep past the welcoming crowd and settle on the crown.
      const arc = ease(t, 0, 5.85),
        reveal = ease(t, 4.32, 8.94)
      const a = lerp(0.972, -0.197, arc) + 0.32 * reveal
      const aspect = view.camera.aspect
      const radius = (4.38 - 1.59 * arc + 1.48 * reveal) * Math.max(1, (pet ? 0.82 : 0.56) / aspect)
      const focus = (pet ? 0 : 0.22) * salute
      camera.aspect = aspect
      camera.updateProjectionMatrix()
      camera.position.set(
        focus + Math.sin(a) * radius,
        3.69 - 3.18 * ease(t, 0.17, 4.45) + 0.64 * reveal,
        z + Math.cos(a) * radius
      )
      camera.lookAt(focus, 0.01 + 1.02 * ease(t, 0.31, 2.12) + 0.55 * salute - 0.26 * reveal, z)
      dome.position.copy(camera.position)
      view.renderer.domElement.style.opacity = String(ease(t, 0, 0.42))
      view.renderer.clear()
      view.renderer.render(scene, camera)
    },
  }
}
