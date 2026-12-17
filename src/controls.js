export const defaultKeys = '1234567890'
export const shortcuts = {
  i: 'character',
  c: 'character',
  m: 'map',
  j: 'journal',
  p: 'menu',
  h: 'controls',
  '?': 'controls',
  Tab: 'character',
}
export const moves = 'wasd'
export const actions = {
  ' ': ['jump'],
  e: ['interact'],
  f: ['cast', 'bolt'],
  r: ['search'],
  '.': ['wait'],
}
const reserved = new Set([...Object.keys(shortcuts), ...moves, ...Object.keys(actions), 'v'])
export const availableKeys = [...(defaultKeys + "abcdefghijklmnopqrstuvwxyz-=[]\\;',/`")].filter(
  (key) => !reserved.has(key)
)

export function restoreKeys(saved) {
  if (
    typeof saved === 'string' &&
    saved.length === defaultKeys.length &&
    new Set(saved).size === saved.length &&
    [...saved].every((key) => availableKeys.includes(key))
  )
    return saved
  return defaultKeys
}

export function rebind(keys, slot, key) {
  if (!availableKeys.includes(key) || !keys[slot]) return keys
  const next = [...keys]
  const other = keys.indexOf(key)
  if (other !== -1) next[other] = keys[slot]
  next[slot] = key
  return next.join('')
}
