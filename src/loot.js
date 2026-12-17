// One local set per depth. Name, slot/action, potency, weight, effect, price, glow.
export const bowRange = { briar: 5, yew: 7, emberbow: 4 }
export const treasures = {
  briar: [
    'Briar bow',
    'hand',
    6,
    4,
    'Shoot up to five tiles. A light hunting bow with a horn grip.',
    14,
    0x8cea72,
  ],
  yew: [
    'Yew longbow',
    'hand',
    7,
    6,
    'Shoot up to seven tiles. Deal 2 extra damage from four tiles or farther.',
    23,
    0x7aeaff,
  ],
  emberbow: [
    'Ember recurve',
    'hand',
    7,
    5,
    'Shoot up to four tiles. Every third hit burns for 4 extra damage.',
    26,
    0xff682b,
  ],
  needle: ['Thief’s needle', 'hand', 5, 2, 'Critical hits add double damage, up to 16 extra.', 11, 0xffd271],
  scout: ['Wayfarer coat', 'body', 2, 3, 'Deep pockets add 12 carry capacity.', 12, 0xc5e279],
  penny: ['Coinkeeper', 'ring', 0, 1, 'Gain 2 extra gold per pile picked up.', 9, 0xffc84d],
  wind: ['Seal of winds', 'read', 0, 1, 'Gain haste for 12 turns.', 8, 0x6effc9],

  fang: [
    'Viper fang',
    'hand',
    6,
    3,
    'Poisons on hit for 2 damage per turn for 3 turns. Hits refresh venom.',
    16,
    0x92ff36,
  ],
  salt: ['Saltweave', 'body', 3, 4, 'Prevents poison damage while worn.', 15, 0xe6f2cb],
  seedling: [
    'Briar band',
    'ring',
    0,
    1,
    'Regenerate health every 5 turns instead of 10 when fed.',
    15,
    0x5dff81,
  ],
  bell: [
    'Grave bell',
    'zap',
    10,
    1,
    'Strike all visible foes within 3 tiles. Double base damage to the undead.',
    13,
    0xa3ffcc,
  ],

  maul: [
    'Kiln breaker',
    'hand',
    10,
    9,
    'Ignores automaton plating and deals 4 extra damage to them.',
    21,
    0xff8d33,
  ],
  boiler: ['Boiler plate', 'body', 5, 11, 'Reflect 2 damage back at attackers.', 24, 0xff6d29],
  anvil: ['Iron oath', 'ring', 0, 1, 'Adds 2 armor.', 18, 0xe8a77a],
  magnet: ['Lodestone', 'neck', 0, 1, 'Gain 2 mana on each melee hit.', 17, 0xff9634],

  rime: ['Winter star', 'hand', 8, 6, 'Every third hit freezes the target for 2 turns.', 23, 0x7aefff],
  veil: ['Rime mantle', 'body', 3, 4, 'Attackers have a 1 in 4 chance to miss.', 21, 0x96d9ff],
  lens: ['Polar lens', 'ring', 0, 1, 'All learned spells cost 1 less mana.', 19, 0x74baff],
  shard: ['Glacier spike', 'zap', 14, 1, 'Strike a distant enemy and freeze it for 4 turns.', 14, 0x67eaff],

  trident: [
    'Tide fork',
    'hand',
    9,
    6,
    'Each hit arcs for 5 damage to a second foe within 2 tiles of the target.',
    26,
    0x40ffde,
  ],
  reef: ['Pearl scales', 'body', 4, 6, 'Spend 1 mana to block up to 2 damage per attack.', 24, 0x55ffd9],
  tide: ['Ebb ring', 'ring', 0, 1, 'Restore 4 mana per kill.', 20, 0x21f5c5],
  storm: [
    'Storm coil',
    'zap',
    12,
    1,
    'Shock a foe and arc to two nearby foes for half damage.',
    17,
    0x69baff,
  ],

  cleaver: ['Cinder cleaver', 'hand', 10, 8, 'Scorch all other adjacent foes for 4 damage.', 29, 0xff5019],
  basalt: ['Basalt cuirass', 'body', 7, 14, 'Obsidian slabs block all spike trap damage.', 27, 0xff5317],
  hunger: ['Ring of embers', 'ring', 0, 1, 'Add 5 melee damage below half health.', 20, 0xff4f20],
  coal: ['Phoenix heart', 'neck', 0, 1, 'Shatters on lethal damage to restore half health.', 31, 0xff823e],

  rapier: ['Courtier’s foil', 'hand', 10, 3, 'A critical hit restores 5 health.', 30, 0xff9dda],
  ermine: ['Masquerade', 'body', 5, 5, 'Prevents gold theft and enemy mana drain.', 29, 0xffddaa],
  iris: ['Watcher’s eye', 'ring', 0, 1, 'Raises melee critical chance from 10% to 25%.', 23, 0xff82d1],
  mirror: ['Pale mirror', 'read', 0, 1, 'Fully restores health and mana and clears poison.', 18, 0xe1acff],

  reaper: ['Dusk sickle', 'hand', 9, 6, 'Restore 4 health on a melee kill.', 33, 0xcb60ff],
  eclipse: ['Eclipse harness', 'body', 6, 9, 'Gain 1 health whenever you cast a mana spell.', 31, 0xc073ff],
  crownfire: [
    'King’s pyre',
    'ring',
    0,
    1,
    'Add 3 damage to spells and magical attacks from the pack.',
    26,
    0xffb154,
  ],
  star: ['Void star', 'neck', 0, 1, 'Gain 3 melee damage while mana is full.', 23, 0x955eff],
  pike: ['Gale pike', 'hand', 7, 6, 'Thrust up to two tiles with the attack button.', 19, 0x52f7ec],
  crozier: ['Sun crozier', 'hand', 8, 7, 'Every third hit grants 3 armor for two turns.', 22, 0xffcd52],
  khopesh: [
    'Moon hook',
    'hand',
    8,
    4,
    'The first hit after casting a spell deals 4 extra damage.',
    24,
    0xdb87ff,
  ],
}

