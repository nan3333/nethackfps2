import * as T from 'three'
import { tile } from './dungeon.js'
import { rites } from './throne.js'

const tau = Math.PI * 2
const point = (o, y) => new T.Vector3(o.x * tile, y, o.z * tile)
const clamp = (v) => T.MathUtils.clamp(v, 0, 1)
export const tints = {
  lance: 0xffcf47,
  siphon: 0xff2768,
  aegis: 0x3affa9,
  ice: 0x60caff,
  shard: 0x77faff,
  bolt: 0x7eafff,
  storm: 0x91cfff,
  bell: 0xafffde,
  wand: 0xff7421,
  fireball: 0xff5d0f,
  healing: 0x61ff9b,
  teleport: 0xc16bff,
}

// The two concentric inscriptions share one geometry per seal. The outer
// teeth point inward so a rotating seal is still legible at low resolution.
function seal(color) {
  const coords = []
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32,
      b = a + tau / 32
    const at = (r, t) => [r * Math.cos(t), r * Math.sin(t), 0]
    for (const radius of [0.78, 1]) coords.push(...at(radius, a), ...at(radius, b))
    if (i % 2 === 0)
      coords.push(
        ...at(0.98, a - 0.07),
        ...at(i % 4 ? 0.85 : 0.65, a),
        ...at(i % 4 ? 0.85 : 0.65, a),
        ...at(0.98, a + 0.07)
      )
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  return new T.LineSegments(
    geo,
    new T.LineBasicMaterial({ color, transparent: true, depthWrite: false, blending: T.AdditiveBlending })
  )
}

function pieces(group, count, color, shape = new T.OctahedronGeometry(1)) {
  const mat = new T.MeshBasicMaterial({
    color,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  })
  return Array.from({ length: count }, () => {
    const mesh = new T.Mesh(shape, mat)
    group.add(mesh)
    return mesh
  })
}

function play(view, time, duration, g, animate) {
  view.scene.add(g)
  view.effects.push({
    g,
    t: time,
    duration,
    animate,
    material: {
      dispose() {
        const owned = new Set()
        g.traverse((p) => {
          if (p.material) owned.add(p.material)
          if (p.geometry && !p.isSprite) owned.add(p.geometry)
        })
        owned.forEach((o) => o.dispose())
      },
    },
  })
}

function light(view, center, color, strength) {
  const { flash, flare } = view.mat.uniforms
  flash.value.copy(center)
  const c = new T.Color(color)
  flare.value.set(c.r, c.g, c.b).multiplyScalar(strength)
}

// One camera-facing fan, with a bright narrow core inside each soft ray.
// Depth testing lets the band and stones interrupt the light at its source.
export function crownRays(parent, diameter) {
  const rays = new T.Mesh(
    new T.PlaneGeometry(diameter, diameter),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { time: { value: 0 }, intensity: { value: 1 } },
      vertexShader: `
      varying vec2 point;
      void main(){
        point=uv*2.-1.;
        vec4 centre=modelViewMatrix*vec4(0.,0.,0.,1.);
        centre.xy+=position.xy*length(modelMatrix[0].xyz);
        gl_Position=projectionMatrix*centre;
      }`,
      fragmentShader: `
      varying vec2 point;
      uniform float time,intensity;
      void main(){
        float r=length(point);
        if(r>.99||r<.055)discard;
        float a=atan(point.x,point.y);
        float upward=smoothstep(-.57,.84,point.y/r);
        float phase=12.*a+.74*sin(5.*a+time*.39)+.53*sin(time*.63);
        float line=.5+.5*cos(phase);
        float span=.61+.21*cos(3.*a-time*.31)+.14*sin(7.*a+time*.57);
        float fall=1.-smoothstep(.12,span,r);
        float needles=pow(max(0.,.5+.5*cos(23.*a-time*.28)),34.);
        float core=pow(max(0.,line),18.);
        float rays=(.28*line*line+.43*core+.24*needles)*fall;
        float aura=.19*exp(-5.*r);
        float opacity=(rays*(.18+.82*upward)+aura)*smoothstep(.055,.185,r);
        vec3 colour=mix(vec3(1.,.39,.058),vec3(1.,.88,.48),.29*core+.61*fall);
        gl_FragColor=vec4(colour,opacity*intensity);
      }`,
    })
  )
  parent.add(rays)
  return rays
}

