import * as T from 'three'
import { Batch } from './art.js'

// The same bolt path is drawn with a bright core and two wider, translucent halos.
export function forkedBolt(camera, target, scene, palm) {
  const start =
    palm ?? new T.Vector3(-0.51, -0.32, -0.62).applyQuaternion(camera.quaternion).add(camera.position)
  const span = target.distanceTo(start)
  const right = new T.Vector3(1, 0, 0).applyQuaternion(camera.quaternion)
  const up = new T.Vector3(0, 1, 0).applyQuaternion(camera.quaternion)
  const root = new T.Group()
  function path(a, b, n, spread) {
    const points = []
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        scale = Math.sin(t * Math.PI) * spread
      points.push(
        a
          .clone()
          .lerp(b, t)
          .addScaledVector(right, (Math.random() - 0.5) * scale)
          .addScaledVector(up, (Math.random() - 0.5) * scale)
      )
    }
    return points
  }
  const trunk = path(start, target, 14, Math.min(1.22, 0.24 * span))
  const arcs = [trunk]
  for (let j = 0; j < 7; j++) {
    const fork = trunk[3 + Math.floor(j * 1.5)]
    const end = fork
      .clone()
      .lerp(target, 0.21)
      .addScaledVector(up, (j % 2 ? 1 : -1) * (0.19 + Math.random() * 0.43))
      .addScaledVector(right, (Math.random() - 0.5) * 0.92)
    arcs.push(path(fork, end, 5, 0.28))
  }
  for (const [width, color, opacity] of [
    [0.0095, 0xf3ffff, 1],
    [0.026, 0x469fff, 0.62],
    [0.073, 0x234afc, 0.21],
  ]) {
    const batch = new Batch()
    arcs.forEach((arc, index) => {
      for (let i = 1; i < arc.length; i++) {
        const r = width * (index === 0 ? 1 : 0.57 * (1 - i / (arc.length + 1)))
        batch.rod(arc[i - 1].toArray(), arc[i].toArray(), r, r, 0xffffff, 5, 4)
      }
    })
    const mesh = batch.mesh(
      new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: T.AdditiveBlending })
    )
    mesh.userData.brightness = opacity
    root.add(mesh)
  }
  if (palm) {
    // Pivot about the struck creature as the casting hand draws back.
    root.position.copy(target)
    for (const mesh of root.children) mesh.position.copy(target).negate()
    root.userData.axis = start.clone().sub(target).normalize()
    root.userData.length = span
  }
  scene.add(root)
  return root
}
export function fadeBolt(scene, bolt, age, palm) {
  if (palm && bolt.userData.axis) {
    const direction = palm.clone().sub(bolt.position)
    bolt.scale.setScalar(direction.length() / bolt.userData.length)
    bolt.quaternion.setFromUnitVectors(bolt.userData.axis, direction.normalize())
  }
  for (const mesh of bolt.children) {
    mesh.material.opacity =
      mesh.userData.brightness *
      (age < -0.08
        ? 0.35
        : age < 0.018
          ? 1
          : age < 0.055
            ? 0.31
            : age < 0.1
              ? 0.85
              : Math.max(0, 1 - (age - 0.1) / 0.165))
  }
  if (age > 0.265) {
    scene.remove(bolt)
    for (const m of bolt.children) {
      m.geometry.dispose()
      m.material.dispose()
    }
    return null
  }
  return bolt
}
// Short lived meshes share a lifetime with the corresponding cast.
export function spellEffect(view, kind, time, impact) {
  const g = new T.Group()
  const cam = view.camera
  const light = view.mat.uniforms
  const fire = kind === 'fireball'
  const heal = kind === 'healing'
  const tint = fire ? 0xff5714 : heal ? 0x49ff9a : 0xa653ff
  const halo = view.sprite(g, tint, 1, 1, 1)
  const parts = []
  const mesh = (shape, color) => {
    const piece = new T.Mesh(
      shape,
      new T.MeshBasicMaterial({
        color,
        blending: T.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        side: T.DoubleSide,
      })
    )
    g.add(piece)
    return piece
  }
  const dot = () => mesh(new T.OctahedronGeometry(0.1), 0xffdf89)
  const core = fire ? dot() : null
  const ring = mesh(new T.TorusGeometry(1, fire ? 0.038 : 0.014, 4, 32), tint)
  const windup = view.hero?.root.visible ? 0.135 : 0
  const start = new T.Vector3(-0.32, -0.22, -0.72).applyQuaternion(cam.quaternion).add(cam.position)
  for (let i = 0; i < (fire ? 15 : 26); i++) {
    if (fire) parts.push(dot())
    else if (heal) {
      const piece = mesh(new T.BoxGeometry(0.064, 0.018, 0.013), i % 3 ? 0x73ffbb : 0xffe79b)
      const bar = piece.clone()
      bar.rotation.z = Math.PI / 2
      piece.add(bar)
      parts.push(piece)
    } else parts.push(mesh(new T.BoxGeometry(0.009, 0.009, 1), i % 3 ? 0xbf78ff : 0xffd5ff))
  }
  view.scene.add(g)
  view.effects.push({
    g,
    t: time,
    duration: fire ? 0.69 : heal ? 0.83 : 0.49,
    material: {
      dispose() {
        for (const obj of g.children) {
          obj.material.dispose()
          if (obj.isMesh) obj.geometry.dispose()
        }
      },
    },
    animate(_, a) {
      const fade = 1 - T.MathUtils.smoothstep(a, 0.45, 1)
      if (fire) {
        if (windup && a < 0.335 && view.casting) start.copy(view.castSource)
        const fly = T.MathUtils.clamp((a - windup) / (0.335 - windup), 0, 1)
        const blast = Math.max(0, (a - 0.335) / 0.665)
        core.position.lerpVectors(start, impact, fly)
        core.position.y += 0.17 * Math.sin(fly * Math.PI)
        core.scale.setScalar(0.72 + fly * 1.6 + Math.sin(blast * Math.PI) * 6)
        core.rotation.set(6 * a, 4 * a, a)
        core.material.opacity = fade
        halo.position.copy(core.position)
        halo.scale.setScalar(1.15 + fly + 4.6 * Math.sin(Math.PI * blast))
        ring.position.copy(impact)
        ring.rotation.x = Math.PI * 0.48
        ring.scale.setScalar(0.01 + blast * 3.6)
        ring.visible = blast > 0
        parts.forEach((p, i) => {
          const v = i * 2.4
          p.material.color.setHex(i % 2 ? 0xff3c09 : 0xff9711)
          p.material.opacity = fade
          p.scale.setScalar((1.3 - i * 0.06) * (1 + blast))
          if (!blast)
            p.position.lerpVectors(start, impact, Math.max(0, fly - 0.015 * i)).y +=
              0.17 * Math.sin(fly * Math.PI) + 0.065 * Math.sin(v + fly * 12)
          else
            p.position.set(
              impact.x + blast * 2.2 * Math.cos(v),
              impact.y + blast * (i % 5) - 3.2 * blast * blast,
              impact.z + blast * 2.2 * Math.sin(v)
            )
        })
        light.flash.value.copy(core.position)
      } else {
        g.position.copy(cam.position)
        g.quaternion.copy(cam.quaternion)
        halo.position.set(0, heal ? -0.64 : 0.02, -0.95)
        halo.scale.setScalar(heal ? 2.6 : 2.2)
        const pulse = Math.sin(Math.PI * a)
        ring.rotation.x = heal ? 1.37 : 0
        ring.position.set(0, heal ? -0.61 + a * 0.55 : 0, heal ? -0.93 : -1.7 + a * 1.62)
        ring.scale.setScalar(heal ? 0.56 + pulse * 0.26 : 0.22 + a * 0.83)
        parts.forEach((p, i) => {
          const angle = i * 2.4 + (heal ? a * 0.92 : a * 1.65)
          const phase = (i * 0.373 + a) % 1
          const radius = (heal ? 0.52 : 0.38) + (0.38 * (i % 7)) / 7
          p.position.set(
            Math.cos(angle) * radius,
            heal ? 1.55 * phase - 0.88 : Math.sin(angle) * radius,
            heal ? -1.05 + 0.31 * Math.sin(angle) : -2.25 + phase * 2.44
          )
          p.material.opacity = Math.sin(phase * Math.PI) * fade
          if (heal) p.scale.setScalar(0.43 + 0.67 * Math.sin(phase * Math.PI))
          else p.scale.z = 0.18 + pulse * 0.66
        })
        light.flash.value.copy(cam.position)
      }
      ring.material.opacity = fade * 0.78
      halo.material.opacity = fade * (fire ? 1 : heal ? 0.52 : 0.77)
      const { r, g: green, b } = halo.material.color
      light.flare.value.set(r, green, b).multiplyScalar(fade * (fire ? 3.2 : 1.4))
    },
  })
}
