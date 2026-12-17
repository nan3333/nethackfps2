export const rites = {
  fall: { name: 'Cinderfall', counter: 'Move off your tile', color: 0xff5725, power: 10 },
  tide: { name: 'Ash tide', counter: 'Jump with Space', color: 0xffba38, power: 9 },
  bind: { name: 'Soul tithe', counter: 'Hit the King', color: 0xd476ff, power: 8 },
}

export function inside(room, p) {
  return !!room && Math.abs(p.x - room.x) <= room.w && Math.abs(p.z - room.z) <= room.h
}

// All timing lives on the monster so saving during a windup preserves the counter.
export function kingTurn(game, king) {
  const { s, events } = game
  if (!king.awake) {
    king.awake = true
    game.say('The Cinder King rises')
  }
  if (!king.enraged && king.hp * 2 <= king.max) {
    king.enraged = true
    king.ready = s.turn
    king.nextRite = 'bind'
    game.event('enrage', { m: king })
    game.say('The crown cracks · The King quickens')
  }
  if (king.aim) {
    const aim = king.aim
    const rite = rites[aim.rite]
    delete king.aim
    king.ready = s.turn + (king.enraged ? 2 : 3)
    king.energy = 0
    const escaped =
      aim.rite === 'tide'
        ? events.some((e) => e.type === 'jump')
        : aim.rite === 'bind'
          ? events.some((e) => e.type === 'hit' && e.m === king)
          : s.x !== aim.x || s.z !== aim.z
    game.event('attack', { m: king, aim, escaped })
    if (escaped) game.say(rite.name + ' averted')
    else {
      const damage = rite.power + Math.floor((s.depth - 8) / 2) + (king.enraged ? 2 : 0)
      const landed = game.enemyHit(king, Math.max(2, damage - Math.floor(game.armor / 2)), rite.name)
      if (landed && aim.rite === 'bind' && !game.wearing('ermine')) s.mp = Math.max(0, s.mp - 3)
    }
    return true
  }
  if (s.turn < (king.ready || 0) || king.energy < 6) return false
  const rite = king.nextRite || 'fall'
  king.nextRite = rite === 'fall' ? 'tide' : rite === 'tide' && king.enraged ? 'bind' : 'fall'
  king.aim = { rite, x: s.x, z: s.z }
  king.energy = 0
  game.event('aim', { m: king })
  return true
}
