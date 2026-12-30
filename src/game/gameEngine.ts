import type { Player, Question, TandaResult } from '../types/game'

export function createEmptyTanda(questions: Question[]): TandaResult {
  return {
    questions,
    answers: [[], []],
    predictions: [[], []],
    writtenValidations: [[null, null, null, null, null], [null, null, null, null, null]],
    correctPredictions: [[], []],
    pointsEarned: [0, 0],
    scored: false,
    doubleRequested: [false, false],
  }
}

export function advanceArrayValue(values: string[], index: number, value: string) {
  const next = [...values]
  next[index] = value
  return next
}

export function multipleChoiceCorrect(original: string, prediction: string) {
  return original === prediction
}

export function applyTandaScores(players: [Player, Player], tanda: TandaResult): [Player, Player] {
  if (tanda.scored) return players

  return players.map((player, playerIndex) => {
    let points = 0
    let streak = player.streak

    tanda.correctPredictions[playerIndex].forEach((correct, index) => {
      if (!correct) {
        streak = 0
        return
      }
      const base = tanda.questions[index].difficulty === 'Difícil' ? 20 : 10
      let earned = base
      streak += 1
      if (streak > 0 && streak % 3 === 0) earned += 5
      points += earned
    })
    if (tanda.doubleRequested[playerIndex] && !player.doubleUsed) points *= 2

    return {
      ...player,
      score: player.score + points,
      streak,
      bestStreak: Math.max(player.bestStreak, streak),
      doubleUsed: player.doubleUsed || tanda.doubleRequested[playerIndex],
    }
  }) as [Player, Player]
}
