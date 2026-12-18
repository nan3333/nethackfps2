export const rites = {
  fall: { name: 'Cinderfall', counter: 'Move off your tile', color: 0xff5725, power: 10 },
  tide: { name: 'Ash tide', counter: 'Jump with Space', color: 0xffba38, power: 9 },
  bind: { name: 'Soul tithe', counter: 'Hit the King', color: 0xd476ff, power: 8 },
  charge: { name: 'Royal Charge', counter: 'Sidestep the line', color: 0xffae32, power: 12 },
}

export function inside(room, p) {
  return !!room && Math.abs(p.x - room.x) <= room.w && Math.abs(p.z - room.z) <= room.h
}

// Lock the entire lane at windup. Rendering and collision read the same saved tiles.
function chargeLane(game, king) {
  const dx = game.s.x - king.x,
    dz = game.s.z - king.z
  const range = Math.max(Math.abs(dx), Math.abs(dz))
  const lane = []
  let last = king
  for (let i = 1; i <= 10; i++) {
    const x = Math.round(king.x + (dx * i) / range)
    const z = Math.round(king.z + (dz * i) / range)
    if (
      !inside(game.f.arena, { x, z }) ||
      !game.walk(x, z) ||
      !game.clear(last.x, last.z, x - last.x, z - last.z) ||
      game.mob(x, z)
    )
      break
    last = { x, z }
    lane.push(last)
  }
  return lane
}

function rush(game, king, aim) {
  const { s } = game
  for (const cell of aim.lane) {
    if (cell.x === s.x && cell.z === s.z) return false
    if (s.pet?.x === cell.x && s.pet.z === cell.z) Object.assign(s.pet, { x: king.x, z: king.z })
    Object.assign(king, cell)
  }
  return true
}

// All timing lives on the monster so saving during a windup preserves the counter.
export function kingTurn(game, king, range) {
  const { s, events } = game
  if (!king.awake) {
    king.awake = true
    game.say('The Cinder King rises')
  }
  if (!king.enraged && king.hp * 2 <= king.max) {
    king.enraged = true
    king.ready = s.turn
    // Do not trade a pending gap closer for a free Soul tithe interrupt.
    if (range <= 1 || king.nextRite !== 'charge') king.nextRite = 'bind'
    game.event('enrage', { m: king })
    game.say('The crown cracks · The King quickens')
  }
  if (king.recovery) {
    king.energy = 0
    if (!--king.recovery) delete king.stunned
    return true
  }
  if (king.aim) {
    const aim = king.aim
    const rite = rites[aim.rite]
    delete king.aim
    king.energy = 0
    const escaped =
      aim.rite === 'charge'
        ? rush(game, king, aim)
        : aim.rite === 'tide'
          ? events.some((e) => e.type === 'jump')
          : aim.rite === 'bind'
            ? events.some((e) => e.type === 'hit' && e.m === king)
            : s.x !== aim.x || s.z !== aim.z
    king.stunned = escaped && (aim.rite === 'charge' || aim.rite === 'bind')
    king.recovery = king.stunned || aim.rite === 'fall' ? 2 : aim.rite === 'tide' ? 1 : 0
    king.ready = s.turn + king.recovery + (king.enraged ? 2 : 3)
    // Ranged attackers earn the full opening by moving out of Cinderfall.
    // Otherwise wind up the charge next turn, still showing the whole lane.
    if (aim.rite === 'fall' && range > 1) {
      if (!escaped) king.recovery = 0
      king.nextRite = 'charge'
      king.ready = s.turn + king.recovery + 1
    }
    game.event('attack', { m: king, aim, escaped })
    if (king.stunned)
      game.say((aim.rite === 'charge' ? 'Wall impact' : 'Soul tithe averted') + ' · King stunned for 2 turns')
    else if (escaped) game.say(rite.name + ' averted')
    else {
      const damage = rite.power + Math.floor((s.depth - 8) / 2) + (king.enraged ? 2 : 0)
      const landed = game.enemyHit(king, Math.max(2, damage - Math.floor(game.armor / 2)), rite.name)
      if (landed && aim.rite === 'bind' && !game.wearing('ermine')) s.mp = Math.max(0, s.mp - 3)
    }
    return true
  }
  if (s.turn < (king.ready || 0) || king.energy < 6 || !game.sight(king, s)) return false
  const rite = king.nextRite || 'fall'
  const lane = rite === 'charge' ? chargeLane(game, king) : undefined
  if (lane && !lane.some((p) => p.x === s.x && p.z === s.z)) return false
  king.nextRite = { fall: 'charge', charge: 'tide', tide: king.enraged ? 'bind' : 'fall', bind: 'fall' }[rite]
  king.aim = { rite, x: s.x, z: s.z, ...(lane && { lane, from: { x: king.x, z: king.z } }) }
  king.energy = 0
  game.event('aim', { m: king })
  return true
}