export function coronation(view, actor) {
  const g = actor.g
  const halo = seal(0xffd469)
  halo.rotation.x = -Math.PI / 2
  g.add(halo)
  const rays = crownRays(g, 4.62)
  const center = new T.Vector3()
  const star = g.children[3],
    haze = g.children[2]
  actor.aura = (t) => {
    halo.position.y = 0.07
    halo.rotation.z = t * 0.72
    halo.scale.setScalar(0.81 + 0.052 * Math.sin(t * 3))
    const y = actor.body.position.y + 0.244
    rays.position.y = y
    rays.material.uniforms.time.value = t
    rays.material.uniforms.intensity.value = 0.83 + 0.09 * Math.sin(t * 2.6)
    star.position.set(0, y + 0.18, 0)
    star.scale.set(0.39, 0.39, 1)
    haze.position.y = y
    haze.scale.set(2.18, 2.31, 1)
    haze.material.opacity = 0.37 + 0.07 * Math.sin(t * 3.1)
    light(view, rays.getWorldPosition(center), 0xffab33, 1.54 + 0.21 * Math.sin(t * 3.1))
  }
  actor.disposeAura = () => {
    g.remove(halo, rays)
    for (const mesh of [halo, rays]) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
}

// Motes fly from the shrine to the hero's moving position. In first person
// the final ring passes through the bottom of the view like a rising ward.
export function blessing(view, time, source) {
  const g = new T.Group()
  const shrine = !!source
  const color = shrine ? 0xffc651 : tints.aegis
  const start = shrine ? point(source, 1.64) : view.camera.position.clone()
  const floor = seal(color),
    ward = seal(shrine ? 0xffef9d : 0xaaffff)
  g.add(floor, ward)
  floor.rotation.x = ward.rotation.x = -Math.PI / 2
  const glow = view.sprite(g, color, 2, 2, 0.8)
  const motes = pieces(g, 32, shrine ? 0xffdf80 : 0x6cfff9)
  const panes = pieces(
    g,
    12,
    color,
    shrine ? new T.BoxGeometry(0.034, 1, 0.034) : new T.CircleGeometry(0.38, 6)
  )
  play(view, time, shrine ? 1.65 : 0.88, g, (_, u) => {
    const head = view.camera.position
    const pulse = Math.sin(Math.PI * u),
      lift = T.MathUtils.smoothstep(u, 0.18, 0.85)
    floor.position.copy(start).y = 0.08
    floor.rotation.z = u * 3
    floor.scale.setScalar(0.4 + 1.65 * Math.sin(Math.PI * u * 0.75))
    floor.material.opacity = pulse
    ward.position.copy(head).y = 0.1 + lift * 2.16
    ward.rotation.z = -u * 3.6
    ward.material.opacity = pulse
    ward.scale.setScalar(0.72 + pulse * 0.57)
    glow.position.lerpVectors(start, head, lift).y += Math.sin(lift * Math.PI) * 0.65
    glow.scale.set(2.1, 4 * pulse, 1)
    glow.material.opacity = pulse * (1 - lift)
    panes.forEach((p, i) => {
      const a = (i * tau) / 12 + u * 1.6
      const h = (2.7 + Math.cos(3 * a)) * pulse
      p.position.copy(shrine ? start : head)
      p.position.x += 0.92 * Math.sin(a)
      p.position.z += 0.92 * Math.cos(a)
      p.position.y = shrine ? h / 2 : 1.25 + 0.25 * (i % 2)
      p.rotation.y = a
      p.scale.y = shrine ? h : 1.7 * pulse
    })
    panes[0].material.opacity = pulse * (shrine ? 0.55 : 0.24)
    motes.forEach((p, i) => {
      const a = i * 2.4 + u * 4,
        f = T.MathUtils.smoothstep(u, i * 0.009, 0.67 + i * 0.009)
      p.position.lerpVectors(start, head, f)
      p.position.x += Math.sin(a) * f
      p.position.z += Math.cos(a) * f
      p.position.y += Math.sin(f * Math.PI) * (0.25 + 0.22 * (i % 6)) + ((i % 9) - 4) * 0.19 * f
      p.scale.set(0.038, 0.105, 0.038).multiplyScalar(pulse)
    })
    light(view, glow.position, color, 2.4 * pulse)
  })
}

// One pair of rails and a marching chevron per threatened tile. Reuse
// them while the turn is paused and after loading a saved windup.
export function royalTrail(scene) {
  const group = new T.Group()
  scene.add(group)
  const cells = Array.from({ length: 10 }, () => {
    const cell = new T.Group()
    group.add(cell)
    const marks = pieces(cell, 4, rites.charge.color, new T.BoxGeometry(1, 1, 1))
    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1
      marks[i].scale.set(0.066, 0.045, 2.26)
      marks[i].position.x = sign * 0.88
      marks[i + 2].scale.set(0.8, 0.05, 0.16)
      marks[i + 2].rotation.y = sign * 0.65
      marks[i + 2].position.x = sign * 0.28
    }
    return cell
  })
  return (aim, t) => {
    group.visible = !!aim?.lane
    if (!group.visible) return
    const yaw = Math.atan2(aim.x - aim.from.x, aim.z - aim.from.z)
    cells.forEach((cell, i) => {
      const p = aim.lane[i]
      cell.visible = !!p
      if (!p) return
      cell.position.set(p.x * tile, 0.09, p.z * tile)
      cell.rotation.y = yaw
      cell.children[0].material.opacity = 0.72 + 0.26 * Math.cos(6 * t - i * 1.4)
    })
  }
}

