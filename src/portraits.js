import * as T from 'three'
import { materials, Batch } from './art.js'
import { heroModel } from './heroes.js'
import { model } from './models.js'
import { items } from './game.js'
import { treasures, codices, bowRange } from './loot.js'

// One small studio for the whole inventory. Cache stills for the grid and HUD.
// The same faceted geometry and lighting as the first-person equipment.
// Bake one transparent strip, then stretch just the parchment between its finials.
function paintRoll(renderer, mat) {
  const b = new Batch()
  const rod = (x, end, r, t, col, tex = 2) => b.rod([x, 0, 0], [end, 0, 0], r, t, col, tex, 14)
  rod(-6.33, 6.33, 0.228, 0.228, 0x804026, 3)
  rod(-5.08, 5.08, 0.409, 0.409, 0xe6ad5f, 4)
  for (const s of [-1, 1]) {
    for (const [x, end, r, t, c] of [
      [4.88, 5.046, 0.416, 0.423, 0xeabe74],
      [5.046, 5.09, 0.426, 0.426, 0x895029],
      [5.11, 5.176, 0.468, 0.468, 0x573820],
      [5.176, 5.26, 0.492, 0.492, 0xe6a845],
      [5.26, 5.366, 0.49, 0.359, 0x98501f],
      [5.38, 5.51, 0.32, 0.32, 0xf1ad47],
      [5.54, 5.633, 0.283, 0.27, 0x482b24],
      [5.734, 5.851, 0.303, 0.334, 0x90532d],
      [5.85, 5.94, 0.37, 0.395, 0xffbd53],
      [5.94, 6.07, 0.427, 0.427, 0x754022],
      [6.07, 6.287, 0.435, 0.25, 0xffbc51],
      [6.287, 6.39, 0.25, 0.064, 0xa95521],
    ])
      rod(s * x, s * end, r, t, c)
    b.ball(s * 6.036, 0, 0.422, 0.29, 0.336, 0.143, 0xffd272, 2)
    b.ball(s * 6.036, 0, 0.487, 0.196, 0.241, 0.111, [1.13, 0.095, 0.008], 2)
    for (const y of [-0.22, 0, 0.22]) b.ball(s * 5.219, y, 0.494 - y * y, 0.059, 0.064, 0.054, 0xfff1ae, 2)
  }
  renderer.setSize(640, 64, false)
  const camera = new T.OrthographicCamera(-6.4, 6.4, 0.64, -0.64, 0.1, 20)
  camera.position.z = 4
  const scene = new T.Scene()
  const mesh = b.mesh(mat)
  scene.add(mesh)
  renderer.render(scene, camera)
  document.documentElement.style.setProperty('--roll', 'url(' + renderer.domElement.toDataURL() + ')')
  mesh.geometry.dispose()
}
let studio
export function prepareStudio() {
  studio ??= createStudio()
}
function createStudio() {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 12)
  camera.position.z = 5
  const mat = materials().hand
  paintRoll(renderer, mat)
  renderer.setSize(342, 372, false)
  const icon = document.createElement('canvas')
  icon.width = icon.height = 112
  const brush = icon.getContext('2d')
  const scene = new T.Scene(),
    models = new Map()
  const heroes = new Map()
  const lens = new T.OrthographicCamera(-1.14, 1.14, 1.24, -1.24, 0.1, 12)
  lens.position.set(0, 1.89, 6)
  lens.lookAt(0, 0.92, 0)
  function draw(k, angle) {
    renderer.setViewport(0, 0, 112, 112)
    let mesh = models.get(k)
    if (!mesh) {
      mesh = model(k, mat)
      models.set(k, mesh)
    }
    mesh.position.set(0, 0, 0)
    mesh.rotation.x = 0.135
    mesh.rotation.y = angle + (bowRange[k] ? 1.43 : 0)
    const bounds = new T.Box3().setFromObject(mesh, true),
      size = bounds.getSize(new T.Vector3())
    mesh.position.copy(bounds.getCenter(new T.Vector3())).negate()
    camera.zoom = 1.82 / Math.max(size.x, size.y)
    camera.updateProjectionMatrix()
    scene.clear()
    scene.add(mesh)
    renderer.render(scene, camera)
    brush.clearRect(0, 0, 112, 112)
    brush.drawImage(renderer.domElement, 0, renderer.domElement.height - 112, 112, 112, 0, 0, 112, 112)
    return icon
  }
  draw.hero = (role, time, equipped, angle) => {
    if (!heroes.has(role)) heroes.set(role, heroModel(role, mat))
    const actor = heroes.get(role)
    renderer.setViewport(0, 0, 342, 372)
    if (equipped) actor.wear(equipped.weapon, equipped.armor)
    else actor.startingGear()
    actor.pose(time, { angle })
    scene.clear()
    scene.add(actor.root)
    renderer.render(scene, lens)
    return renderer.domElement
  }
  return draw
}
export const hasPortrait = (k) =>
  codices[k] || treasures[k] || ['hand', 'body', 'neck', 'ring'].includes(items[k]?.[1])
export function portrait(k) {
  prepareStudio()
  return studio(k, -0.24).toDataURL()
}
export function previewHero(panel, role, equipped) {
  const canvas = panel.querySelector('.hero-model')
  const context = canvas.getContext('2d')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const start = performance.now()
  let previous = -Infinity
  if (equipped) {
    let last
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId)
      last = e.clientX
    }
    canvas.onpointermove = (e) => {
      if (!canvas.hasPointerCapture(e.pointerId)) return
      panel.dataset.angle = Number(panel.dataset.angle || -0.18) + (e.clientX - last) * 0.022
      last = e.clientX
      if (reduced) frame(start, true)
    }
  }
  function frame(now, force = false) {
    if (!panel.open || !canvas.isConnected) return
    if (force || now - previous >= 40) {
      const t = (now - start) / 1000
      const image = studio.hero(
        role,
        t,
        equipped,
        equipped ? Number(panel.dataset.angle || -0.18) : undefined
      )
      context.clearRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0)
      previous = now
    }
    if (!reduced) requestAnimationFrame(frame)
  }
  frame(start)
}
export function inspectGear(panel, k) {
  const img = panel.querySelector('.detail img')
  if (!img || !hasPortrait(k) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 112
  const context = canvas.getContext('2d')
  img.replaceWith(canvas)
  const start = performance.now()
  let previous = -Infinity
  function pose(now) {
    if (!panel.open || !canvas.isConnected) return
    if (now - previous >= 50) {
      const angle = 0.58 * Math.sin((now - start) * 0.0013 - 0.45)
      context.clearRect(0, 0, 112, 112)
      context.drawImage(studio(k, angle), 0, 0)
      previous = now
    }
    requestAnimationFrame(pose)
  }
  pose(start)
}
