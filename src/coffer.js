import { Batch } from './art.js'
import * as T from 'three'
import { joint } from './creatures.js'
import { rng } from './game.js'

const brass = 0xd99738,
  edge = 0xffdf85,
  iron = 0x3b2a24
const oak = [0x71351f, 0x864121, 0x60231a, 0x8c3920]
export function coffer(mat) {
  const base = new Batch(),
    lid = new Batch(),
    clasp = new Batch()
  // Mortised planks, a hollow velvet-lined well, feet and two swinging iron handles.
  base.box(0, 0.265, 0, 1.48, 0.43, 0.88, 0x411321, 4)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      base.box(0, 0.153 + j * 0.13, s * 0.45, 1.5, 0.124, 0.08, oak[j], 3)
      base.box(s * 0.73, 0.153 + j * 0.13, 0, 0.085, 0.124, 0.88, oak[3 - j], 3)
    }
    for (const y of [0.1, 0.58]) {
      base.box(0, y, s * 0.49, 1.59, 0.077, 0.05, brass, 2)
      base.box(s * 0.77, y, 0, 0.04, 0.077, 1, brass, 2)
    }
    for (const d of [-1, 1]) {
      base.box(s * 0.646, 0.063, d * 0.39, 0.215, 0.12, 0.195, iron, 2)
      base.box(s * 0.575, 0.34, d * 0.498, 0.146, 0.562, 0.046, iron, 2)
      base.box(s * 0.575, 0.34, d * 0.523, 0.095, 0.561, 0.018, brass, 2)
      for (const h of [0.136, 0.33, 0.529]) base.ball(s * 0.575, h, d * 0.54, 0.055, 0.055, 0.042, edge, 2)
      base.box(s * 0.8, 0.404, d * 0.128, 0.052, 0.104, 0.083, brass, 2)
      base.rod([s * 0.804, 0.41, d * 0.128], [s * 0.85, 0.282, d * 0.091], 0.022, 0.023, iron)
    }
    base.rod([s * 0.85, 0.282, 0.091], [s * 0.85, 0.282, -0.091], 0.024, 0.024, brass)
    base.rod([s * 0.55, 0.62, -0.5], [s * 0.7, 0.62, -0.5], 0.046, 0.046, brass)
    // Blackened corner shoes and triangular brass braces on the lock plate.
    for (const d of [-1, 1]) {
      base.box(s * 0.735, 0.173, d * 0.456, 0.141, 0.226, 0.133, iron, 2)
      base.box(s * 0.735, 0.257, d * 0.456, 0.152, 0.04, 0.146, brass, 2)
      base.ball(s * 0.734, 0.158, d * 0.525, 0.063, 0.063, 0.037, edge, 2)
    }
    base.rod([s * 0.13, 0.455, 0.511], [s * 0.514, 0.168, 0.511], 0.036, 0.018, iron, 2, 4)
    base.rod([s * 0.13, 0.455, 0.536], [s * 0.512, 0.17, 0.532], 0.012, 0.009, brass, 2, 4)
    base.box(s * 0.365, 0.412, 0.509, 0.095, 0.095, 0.037, brass, 2, 0, 0, Math.PI / 4)
    base.box(s * 0.365, 0.412, 0.534, 0.058, 0.058, 0.023, iron, 2, 0, 0, Math.PI / 4)
  }
  const rand = rng(273)
  for (let i = 0; i < 92; i++) {
    const x = (rand() - 0.5) * 1.24,
      z = (rand() - 0.5) * 0.71,
      y = 0.499 + rand() * 0.065
    base.rod([x, y - 0.033, z], [x + 0.004, y, z], 0.065, 0.066, i % 3 ? [1.45, 0.87, 0.16] : edge, 2, 9)
  }
  // Faceted barrel vault. All bands follow the same arc as the oak staves.
  const n = 10
  for (let j = 0; j < n; j++) {
    const t = Math.PI * ((j + 0.5) / n - 0.5)
    const slat = (x, r, w, h, c, k) =>
      lid.box(x, 0.612 + Math.cos(t) * r, Math.sin(t) * r, w, h, r * 0.313, c, k, t)
    slat(0, 0.458, 1.5, 0.069, oak[j % 4], 3)
    slat(0, 0.493, 0.139, 0.041, iron, 2)
    slat(0, 0.516, 0.043, 0.013, brass, 2)
    slat(0, 0.417, 1.36, 0.023, 0x48172a, 4)
    for (const side of [-1, 1]) {
      slat(side * 0.576, 0.5, 0.152, 0.046, iron, 2)
      slat(side * 0.576, 0.527, 0.094, 0.018, brass, 2)
      slat(side * 0.735, 0.481, 0.057, 0.063, brass, 2)
      if (j % 2 === 0)
        lid.ball(side * 0.576, 0.612 + Math.cos(t) * 0.544, Math.sin(t) * 0.544, 0.052, 0.049, 0.05, edge, 2)
      const h = 0.459 * Math.cos(t)
      lid.box(side * 0.731, 0.612 + h / 2, Math.sin(t) * 0.459, 0.048, h, 0.148 * Math.cos(t), oak[j % 4], 3)
    }
  }
  lid.box(0, 0.644, 0.48, 1.55, 0.062, 0.057, brass, 2)
  lid.box(0, 0.644, -0.48, 1.55, 0.062, 0.057, brass, 2)
  clasp.box(0, 0.56, 0.535, 0.185, 0.38, 0.065, iron, 2)
  clasp.box(0, 0.51, 0.571, 0.252, 0.252, 0.06, brass, 2, 0, 0, Math.PI / 4)
  clasp.box(0, 0.51, 0.61, 0.174, 0.174, 0.024, edge, 2, 0, 0, Math.PI / 4)
  clasp.ball(0, 0.55, 0.633, 0.09, 0.092, 0.05, 0x160e17)
  clasp.box(0, 0.491, 0.634, 0.035, 0.092, 0.02, 0x160e17)
  clasp.rod([-0.117, 0.726, 0.531], [0.117, 0.726, 0.531], 0.036, 0.036, edge)
  const mesh = base.mesh(mat)
  mesh.scale.setScalar(0.68)
  const top = joint(mesh, lid, 'lid', 0, 0.612, -0.475)
  joint(top, clasp, 'clasp', 0, 0.726, 0.531).position.set(0, 0.114, 1.006)
  return mesh
}

