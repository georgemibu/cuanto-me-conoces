import type { ActiveGame, GameHistoryEntry } from '../types/game'

const HISTORY_KEY = 'cuanto-me-conoces:history'
const ACTIVE_KEY = 'cuanto-me-conoces:active'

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
  localStorage.setItem(ACTIVE_KEY, JSON.stringify(game))
}

export function loadActiveGame(): ActiveGame | null {
  try {
    const raw = localStorage.getItem(ACTIVE_KEY)
    if (!raw) return null
    const game = JSON.parse(raw) as ActiveGame
    game.players = game.players.map((player) => ({
      ...player,
      bestStreak: player.bestStreak ?? player.streak ?? 0,
    }))
    return game
  } catch {
    return null
  }
}

export function clearActiveGame() {
  localStorage.removeItem(ACTIVE_KEY)
}
