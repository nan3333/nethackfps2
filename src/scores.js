export function result(s) {
  const depth = Math.max(...Object.keys(s.levels).map(Number))
  const won = s.end === 'won'
  const points = depth * 100 + (s.level - 1) * 125 + s.kills * 40 + s.gold + (won ? 5000 : 0)
  return {
    difficulty: s.difficulty || 'Classic',
    name: s.name,
    role: s.role,
    turn: s.turn,
    seed: s.seed,
    depth,
    won,
    points,
  }
}
export function rank(scores, s) {
  if (!s.end) return scores
  return [...scores, result(s)].sort((a, b) => b.points - a.points || a.turn - b.turn).slice(0, 10)
}
