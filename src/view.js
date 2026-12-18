import { revealChest } from './coffer.js'
import { openCodex, studyDuration } from './study.js'
import { townSquare } from './town.js'
import { followHero, Orbit } from './camera.js'
import { heroModel } from './heroes.js'
import { firstPersonBow, looseArrow } from './bows.js'
import { castingGlove, castPose, swingPose } from './firstPerson.js'
import { treasures, codices, bowRange } from './loot.js'
import { themes } from './themes.js'
import { rig, advance, track, houndFacing, defeat, react, strikeAt } from './motion.js'
import { swingTime } from './combatTiming.js'
import * as T from 'three'
import { materials } from './art.js'
import { section, tile } from './dungeon.js'
import { climbDuration, climbPose, grip, lantern } from './shaft.js'
import { gauntlet, hand, model } from './models.js'
import { earlyModel } from './earlyCreatures.js'
import { blessing, coronation, royalMagic, royalRush, royalTrail, spellTrace, tints } from './runes.js'
import { rites } from './throne.js'
import { forkedBolt, fadeBolt, spellEffect } from './magic.js'
import { key, items, foes, rng, volleys } from './game.js'

export const stepMs = 216
const clamp = (x, l = 0, h = 1) => Math.max(l, Math.min(h, x))
function firelight(t, x, z) {
  const phase = t * 9 + x * 11.7 + z * 5.2
  return 1 + 0.055 * Math.cos(phase * 1.48) + 0.034 * Math.sin(phase * 0.68) + 0.023 * Math.sin(phase * 2.3)
}
function glowTexture(flame = false, hue = 0xff8423) {
  const c = document.createElement('canvas')
  c.width = c.height = flame ? 32 : 128
  const g = c.getContext('2d')
  if (flame) {
    const edge = new T.Color(hue)
    const bright = '#' + edge.clone().lerp(new T.Color(0xffffff), 0.52).getHexString()
    for (let j = 0; j < 32; j++) {
      const a = Math.sin(j * 0.39) * (32 - j) * 0.12
      for (let i = 0; i < 32; i++) {
        const d = Math.abs(i - 16 - a)
        if (d > Math.min(j * 0.36, 8, Math.sqrt(32 - j) * 3) + Math.sin(j * 7)) continue
        g.fillStyle =
          d < j * 0.25 && j > 12 ? '#fffdbe' : d < j * 0.38 && j > 6 ? bright : '#' + edge.getHexString()
        g.fillRect(i, j, 1, 1)
      }
    }
  } else {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [a, b] of [
      [0, 1],
      [0.18, 0.52],
      [0.48, 0.16],
      [1, 0],
    ])
      grad.addColorStop(a, 'rgba(255,255,255,' + b + ')')
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 128)
  }
  const tex = new T.CanvasTexture(c)
  tex.magFilter = T.NearestFilter
  return tex
}
export class View {
  constructor(canvas) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    })
    this.renderer.autoClear = false
    this.mat = materials()
    this.scene = new T.Scene()
    this.trail = royalTrail(this.scene)
    this.hands = [grip(this.mat.actor), grip(this.mat.actor)]
    for (const hand of this.hands) {
      hand.visible = false
      this.scene.add(hand)
    }
    this.overlay = new T.Scene()
    this.camera = new T.PerspectiveCamera(66, 1, 0.035, 33)
    this.eye = new T.PerspectiveCamera(66, 1, 0.01, 5)
    this.camera.rotation.order = 'YXZ'
    this.chase = this.camera.clone()
    this.castSource = new T.Vector3()
    this.variations = { swing: 0, shot: 0, cast: 0 }
    this.orbit = new Orbit()
    this.zoomStep = 0
    this.zoom = 0
    this.heroes = new Map()
    this.bank = {}
    this.sections = new Map()
    this.actors = new Map()
    this.effects = []
    this.start = -10
    this.pitch = -0.025
    this.lowAim = 0
    this.yaw = 0
    this.foot = 1
    this.jumpStart = -1
    this.bursts = []
    this.orb = glowTexture()
    this.lanterns = ['up', 'down'].map((kind) => {
      const g = new T.Group()
      this.sprite(g, 0xff8a1c, 1.35, 1.35, 0.42)
      this.scene.add(g)
      return { kind, g }
    })
    this.flames = []
    this.shadow = new T.MeshBasicMaterial({
      map: this.orb,
      color: 0x08050a,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    })
    this.plane = new T.PlaneGeometry(1, 1)
    this.playerShadow = new T.Mesh(this.plane, this.shadow)
    this.playerShadow.rotation.x = -Math.PI / 2
    this.playerShadow.scale.setScalar(2.55)
    this.scene.add(this.playerShadow)
    this.torches = []
    this.makeTorch = (sparks) => {
      const g = new T.Group()
      this.sprite(g, 0xff650e, 3.52, 3.52, 0.42)
      this.sprite(g, 0xff9e21, 1.5, 1.8, 0.52)
      this.sprite(g, 0xffffff, 0.93, 0.91, 1, true)
      if (sparks) for (let j = 0; j < 6; j++) this.sprite(g, 0xffce52, 0.045, 0.064, 1)
      this.torches.push(g)
      this.scene.add(g)
    }
    const r = rng(76)
    const dust = new T.BufferGeometry()
    dust.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        Array.from({ length: 390 * 3 }, (_, i) => (i % 3 === 1 ? r() * 5.2 : (r() - 0.5) * 23)),
        3
      )
    )
    this.dust = new T.Points(
      dust,
      new T.PointsMaterial({
        size: 0.013,
        color: 0xffdfa0,
        transparent: true,
        opacity: 0.57,
        blending: T.AdditiveBlending,
        depthWrite: false,
      })
    )
    this.scene.add(this.dust)
    this.resize()
  }
  sprite(group, color, w, h, opacity, flame = false) {
    const sp = new T.Sprite(
      new T.SpriteMaterial({
        color,
        map: flame ? this.fire : this.orb,
        blending: flame ? T.NormalBlending : T.AdditiveBlending,
        depthWrite: false,
        opacity,
        transparent: true,
      })
    )
    sp.scale.set(w, h, 1)
    group.add(sp)
    return sp
  }
  resize() {
    const a = innerWidth / innerHeight,
      ratio = Math.min(devicePixelRatio, 960 / innerWidth, 720 / innerHeight)
    this.renderer.setSize(Math.round(innerWidth * ratio), Math.round(innerHeight * ratio), false)
    for (const c of [this.camera, this.chase, this.eye]) {
      c.aspect = a
      c.updateProjectionMatrix()
    }
  }
  get busy() {
    return !!(this.trip || this.opening || this.study)
  }
  climb(game, event) {
    const pos = (o) => new T.Vector3(o.x * tile, 0, o.z * tile)
    this.trip = {
      final: event.final,
      ascending: event.ascending,
      from: this.camera.position.clone(),
      origin: pos(event.origin),
      exit: pos(event.exit),
      finish: pos(game.s),
      yaw: this.yaw,
      pitch: this.pitch,
      time: performance.now() / 1000,
    }
    if (event.ascending) this.trip.finish.z += 0.99
    this.yaw = event.ascending ? Math.PI : 0
    this.pitch = -0.025
  }
  sync(game, events = []) {
    const { s, f } = game
    const outfit = game.equipped('body')?.kind ?? 'tunic'
    this.outfit = outfit
    this.glove = this.bank['glove-' + outfit] ??= gauntlet(outfit)
    if (this.arm) this.arm.geometry = this.glove
    if (this.consumable) this.consumable.geometry = this.glove
    const traveled = this.f !== f
    if (traveled || events.some((e) => e.type === 'open' && e.kind === 'door')) {
      const { floorPlan, gridUV } = this.mat.uniforms
      const { width, data } = floorPlan.value.image
      gridUV.value.set(1 / (tile * width), 0.5 / width)
      data.fill(0)
      for (const [id, cell] of Object.entries(f.tiles)) {
        const [x, z] = id.split(',').map(Number)
        // A door is centered in its tile. Allow a little spill on its near face.
        data[z * width + x] = cell === '+' ? 60 : 255
      }
      floorPlan.value.needsUpdate = true
    }
    if (traveled) {
      if (this.town) {
        this.town.dispose()
        this.town = null
      }
      for (const effect of this.effects) {
        this.scene.remove(effect.g)
        effect.material?.dispose()
      }
      this.effects = []
      this.lanterns.forEach(({ kind, g }, i) => {
        const shaft = f.objects.find((o) => o.kind === kind)
        if (kind === 'up') {
          const opening = this.mat.uniforms.shaft.value
          if (shaft) opening.set(shaft.x * tile, shaft.z * tile)
          else opening.setScalar(999)
        }
        g.visible = !!shaft
        if (shaft) g.position.set(...lantern(shaft.x * tile, shaft.z * tile, kind === 'up'))
        else g.position.setScalar(999)
        this.mat.uniforms.lanterns.value[i].copy(g.position)
      })
      this.walk = null
      this.jumpStart = -1
      for (const { mesh } of this.sections.values()) {
        this.scene.remove(mesh)
        mesh.geometry.dispose()
      }
      this.sections.clear()
      this.boom = null
      this.f = f
      this.yaw = s.yaw
      this.camera.position.set(s.x * tile, 1.58, s.z * tile)
      this.mat.changeDepth(game.biome)
      this.theme = themes[game.biome - 1]
      this.fire = this.flames[game.biome - 1] ??= glowTexture(true, this.theme.fire)
      this.dust.material.color.set(this.theme.mote)
      this.dust.material.size = s.depth === 4 ? 0.033 : s.depth === 6 ? 0.022 : 0.013
    }
    if (events.some((e) => e.type === 'blink')) {
      this.walk = null
      this.camera.position.set(s.x * tile, 1.58, s.z * tile)
    }
    if (traveled || events.some((e) => e.type === 'step' || e.type === 'blink')) {
      const x0 = Math.floor(s.x / 4) * 4,
        z0 = Math.floor(s.z / 4) * 4
      for (let x = x0 - 12; x <= x0 + 12; x += 4)
        for (let z = z0 - 12; z <= z0 + 12; z += 4) {
          if (x < 0 || z < 0 || x > 28 || z > 28 || this.sections.has(key(x, z))) continue
          const lamps = [],
            mesh = section(f, x, z, s.seed + 7919 * s.depth, lamps, this.mat.world, game.biome, s.depth)
          this.scene.add(mesh)
          this.sections.set(key(x, z), { mesh, lamps })
        }
      this.lights = Array.from(this.sections.values()).flatMap((o) => o.lamps)
      const dist = ([x, , z]) => (x - tile * s.x) ** 2 + (z - tile * s.z) ** 2
      this.lights.sort((a, b) => dist(a) - dist(b))
      // Every sconce in view gets a flame. Only the closest ones need individual sparks.
      const visible = this.lights.filter((loc) => dist(loc) < 37 ** 2)
      while (this.torches.length < visible.length) this.makeTorch(this.torches.length < 6)
      this.torches.forEach((g, i) => {
        const loc = visible[i]
        g.children[0].material.color.set(this.theme.fire)
        g.children[1].material.color.set(this.theme.fire)
        g.children[2].material.map = this.fire
        for (const sp of g.children.slice(3)) sp.material.color.set(this.theme.mote)
        g.visible = !!loc
        g.position.set(...(loc || [999, 999, 999]))
      })
    }
    const all = [...f.objects.filter((o) => o.kind !== 'up' && o.kind !== 'down'), ...f.mobs]
    if (s.pet) all.push(s.pet)
    if (traveled)
      this.doors = Object.entries(f.tiles)
        .filter(([, v]) => v === '+')
        .map(([id]) => {
          const [x, z] = id.split(',').map(Number)
          return { x, z, kind: 'door', across: !!game.tile(x + 1, z) }
        })
    all.push(...this.doors.filter((o) => game.tile(o.x, o.z) === '+'))
    const now = performance.now() / 1000
    // Stage impacts before removing slain actors. Even a lethal blow needs
    // to meet the blade or projectile before the target starts falling.
    const deaths = new Map()
    for (const e of events) {
      const actor = this.actors.get(e.m)
      if (!actor) continue
      if (e.type === 'hit') react(actor, e, now, s)
      if (e.type === 'attack') strikeAt(actor, e, now)
      if (e.type === 'slain') deaths.set(e.m, now + e.delay)
    }
    for (const [o, a] of this.actors) {
      if (!traveled && all.includes(o) && (o.kind || 'hound') === a.kind) {
        if (a.living) track(a, o.x * tile, o.z * tile, now)
        continue
      }
      this.actors.delete(o)
      a.disposeAura?.()
      const picked = events.find((e) => e.type === 'pickup' && e.o === o)
      if (!deaths.has(o)) a.material?.dispose()
      if (deaths.has(o)) this.effects.push(defeat(a, deaths.get(o)))
      else if (picked && o.kind === 'altar') {
        this.effects.push({
          g: a.g,
          t: now,
          duration: 1.45,
          animate: (_, u) => {
            a.g.position.y = -2.3 * T.MathUtils.smoothstep(u, 0.18, 1)
          },
        })
      } else if (picked && a.reveal) {
        a.reveal.collect(now)
      } else if (!traveled && (picked || o.kind === 'door'))
        this.effects.push({ g: a.g, t: now, picked, door: o.kind === 'door', from: a.g.position.clone() })
      else this.scene.remove(a.g)
    }
    for (const o of all) {
      if (o.hidden || this.actors.has(o)) continue
      const k = o.kind || 'hound',
        g = new T.Group(),
        early = foes[k] && earlyModel(game, k),
        id = early ? 'early-' + k : k + !!o.across
      this.bank[id] ??= early
        ? early(this.mat.actor, k)
        : model(k, foes[k] || k === 'hound' || k === 'merchant' ? this.mat.actor : this.mat.world, o.across)
      const body = this.bank[id].clone()
      g.add(body)
      const living = foes[k] || k === 'hound' || k === 'merchant',
        loot = !living && (!!items[k] || k === 'gold')
      if (living || loot || k === 'chest') {
        const shadow = new T.Mesh(this.plane, this.shadow)
        shadow.name = 'shadow'
        shadow.rotation.x = -Math.PI / 2
        shadow.position.y = 0.032
        shadow.scale.setScalar(living ? 2.9 : 1.7)
        g.add(shadow)
      }
      if (loot) {
        const glow = this.sprite(
          g,
          codices[k]?.color ?? treasures[k]?.[6] ?? (k === 'saber' || k === 'ether' ? 0x53bfff : 0xff9d21),
          1.5,
          1.4,
          0.32
        )
        glow.position.y = 0.39
        const star = this.sprite(g, 0xffed91, 0.15, 0.15, 0.95)
        star.position.y = 0.68
      }
      if (k === 'chest') {
        g.rotation.y = Math.PI / 5
        g.getObjectByName('shadow').scale.set(1.53, 1.19, 1)
      }
      if (k === 'altar') {
        const halo = this.sprite(g, 0xffb32b, 3.25, 3.25, 0.45)
        halo.position.y = 1.67
        this.sprite(halo, 0xffe395, 0.18, 0.56, 0.48)
      }
      g.position.set(o.x * tile, 0, o.z * tile)
      this.scene.add(g)
      this.actors.set(o, {
        g,
        body,
        kind: k,
        living,
        loot,
        ...(living ? rig(body, o.x * 34 + o.z * 17) : {}),
      })
      if (k === 'crown') coronation(this, this.actors.get(o))
    }
    if (events.some((e) => e.type === 'swing'))
      this.landed = events.some((e) => e.type === 'hit' && !e.spell && !e.source)
    for (const [o, a] of this.actors) if (a.kind === 'hound') a.watch = game.houndTargets(o).watch
    let launched = false
    const shot = events.find((e) => e.type === 'shot')
    let arrowTarget
    for (const e of events) {
      if (['swing', 'shot', 'pickup', 'use', 'cast', 'equip', 'open'].includes(e.type)) {
        this.start = now
        this.motion = e.type
        this.actionKind = e.kind
        // Advance only on a resolved action, independently of simulation RNG.
        this.variant = this.variations[e.type] ?? 0
        if (Object.hasOwn(this.variations, e.type)) this.variations[e.type] = (this.variant + 1) % 3
      }
      if (e.type === 'study' && !s.end) this.study = openCodex(this, e.kind, now)
      if (e.type === 'step') {
        const continuing = this.walk && now - this.walk.t < stepMs / 1000 + 0.08
        const heading = Math.atan2(s.x - e.from.x, e.from.z - s.z)
        const change = continuing ? this.walk.heading - heading : 0
        this.walk = {
          dodge: e.dodge,
          from: e.from,
          t: now,
          begin: continuing ? this.walk.begin : now,
          heading,
          turn: Math.atan2(Math.sin(change), Math.cos(change)),
        }
        this.foot *= -1
      }
      if (e.type === 'blessing') blessing(this, now, e)
      if (e.type === 'enrage') royalMagic(this, now, e)
      if (e.type === 'cast') {
        if (e.kind === 'aegis') blessing(this, now)
        else {
          if (['healing', 'teleport'].includes(e.kind)) spellEffect(this, e.kind, now)
          spellTrace(this, now, e.kind)
        }
      }
      if (e.type === 'jump') this.jumpStart = now
      if (e.type === 'use' && ['drink', 'eat'].includes(e.action)) {
        if (this.consumable) this.overlay.remove(this.consumable)
        this.motion = e.action
        this.consumableAt = now
        this.consumable = this.bank[e.kind + '-held'] ??= hand(this.mat.hand, e.kind, this.glove)
        this.consumable.geometry = this.glove
        this.overlay.add(this.consumable)
      }
      if (e.type === 'attack' && e.aim) {
        if (e.aim.rite === 'charge') {
          royalRush(this, now, e)
          const move = this.actors.get(e.m)?.move
          if (move) {
            move.t = now + e.delay
            move.duration = e.contact - e.delay
            move.rush = true
          }
        } else if (e.aim.rite) royalMagic(this, now + e.delay, e)
        else this.volley(e, now + e.delay)
      }
      if (e.type === 'hit') {
        const impact = this.impact(e, now, e.spell)
        if (shot && e.effect === shot.kind) arrowTarget = impact
        if (e.spell) spellTrace(this, now, e.spell, impact)
        if (e.spell === 'fireball' && !launched) {
          launched = true
          spellEffect(this, 'fireball', now, impact)
        }
      }
    }
    if (shot) looseArrow(this, shot, now, arrowTarget)
    this.nextWeapon = game.weapon
    if (traveled) this.equip()
  }
  openChest(o) {
    const actor = this.actors.get(o)
    const item = (this.bank[o.inside + 'false'] ??= model(o.inside, this.mat.world))
    actor.reveal = revealChest(this, actor, item.clone(), performance.now() / 1000)
    this.opening = actor.reveal
  }
  volley({ m, aim, rolling }, time) {
    const from = new T.Vector3(m.x * tile, 1.45, m.z * tile)
    const to = new T.Vector3(aim.x * tile, 1.51, aim.z * tile)
    const g = new T.Group()
    this.scene.add(g)
    const head = this.sprite(g, volleys[m.kind][1], 1.4, 1.4, 0.98)
    const core = this.sprite(g, 0xfff6ce, 0.42, 0.42, 1)
    for (let i = 1; i <= 8; i++) {
      const tail = head.clone()
      tail.scale.multiplyScalar(0.48 - i * 0.048)
      g.add(tail)
    }
    this.effects.push({
      g,
      t: time,
      duration: 0.32,
      material: {
        dispose() {
          head.material.dispose()
          core.material.dispose()
        },
      },
      animate: (t, a) => {
        g.visible = t >= time
        g.children.forEach((part, i) => {
          const progress = clamp((a - 0.14 - Math.max(0, i - 1) * 0.022) * 1.52)
          part.position.lerpVectors(from, to, progress)
          if (rolling) part.position.y += 0.85 * Math.sin(Math.PI * progress)
        })
        head.material.opacity = core.material.opacity = clamp((1 - a) * 6)
      },
    })
  }
  impact(m, time, spell) {
    const dest = new T.Vector3(
      m.x * tile,
      ['newt', 'spider', 'scorpion'].includes(m.m.kind)
        ? 0.58
        : ['bat', 'moth', 'oracle'].includes(m.m.kind)
          ? 1.49
          : 1.22,
      m.z * tile
    )
    const origin = new T.Vector3(0.22, -0.15, -0.68)
      .applyQuaternion(this.camera.quaternion)
      .add(this.camera.position)
    const source = m.source ? new T.Vector3(m.source.x * tile, 1, m.source.z * tile) : origin
    const impact = dest.lerp(source, Math.min(0.36, 0.63 / dest.distanceTo(source)))
    if (!spell) {
      const glint = new T.Group()
      glint.position.copy(impact)
      this.scene.add(glint)
      const physical = ['knight', 'king', 'furnace'].includes(m.m.kind)
      const color = physical ? 0xffdc85 : 0xff7528
      const slash = this.sprite(glint, 0xfff1c4, 1, 1, 1)
      slash.material.rotation = m.source ? -0.73 : 0.61
      const spark = this.sprite(glint, color, 1, 1, 1)
      spark.material.rotation = slash.material.rotation + Math.PI / 2
      const halo = this.sprite(glint, color, 1, 1, 1)
      const at = time + m.delay
      const weight = m.source ? 0.58 : clamp(0.61 + m.n * 0.046, 0.7, 1.28)
      this.effects.push({
        g: glint,
        t: at,
        duration: 0.147,
        material: {
          dispose() {
            glint.children.forEach((p) => p.material.dispose())
          },
        },
        animate(t, u) {
          glint.visible = t >= at
          const f = weight * (1 - u)
          slash.scale.set(1.89 * f, 0.06 + 0.14 * f, 1)
          spark.scale.set(0.76 * f, 0.102 * f, 1)
          halo.scale.setScalar(1.22 * weight)
          slash.material.opacity = spark.material.opacity = 1 - u
          halo.material.opacity = f * 0.67
        },
      })
    }
    const lightning = ['bolt', 'storm', 'trident'].includes(spell)
    const vertices = new T.BufferGeometry()
    const count = spell ? 60 : 29,
      points = new T.Float32BufferAttribute(new Float32Array(count * 3), 3)
    vertices.setAttribute('position', points)
    const cloud = new T.Points(
      vertices,
      new T.PointsMaterial({
        size: spell ? 0.085 : 0.054,
        color:
          tints[spell] ??
          treasures[spell || m.effect]?.[6] ??
          (spell === 'wand' || spell === 'fireball' ? 0xff5922 : spell ? 0x71dfff : 0xffb02e),
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      })
    )
    cloud.frustumCulled = false
    this.scene.add(cloud)
    const speeds = Array.from({ length: count }, () =>
      new T.Vector3(Math.random() - 0.5, Math.random() - 0.31, Math.random() - 0.5).multiplyScalar(5)
    )
    this.bursts.push({
      time: time + m.delay,
      cloud,
      points,
      speeds,
      impact,
      origin,
      spell,
      lightning,
    })
    return impact
  }
  sparks(t) {
    const { flare, flash } = this.mat.uniforms
    flare.value.setScalar(0)
    this.bursts = this.bursts.filter((burst) => {
      const { time, cloud, points, speeds, impact, origin, spell } = burst
      const age = t - time
      // Let the arm extend before connecting lightning to the moving palm.
      const fromHand = this.casting && spell !== 'trident'
      if (burst.lightning && (!fromHand || age >= -0.02)) {
        burst.bolt = forkedBolt(this.camera, impact, this.scene, fromHand ? this.castSource : null)
        burst.lightning = false
      }
      if (fromHand && age < 0) origin.copy(this.castSource)
      if (burst.bolt) burst.bolt = fadeBolt(this.scene, burst.bolt, age, fromHand ? this.castSource : null)
      if (spell && spell !== 'fireball' && age < 0.23) {
        flash.value.copy(impact)
        const { r, g, b } = cloud.material.color
        flare.value
          .set(r, g, b)
          .multiplyScalar(2.2)
          .multiplyScalar(clamp(1 - (age + 0.05) * 3.6))
      }
      if (age > 0.4) {
        cloud.geometry.dispose()
        cloud.material.dispose()
        this.scene.remove(cloud)
        return false
      }
      cloud.visible = age >= 0 || spell === 'wand' || spell === 'shard'
      speeds.forEach((v, i) => {
        const a = age - i * 0.0008
        if (a < 0) {
          const p = origin.clone().lerp(impact, clamp(1 + a / 0.12))
          points.setXYZ(i, p.x + v.x * 0.015, p.y + v.y * 0.015, p.z + v.z * 0.015)
        } else points.setXYZ(i, impact.x + v.x * a, impact.y + v.y * a - 5 * a * a, impact.z + v.z * a)
      })
      points.needsUpdate = true
      cloud.material.opacity = clamp(1 - age / 0.4)
      return true
    })
  }
  equip() {
    this.overlay.clear()
    this.consumable = null
    this.held = this.nextWeapon
    this.arm = this.bank['arm' + this.held] ??= hand(this.mat.hand, this.held, this.glove)
    this.arm.geometry = this.glove
    this.overlay.add(this.arm)
  }
  poseCast(game, time, active, narrow) {
    this.casting = this.motion === 'cast' && time >= 0 && time < 0.41 && !game.s.end
    if (this.casting && active === this.chase) {
      this.hero.palm.localToWorld(this.castSource.set(0, 0.082, 0.101))
    }
    if (!this.casting || active === this.chase) {
      this.castHand?.removeFromParent()
      return
    }
    const glove = (this.bank['casting-' + this.outfit] ??= castingGlove(this.outfit))
    if (!this.castHand) {
      this.castHand = new T.Mesh(glove, this.mat.hand)
      this.focus = new T.Mesh(new T.OctahedronGeometry(0.042), new T.MeshBasicMaterial())
      this.focus.position.set(0.036, 0.138, -0.092)
      this.castHand.add(this.focus)
    }
    if (!this.castHand.parent) this.overlay.add(this.castHand)
    this.castHand.geometry = glove
    castPose(this.castHand, time, this.variant, narrow)
    this.focus.material.color.setHex(tints[this.actionKind] ?? 0x8dcaff)
    this.focus.rotation.set(time * 12, time * 21, 0)
    this.focus.scale.setScalar(
      T.MathUtils.smoothstep(time, 0, 0.09) - T.MathUtils.smoothstep(time, 0.13, 0.245)
    )
    // The overlay camera shares the dungeon lens but has an identity transform.
    this.focus.getWorldPosition(this.castSource).applyQuaternion(active.quaternion).add(active.position)
  }
  playerView(game, t, delta, motion) {
    const role = game.s.role
    if (!this.heroes.has(role)) this.heroes.set(role, heroModel(role, this.mat.actor, false))
    const hero = this.heroes.get(role)
    if (this.hero !== hero) {
      this.hero?.root.removeFromParent()
      this.hero = hero
      this.scene.add(hero.root)
    }
    const ratio = followHero(this, game, delta)
    // A tight recess can leave no room behind the head. Use the eye until clear.
    if (ratio < 0.24 - 0.13 * this.orbit.blend) return this.camera
    hero.root.visible = this.playerShadow.visible = true
    const { x, z } = this.camera.position
    this.playerShadow.position.set(x, 0.028, z)
    hero.root.position.set(x, motion.jump * 0.52, z)
    hero.root.rotation.y = Math.PI - this.yaw
    hero.wear(this.held, game.equipped('body')?.kind)
    const resting =
      t - (this.walk?.t ?? -1) > 0.48 &&
      t - this.jumpStart > 0.7 &&
      motion.elapsed > 0.6 &&
      !this.consumable &&
      !this.study
    this.idle = T.MathUtils.damp(this.idle ?? 0, resting ? 1 : 0, resting ? 3 : 36, delta)
    hero.pose(t, { ...motion, pitch: this.pitch, angle: 0, idle: this.idle })
    return this.chase
  }
  render(game, t, delta, titleCamera = null) {
    const trip = this.trip,
      progress = trip ? clamp((t - trip.time) / climbDuration) : 0
    if ((trip?.final && (progress >= 0.5 || trip.skip)) || this.town) {
      if (!this.town) {
        this.town = townSquare(this, game)
        this.town.start = t
        this.arm.visible = true
        this.hands.forEach((hand) => (hand.visible = false))
      }
      if (trip?.skip) this.town.start = t - this.town.duration
      const elapsed = t - this.town.start
      this.town.render(elapsed)
      if (trip?.skip || elapsed >= this.town.duration) this.trip = null
      return
    }
    if (trip && progress >= 0.5 && this.f !== game.f) this.sync(game)
    const s = game.s,
      cam = titleCamera ?? this.camera,
      tm = swingTime(t - this.start, this.motion === 'swing' && this.landed)
    // Track the moving point along a tile, instead of accelerating toward each new cell.
    const stride = this.walk ? clamp(((t - this.walk.t) * 1000) / (this.walk.dodge ? 300 : stepMs)) : 1
    const step = Math.sin(Math.PI * stride) ** 2
    const dodge = this.walk?.dodge ? step : 0
    const rollDirection = this.walk?.dodge ? this.walk.heading - this.yaw : 0
    const from = this.walk?.from ?? s
    const travel = 1 - Math.exp(-delta * 32)
    const flight = clamp((t - this.jumpStart) / 0.48)
    const jump = 4 * flight * (1 - flight)
    const landing = Math.sin(Math.PI * clamp((t - this.jumpStart - 0.48) / 0.13))
    this.camera.position.x += (T.MathUtils.lerp(from.x, s.x, stride) * tile - this.camera.position.x) * travel
    const overPit = this.f.objects.some((o) => o.kind === 'down' && o.x === s.x && o.z === s.z)
    this.camera.position.z +=
      (T.MathUtils.lerp(from.z, s.z, stride) * tile +
        (overPit ? 0.99 * stride : 0) -
        this.camera.position.z) *
      travel
    const bob = this.headBob && !this.zoomStep && !trip ? step * (1 - jump) : 0
    const breathing = this.headBob ? Math.sin(t * 1.7) * 0.009 : 0
    this.camera.position.y =
      1.58 + breathing - bob * 0.028 + jump * 0.52 - landing * 0.07 - (this.headBob ? 0.22 * dodge : 0)
    const pick = this.motion === 'pickup' || this.motion === 'equip'
    const dip = Math.sin(clamp(tm / (pick ? 0.52 : 0.36)) * Math.PI)
    const swing = this.motion === 'swing' ? dip : 0
    const collecting = this.chestPickup !== undefined && t - this.chestPickup < 0.46
    const reach = pick && !collecting ? dip : 0
    // Keep low foes clear of the belt at melee distance. Ease out for manual pitches.
    const low =
      game.nearby(this.yaw)?.kind === 'chest' ||
      game.f.mobs.some((m) => {
        if (m.kind !== 'newt' && m.kind !== 'spider' && m.kind !== 'scorpion') return false
        const x = m.x - s.x,
          z = m.z - s.z
        return Math.abs(x) + Math.abs(z) === 1 && x * Math.sin(this.yaw) - z * Math.cos(this.yaw) > 0.79
      })
    const aim =
      low && !trip && !titleCamera
        ? 0.231 * (1 - T.MathUtils.smoothstep(Math.abs(this.pitch + 0.025), 0.065, 0.47))
        : 0
    this.lowAim += (aim - this.lowAim) * (1 - Math.exp(-delta * (low ? 9 : 3)))
    this.camera.rotation.set(
      this.pitch - this.lowAim - reach * 0.17,
      -this.yaw,
      swing * 0.018 + bob * this.foot * 0.002
    )
    this.mat.uniforms.time.value = t
    const dust = this.dust.geometry.attributes.position
    this.dust.position.set(0, 0, 0)
    for (let i = 0; i < dust.count; i++) {
      const wrap = (v, c) => v - Math.floor((v - c + 11.5) / 23) * 23
      const x = dust.getX(i) + delta * 0.17 * Math.sin(t + i),
        z = dust.getZ(i) + delta * 0.14 * Math.cos(i + t * 0.5)
      dust.setXYZ(
        i,
        wrap(x, cam.position.x),
        (dust.getY(i) + delta * this.theme.speed * (1 + 0.35 * Math.cos(i)) + 5.4) % 5.4,
        wrap(z, cam.position.z)
      )
    }
    dust.needsUpdate = true
    this.dust.frustumCulled = false
    const shrine = this.mat.uniforms.shrine.value
    this.trail(game.boss?.aim, t)
    shrine.w = 0
    for (const [o, a] of this.actors) {
      const { body, g } = a,
        k = a.kind
      g.visible =
        (k === 'king' || Math.hypot(o.x - s.x, o.z - s.z) < 13) &&
        !(o.x === s.x && o.z === s.z && ['merchant', 'altar', 'throne', 'hound'].includes(k))
      // Leave the King and his drop visible even if he backed onto the dais.
      if (
        k === 'throne' &&
        (game.mob(o.x, o.z) || game.f.objects.some((v) => v.kind === 'crown' && v.x === o.x && v.z === o.z))
      )
        g.visible = false
      if (!g.visible) continue
      const dx = cam.position.x - o.x * tile,
        dz = cam.position.z - o.z * tile
      const turn = Math.atan2(dx, dz)
      if (a.reveal) continue
      const phase = t * 3 + o.x * 57
      if (
        k === 'altar' &&
        (!shrine.w || dx * dx + dz * dz < (shrine.x - cam.position.x) ** 2 + (shrine.z - cam.position.z) ** 2)
      ) {
        const pulse = 1 + 0.1 * Math.sin(t * 2.2)
        shrine.set(g.position.x, 1.67, g.position.z, pulse)
        g.children[1].material.opacity = 0.46 * pulse
      }
      if (a.living) {
        const target = a.attacks[0]?.target ?? (t - a.strike < 0.37 ? a.target : null)
        const facing =
          k === 'hound'
            ? houndFacing(a, o, target, t)
            : target
              ? Math.atan2(target.x - o.x, target.z - o.z)
              : turn
        if (k === 'king') {
          const resting = o.recovery && t >= (a.restAt ?? 0)
          a.rest = T.MathUtils.damp(a.rest ?? 0, resting ? (o.stunned ? 1 : 0.68) : 0, 12, delta)
          a.braced = T.MathUtils.damp(a.braced ?? 0, o.aim?.lane || a.move?.rush ? 1 : 0, 16, delta)
        }
        advance(a, t, delta, facing, o.frozen, !!o.aim && !o.aim.lane)
        if (o.aim && !a.charge) {
          a.charge = this.sprite(g, rites[o.aim.rite]?.color ?? volleys[k][1], 1.9, 1.9, 1)
          a.charge.position.set(0, 1.45, 0.68)
          this.sprite(a.charge, 0xfffacd, 0.24, 0.24, 1)
        }
        if (a.charge) {
          a.charge.visible = !!o.aim
          if (o.aim?.rite) {
            a.charge.material.color.setHex(rites[o.aim.rite].color)
            a.charge.position.set(-0.62, 2.4 + 0.12 * Math.sin(t * 6), 0.64)
          }
          a.charge.scale.setScalar(1.92 + 0.38 * Math.sin(t * 12))
        }
      } else if (a.loot) {
        body.position.y =
          (bowRange[k] ? 0.78 : k === 'crown' ? 0.84 : items[k]?.[1] === 'hand' ? 0.42 : 0.123) +
          Math.sin(phase) * 0.065
        if (k === 'crown') body.scale.setScalar(1.48)
        g.rotation.y = turn + Math.sin(t) * 0.32
        g.children[3].position.x = Math.sin(t * 2) * 0.19
      }
    }
    if (this.nextWeapon !== this.held && (!pick || tm > 0.24)) this.equip()
    const useTime = this.consumable
      ? clamp((t - this.consumableAt) / (this.motion === 'eat' ? 0.79 : 1.04))
      : 1
    if (this.hero) this.hero.root.visible = false
    this.playerShadow.visible = false
    let active = cam
    this.zoom = T.MathUtils.damp(this.zoom, this.zoomStep, 17, delta)
    if (Math.abs(this.zoomStep - this.zoom) < 0.005) this.zoom = this.zoomStep
    if (this.zoom > 0.24 && !titleCamera && !trip && !this.opening && !collecting) {
      const direction = this.walk
        ? this.walk.heading - this.yaw + this.walk.turn * (1 - T.MathUtils.smoothstep(stride, 0, 0.47))
        : 0
      const ramp =
        this.walk && !this.walk.dodge
          ? T.MathUtils.smoothstep(t - this.walk.begin, 0, 0.076) *
            (1 - T.MathUtils.smoothstep(t - this.walk.t - stepMs / 1000, 0, 0.124))
          : 0
      active = this.playerView(game, t, delta, {
        stride: ramp * Math.cos(direction),
        strafe: ramp * Math.sin(direction),
        phase: Math.PI * (stride + (this.foot > 0 ? 1 : 0)),
        roll: this.walk?.dodge ? stride : 0,
        rollDirection,
        jump,
        landing,
        reach,
        motion: this.motion,
        variant: this.variant,
        kind: this.actionKind,
        elapsed: tm,
        drink: T.MathUtils.smoothstep(useTime, 0, 0.34) - T.MathUtils.smoothstep(useTime, 0.69, 1),
        useTime,
      })
    } else this.boom = null
    const narrow = clamp((1.36 - cam.aspect) / 0.96)
    this.poseCast(game, tm, active, narrow)
    this.sparks(t)
    for (const actor of this.actors.values()) if (actor.g.visible) actor.aura?.(t)
    this.effects = this.effects.filter(
      ({ g, t: start, picked, door, from, duration = 0.34, animate, material }) => {
        const a = clamp((t - start) / duration)
        if (a === 1) {
          material?.dispose()
          this.scene.remove(g)
          return false
        }
        if (animate) animate(t, a)
        else if (picked) {
          const end = new T.Vector3(0.25, -0.32, -0.58).applyQuaternion(cam.quaternion).add(cam.position)
          g.position.lerpVectors(from, end, a)
          g.scale.setScalar(1 - a * 0.93)
        } else if (door) g.position.y = a * 5.4
        return true
      }
    )
    const lamps = this.mat.uniforms.lamps.value
    const dist = ([x, , z]) => (x - cam.position.x) ** 2 + (z - cam.position.z) ** 2
    this.lights.sort((a, b) => dist(a) - dist(b))
    const cutoff = this.lights[lamps.length]
    const radius = cutoff ? Math.hypot(cam.position.x - cutoff[0], cam.position.z - cutoff[2]) : 40
    lamps.forEach((light, i) => {
      const loc = this.lights[i]
      if (!loc) return light.set(999, 999, 999, 0)
      const distance = Math.hypot(cam.position.x - loc[0], cam.position.z - loc[2])
      const intensity = T.MathUtils.smoothstep(radius - distance, 0, 3.6) * firelight(t, loc[0], loc[2])
      light.set(...loc, intensity)
    })
    this.torches.forEach(({ children, position, visible }) => {
      if (!visible) return
      const seed = position.x * 11.7 + position.z * 5.2
      const phase = t * 9 + seed
      const intensity = firelight(t, position.x, position.z)
      children[0].material.opacity = 0.42 * intensity
      children[1].material.opacity = 0.52 * intensity
      children[2].scale.set(0.89 + Math.sin(phase) * 0.11, 0.94 + Math.cos(phase * 1.48) * 0.15, 1)
      children[2].material.rotation = Math.sin(phase) * 0.11
      for (let j = 3; j < children.length; j++) {
        const u = (t * 1.07 + j * 0.27 + seed * 0.35) % 1
        children[j].position.set(Math.sin(phase * 0.3 + j) * u * 0.286, u * 0.85, 0.04)
        children[j].material.opacity = 1 - u
      }
    })
    const a = this.arm,
      slash = swing > 0 ? Math.sin(Math.PI * clamp((tm - 0.067) / 0.27)) : 0
    a.scale.setScalar(1 - narrow * 0.39)
    const action = this.motion === 'cast' || this.motion === 'use' || this.motion === 'open' ? dip : 0
    a.position.set(
      Math.min(0.46, 0.33 + (cam.aspect - 1.57) * 0.14) +
        Math.sin(t * 1.55) * 0.004 -
        0.44 * slash * (1 - narrow * 0.56) +
        step * 0.013 * this.foot,
      -0.287 +
        narrow * 0.05 +
        Math.sin(t * 2.5) * 0.006 -
        0.06 * slash -
        0.31 * reach -
        step * 0.016 -
        0.245 * dodge +
        0.038 * landing -
        0.055 * Math.sin(2 * Math.PI * flight) +
        0.063 * action,
      -0.731 - 0.15 * swing - 0.22 * action
    )
    a.rotation.set(
      -0.38 - swing * 0.87 - reach * 0.67 - action * 0.62,
      -0.16 + 0.34 * swing,
      0.18 -
        0.62 * dodge * Math.sin(rollDirection) -
        narrow * 0.075 +
        1.54 * slash -
        0.42 * swing -
        0.027 * step * this.foot +
        Math.sin(t * 1.42) * 0.012
    )
    if (bowRange[this.held]) {
      firstPersonBow(
        a,
        this.held,
        this.motion === 'shot' ? tm : 1,
        narrow,
        reach + action,
        0.006 * Math.sin(2.5 * t) - step * 0.016 + 0.038 * landing,
        this.variant
      )
    } else if (swing) {
      if (this.held === 'pike') {
        a.position.x += 0.29 * slash
        a.position.z -= 0.49 * slash
        a.rotation.z -= 1.23 * slash
        a.rotation.x -= 0.39 * slash
      } else if (this.held === 'crozier') {
        a.position.y += 0.18 * Math.sin(tm * 17) * swing
        a.rotation.z -= 0.76 * slash
        a.rotation.x -= 0.48 * slash
      } else if (this.held === 'khopesh') {
        a.rotation.y += 0.52 * slash
        a.rotation.z += 0.48 * slash
      }
      swingPose(a, tm, this.variant, narrow)
    }
    if (this.consumable) {
      const eat = this.motion === 'eat'
      const u = useTime
      const lift = T.MathUtils.smoothstep(u, 0, 0.34) - T.MathUtils.smoothstep(u, 0.69, 1)
      const gulp = Math.sin(u * 31) * 0.012 * lift
      this.consumable.position.set(
        0.27 - 0.11 * lift,
        -0.74 + (eat ? 0.474 : 0.535) * lift + gulp,
        -0.6 + (eat ? 0.169 : 0.185) * lift
      )
      this.consumable.rotation.set(0.1 + lift * (eat ? 0.41 : 1.13) + gulp * 3, -0.18, lift * 0.39)
      a.position.y -= 0.65 * lift
      if (u >= 1) {
        this.overlay.remove(this.consumable)
        this.consumable = null
      }
    }
    if (this.study) {
      const u = t - this.study.start
      a.position.y -=
        1.4 *
        (T.MathUtils.smoothstep(u, 0, 0.26) - T.MathUtils.smoothstep(u, studyDuration - 0.27, studyDuration))
      if (u >= studyDuration) {
        this.study.dispose()
        this.study = null
      } else this.study.animate(t)
    }
    if (trip) {
      climbPose(this, trip, progress)
      if (progress >= 1) this.trip = null
    }
    this.opening?.animate(t)
    if (collecting)
      this.arm.position.y -= 1.24 * (1 - T.MathUtils.smoothstep(t - this.chestPickup, 0.09, 0.46))
    const r = this.renderer
    r.clear()
    r.render(this.scene, active)
    if (!titleCamera && (active === cam || this.study)) {
      this.mat.uniforms.handToWorld.value.copy(active.matrixWorld)
      r.clearDepth()
      r.render(this.overlay, this.eye)
    }
  }
}
