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
}

export interface Player {
  id: string
  name: string
  score: number
  streak: number
  bestStreak: number
  doubleUsed: boolean
}

export interface GameConfig {
  players: string[]
  categories: Category[]
  rounds: number
  difficulty: 'Todas' | Difficulty
}

export type GamePhase =
  | 'answering_player_1'
  | 'answering_player_2'
  | 'guessing_player_1'
  | 'guessing_player_2'
  | 'reveal'
  | 'next_round'
  | 'transition'
  | 'prepare'
  | 'guess'
  | 'scoreboard'

export interface TandaResult {
  questions: Question[]
  answers: [string[], string[]]
  predictions: [string[], string[]]
  writtenValidations: [Array<boolean | null>, Array<boolean | null>]
  correctPredictions: [boolean[], boolean[]]
  pointsEarned: [number, number]
  scored: boolean
  doubleRequested: [boolean, boolean]
}

export interface ActiveGame {
  id: string
  config: GameConfig
  players: Player[]
  phase: GamePhase
  tandaNumber?: number
  questionIndex?: number
  usedQuestionIds?: string[]
  tanda?: TandaResult
  transitionTo?: Exclude<GamePhase, 'transition'>
  questions: Question[]
  turnIndex: number
  responderIndex: number
  guesserIndex: number
  roundIndex?: number
  originalAnswer?: string
  proposedAnswer?: string
  completedRounds?: number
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
