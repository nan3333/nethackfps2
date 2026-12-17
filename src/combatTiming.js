// The rules have already resolved the turn. These offsets (seconds) only
// schedule the poses, sounds, light and damage vignette for its events.
export const arrowRelease = 0.16
export const meleeContact = 0.13
export function stageCombat(events) {
  const hits = new Map()
  const attacks = new Map()
  const counts = new Map()
  for (const e of events) if (e.type === 'attack') counts.set(e.m, (counts.get(e.m) ?? 0) + 1)
  let blow, bite, shot
  for (const e of events) {
    if (e.type === 'shot') {
      shot = e
      e.contact = arrowRelease + 0.061 + e.range * 0.023
    }
    if (e.type === 'attack') {
      const prior = attacks.get(e.m)
      // A flinch doubles as the windup for a counter. Fast creatures can
      // attack twice on one turn, so give each strike its own contact.
      const counter = hits.get(e.m)
      e.pace = 1 / (1 + 0.72 * (counts.get(e.m) - 1))
      e.delay = prior ? prior.delay + 0.31 * e.pace : counter ? Math.max(0, counter.delay - 0.023) : 0
      e.contact = e.delay + (e.aim ? 0.249 : 0.166 * e.pace)
      if (e.aim?.rite === 'charge') {
        const from = e.aim.from
        e.contact = e.delay + 0.16 + 0.042 * Math.hypot(e.m.x - from.x, e.m.z - from.z)
      }
      attacks.set(e.m, e)
      if (e.target) bite = e
      else blow = e
    }
    if (e.type === 'hurt' && blow) e.delay = blow.contact
    if (e.type === 'hit') {
      e.source = bite?.target === e.m && !e.spell ? bite.m : null
      e.delay = e.source
        ? bite.contact
        : e.spell === 'boiler' && blow
          ? blow.contact
          : e.spell === 'fireball'
            ? 0.23
            : e.spell
              ? 0.12
              : meleeContact
      if (shot && e.effect === shot.kind) e.delay = shot.contact
      if (e.source) bite = null
      hits.set(e.m, e)
    }
    if (e.type === 'slain') e.delay = hits.get(e.m)?.delay ?? 0
  }
}

export function swingTime(elapsed, landed) {
  if (!landed || elapsed < meleeContact) return elapsed
  // A short catch in the blade, then catch up within the original recovery.
  const age = elapsed - meleeContact
  return elapsed - Math.min(age, 0.028) * Math.max(0, 1 - Math.max(0, age - 0.028) / 0.14)
}