export function royalRush(view, now, event) {
  const { m, aim, contact, escaped } = event
  const start = point(aim.from, 0.65),
    end = point(m, 0.65)
  const color = rites.charge.color
  const group = new T.Group()
  const sparks = pieces(group, 36, color)
  const dust = view.sprite(group, color, 3.4, 3.4, 0.7)
  const duration = contact - event.delay
  play(view, now + event.delay, duration + 0.56, group, (t) => {
    const age = t - now - contact
    group.visible = age >= -duration
    if (!group.visible) return
    const fly = clamp(1 + age / duration),
      burst = clamp(age / 0.56)
    dust.position.lerpVectors(start, end, fly)
    dust.material.opacity = (0.46 + 0.44 * Math.exp(-Math.abs(age) * 20)) * (1 - burst)
    sparks.forEach((p, i) => {
      const angle = i * 2.4
      const r = 0.5 + (escaped ? 3 : 1.4) * burst
      p.position.lerpVectors(start, end, clamp(fly - 0.02 * (i % 11) * (1 - fly)))
      p.position.x += r * Math.sin(angle)
      p.position.z += r * Math.cos(angle)
      p.position.y += 0.21 * (i % 6) + burst * (3.8 + (i % 4) - 7 * burst)
      p.rotation.z = angle + burst * 5
      p.scale.set(0.07, 0.24, 0.07).multiplyScalar(1 - burst)
    })
    light(view, dust.position, color, (1 - burst) * (1 + 3 * Math.exp(-Math.abs(age) * 15)))
  })
}

export function royalMagic(view, time, event) {
  const { m, aim, escaped } = event
  const kind = aim?.rite || 'rage'
  const color = rites[kind]?.color ?? 0xff2c19
  const from = point(m, 1.94)
  const target = aim ? point(aim, 0.12) : point(m, 0.12)
  const g = new T.Group()
  const glyph = seal(color)
  glyph.rotation.x = -Math.PI / 2
  g.add(glyph)
  const wave = kind === 'tide' || kind === 'rage'
  const bind = kind === 'bind'
  const glow = view.sprite(g, color, 2.2, 2.2, 1)
  const shards = pieces(g, 32, color)
  const rim = pieces(g, 1, color, new T.TorusGeometry(1, 0.038, 4, 48))[0]
  rim.rotation.x = -Math.PI / 2
  play(view, time, 0.76, g, (t, u) => {
    g.visible = t >= time
    if (!g.visible) return
    const fly = clamp(u / 0.33),
      blast = clamp((u - 0.33) / 0.67)
    const radius = wave ? 0.25 + Math.max(1.5, from.distanceTo(target) - 0.35) * u * 3 : 0.48 + blast * 2.4
    glyph.position.copy(wave ? from : target).y = 0.08
    glyph.scale.setScalar(radius)
    glyph.rotation.z = u * 3
    glyph.material.opacity = 1 - blast
    rim.position.copy(glyph.position).y = bind ? 0.2 + fly : 0.28
    rim.scale.set(radius, radius, 1.9)
    rim.material.opacity = (1 - blast) * 0.7
    glow.position.copy(wave ? from : target)
    glow.position.y = wave ? 0.5 : bind ? 1.32 : 4.1 - 3.65 * fly * fly
    glow.material.opacity = 0.86 * (1 - blast)
    shards.forEach((p, i) => {
      const a = (tau * i) / shards.length + u,
        height = (i % 7) * 0.09
      if (bind) {
        const f = (i / shards.length + u * 1.6) % 1
        p.position.lerpVectors(target, from, f)
        p.position.y += 1.3 * (1 - f) + 0.26 * Math.sin(a * 4)
        p.position.x += Math.sin(4 * a) * (0.26 + (escaped ? blast * 2 : 0))
        p.position.z += Math.cos(4 * a) * (0.26 + (escaped ? blast * 2 : 0))
      } else {
        const r = wave ? radius : 0.18 + (0.54 + height) * blast * 2
        p.position.copy(glow.position)
        p.position.x += r * Math.sin(a)
        p.position.z += r * Math.cos(a)
        p.position.y += wave ? height * 0.53 : height + blast * (height * 6 - 3.4 * blast)
      }
      p.scale.set(0.075, bind ? 0.085 : 0.21 + height, 0.075).multiplyScalar(1 - blast)
      p.rotation.z = bind ? a : Math.sin(a) * blast
    })
    light(view, glow.position, color, 3 * (1 - blast))
  })
}

