// Index by the game's biome IDs, including the optional floors before the throne.
export const themes = [
  'title',
  'undercroft',
  'salt',
  'forge',
  'chapel',
  'abbey',
  'pits',
  'court',
  'throne',
  'garden',
  'vault',
  'hive',
  'sea',
  'home',
]
const tracks = new Set([...themes, 'king', 'rage', 'escape', 'shaft'])
const long = (id) => tracks.has(id) || /^room\d+$/.test(id)

async function bytes(url) {
  // The offline build already holds the entire bank. Going through fetch for
  // each data URL adds hundreds of round trips through the browser loader.
  if (url.startsWith('data:audio/')) {
    const encoded = url.slice(url.indexOf(',') + 1)
    if (Uint8Array.fromBase64) return Uint8Array.fromBase64(encoded).buffer
    const raw = atob(encoded)
    const data = new Uint8Array(raw.length)
    for (let i = 0; i < raw.length; i++) data[i] = raw.charCodeAt(i)
    return data.buffer
  }
  const response = await fetch(url)
  if (!response.ok) throw Error(response.status)
  return response.arrayBuffer()
}

export function createBank(ctx, files) {
  const urls = new Map()
  const buffers = new Map()
  const pending = new Map()
  const variants = new Map()
  const last = new Map()
  let wanted = new Set()
  for (const [path, url] of Object.entries(files)) {
    const id = path
      .split('/')
      .pop()
      .replace(/\.mp3$/, '')
    urls.set(id, url)
    if (long(id)) continue
    const group = { sword: 'blade', block: 'steel' }[id] ?? id.replace(/-\d+$/, '')
    if (!variants.has(group)) variants.set(group, [])
    variants.get(group).push(id)
  }
  async function load(id) {
    if (buffers.has(id) || !urls.has(id)) return
    if (pending.has(id)) return pending.get(id)
    const task = (async () => {
      try {
        const buffer = await ctx.decodeAudioData(await bytes(urls.get(id)))
        if (!long(id) || wanted.has(id)) buffers.set(id, buffer)
      } catch {
        urls.delete(id)
        console.warn('Using synthesized audio for ' + id)
      } finally {
        pending.delete(id)
      }
    })()
    pending.set(id, task)
    return task
  }
  // Decode short cues with bounded concurrency, putting common actions first.
  const first = new Set([
    'boot',
    'blade',
    'bolt',
    'page',
    'dodge',
    'hound',
    'door',
    'aim',
    'bow',
    'flesh',
    'start',
    'moth',
    'claws',
    'newt',
    'newt-idle',
    'goblin-idle',
    'goblin-attack',
    'hurt',
    'chop',
    'leather',
    'sword',
    'chest',
    'gold',
    'torch',
  ])
  const priority = (id) => (first.has(id) ? 2 : /-\d+$/.test(id) ? 0 : 1)
  const queue = [...urls.keys()].filter((id) => !long(id)).sort((a, b) => priority(a) - priority(b))
  const embedded = queue.every((id) => urls.get(id).startsWith('data:audio/'))
  const ready = Promise.all(
    Array.from({ length: embedded ? 24 : 8 }, async () => {
      while (queue.length) await load(queue.pop())
    })
  )
  return {
    ready,
    get: (id) => buffers.get(id),
    loading: (id) => pending.has(id),
    // Keep only the current score and room in memory. Existing Web Audio
    // sources retain their own references until the outgoing fade finishes.
    prepare(track, room) {
      if (wanted.has(track) && wanted.has(room)) return
      wanted = new Set([track, room])
      for (const id of buffers.keys()) if (long(id) && !wanted.has(id)) buffers.delete(id)
      return Promise.all([load(track), load(room)])
    },
    take(group) {
      const choices = variants.get(group)?.filter((id) => buffers.has(id))
      if (!choices?.length) return
      const prev = last.get(group)
      const pool = choices.length > 1 ? choices.filter((id) => id !== prev) : choices
      const id = pool[Math.floor(Math.random() * pool.length)]
      last.set(group, id)
      return buffers.get(id)
    },
  }
}

export const strides = {
  newt: 'claws',
  spider: 'skitter',
  scorpion: 'skitter',
  hound: 'paws',
  goblin: 'leather',
  knight: 'greave',
  king: 'greave',
  bones: 'rattle',
  furnace: 'piston',
  sentinel: 'piston',
  bat: 'flutter',
  moth: 'moth',
  wraith: 'veil',
  oracle: 'veil',
  mask: 'veil',
  wasp: 'buzz',
  angler: 'slosh',
  ray: 'drift',
  puff: 'spores',
}
export const swings = {
  fist: 'gauntlet',
  sword: 'blade',
  saber: 'blade',
  rune: 'blade',
  rime: 'blade',
  khopesh: 'blade',
  rapier: 'thrust',
  needle: 'thrust',
  fang: 'thrust',
  pike: 'thrust',
  trident: 'thrust',
  axe: 'chop',
  maul: 'chop',
  cleaver: 'chop',
  crozier: 'chop',
  reaper: 'chop',
}
