import { treasures, assortment, codices, bowRange } from './loot.js'
import { defaultKeys } from './controls.js'
import { inside, kingTurn } from './throne.js'
export const floors = [
  'The Undercroft',
  'Salt Catacombs',
  'The Black Forge',
  'Frost Chapel',
  'Drowned Abbey',
  'Cinder Pits',
  'The Pale Court',
  'Throne of Ash',
  'Spore Gardens',
  'Clockwork Vault',
  'Amber Hive',
  'Starless Sea',
]
export const roles = {
  Warden: {
    hp: 32,
    mp: 12,
    power: 3,
    magic: 2,
    kit: 'sword',
    armor: 'mail',
    growth: [6, 3],
    trait: 'After a spell, your next melee hit restores 3 mana.',
  },
  Hexblade: {
    hp: 18,
    mp: 28,
    power: 0,
    magic: 6,
    kit: 'saber',
    armor: 'hide',
    growth: [3, 2],
    trait: 'Powerful spells. Recover an extra mana every four turns.',
  },
  Ranger: {
    hp: 22,
    mp: 10,
    power: 2,
    magic: 1,
    kit: 'briar',
    armor: 'hide',
    growth: [4, 2],
    trait: 'Bow shots deal 3 extra damage from two or more tiles away.',
  },
  Reaver: {
    hp: 40,
    mp: 8,
    power: 5,
    magic: 0,
    kit: 'axe',
    armor: 'hide',
    growth: [6, 1],
    trait: 'Every third melee hit with a weapon restores 2 health.',
  },
}
// name, equipment slot or action, potency, weight, description
export const items = {
  ...treasures,
  sword: ['Iron longsword', 'hand', 6, 5, 'A balanced blade from the old garrison.'],
  axe: ['Ash axe', 'hand', 8, 8, 'A heavy crescent of blackened iron.'],
  saber: ['Glass saber', 'hand', 7, 3, 'A light blade with a glacial edge.'],
  rune: ['Sunsteel sword', 'hand', 11, 6, 'A blade that remembers daylight.'],
  mail: ['Scale mail', 'body', 3, 8, 'Interlocking iron scales.'],
  hide: ['Leather coat', 'body', 1, 3, 'Oiled leather, stitched with sinew.'],
  plate: ['Vault plate', 'body', 5, 12, 'Heavy plates of star iron.'],
  ring: ['Ruby signet', 'ring', 3, 1, 'Adds 3 damage to melee strikes.'],
  amulet: ['Eye of the well', 'neck', 2, 1, 'Restores extra mana every fourth turn.'],
  heal: ['Crimson flask', 'drink', 16, 1, 'Restores 16 health.'],
  ether: ['Azure flask', 'drink', 12, 1, 'Restores 12 mana.'],
  food: ['Travel bread', 'eat', 150, 1, 'Restores 150 hunger and 3 health.'],
  hound: ['Ash hound', 'companion', 0, 0, 'A faithful companion. Carries no weight.'],
  meat: ['Newt steak', 'eat', 70, 1, 'Restores 70 hunger and 3 health.'],
  map: ['Scroll of sight', 'read', 0, 1, 'Reveals the floor plan and hidden traps.'],
  ward: ['Scroll of sanctuary', 'read', 0, 1, 'Removes curses and wards you for 15 turns.'],
  book: ['Codex of frost', 'read', 0, 2, 'Teaches Frost nova. Freeze nearby foes.'],
  emberBook: ['Codex of embers', 'read', 0, 2, 'Teaches Fireball. Blast a foe and its neighbors.'],
  lifeBook: ['Codex of life', 'read', 0, 2, 'Teaches Healing. Restore up to 10 health.'],
  riftBook: ['Codex of rifts', 'read', 0, 2, 'Teaches Teleport. Blink up to five tiles ahead.'],
  sunBook: ['Codex of dawn', 'read', 0, 2, 'Teaches Sun lance. Pierce a line of foes.'],
  thornBook: ['Codex of thorns', 'read', 0, 2, 'Teaches Siphon. Steal health at close range.'],
  glassBook: ['Codex of glass', 'read', 0, 2, 'Teaches Glass aegis. Absorb incoming blows.'],
  lance: ['Sun lance', 'cast', 6, 0, 'Pierce up to three foes in a straight line, up to six tiles away.'],
  siphon: ['Siphon', 'cast', 6, 0, 'Drain a foe within two tiles. Recover up to 5 health.'],
  aegis: ['Glass aegis', 'cast', 5, 0, 'Absorb up to 9 enemy damage over four turns. Does not stack.'],
  wand: ['Wand of embers', 'zap', 16, 1, 'Burns a distant foe without spending mana.'],
  vial: ['Smoky vial', 'drink', 0, 1, 'Its effect is unknown. Drinking one reveals the batch.'],
  pearl: ['Clouded pearl', 'sell', 15, 1, 'Worth 15 gold at any merchant.'],
  crown: ['Hollow Crown', 'relic', 0, 0, 'Return to the entrance with the crown.'],
  bolt: ['Lightning bolt', 'cast', 4, 0, 'Strike a foe up to six tiles away.'],
  fireball: ['Fireball', 'cast', 8, 0, 'Hit a foe up to six tiles away. Adjacent foes take half damage.'],
  healing: ['Healing', 'cast', 7, 0, 'Restore up to 10 health.'],
  teleport: [
    'Teleport',
    'cast',
    6,
    0,
    'Blink up to five tiles ahead, past foes and traps. Walls and closed doors stop you.',
  ],
  ice: ['Frost nova', 'cast', 7, 0, 'Freeze nearby foes for three turns. The King resists repeated freezes.'],
}
export const foes = {
  goblin: ['Goblin', 10, 4, 12, 6],
  newt: ['Ember newt', 5, 3, 8, 4],
  spider: ['Crypt spider', 9, 4, 15, 7],
  knight: ['Hollow guard', 18, 6, 10, 10],
  wraith: ['Wraith', 14, 6, 14, 11],
  bat: ['Vault bat', 6, 3, 16, 5],
  bones: ['Salt revenant', 14, 5, 10, 8],
  furnace: ['Forge automaton', 19, 7, 8, 12],
  moth: ['Rime moth', 9, 4, 15, 9],
  angler: ['Lantern maw', 14, 6, 11, 10],
  scorpion: ['Brimstone scorpion', 13, 5, 13, 11],
  mask: ['Ivory masquer', 16, 6, 12, 12],
  oracle: ['Ash oracle', 17, 7, 12, 14],
  puff: ['Spore bloater', 18, 5, 10, 13],
  sentinel: ['Brass sentinel', 25, 8, 9, 16],
  wasp: ['Amber hornet', 13, 5, 16, 15],
  ray: ['Abyssal ray', 21, 7, 13, 18],
  king: ['The Cinder King', 108, 12, 12, 40],
}
// At range these residents mark the tile the hero is standing on.
export const volleys = {
  bones: ['Salt shard', 0xffedbe],
  furnace: ['Cinder blast', 0xff622b],
  moth: ['Rime dart', 0x80e6ff],
  puff: ['Spore burst', 0x9fff46],
  sentinel: ['Sun lance', 0xffcd66],
  ray: ['Void pulse', 0x998eff],
  oracle: ['Ash bolt', 0xff79bc],
}
export const dirs = [
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
]
export const dir = (a) => dirs[((Math.round((a * 4) / Math.PI) % 8) + 8) % 8]
export const key = (x, z) => x + ',' + z
export const sightRange = 12
export const dodgeCooldown = 4
const at = (a, x, z) => a.find((o) => o.x === x && o.z === z)
const distance = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z))
const take = (a, v) => a.splice(a.indexOf(v), 1)
export const start = { x: 14, z: 23 }
export function rng(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export const difficulties = {
  Normal: { crown: 8, extra: 0, health: 100, interval: 45, limit: 2 },
  Veteran: { crown: 10, extra: 2, health: 130, interval: 30, limit: 3 },
  Nightmare: { crown: 12, extra: 4, health: 150, interval: 20, limit: 4 },
}
// IDs 1–8 belong to the original environments. Insert extra chambers before the throne.
function biomeAt(depth, crown) {
  return depth === crown ? 8 : depth < 8 ? depth : depth + 1
}
export function monsterHealth(kind, depth, mode = difficulties.Normal) {
  // One extra point at the entrance, then another in the Forge and the Cinder Pits.
  const bonus = 1 + (depth - 1) * 2 + Number(depth >= 3) + Number(depth >= 6)
  return Math.round(((foes[kind][1] + bonus) * mode.health) / 100)
}
function monster(x, z, kind, d, mode) {
  const hp = monsterHealth(kind, d, mode)
  return { x, z, kind, hp, max: hp, energy: 0 }
}
// The first member of each local population is exclusive to that floor.
export const populations = [
  ['bat', 'goblin', 'newt', 'spider'],
  ['bones', 'spider', 'goblin', 'newt'],
  ['furnace', 'knight', 'goblin', 'newt'],
  ['moth', 'wraith', 'spider', 'knight'],
  ['angler', 'newt', 'spider', 'wraith'],
  ['scorpion', 'knight', 'newt', 'goblin'],
  ['mask', 'wraith', 'knight', 'spider'],
  ['oracle', 'knight', 'wraith', 'goblin'],
  ['puff', 'spider', 'newt', 'wraith'],
  ['sentinel', 'knight', 'goblin', 'spider'],
  ['wasp', 'spider', 'knight', 'goblin'],
  ['ray', 'wraith', 'knight', 'newt'],
]

// Separate random stream so encounters don't move loot or change combat rolls.
export function houndDepth(seed, crown = 8) {
  const roll = rng(Math.imul(seed ^ 0x7328afe1, 0x9e3779b1))
  // Discard the first two LCG values to decorrelate adjacent seeds.
  roll()
  roll()
  for (let d = 3; d <= crown; d++) if (roll() < 0.25) return d
  return null
}
function floor(seed, d, mode, recruited, crown) {
  const biome = biomeAt(d, crown),
    pool = populations[biome - 1]
  const rand = rng(seed + d * 4159),
    pick = (a) => a[Math.floor(rand() * a.length)]
  const tiles = {},
    objects = [],
    mobs = [],
    seen = {},
    rooms = [],
    links = []
  const carve = (x, z, t = '.') => (tiles[key(x, z)] = t)
  const put = (x, z, kind, extra = {}) => objects.push({ x, z, kind, ...extra })
  function spawn(x, z, kind) {
    mobs.push(monster(x, z, kind, d, mode))
  }
  for (let i = 0; i < 9; i++) {
    const x = 5 + 9 * (i % 3),
      z = 5 + 9 * Math.floor(i / 3),
      // Reserve a wall between the 11-tile throne hall and adjacent rooms.
      w = i === 7 ? 2 : Math.min(d === crown && i < 3 ? 2 : 3, pick([1, 2, 2, 3])),
      h = i === 7 ? 2 : Math.min(d === crown && i >= 3 && i < 6 ? 2 : 3, pick([1, 2, 3]))
    rooms.push({ x, z, w, h })
    for (let a = x - w; a <= x + w; a++) for (let b = z - h; b <= z + h; b++) carve(a, b)
    if (i % 3 < 2) links.push([i, i + 1])
    if (i < 6) links.push([i, i + 3])
  }
  const connected = new Set([7])
  function connect([i, j]) {
    const a = rooms[i],
      b = rooms[j],
      dx = Math.sign(b.x - a.x),
      dz = Math.sign(b.z - a.z)
    for (let k = 1; k < 9; k++) carve(a.x + k * dx, a.z + k * dz)
    if (!(i === 4 && j === 7) && rand() < 0.8) carve(a.x + dx * 4, a.z + dz * 4, '+')
    connected.add(i)
    connected.add(j)
  }
  connect([4, 7])
  while (connected.size < 9) connect(pick(links.filter(([i, j]) => connected.has(i) !== connected.has(j))))
  for (const link of links) {
    const { x, z } = rooms[link[0]]
    if (
      rand() < 0.37 &&
      !tiles[key(x + (link[1] - link[0] === 1 ? 4 : 0), z + (link[1] - link[0] === 3 ? 4 : 0))]
    )
      connect(link)
  }
  put(14, 24, 'up')
  if (d === 1) {
    spawn(14, 21, 'goblin')
    put(16, 23, 'gold', { value: 8 })
  } else put(13, 22, 'food')
  const exit = pick([0, 1, 2])
  const arena = d === crown ? rooms[exit] : null
  if (arena) {
    arena.w = arena.h = 5
    for (let x = -5; x <= 5; x++)
      for (let z = -5; z <= 5; z++) {
        // Four solid piers break line of sight while leaving two outer lanes.
        if (Math.abs(x) === 3 && Math.abs(z) === 3) delete tiles[key(arena.x + x, arena.z + z)]
        else carve(arena.x + x, arena.z + z)
      }
  }
  const { drops, stock, exclusive } = assortment(biome, rng(Math.imul(seed ^ d, 0x9e3779b1)))
  rooms.forEach(({ x, z, w, h }, i) => {
    if (i === 7) return
    if (i === exit) {
      if (d === crown) {
        spawn(x, z, 'king')
        put(x, z - h, 'throne')
      } else put(x, z - 1, 'down')
    }
    if (i === 3) put(x, z, 'merchant', { stock, exclusive })
    else if (i === 5) put(x, z, 'altar')
    else if (i === 6 && d === 1) put(x, z, 'gold', { value: 4 })
    else if (!at(mobs, x, z)) {
      const randomKind = pick(pool)
      spawn(x, z, i === 4 || i === (d % 2 ? 0 : 2) ? pool[0] : randomKind)
    }
    if (rooms[i] !== arena && i !== 3 && i !== 5 && rand() < 0.15 + d * 0.07) {
      const secondary = pick(pool)
      spawn(x + w, z + h, secondary)
    }
    const kind = pick(drops)
    take(drops, kind)
    put(x - w, z - h, rand() < 0.28 ? 'chest' : kind, {
      bonus: Math.floor((rand() * d) / 2),
      curse: rand() < 0.14,
      inside: kind,
    })
    put(x + w, z - h, pick(['food', 'heal', 'gold', 'gold']), { value: 5 + d })
    if (rooms[i] !== arena && rand() < 0.65) put(x - w, z + h, 'trap', { hidden: true })
  })
  if (d >= 4 && !arena) {
    const guard = rooms[exit]
    spawn(guard.x - 1, guard.z, pool[0])
  }
  if (!recruited && d === houndDepth(seed, crown)) {
    const roll = rng(Math.imul(seed ^ d, 0x85ebca6b))
    const candidates = []
    for (const room of rooms) {
      if (room === arena) continue
      if (room.x === start.x && room.z === start.z) continue
      const available = []
      for (let x = room.x - room.w; x <= room.x + room.w; x++)
        for (let z = room.z - room.h; z <= room.z + room.h; z++) {
          if (x === room.x + 1 && z === room.z) continue // reserved for difficulty spawns
          if (!at(objects, x, z) && !at(mobs, x, z)) available.push({ x, z })
        }
      if (available.length) candidates.push(available)
    }
    const spots = candidates[Math.floor(roll() * candidates.length)]
    const { x, z } = spots[Math.floor(roll() * spots.length)]
    put(x, z, 'hound')
  }
  // Populate after loot and terrain so a seed gives the same dungeon on each setting.
  if (mode?.extra) {
    const chambers = rooms.filter(
      (room, i) => room !== arena && ![3, 5, 7].includes(i) && !(i === 6 && d === 1)
    )
    for (let i = 0; i < mode.extra; i++) {
      const room = pick(chambers)
      take(chambers, room)
      spawn(room.x + 1, room.z, pick(pool))
    }
  }
  return { tiles, objects, mobs, rooms, seen, arena }
}
export class Game {
  constructor(seed = Date.now() >>> 0, role = 'Warden', name = 'Aldric', difficulty = 'Normal') {
    const r = roles[role]
    this.s = {
      seed,
      difficulty,
      crownDepth: difficulties[difficulty]?.crown ?? 8,
      random: seed,
      role,
      name,
      turn: 0,
      depth: 1,
      levels: {},
      ...start,
      hp: r.hp,
      max: r.hp,
      mp: r.mp,
      mana: r.mp,
      xp: 0,
      level: 1,
      kills: 0,
      gold: 0,
      hunger: 300,
      pack: [
        { kind: r.kit, on: true },
        { kind: r.armor, on: true },
        { kind: 'heal', n: 2 },
        { kind: 'ether', n: 2 },
        { kind: 'food', n: 3 },
        { kind: 'map' },
      ],
      effects: {},
      log: [],
      practice: {},
      yaw: 0,
    }
    this.enter(1)
  }
  static bossPractice(seed, role, name, difficulty) {
    const game = new Game(seed, role, name, difficulty)
    const s = game.s
    s.bossPractice = true
    game.enter(s.crownDepth)
    const { f } = game,
      { x, z } = f.arena
    // Keep the actual generated arena, but close its exits for the practice run.
    for (const id of Object.keys(f.tiles)) {
      const [a, b] = id.split(',').map(Number)
      if (!inside(f.arena, { x: a, z: b })) delete f.tiles[id]
    }
    s.levels = { [s.depth]: f }
    f.rooms = [f.arena]
    f.mobs = f.mobs.filter((m) => m.kind === 'king')
    f.objects = f.objects.filter((o) => inside(f.arena, o))
    f.seen = { ...f.tiles }
    s.x = x
    s.z = z + 4
    s.level = 2 + s.crownDepth / 2
    const [life, focus] = roles[role].growth
    s.hp = s.max += (s.level - 1) * life
    s.mp = s.mana += (s.level - 1) * focus
    for (const item of s.pack) if (item.on) item.bonus = 2
    s.learned = Object.values(codices).map((c) => c.spell)
    s.shortcuts = { 1: 'bolt', 5: 'teleport', 6: 'ice', 7: 'aegis', 8: 'siphon', 9: 'lance' }
    return game
  }
  get biome() {
    return biomeAt(this.s.depth, this.s.crownDepth)
  }
  get crowned() {
    return this.s.pack.some((o) => o.kind === 'crown')
  }
  get threat() {
    return this.f.threat ?? this.s.depth
  }
  get companion() {
    return this.s.pet || this.s.pack.find((o) => o.kind === 'hound')
  }
  restore(state) {
    this.s = state
    // Preserve an existing throne and return path on pre-expansion saves.
    const entrance = state.levels[1]
    if (entrance && !state.crownDepth)
      entrance.objects = entrance.objects.filter(
        (o) => !(o.kind === 'saber' && o.x === 13 && o.z === 21 && o.bonus === 1)
      )
    state.crownDepth ??= state.levels[8] || this.crowned ? 8 : (difficulties[state.difficulty]?.crown ?? 8)
    const hall = state.levels[state.crownDepth]
    const king = hall?.mobs.find((m) => m.kind === 'king')
    if (king && !hall.arena) {
      const throne = hall.objects.find((o) => o.kind === 'throne')
      const room = hall.rooms?.find((r) => r.x === throne?.x && r.z === throne.z + 1)
      if (room) {
        hall.arena = room
        hall.mobs = hall.mobs.filter((m) => m === king || !inside(room, m))
        if (!inside(room, king)) {
          // An older King could pursue the player into other rooms.
          king.x = room.x
          king.z = room.z
          if (state.depth === state.crownDepth && !distance(state, king)) king.z++
        }
      }
    }
    if (state.pet) {
      state.pet.kind = 'hound'
      state.pet.mode ??= 'defensive'
    }
    // Unrecruited hounds in pre-update saves used to live at the entrance.
    for (const [depth, f] of Object.entries(state.levels)) {
      if (+depth < 3 || this.companion) f.objects = f.objects.filter((o) => o.kind !== 'hound')
    }
  }
  get f() {
    return this.s.levels[this.s.depth]
  }
  get weapon() {
    return this.equipped('hand')?.kind || 'fist'
  }
  get weaponRange() {
    return bowRange[this.weapon] ?? (this.weapon === 'pike' ? 2 : 1)
  }
  get dodgeWait() {
    return Math.max(0, (this.s.dodgeReady || 0) - this.s.turn)
  }
  get boss() {
    if (!this.f.arena) return
    const king = this.f.mobs.find((m) => m.kind === 'king')
    if (king && (inside(this.f.arena, this.s) || (distance(this.s, king) === 1 && this.sight(this.s, king))))
      return king
  }
  // Keep the duel inside the hall, including spells cast down a corridor.
  canFight(m) {
    if (!this.f.arena) return true
    return m.kind === 'king' ? this.boss === m : !this.boss
  }
  get spells() {
    return [
      'bolt',
      ...Object.values(codices)
        .map((c) => c.spell)
        .filter((k) => this.s.learned?.includes(k) || (k === 'ice' && this.s.ice)),
    ]
  }
  get usable() {
    return [
      ...this.spells,
      ...this.s.pack
        .filter((o) => ['read', 'zap', 'drink', 'eat'].includes(items[o.kind][1]))
        .map((o) => o.kind),
    ]
  }
  get belt() {
    const slots = [this.weapon, this.spells.includes('ice') ? 'ice' : 'bolt', 'heal', 'ether', 'food']
    while (slots.length < defaultKeys.length) slots.push(null)
    for (let i = 1; i < slots.length; i++) {
      const kind = this.s.shortcuts?.[i]
      if (kind && this.usable.includes(kind)) slots[i] = kind
    }
    return slots
  }
  assign(slot, kind) {
    if (!Number.isInteger(slot) || slot < 1 || slot >= defaultKeys.length || !this.usable.includes(kind))
      return false
    this.s.shortcuts ??= {}
    this.s.shortcuts[slot] = kind
    return true
  }
  get load() {
    return this.s.pack.reduce((v, o) => v + items[o.kind][3] * (o.n || 1), 0)
  }
  get armor() {
    return (
      this.stat('body') +
      (this.wearing('anvil') ? 2 : 0) +
      (this.s.effects.ward ? 5 : this.s.effects.guard ? 3 : 0)
    )
  }
  get capacity() {
    return 36 + roles[this.s.role].power * 3 + this.s.level + (this.wearing('scout') ? 12 : 0)
  }
  wearing(kind) {
    return this.equipped(items[kind][1])?.kind === kind
  }
  spellCost(kind) {
    return items[kind][2] - Number(this.wearing('lens'))
  }
  equipped(slot) {
    return this.s.pack.find((o) => o.on && items[o.kind][1] === slot)
  }
  stat(slot) {
    const o = this.equipped(slot)
    return o ? items[o.kind][2] + (o.bonus || 0) : 0
  }
  roll(n) {
    this.s.random = (Math.imul(1664525, this.s.random) + 1013904223) >>> 0
    return Math.floor((n * this.s.random) / 4294967296)
  }
  enter(depth, ascend = false) {
    const s = this.s
    // Do not leave a primed attack waiting on the far side of a ladder.
    if (this.f) for (const m of this.f.mobs) delete m.aim
    s.depth = depth
    if (!s.levels[depth]) {
      s.levels[depth] = floor(s.seed, depth, difficulties[s.difficulty], !!this.companion, s.crownDepth)
    }
    const dest = ascend ? this.f.objects.find((o) => o.kind === 'down') : start
    s.x = dest.x
    s.z = dest.z
    if (ascend && this.crowned) this.repopulate()
    const mob = this.mob(s.x, s.z)
    if (mob) Object.assign(mob, this.neighbor(s))
    if (s.pet) Object.assign(s.pet, this.neighbor(s))
    this.reveal()
  }
  // The route home keeps the explored floor, including opened doors, trader
  // inventories and dropped loot. Roll a fresh garrison on every upward trip.
  repopulate() {
    const { s, f } = this
    const mode = difficulties[s.difficulty] ?? difficulties.Normal
    f.threat = 2 * s.crownDepth - s.depth
    f.wave = (f.wave || 0) + 1
    f.ticks = f.arrivals = 0
    const roll = rng(Math.imul(s.seed ^ (s.depth << 13) ^ f.wave, 0x85ebca6b))
    const draw = (pool) => pool.splice(Math.floor(roll() * pool.length), 1)[0]
    const chambers = []
    for (const room of f.rooms) {
      const free = []
      for (let x = room.x - room.w; x <= room.x + room.w; x++)
        for (let z = room.z - room.h; z <= room.z + room.h; z++) {
          const p = { x, z }
          if (!this.walk(x, z) || distance(s, p) < 4 || at(f.objects, x, z)) continue
          free.push(p)
        }
      if (free.length) chambers.push(free)
    }
    const count = 9 + mode.extra + Math.floor((f.threat - s.crownDepth - 1) / 2)
    f.mobs = []
    // Spread the first pass across the floor before doubling up in rooms.
    let round = []
    const locals = populations[this.biome - 1]
    const hunters = ['knight', 'wraith', 'oracle', 'mask']
    while (f.mobs.length < count) {
      if (!round.length) round = chambers.filter((room) => room.length)
      if (!round.length) break
      const { x, z } = draw(draw(round))
      const types = f.mobs.length % 3 === 2 ? hunters : locals
      const kind = f.mobs.length ? types[Math.floor(roll() * types.length)] : locals[0]
      f.mobs.push(monster(x, z, kind, f.threat, mode))
    }
  }
  neighbor(p) {
    for (const [dx, dz] of dirs) {
      const x = p.x + dx,
        z = p.z + dz
      if (this.walk(x, z) && !this.mob(x, z)) return { x, z }
    }
    return { x: p.x, z: p.z }
  }
  say(msg) {
    this.events.push({ type: 'text', msg })
    this.s.log.unshift(msg)
    this.s.log.length = Math.min(this.s.log.length, 60)
  }
  event(type, extra = {}) {
    this.events.push({ type, ...extra })
  }
  tile(x, z) {
    return this.f.tiles[key(x, z)]
  }
  walk(x, z) {
    return this.tile(x, z) === '.'
  }
  mob(x, z) {
    return at(this.f.mobs, x, z)
  }
  clear(x, z, dx, dz) {
    return !dx || !dz || (this.walk(x + dx, z) && this.walk(x, z + dz))
  }
  sight(a, b) {
    const n = distance(a, b) * 3
    let prev = a
    for (let i = 1; i < n; i++) {
      const x = Math.round(a.x + ((b.x - a.x) * i) / n),
        z = Math.round(a.z + ((b.z - a.z) * i) / n)
      if ((x !== b.x || z !== b.z) && !this.walk(x, z)) return false
      if (!this.clear(prev.x, prev.z, x - prev.x, z - prev.z)) return false
      prev = { x, z }
    }
    return true
  }
  reveal() {
    const s = this.s
    for (let x = s.x - 7; x <= s.x + 7; x++)
      for (let z = s.z - 7; z <= s.z + 7; z++)
        if (this.tile(x, z) && this.sight(s, { x, z })) this.f.seen[key(x, z)] = true
  }
  target(yaw, range = 1) {
    const s = this.s
    return this.f.mobs
      .filter((m) => {
        const dx = m.x - s.x,
          dz = m.z - s.z
        return (
          this.canFight(m) &&
          distance(m, s) <= range &&
          (dx * Math.sin(yaw) - dz * Math.cos(yaw)) / Math.hypot(dx, dz) > (range === 1 ? 0.71 : 0.9) &&
          this.sight(s, m) &&
          (distance(m, s) > 1 || this.clear(s.x, s.z, dx, dz))
        )
      })
      .sort((a, b) => distance(s, a) - distance(s, b))[0]
  }
  nearby(yaw) {
    const s = this.s,
      [dx, dz] = dir(yaw),
      x = s.x + dx,
      z = s.z + dz
    const visible = this.f.objects.filter((o) => !o.hidden && o.kind !== 'throne' && o.kind !== 'trap')
    const here = at(visible, s.x, s.z)
    if (here) return here
    if (!this.clear(s.x, s.z, dx, dz)) return
    if (this.tile(x, z) === '+') return { kind: 'door', x, z }
    return at(visible, x, z)
  }
  hurt(n, cause) {
    const s = this.s
    if (n <= 0) return
    s.hp = Math.max(0, s.hp - n)
    this.event('hurt', { n, cause })
    this.say('You lose ' + n + ' HP · ' + cause)
    if (s.hp === 0) {
      if (this.wearing('coal')) {
        this.consume(this.equipped('neck'))
        s.hp = Math.ceil(s.max / 2)
        this.event('level')
        this.say('Phoenix heart shattered · ' + s.hp + ' HP restored')
        return
      }
      s.end = 'dead'
      s.cause = cause
    }
  }
  hit(m, n, spell, effect) {
    const s = this.s,
      name = foes[m.kind][0]
    if (m.kind === 'furnace' && !spell && effect !== 'maul') n = Math.max(1, n - 2)
    if (m.kind === 'moth' && spell === 'wand') n += 6
    if (m.kind === 'angler' && ['bolt', 'storm', 'trident'].includes(spell)) n += 4
    m.hp -= n
    this.event('hit', { m, n, spell, effect, x: m.x, z: m.z })
    if (m.hp > 0) {
      this.say(name + ' takes ' + n + ' damage')
      return
    }
    take(this.f.mobs, m)
    this.event('slain', { kind: m.kind, m })
    s.kills++
    if (this.wearing('tide')) s.mp = Math.min(s.mana, s.mp + 4)
    s.xp += foes[m.kind][4]
    this.say(name + ' slain  ·  +' + foes[m.kind][4] + ' XP')
    if (m.purse || m.kind === 'king' || m.kind === 'newt' || this.roll(3) === 0) {
      this.f.objects.unshift({
        x: m.x,
        z: m.z,
        kind: m.kind === 'king' ? 'crown' : m.kind === 'newt' ? 'meat' : 'gold',
        value: 3 + s.depth + (m.purse || 0),
      })
    }
    if (s.xp >= s.level * 16) {
      s.xp -= s.level * 16
      s.level++
      const [life, focus] = roles[s.role].growth
      s.max += life
      s.mana += focus
      const health = Math.min(life, 5) * s.level,
        mana = (s.role === 'Hexblade' ? 5 : 3) * s.level
      s.hp = Math.min(s.max, s.hp + health)
      s.mp = Math.min(s.mana, s.mp + mana)
      this.say('Level ' + s.level + '  ·  Recovered up to ' + health + ' HP and ' + mana + ' mana')
      this.event('level')
    }
  }
  strike(m, yaw = this.s.yaw) {
    const { s, weapon: k } = this
    if (!bowRange[k]) return this.melee(m, yaw)
    const range = m ? distance(s, m) : bowRange[k]
    const skill = s.practice[k] || 0
    const burning = k === 'emberbow' && !!m && (skill + 1) % 3 === 0
    this.event('shot', { kind: k, range, burning })
    if (!m) return
    s.practice[k] = skill + 1
    // Bows trade melee power and on-hit gear for safe attacks at a distance.
    const aim = s.role === 'Ranger' && range >= 2 ? 3 : 0
    const bonus = burning ? 4 : k === 'yew' && range >= 4 ? 2 : 0
    const damage =
      2 + this.roll(this.stat('hand')) + Math.floor(s.level / 2) + Math.min(3, Math.floor(skill / 12))
    this.hit(m, damage + aim + bonus, null, k)
  }
  meleeWall(yaw) {
    const [dx, dz] = dir(yaw)
    let { x, z } = this.s
    for (let i = 0; i < this.weaponRange; i++) {
      // Match the corner rule for melee. Closed doors stop reach before stone.
      if (!this.clear(x, z, dx, dz)) return !this.tile(x + dx, z) || !this.tile(x, z + dz)
      x += dx
      z += dz
      if (!this.walk(x, z)) return !this.tile(x, z)
    }
    return false
  }
  melee(m, yaw) {
    const s = this.s,
      k = this.weapon
    this.event('swing', { kind: k, wall: !m && this.meleeWall(yaw) })
    if (!m) return
    const skill = s.practice[k] || 0
    s.practice[k] = skill + 1
    const damage =
      roles[s.role].power +
      this.stat('ring') +
      (this.wearing('hunger') && s.hp * 2 < s.max ? 5 : 0) +
      (this.wearing('star') && s.mp === s.mana ? 3 : 0) +
      (k === 'maul' && m.kind === 'furnace' ? 4 : 0) +
      this.roll(this.stat('hand') || 2) +
      2 +
      Math.floor(s.level / 2) +
      Math.min(4, Math.floor(skill / 10))
    const critical = this.roll(this.wearing('iris') ? 4 : 10) === 0
    // A critical strike adds a bounded bonus even when gear and practice stack.
    const extra = critical ? Math.min(k === 'needle' ? 16 : 11, damage * (k === 'needle' ? 2 : 1)) : 0
    this.hit(m, damage + extra + (s.charged && k === 'khopesh' ? 4 : 0), null, k)
    if (s.charged && s.role === 'Warden') s.mp = Math.min(s.mana, s.mp + 3)
    delete s.charged
    if (s.role === 'Reaver' && k !== 'fist' && s.practice[k] % 3 === 0) s.hp = Math.min(s.max, s.hp + 2)
    if (k === 'crozier' && s.practice[k] % 3 === 0) s.effects.guard = 2
    if (this.wearing('magnet')) s.mp = Math.min(s.mana, s.mp + 2)
    if (k === 'rapier' && critical) s.hp = Math.min(s.max, s.hp + 5)
    if (k === 'reaper' && m.hp <= 0) s.hp = Math.min(s.max, s.hp + 4)
    if (k === 'fang') m.venom = 3
    if (k === 'rime' && s.practice[k] % 3 === 0) m.frozen = Math.max(m.frozen || 0, 2)
    if (k === 'trident') {
      const second = this.nearbyFoes(m, 2)[0]
      if (second) this.hit(second, 5, k)
    }
    if (k === 'cleaver') for (const other of this.nearbyFoes(s, 1)) if (other !== m) this.hit(other, 4, k)
  }
  nearbyFoes(center, range) {
    return this.f.mobs
      .filter(
        (m) => m !== center && this.canFight(m) && distance(m, center) <= range && this.sight(center, m)
      )
      .sort((a, b) => distance(a, center) - distance(b, center))
  }
  add(o) {
    const extra = this.s.pack.find(
      (v) => v.kind === o.kind && !['hand', 'body', 'ring', 'neck', 'relic'].includes(items[o.kind][1])
    )
    if (extra) extra.n = (extra.n || 1) + (o.n || 1)
    else this.s.pack.push(o)
  }
  consume(o) {
    if (o.n > 1) o.n--
    else {
      take(this.s.pack, o)
      for (const slot in this.s.shortcuts)
        if (this.s.shortcuts[slot] === o.kind) delete this.s.shortcuts[slot]
    }
  }
  equip(o) {
    const old = this.equipped(items[o.kind][1])
    if (old?.curse) {
      this.say('Bound by a curse. Seek a shrine or sanctuary scroll.')
      return false
    }
    if (old) old.on = false
    o.on = old !== o
    if (o.on && o.curse) this.say('A curse binds the ' + items[o.kind][0] + ' to you.')
    this.event('equip', { kind: o.kind, slot: items[o.kind][1], on: o.on })
    return true
  }
  blinkTarget(yaw) {
    const [dx, dz] = dir(yaw)
    let { x, z } = this.s
    let dest
    for (let i = 0; i < 5; i++) {
      if (!this.clear(x, z, dx, dz) || !this.walk(x + dx, z + dz)) break
      x += dx
      z += dz
      if (
        !this.mob(x, z) &&
        !at(this.f.objects, x, z) &&
        (!this.s.pet || this.s.pet.x !== x || this.s.pet.z !== z)
      )
        dest = { x, z }
    }
    return dest
  }
  use(o, yaw) {
    const s = this.s,
      k = o.kind,
      [name, action, power] = items[k]
    if (['hand', 'body', 'ring', 'neck'].includes(action)) return this.equip(o)
    if (action === 'relic' || action === 'sell' || action === 'companion') return false
    if (action === 'cast' || action === 'zap') {
      if (action === 'cast' && s.mp < this.spellCost(k)) {
        this.say('Not enough mana')
        return false
      }
      let targets = []
      if (k === 'aegis') {
        if (s.effects.aegis) {
          this.say('Glass aegis still active')
          return false
        }
        s.effects.aegis = 4
        s.barrier = 9
      } else if (k === 'healing') {
        const amount = Math.min(10, s.max - s.hp)
        if (!amount) {
          this.say('Already at full health')
          return false
        }
        s.hp += amount
        this.say('Healing · +' + amount + ' HP')
      } else if (k === 'teleport') {
        const dest = this.blinkTarget(yaw)
        if (!dest) {
          this.say('No clear landing ahead')
          return false
        }
        Object.assign(s, dest)
        this.event('blink', dest)
      } else {
        if (k === 'lance') {
          const [dx, dz] = dir(yaw)
          for (let i = 1; i <= 6 && targets.length < 3; i++) {
            const x = s.x + i * dx,
              z = s.z + i * dz
            if (!this.walk(x, z) || !this.clear(x - dx, z - dz, dx, dz)) break
            const m = this.mob(x, z)
            if (m && this.canFight(m)) targets.push(m)
          }
        } else
          targets =
            k === 'ice' || k === 'bell'
              ? this.nearbyFoes(s, 3)
              : [this.target(yaw, k === 'siphon' ? 2 : 6)].filter(Boolean)
        if (!targets.length) {
          this.say('No enemy in range')
          return false
        }
      }
      if (action === 'cast') {
        s.mp -= this.spellCost(k)
        s.charged = true
        if (this.wearing('eclipse')) s.hp = Math.min(s.max, s.hp + 1)
      } else this.consume(o)
      if (k === 'storm') targets.push(...this.nearbyFoes(targets[0], 3).slice(0, 2))
      if (k === 'fireball') targets.push(...this.nearbyFoes(targets[0], 1))
      const bonus = roles[s.role].magic + Math.ceil(s.level * 0.8) + (this.wearing('crownfire') ? 3 : 0)
      for (const m of targets) {
        if (k === 'ice' || k === 'shard') m.frozen = Math.max(m.frozen || 0, k === 'ice' ? 3 : 5)
        let base = action === 'zap' ? power : { ice: 3, fireball: 10, bolt: 6, lance: 5, siphon: 4 }[k]
        if (k === 'bell' && ['bones', 'wraith'].includes(m.kind)) base *= 2
        let damage = base + bonus
        // Only consecutive offensive casts against an alert King are resisted.
        // Store the turn on the King so a reload or a cancelled cast can't clear it.
        if (m.kind === 'king' && action === 'cast' && !m.stunned) {
          if (m.guardedSpell === k && m.guardTurn === s.turn) {
            damage = Math.ceil(damage / 2)
            this.say('The crown resists ' + name + ' · Switch attacks')
          }
          m.guardedSpell = k
          m.guardTurn = s.turn + 1
        }
        if (k === 'siphon') s.hp = Math.min(s.max, s.hp + Math.min(5, Math.ceil(Math.min(damage, m.hp) / 2)))
        const splash = (k === 'fireball' || k === 'storm') && m !== targets[0]
        this.hit(m, splash ? Math.floor(damage / 2) : damage, k)
      }
      this.event('cast', { kind: k })
      return true
    }
    if (k === 'heal' || action === 'eat') s.hp = Math.min(s.max, s.hp + (action === 'eat' ? 3 : power))
    if (k === 'ether') s.mp = Math.min(s.mana, s.mp + power)
    if (action === 'eat') s.hunger = Math.min(350, s.hunger + power)
    if (k === 'wind') s.effects.haste = Math.max(s.effects.haste || 0, 13)
    if (k === 'mirror') {
      s.hp = s.max
      s.mp = s.mana
      delete s.effects.poison
    }
    if (k === 'map') {
      for (const k in this.f.tiles) this.f.seen[k] = true
      this.f.objects.forEach((v) => (v.hidden = false))
    }
    if (k === 'ward') {
      s.pack.forEach((v) => (v.curse = false))
      s.effects.ward = 16
    }
    if (codices[k]) {
      const { spell } = codices[k]
      if (this.spells.includes(spell)) {
        this.say('Already learned · Sell this copy to a trader')
        return false
      }
      s.learned ??= []
      s.learned.push(spell)
      this.event('study', { kind: k })
      s.mana += 2
      s.mp = s.mana
      this.say('Learned ' + items[spell][0] + ' · Assign it in the spellbook')
    } else if (k === 'vial') {
      s.identified = s.seed % 2 ? 'Haste' : 'Venom'
      s.effects[s.seed % 2 ? 'haste' : 'poison'] = s.seed % 2 ? 25 : 7
      this.say('Identified  ·  ' + s.identified)
    } else this.say(name + ' used')
    this.consume(o)
    this.event('use', { kind: k, action })
    return true
  }
  interact(o) {
    const s = this.s
    if (!o) {
      this.say('Nothing within reach')
      return false
    }
    const { x, z } = o
    const k = o.kind === 'chest' ? o.inside : o.kind
    if (k === 'door') {
      this.f.tiles[key(x, z)] = '.'
      this.event('open', { kind: k })
      return true
    }
    if (k === 'merchant') {
      this.event('shop', { o })
      return false
    }
    if (k === 'up' || k === 'down') {
      if (k === 'up' && s.depth === 1) {
        if (this.crowned) {
          s.end = 'won'
          this.event('travel', { ascending: true, origin: o, exit: o, final: true })
        } else this.say('Find the Hollow Crown on depth ' + s.crownDepth + ' and return here.')
        return false
      }
      this.enter(s.depth + (k === 'down' ? 1 : -1), k === 'up')
      this.event('travel', {
        ascending: k === 'up',
        origin: o,
        exit: this.f.objects.find((v) => v.kind === (k === 'up' ? 'down' : 'up')),
      })
      this.say(floors[this.biome - 1])
      return true
    }
    if (k === 'altar') {
      s.hp = s.max
      s.mp = s.mana
      s.effects = { ward: 16 }
      s.pack.forEach((v) => (v.curse = false))
      const w = this.equipped('hand')
      if (w) w.bonus = (w.bonus || 0) + 1
      this.say('Restored, purified and blessed')
      this.event('blessing', { x, z })
    } else if (k === 'hound') {
      if (!s.pack.some((v) => ['food', 'meat'].includes(v.kind))) {
        this.say('The hound is hungry. Bring food.')
        return false
      }
      this.consume(s.pack.find((v) => ['food', 'meat'].includes(v.kind)))
      s.pet = { x, z, kind: 'hound', mode: 'defensive', ready: s.turn + 2 }
      this.event('greet', { m: s.pet })
      this.event('recruited')
      this.say('The ash hound joins you.')
    } else if (k === 'gold') {
      const amount = o.value + (this.wearing('penny') ? 2 : 0)
      s.gold += amount
      this.say('+' + amount + ' gold')
    } else {
      const equipment = ['hand', 'body', 'neck', 'ring'].includes(items[k][1])
      const v = equipment ? { kind: k, bonus: o.bonus || 0, curse: o.curse } : { kind: k }
      this.add(v)
      if (k === 'crown') {
        this.event('crowned')
        if (s.bossPractice) s.end = 'won'
        else this.say('Hollow Crown claimed · Climb to depth 1 and take the up ladder to escape.')
      } else this.say('Picked up ' + items[k][0])
    }
    this.event('pickup', { o, kind: k })
    take(this.f.objects, o)
    return true
  }
  // Flood from the target. Monsters can round corners after sighting the hero.
  chase(m, p) {
    const queue = [p],
      visited = new Set([key(p.x, p.z)])
    for (let i = 0; i < queue.length; i++) {
      const { x, z } = queue[i]
      for (const [dx, dz] of dirs) {
        const a = x + dx,
          b = z + dz,
          id = key(a, b)
        if (visited.has(id) || !this.walk(a, b) || !this.clear(x, z, dx, dz)) continue
        if (m.x === a && m.z === b) {
          if (m !== this.s.pet && this.f.arena && inside(this.f.arena, { x, z }) !== (m.kind === 'king'))
            return
          const pet = this.s.pet
          // An invulnerable companion must never barricade a corridor.
          if (pet && pet !== m && pet.x === x && pet.z === z) Object.assign(pet, { x: m.x, z: m.z })
          m.x = x
          m.z = z
          return
        }
        if (!this.mob(a, b) && (this.s.x !== a || this.s.z !== b)) {
          queue.push({ x: a, z: b })
        }
        visited.add(id)
      }
    }
  }
  directHound(order) {
    const s = this.s,
      pet = this.companion
    if (!pet) return false
    if (order === 'aggressive' || order === 'defensive') {
      pet.mode = order
      return false
    }
    if (order === 'carry' && s.pet) {
      delete s.pet
      delete pet.x
      delete pet.z
      s.pack.push(pet)
      this.say('Ash hound tucked into your pack')
      return true
    }
    if (order === 'release' && !s.pet) {
      const spot = this.neighbor(s)
      if (!distance(s, spot)) {
        this.say('No space for your hound')
        return false
      }
      take(s.pack, pet)
      s.pet = Object.assign(pet, spot, { ready: s.turn + 2 })
      this.event('greet', { m: pet })
      this.say('Ash hound · ' + pet.mode)
      return true
    }
    return false
  }
  roam(pet) {
    const s = this.s
    if (distance(s, pet) > 2 || !this.sight(s, pet)) {
      this.chase(pet, s)
      return
    }
    // Independent of combat rolls. Stay put some turns, sniff around on others.
    const random = rng(s.seed ^ Math.imul(s.turn, 0x85ebca6b))
    if (random() < 0.38) return
    const steps = []
    for (const [dx, dz] of dirs) {
      const x = pet.x + dx,
        z = pet.z + dz,
        spot = { x, z }
      if (!this.walk(x, z) || !this.clear(pet.x, pet.z, dx, dz) || this.mob(x, z) || at(this.f.objects, x, z))
        continue
      const range = distance(spot, s)
      if (!range || range > 2 || !this.sight(s, spot)) continue
      if (this.f.mobs.some((m) => distance(spot, m) === 1)) continue
      steps.push(spot)
    }
    if (steps.length) Object.assign(pet, steps[Math.floor(random() * steps.length)])
  }
  houndTargets(pet) {
    // Watching a nearby foe costs no turn and never grants permission to bite.
    const visible = this.f.mobs
      .filter((m) => this.canFight(m) && distance(pet, m) <= 4 && this.sight(pet, m))
      .sort((a, b) => distance(a, pet) - distance(b, pet))
    const prey = visible.find(
      (m) => distance(this.s, m) <= 4 && (pet.mode === 'aggressive' || m.retaliateUntil >= this.s.turn)
    )
    return { prey, watch: prey ?? visible[0] }
  }
  houndTurn() {
    const s = this.s,
      pet = s.pet
    if (!pet) return
    const { prey } = this.houndTargets(pet)
    if (prey && distance(s, pet) <= 4) {
      if (distance(pet, prey) === 1) {
        if (s.turn >= (pet.ready || 0)) {
          pet.ready = s.turn + 2
          this.event('attack', { m: pet, target: prey })
          prey.alert = true
          this.hit(prey, 2 + this.roll(3))
        }
      } else this.chase(pet, prey)
    } else this.roam(pet)
  }
  reinforce() {
    if (this.s.bossPractice) return
    const { s, f } = this,
      mode = difficulties[s.difficulty]
    // Legacy saves have no difficulty and keep their original fixed population.
    if (!mode || (f.arrivals || 0) >= mode.limit + (f.threat ? 1 : 0)) return
    f.ticks = (f.ticks || 0) + 1
    const interval = f.threat ? Math.ceil((mode.interval * s.crownDepth) / f.threat) : mode.interval
    if (f.ticks % interval) return
    const queue = [s],
      visited = new Set([key(s.x, s.z)]),
      spots = []
    for (const p of queue) {
      for (const [dx, dz] of dirs) {
        const x = p.x + dx,
          z = p.z + dz,
          id = key(x, z),
          q = { x, z }
        if (visited.has(id) || !this.walk(x, z) || !this.clear(p.x, p.z, dx, dz)) continue
        visited.add(id)
        const range = distance(q, s)
        if (range > 7) continue
        queue.push(q)
        if (
          range >= 4 &&
          !inside(f.arena, q) &&
          !this.sight(s, q) &&
          !this.mob(x, z) &&
          !at(f.objects, x, z) &&
          (!s.pet || distance(q, s.pet) > 1)
        )
          spots.push(q)
      }
    }
    if (!spots.length) return
    const { x, z } = spots[this.roll(spots.length)],
      kinds = populations[this.biome - 1]
    const m = monster(x, z, kinds[this.roll(kinds.length)], this.threat, mode)
    m.alert = true
    f.mobs.push(m)
    f.arrivals = (f.arrivals || 0) + 1
    this.event('greet', { m })
  }
  enemyHit(m, n, cause) {
    const s = this.s
    if (this.wearing('reef') && s.mp > 0) {
      s.mp--
      n = Math.max(0, n - 2)
      if (!n) this.say('Pearl scales absorbed the blow')
    }
    if (s.effects.aegis && n > 0) {
      const blocked = Math.min(n, s.barrier)
      n -= blocked
      s.barrier -= blocked
      this.say('Glass aegis blocked ' + blocked)
      if (!s.barrier) delete s.effects.aegis
    }
    this.hurt(n, cause)
    if (s.end) return false
    if (this.wearing('boiler')) this.hit(m, 2, 'boiler')
    if (n) m.retaliateUntil = s.turn + 6
    return n > 0
  }
  tick(rolling = false) {
    const s = this.s
    s.turn++
    s.hunger = Math.max(0, s.hunger - 1)
    if (!s.hunger) this.hurt(1, 'Starvation')
    if (s.effects.poison && s.hp && !this.wearing('salt')) this.hurt(1, 'Venom')
    if (!s.hp) return
    if (s.turn % 4 === 0)
      s.mp = Math.min(s.mana, s.mp + 1 + Number(s.role === 'Hexblade') + this.stat('neck'))
    if (s.turn % (this.wearing('seedling') ? 5 : 10) === 0 && s.hunger > 40) s.hp = Math.min(s.max, s.hp + 1)
    this.houndTurn()
    // Venom and reflected damage can remove attackers during their own turns.
    for (const m of [...this.f.mobs]) {
      if (!this.canFight(m)) {
        delete m.aim
        continue
      }
      if (m.venom) {
        m.venom--
        this.hit(m, 2, 'fang')
        if (m.hp <= 0) continue
      }
      if (m.kind === 'king' && m.frozen) {
        m.frozen = (m.thaw || 0) > s.turn ? 0 : 1
        if (m.frozen) m.thaw = s.turn + 4
      }
      if (m.frozen) {
        delete m.aim
        m.frozen--
        continue
      }
      const range = distance(s, m)
      // Only nearby pursuers can follow around corners. Farther out they need a clear view.
      const tracking = m.alert && range <= 7
      if (range > sightRange || (!tracking && !this.sight(m, s) && !(m.kind === 'king' && m.alert))) continue
      if (!m.alert && range > 1) this.event('greet', { m })
      m.alert = true
      m.energy += foes[m.kind][3] * (s.effects.haste ? 0.5 : 1) * (this.load > this.capacity ? 1.5 : 1)
      if (m.kind === 'king' && kingTurn(this, m, range)) {
        if (s.end) return
        continue
      }
      // Telegraph for one whole player action. Fast and burdened turns
      // cannot both prime and fire. A roll ducks under the incoming shot.
      const volley = volleys[m.kind]
      if (m.aim) {
        const aim = m.aim
        delete m.aim
        m.ready = s.turn + 5
        m.energy = Math.max(0, m.energy - 12)
        this.event('attack', { m, aim, rolling })
        if (!rolling && distance(s, aim) === 0 && this.sight(m, s)) {
          const damage = 4 + Math.floor(this.threat / 2) - Math.floor(this.armor / 2)
          const landed = this.enemyHit(m, Math.max(1, damage), volley[0])
          if (s.end) return
          if (landed && m.kind === 'puff' && !this.wearing('ermine')) s.effects.poison = 4
          if (landed && m.kind === 'ray' && !this.wearing('ermine')) s.mp = Math.max(0, s.mp - 3)
        } else this.say('Dodged the ' + volley[0].toLowerCase())
        continue
      }
      if (
        volley &&
        range > 1 &&
        range <= 5 &&
        (m.ready || 0) <= s.turn &&
        m.energy >= 6 &&
        this.sight(m, s)
      ) {
        m.aim = { x: s.x, z: s.z }
        m.energy = 0
        this.event('aim', { m })
        continue
      }
      while (m.energy >= 12) {
        m.energy -= 12
        if (distance(m, s) <= 1 && this.clear(m.x, m.z, s.x - m.x, s.z - m.z)) {
          this.event('attack', { m })
          if (this.roll(this.wearing('veil') ? 4 : 8) === 0) {
            this.say(foes[m.kind][0] + ' misses')
            continue
          }
          const n = Math.max(
            1,
            2 + this.roll(foes[m.kind][2]) + Math.floor(this.threat / 2) - Math.floor(this.armor * 0.7)
          )
          const landed = this.enemyHit(m, n, foes[m.kind][0])
          if (s.end) return
          if (m.hp <= 0) break
          if (!landed) continue
          if (this.wearing('ermine')) continue
          if ((m.kind === 'spider' || m.kind === 'scorpion' || m.kind === 'wasp') && !this.roll(4))
            s.effects.poison = 4
          if (m.kind === 'wraith' || m.kind === 'oracle') s.mp = Math.max(0, s.mp - 2)
          if (m.kind === 'mask' && s.gold > 0) {
            const stolen = Math.min(2, s.gold)
            s.gold -= stolen
            m.purse = (m.purse || 0) + stolen
            this.say('The masquer pockets ' + stolen + ' gold')
          }
        } else this.chase(m, s)
      }
    }
    for (const k in s.effects) if (!--s.effects[k]) delete s.effects[k]
    if (!s.effects.aegis) delete s.barrier
    this.reinforce()
    this.reveal()
  }
  movePlayer(x, z) {
    const s = this.s
    if (s.pet?.x === x && s.pet.z === z) Object.assign(s.pet, { x: s.x, z: s.z })
    s.x = x
    s.z = z
    const trap = this.f.objects.find((o) => o.kind === 'trap' && o.x === x && o.z === z)
    if (!trap) return false
    take(this.f.objects, trap)
    if (this.wearing('basalt')) this.say('Basalt crushed the spikes')
    else this.hurt(4 + s.depth, 'Spike trap')
    return true
  }
  moveDirection(yaw) {
    const s = this.s
    let [dx, dz] = dir(yaw)
    // A free-look heading can fall between grid directions in a narrow hall.
    if (dx && dz) {
      const across = this.tile(s.x + dx, s.z),
        forward = this.tile(s.x, s.z + dz)
      if (across && !forward) dz = 0
      if (forward && !across) dx = 0
    }
    return [dx, dz]
  }
  dodge(yaw) {
    if (this.dodgeWait) {
      this.say('Dodge ready in ' + this.dodgeWait + (this.dodgeWait === 1 ? ' turn' : ' turns'))
      return false
    }
    const s = this.s,
      [dx, dz] = this.moveDirection(yaw)
    const from = { x: s.x, z: s.z }
    // Trace each edge, but only advance the hero onto legal landing tiles.
    let { x, z } = from
    for (let i = 0; i < (s.role === 'Ranger' ? 3 : 2); i++) {
      if (!this.clear(x, z, dx, dz) || !this.walk(x + dx, z + dz)) break
      x += dx
      z += dz
      if (this.mob(x, z)) continue
      if (this.movePlayer(x, z)) break
    }
    if (!distance(s, from)) {
      this.say('No room to dodge')
      return false
    }
    s.dodgeReady = s.turn + 1 + dodgeCooldown
    this.event('step', { from, dodge: true })
    return true
  }
  act(type, arg, yaw = this.s.yaw) {
    const s = this.s
    this.events = []
    if (s.end) return []
    let spent = false
    if (type === 'step') {
      const [dx, dz] = this.moveDirection(arg)
      const x = s.x + dx,
        z = s.z + dz,
        m = this.mob(x, z)
      if (!this.clear(s.x, s.z, dx, dz)) return []
      if (m) this.strike(m)
      else if (this.tile(x, z) === '+') this.interact({ kind: 'door', x, z })
      else if (this.walk(x, z)) {
        this.event('step', { from: { x: s.x, z: s.z } })
        this.movePlayer(x, z)
      } else return []
      spent = true
    }
    if (type === 'dodge') spent = this.dodge(arg ?? yaw)
    if (type === 'swing') {
      this.strike(this.target(yaw, this.weaponRange), yaw)
      spent = true
    }
    if (type === 'wait') spent = true
    if (type === 'jump') {
      this.event('jump')
      spent = true
    }
    if (type === 'search') {
      let count = 0
      for (const o of this.f.objects)
        if (o.hidden && distance(s, o) <= 2) {
          o.hidden = false
          count++
        }
      this.say(count ? 'Trap revealed' : 'No traps nearby')
      spent = true
    }
    if (type === 'interact') spent = this.interact(this.nearby(yaw))
    if (type === 'quick' && Number.isInteger(arg) && arg >= 1 && arg < defaultKeys.length) {
      const k = this.belt[arg]
      const o = items[k]?.[1] === 'cast' ? { kind: k } : s.pack.find((v) => v.kind === k)
      if (o) spent = this.use(o, yaw)
      else this.say('Slot empty')
    }
    if (type === 'use' && s.pack.includes(arg)) spent = this.use(arg, yaw)
    if (type === 'cast' && this.spells.includes(arg)) spent = this.use({ kind: arg }, yaw)
    if (type === 'hound') spent = this.directHound(arg)
    if (type === 'drop' && s.pack.includes(arg) && arg.kind !== 'crown' && arg.kind !== 'hound') {
      if (arg.on && arg.curse) this.say('Bound by a curse')
      else {
        this.consume(arg)
        this.f.objects.unshift({ ...arg, n: 1, on: false, x: s.x, z: s.z })
        spent = true
        this.event('equip', { kind: arg.kind, on: false })
      }
    }
    if (type === 'trade') {
      const o = this.nearby(yaw)
      if (o?.kind === 'merchant') {
        const sale = arg?.sell
        if (s.pack.includes(sale) && salePrice(sale) > 0) {
          const amount = salePrice(sale)
          this.consume(sale)
          s.gold += amount
          this.say('Sold ' + items[sale.kind][0] + ' · +' + amount + ' gold')
          spent = true
        } else if (o.stock.includes(arg) && s.gold >= price(arg)) {
          take(o.stock, arg)
          s.gold -= price(arg)
          this.add({ kind: arg })
          this.say('Bought ' + items[arg][0] + ' · −' + price(arg) + ' gold')
          spent = true
        }
        if (spent) this.event('pickup')
      }
    }
    if (spent && !s.end) this.tick(type === 'dodge')
    else if (spent && (s.end === 'dead' || s.bossPractice)) s.turn++
    return this.events
  }
}
const prices = {
  food: 4,
  meat: 6,
  heal: 7,
  ether: 6,
  vial: 4,
  ward: 10,
  map: 8,
  book: 16,
  emberBook: 20,
  lifeBook: 18,
  riftBook: 22,
  sunBook: 19,
  thornBook: 20,
  glassBook: 18,
  wand: 16,
  sword: 8,
  saber: 12,
  axe: 12,
  rune: 25,
  hide: 6,
  mail: 12,
  plate: 20,
  amulet: 16,
  ring: 18,
  pearl: 30,
}
export const price = (k) => treasures[k]?.[5] ?? prices[k]
export function salePrice(item) {
  if (!item || item.on) return 0
  const base = Math.floor(price(item.kind) / 2)
  if (!base) return 0
  return item.curse ? 1 : base + 2 * (item.bonus || 0)
}