export function spellTrace(view, time, kind, target) {
  const color = tints[kind]
  if (!color) return
  const g = new T.Group()
  const glyph = seal(color)
  g.add(glyph)
  const frost = target && (kind === 'ice' || kind === 'shard')
  const drain = target && kind === 'siphon',
    beam = target && kind === 'lance'
  const piecesCount = frost ? 12 : drain ? 24 : 8
  const motes = pieces(g, piecesCount, color)
  const source = new T.Vector3(-0.29, -0.18, -0.65)
    .applyQuaternion(view.camera.quaternion)
    .add(view.camera.position)
  const ray = beam ? pieces(g, 1, 0xffed9e, new T.CylinderGeometry(0.045, 0.023, 1, 6))[0] : null
  const axis = new T.Vector3(0, 1, 0)
  const dest = target || source
  play(view, time, drain ? 0.68 : 0.51, g, (_, u) => {
    const f = clamp(u * 3.7),
      fade = 1 - T.MathUtils.smoothstep(u, 0.3, 1)
    if (view.casting && f < 1) source.copy(view.castSource)
    glyph.position.copy(dest)
    glyph.quaternion.copy(view.camera.quaternion)
    glyph.rotateZ(u * 2.7)
    glyph.scale.setScalar(target ? 0.18 + 0.82 * u : 0.08 + 0.14 * u)
    glyph.material.opacity = 0.86 * fade
    if (ray) {
      const dir = dest.clone().sub(source)
      ray.scale.y = dir.length() * f
      ray.quaternion.setFromUnitVectors(axis, dir.normalize())
      ray.position.lerpVectors(source, dest, f / 2)
      ray.material.opacity = fade
    }
    motes.forEach((p, i) => {
      const a = (tau * i) / piecesCount + u * 1.6
      if (frost) {
        p.position.set(dest.x + Math.cos(a) * 0.76, 0.26 + f * 0.43, dest.z + Math.sin(a) * 0.76)
        p.scale.set(0.13, f * (0.58 + 0.15 * (i % 4)), 0.13).multiplyScalar(fade)
        p.rotation.set(Math.sin(a) * 0.37, 0, -Math.cos(a) * 0.37)
      } else if (drain || beam) {
        const along = clamp((drain ? u * 1.6 : f) - (i / piecesCount) * 0.6)
        p.position.lerpVectors(drain ? dest : source, drain ? view.camera.position : dest, along)
        const r = 0.28 * Math.sin(Math.PI * along)
        p.position.x += r * Math.sin(a * 3)
        p.position.y += r * Math.cos(a * 3)
        p.scale.setScalar(0.063 * fade)
      } else {
        const r = target ? 0.32 + u : 0.12 + 0.2 * u
        p.position
          .set(Math.sin(a) * r, Math.cos(a) * r, 0)
          .applyQuaternion(view.camera.quaternion)
          .add(dest)
        p.scale.setScalar((target ? 0.068 : 0.015) * fade)
      }
    })
  })
}
