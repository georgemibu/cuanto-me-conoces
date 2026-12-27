import type { Difficulty, Question } from '../types/game'

export function normalizeWritten(value: string) {
  return value
    .toLocaleLowerCase('es')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,;:!?¿¡"'()[\]{}_-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function writtenMatch(original: string, proposed: string) {
  return normalizeWritten(original) === normalizeWritten(proposed)
}

export function shuffle<T>(items: T[]) {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function filterQuestions(
  questions: Question[],
  categories: Question['category'][],
  difficulty: 'Todas' | Difficulty,
) {
  return questions.filter((question) =>
    categories.includes(question.category) &&
    (difficulty === 'Todas' || question.difficulty === difficulty),
  )
}
