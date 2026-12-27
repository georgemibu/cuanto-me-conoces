export type Category =
  | 'Personalidad'
  | 'Gustos y preferencias'
  | 'Nuestra historia'
  | 'Situaciones hipotéticas'
  | 'Absurdo total'
  | '¿Qué harías si...?'
  | 'Comida y entretenimiento'

export type Difficulty = 'Fácil' | 'Media' | 'Difícil'
export type QuestionType = 'multiple' | 'written'

export interface Question {
  id: string
  prompt: string
  category: Category
  type: QuestionType
  difficulty: Difficulty
  options?: string[]
  answer?: string
}

export interface Player {
  id: string
  name: string
  score: number
  streak: number
  doubleUsed: boolean
}

export interface GameConfig {
  players: string[]
  categories: Category[]
  rounds: number
  difficulty: 'Todas' | Difficulty
}

export type GamePhase = 'prepare' | 'guess' | 'reveal' | 'scoreboard'

export interface ActiveGame {
  id: string
  config: GameConfig
  players: Player[]
  questions: Question[]
  roundIndex: number
  turnIndex: number
  responderIndex: number
  guesserIndex: number
  phase: GamePhase
  originalAnswer?: string
  proposedAnswer?: string
  completedRounds: number
  lastCorrect?: boolean
  lastPoints?: number
  revealManual?: boolean
}

export interface GameHistoryEntry {
  id: string
  date: string
  players: { name: string; score: number }[]
  rounds: number
}