// A fan of translucent shafts fades to black (zero additive light) at the tips.
function treasureLight() {
  const pos = [],
    color = []
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.151,
      y = (i % 2 ? 0.91 : 1.23) - Math.abs(i) * 0.065
    const w = i % 2 ? 0.048 : 0.091
    const a = [x * 0.24 - 0.028, 0, 0],
      b = [x * 0.24 + 0.028, 0, 0]
    const c = [x + w, y, -0.08],
      d = [x - w, y, -0.08]
    for (const p of [a, b, c, c, d, a]) {
      pos.push(...p)
      color.push(...(p[1] ? [0, 0, 0] : [1, 0.52, 0.105]))
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  return new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
    })
  )
}

// Keep the contact shadow on the floor. Only the wooden body lifts; the prize
// and light have their own pivots so the lid can swing clear of both.
export function revealChest(view, actor, item, t) {
  const { g, body } = actor
  const lid = body.getObjectByName('lid'),
    clasp = body.getObjectByName('clasp')
  const shadow = g.getObjectByName('shadow')
  const cam = view.camera,
    start = g.position.clone(),
    yaw = g.rotation.y
  const facing = -view.yaw
  const distance = Math.hypot(start.x - cam.position.x, start.z - cam.position.z)
  const ahead = new T.Vector3(-Math.sin(facing), 0, -Math.cos(facing))
  if (distance < 1) start.copy(cam.position).addScaledVector(ahead, 1.94).setY(0)
  const turn = Math.atan2(Math.sin(facing - yaw), Math.cos(facing - yaw))
  const end = new T.Vector3()
  const prize = new T.Group()
  // Fit a ring, book, suit of armour or longbow into the same presentation space.
  const bounds = new T.Box3().setFromObject(item, true)
  const size = bounds.getSize(new T.Vector3())
  const fit = 0.634 / Math.max(size.x, size.y, size.z)
  item.position.sub(bounds.getCenter(new T.Vector3())).multiplyScalar(fit)
  item.scale.multiplyScalar(fit)
  prize.add(item)
  const light = treasureLight()
  const halo = view.sprite(g, 0xffa526, 1, 1, 0)
  const glint = view.sprite(g, 0xffedaa, 1, 1, 0)
  const specks = new T.Float32BufferAttribute(new Float32Array(26 * 3), 3)
  const sparks = new T.Points(
    new T.BufferGeometry().setAttribute('position', specks),
    new T.PointsMaterial({
      color: 0xffdb79,
      map: view.orb,
      size: 0.055,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
  )
  sparks.frustumCulled = false
  prize.visible = false
  g.add(prize, light, sparks)
  const duration = 1.18
  return {
    t,
    duration,
    animate(time) {
      const elapsed = time - t
      const ease = (a, b) => T.MathUtils.smoothstep(elapsed, a, b)
      const lift = ease(0.025, 0.47),
        fly = ease(0.08, 0.62)
      const rise = ease(0.42, 0.87),
        settle = ease(0.82, 1.06)
      const glow = ease(0.19, 0.51) * (1 - 0.48 * rise)
      const focus = ease(0, 0.19) * (1 - ease(0.94, duration))
      const frame = Math.min(1, cam.aspect * 1.12)
      const scale = 1 - (1 - frame) * fly
      const height = 0.685 * lift + 0.096 * Math.sin(Math.PI * lift) - 0.074 * rise
      end
        .copy(cam.position)
        .addScaledVector(ahead, 1.68 - 0.115 * Math.sin(Math.PI * fly))
        .setY(0)
      g.position.lerpVectors(start, end, fly)
      g.rotation.y = yaw + turn * ease(0, 0.495) + 0.13 * Math.sin(Math.PI * fly)
      body.scale.setScalar(0.68 * scale)
      body.position.y = height + (1 - scale) * 0.29
      body.rotation.z = 0.065 * Math.sin(Math.PI * 2 * fly) * (1 - fly)
      shadow.scale.set(1.53 + lift * 0.57, 1.19 + lift * 0.34, 1)
      clasp.rotation.x = -1.15 * ease(0, 0.135) + 1.02 * ease(0.25, 0.464)
      lid.rotation.x = -1.985 * ease(0.145, 0.51) + 0.21 * ease(0.505, 0.655)
      const lip = body.position.y + 0.39 * scale
      halo.position.set(0, lip + 0.076 + 0.51 * rise, -0.055)
      halo.scale.set(1.86 * scale, 1.45 * scale, 1)
      halo.material.opacity = glow
      glint.position.set(0, lip - 0.025, 0.453 * scale)
      glint.scale.set(0.33 + 0.82 * glow, 0.32, 1)
      glint.material.opacity = ease(0, 0.123) * (1 - ease(0.168, 0.42))
      light.position.set(0, lip - 0.06, -0.019)
      light.scale.set(scale, (0.34 + 0.66 * ease(0.18, 0.54)) * scale, scale)
      light.material.opacity = glow * 0.74
      sparks.material.opacity = glow
      for (let i = 0; i < specks.count; i++) {
        const a = i * 2.4 + elapsed * 1.6,
          f = (i * 0.618 + elapsed * 0.79) % 1
        const r = (0.186 + 0.43 * f) * scale
        specks.setXYZ(i, Math.sin(a) * r, lip + f * scale, Math.cos(a) * r * 0.542)
      }
      specks.needsUpdate = true
      prize.visible = rise > 0
      prize.position.set(0, lip + (0.724 * rise - 0.069 * settle) * scale, 0.188 * scale)
      prize.scale.setScalar(Math.max(0.001, rise * scale))
      prize.rotation.y = -0.25 + 2.56 * (1 - rise) + 0.263 * settle
      prize.rotation.z = -0.085 * (1 - settle)
      cam.rotation.x += focus * (-0.448 + 0.285 * lift + 0.074 * rise - cam.rotation.x)
      view.arm.position.y -= 1.24 * ease(0, 0.215)
      view.mat.uniforms.flash.value.copy(g.position).addScaledVector(ahead, -0.46).y = lip + 0.31
      view.mat.uniforms.flare.value.set(1.86, 1.25, 0.58).multiplyScalar(glow)
    },
    collect(now) {
      view.chestPickup = now
      view.scene.attach(prize)
      const from = prize.position.clone(),
        initial = prize.scale.x
      const baseY = body.position.y
      view.effects.push({
        g: prize,
        t: now,
        duration: 0.34,
        animate: (_, u) => {
          const a = T.MathUtils.smoothstep(u, 0, 1)
          end.set(0.24, -0.32, -0.52).applyQuaternion(cam.quaternion).add(cam.position)
          prize.position.lerpVectors(from, end, a)
          prize.scale.setScalar(initial * (1 - a))
        },
      })
      view.effects.push({
        g,
        t: now,
        duration: 0.35,
        material: {
          dispose() {
            for (const piece of [light, sparks]) piece.geometry.dispose()
            for (const piece of [light, sparks, halo, glint]) piece.material.dispose()
          },
        },
        animate: (_, u) => {
          const fade = 1 - T.MathUtils.smoothstep(u, 0, 1)
          body.position.y = baseY * fade
          g.scale.setScalar(fade)
          halo.material.opacity = 0.52 * fade
          light.material.opacity = 0.38 * fade
          sparks.material.opacity = fade
        },
      })
    },
  }
}
