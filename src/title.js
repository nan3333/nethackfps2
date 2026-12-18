import { MathUtils, PerspectiveCamera } from 'three'
import { Game, floors, foes, populations } from './game.js'
import { tile } from './dungeon.js'

const radius = 3.6
const depths = [1, 2, 3, 4]
const residents = [...new Set(depths.flatMap((d) => populations[d - 1]))]

function* shuffled(choices, random) {
  const pool = choices.slice()
  while (pool.length) yield pool.splice(Math.floor(random() * pool.length), 1)[0]
}

// Plan the whole cycle so two enemies exclusive to the same floor can't get
// stranded together at the end. Try another pairing if a choice blocks the rest.
function planCycle(random, remaining, lastDepth, lastKind) {
  if (!remaining.length) return []
  for (const kind of shuffled(remaining, random)) {
    if (kind === lastKind) continue
    for (const depth of shuffled(depths, random)) {
      if (depth === lastDepth || !populations[depth - 1].includes(kind)) continue
      const rest = planCycle(
        random,
        remaining.filter((k) => k !== kind),
        depth,
        kind
      )
      if (rest) return [{ kind, depth }, ...rest]
    }
  }
}

// Aim height, frame height and width in world units, including space for wings and weapons.
const framing = {
  bat: [1.54, 2.45, 3.25],
  goblin: [1.09, 2.72, 2.72],
  newt: [0.48, 1.64, 2.1],
  spider: [0.6, 1.9, 2.85],
  bones: [1.07, 2.7, 2.2],
  furnace: [1.11, 2.8, 2.4],
  knight: [1.19, 2.98, 2.5],
  moth: [1.48, 2.48, 3.4],
  wraith: [1.4, 2.95, 2.4],
}

export class TitleScene {
  constructor(random = Math.random) {
    this.random = random
    this.queue = []
    this.camera = new PerspectiveCamera(66, 1, 0.035, 33)
    this.pointer = this.angle = 0
    this.elapsed = 0
    this.next()
  }
  get label() {
    const { depth } = this.game.s
    return `${foes[this.enemy.kind][0]} on depth ${depth}, ${floors[depth - 1]}`
  }
  pause() {
    this.lastTick = undefined
  }
  // Count only time spent looking at the title, independent of the capped animation delta.
  due(time) {
    this.elapsed += time - (this.lastTick ?? time)
    this.lastTick = time
    if (this.elapsed < 15000) return false
    this.elapsed %= 15000
    return true
  }
  next() {
    if (!this.queue.length)
      this.queue = planCycle(this.random, residents, this.game?.s.depth, this.enemy?.kind)
    const { kind, depth } = this.queue.shift()
    this.game = new Game(Math.floor(this.random() * 2 ** 32))
    this.game.enter(depth)
    // Stage a single resident at the entrance arch, clear of loot and other actors.
    const { s, f } = this.game
    this.enemy = { kind, x: s.x, z: s.z - 2 }
    f.mobs = [this.enemy]
    f.objects = f.objects.filter((o) => o.kind === 'up' || o.kind === 'down')
    this.lastAttack = -Infinity
  }
  frame({ left, top, width, height }, viewportWidth, viewportHeight) {
    // Shift the lens to the space left by the menu, even on a portrait phone.
    const [, h, w] = framing[this.enemy.kind]
    const scale = Math.min(height / h, width / w)
    const halfFov = MathUtils.degToRad(this.camera.fov / 2)
    this.camera.zoom = (scale * 2 * radius * Math.tan(halfFov)) / viewportHeight
    this.camera.setViewOffset(
      viewportWidth,
      viewportHeight,
      (viewportWidth - width) / 2 - left,
      (viewportHeight - height) / 2 - top,
      viewportWidth,
      viewportHeight
    )
  }
  taunt(now) {
    if (now - this.lastAttack < 0.7) return
    this.lastAttack = now
    return { type: 'attack', m: this.enemy, delay: 0, pace: 1.55 }
  }
  update(t, delta, reduced) {
    const { camera, enemy } = this
    const [focus] = framing[enemy.kind]
    const age = t - this.lastAttack
    const recoil = MathUtils.smoothstep(age, 0.19, 0.31) - MathUtils.smoothstep(age, 0.31, 0.72)
    this.angle = MathUtils.damp(this.angle, this.pointer * 0.29, 6, delta)
    const angle = reduced ? 0 : this.angle + 0.045 * Math.sin(t * 0.39)
    const distance = radius + (reduced ? 0 : 0.42 * recoil)
    const x = enemy.x * tile,
      z = enemy.z * tile
    const height = focus < 1 ? 1.45 : focus + 0.43
    camera.position.set(x + distance * Math.sin(angle), height, z + distance * Math.cos(angle))
    camera.lookAt(x, focus, z)
  }
}
