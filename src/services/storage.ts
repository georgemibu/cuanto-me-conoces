import type { ActiveGame, GameHistoryEntry } from '../types/game'

const HISTORY_KEY = 'cuanto-me-conoces:history'
const ACTIVE_KEY = 'cuanto-me-conoces:active'
const SECRETS_KEY = 'cuanto-me-conoces:secrets'

export function saveHistory(history: GameHistoryEntry[]) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history))
}

export function loadHistory(): GameHistoryEntry[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]') as GameHistoryEntry[]
  } catch {
    return []
  }
}

export function saveActiveGame(game: ActiveGame) {
  const safeGame = { ...game, originalAnswer: undefined, proposedAnswer: undefined }
  localStorage.setItem(ACTIVE_KEY, JSON.stringify(safeGame))
}

export function loadActiveGame(): ActiveGame | null {
  try {
    const raw = localStorage.getItem(ACTIVE_KEY)
    return raw ? JSON.parse(raw) as ActiveGame : null
  } catch {
    return null
  }
}

export function clearActiveGame() {
  localStorage.removeItem(ACTIVE_KEY)
  sessionStorage.removeItem(SECRETS_KEY)
}

export function saveSecrets(gameId: string, originalAnswer: string, proposedAnswer?: string) {
  sessionStorage.setItem(SECRETS_KEY, JSON.stringify({ gameId, originalAnswer, proposedAnswer }))
}

export function loadSecrets(gameId: string): { originalAnswer: string; proposedAnswer?: string } | null {
  try {
    const raw = JSON.parse(sessionStorage.getItem(SECRETS_KEY) ?? 'null') as
      | { gameId: string; originalAnswer: string; proposedAnswer?: string } | null
    return raw?.gameId === gameId ? raw : null
  } catch {
    return null
  }
}