export const codices = {
  book: { spell: 'ice', color: 0x60ceff, cover: 0x254886 },
  emberBook: { spell: 'fireball', color: 0xff7125, cover: 0x992a13 },
  lifeBook: { spell: 'healing', color: 0x60ffb0, cover: 0x136249 },
  riftBook: { spell: 'teleport', color: 0xcd81ff, cover: 0x572785 },
  sunBook: { spell: 'lance', color: 0xffd95e, cover: 0x9f5213 },
  thornBook: { spell: 'siphon', color: 0xff5687, cover: 0x731937 },
  glassBook: { spell: 'aegis', color: 0x4cffe2, cover: 0x155554 },
}

const sets = [
  ['needle', 'scout', 'penny', 'wind'],
  ['fang', 'salt', 'seedling', 'bell'],
  ['maul', 'boiler', 'anvil', 'magnet'],
  ['rime', 'veil', 'lens', 'shard'],
  ['trident', 'reef', 'tide', 'storm'],
  ['cleaver', 'basalt', 'hunger', 'coal'],
  ['rapier', 'ermine', 'iris', 'mirror'],
  ['reaper', 'eclipse', 'crownfire', 'star'],
  ['fang', 'ermine', 'seedling', 'mirror'],
  ['maul', 'boiler', 'anvil', 'storm'],
  ['rapier', 'veil', 'hunger', 'wind'],
  ['trident', 'reef', 'lens', 'shard'],
]
const staples = ['heal', 'ether', 'food', 'ward']
const common = ['map', 'wand', 'vial', 'axe', 'ring', 'mail', 'pearl', 'amulet', 'saber', 'ward', 'ether']

// Use a separate stream for stock. Room placement still spends one loot roll per room.
export function assortment(depth, random) {
  const local = sets[depth - 1]
  const extras = [...common]
  if (depth >= 2) extras.push('plate', 'pike')
  if (depth >= 3) extras.push('rune', 'crozier')
  if (depth >= 4) extras.push('khopesh')
  extras.push(...sets.slice(Math.max(0, depth - 3), depth - 1).flat())
  // Remixed late sets can share gear. Keep the specialty exclusive to the merchant.
  const pool = [...new Set(extras.filter((k) => !local.includes(k)))]
  const draw = (pool) => pool.splice(Math.floor(random() * pool.length), 1)[0]
  const featured = [local[0], local[3], draw(local.slice(1, 3))]
  const exclusive = draw([...featured])
  const drops = [...local.filter((k) => k !== exclusive), ...Array.from({ length: 5 }, () => draw(pool))]
  const stock = [...staples, ...featured, draw(pool.filter((k) => !staples.includes(k)))]
  // One codex per floor, with a second distinct title often on the trader's shelf.
  const titles = ['lifeBook', 'emberBook', 'glassBook']
  if (depth >= 2) titles.push('book', 'sunBook')
  if (depth >= 3) titles.push('riftBook', 'thornBook')
  drops[drops.length - 1] = draw(titles)
  if (random() < 0.7) stock[stock.length - 1] = draw(titles)
  // Roll archery gear last so existing seeds retain their codices and local sets.
  const bows = ['briar']
  if (depth >= 2) bows.push('yew')
  if (depth >= 4) bows.push('emberbow')
  if (random() < 0.42) drops[3 + Math.floor(4 * random())] = draw(bows)
  if (bows.length && !codices[stock.at(-1)] && random() < 0.6) stock[7] = draw(bows)
  return { drops, stock, exclusive }
}
