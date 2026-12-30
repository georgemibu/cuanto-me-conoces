import test from 'node:test'
import assert from 'node:assert/strict'
import { applyTandaScores, createEmptyTanda, multipleChoiceCorrect } from './gameEngine.ts'
import type { Player, Question } from '../types/game.ts'

const questions: Question[] = [
  { id: 'q1', prompt: 'Pregunta 1', category: 'Personalidad', type: 'multiple', difficulty: 'Fácil', options: ['A', 'B'] },
]

test('creates an empty tanda', () => {
  const tanda = createEmptyTanda(questions)
  assert.equal(tanda.questions.length, 1)
  assert.deepEqual(tanda.answers, [[], []])
  assert.equal(tanda.scored, false)
})

test('multiple choice uses exact player answers', () => {
  assert.equal(multipleChoiceCorrect('A', 'A'), true)
  assert.equal(multipleChoiceCorrect('A', 'B'), false)
})

test('applies scores once and updates streaks individually', () => {
  const players: [Player, Player] = [
    { id: 'p1', name: 'Uno', score: 0, streak: 0, bestStreak: 0, doubleUsed: false },
    { id: 'p2', name: 'Dos', score: 0, streak: 0, bestStreak: 0, doubleUsed: false },
  ]
  const tanda = createEmptyTanda(questions)
  tanda.correctPredictions = [[true], [false]]
  const scored = applyTandaScores(players, tanda)
  assert.equal(scored[0].score, 10)
  assert.equal(scored[1].score, 0)
  assert.equal(scored[0].streak, 1)
  assert.equal(scored[1].streak, 0)
})
