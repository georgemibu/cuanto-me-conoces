import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { questions } from '../data/questions'
import { filterQuestions, shuffle, writtenMatch } from '../game/utils'
import { clearActiveGame, loadActiveGame, loadSecrets, saveActiveGame, saveHistory, saveSecrets, loadHistory } from '../services/storage'
import type { ActiveGame, GameConfig, GameHistoryEntry } from '../types/game'

interface LocationState { config?: GameConfig }

export default function GamePage() {
  const location = useLocation()
  const navigate = useNavigate()
  const state = (location.state as LocationState | null)?.config
  const [game, setGame] = useState<ActiveGame | null>(() => {
    const restored = loadActiveGame()
    return restored ?? null
  })
  const [answer, setAnswer] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (game || !state) return
    const pool = filterQuestions(questions, state.categories, state.difficulty)
    const selected = pool.length ? shuffle(pool) : shuffle(questions)
    const turns = state.rounds * state.players.length
    const chosen = Array.from({ length: turns }, (_, index) => selected[index % selected.length])
    const created: ActiveGame = {
      id: crypto.randomUUID(),
      config: state,
      players: state.players.map((name) => ({ id: crypto.randomUUID(), name, score: 0, streak: 0, doubleUsed: false })),
      questions: chosen,
      roundIndex: 0,
      turnIndex: 0,
      responderIndex: 0,
      guesserIndex: 1,
      phase: 'prepare',
      completedRounds: 0,
    }
    setGame(created)
  }, [game, state])

  useEffect(() => {
    if (game) saveActiveGame(game)
  }, [game])

  const question = game ? game.questions[game.turnIndex] : undefined

  const persistGame = (next: ActiveGame) => {
    setGame(next)
    saveActiveGame(next)
  }

  if (!game || !question) {
    return (
      <main className="page"><section className="panel">
        <h1>No hay partida activa</h1>
        <button className="button primary" onClick={() => navigate('/config')}>Configurar partida</button>
      </section></main>
    )
  }

  const responder = game.players[game.responderIndex]
  const guesser = game.players[game.guesserIndex]

  const saveOriginal = (event: FormEvent) => {
    event.preventDefault()
    if (!answer.trim()) return setError('Ingresá una respuesta.')
    saveSecrets(game.id, answer.trim())
    persistGame({ ...game, originalAnswer: undefined, phase: 'guess' })
    setAnswer('')
    setError('')
  }

  const saveProposal = (event: FormEvent) => {
    event.preventDefault()
    if (!answer.trim()) return setError('Elegí o escribí una respuesta.')
    const secrets = loadSecrets(game.id)
    saveSecrets(game.id, secrets?.originalAnswer ?? '', answer.trim())
    persistGame({ ...game, proposedAnswer: undefined, phase: 'reveal' })
    setAnswer('')
    setError('')
  }

  const reveal = loadSecrets(game.id)
  const automaticCorrect = question.type === 'multiple'
    ? reveal?.originalAnswer === reveal?.proposedAnswer
    : writtenMatch(reveal?.originalAnswer ?? '', reveal?.proposedAnswer ?? '')

  const applyResult = (correct: boolean) => {
    const base = question.difficulty === 'Difícil' ? 20 : 10
    const usedDouble = !guesser.doubleUsed && (document.querySelector<HTMLInputElement>('#double-score')?.checked ?? false)
    let points = correct ? base : 0
    if (usedDouble && correct) points *= 2
    const streak = correct ? guesser.streak + 1 : 0
    if (correct && streak > 0 && streak % 3 === 0) points += 5

    const players = game.players.map((player) => {
      if (player.id !== guesser.id) return player
      return { ...player, score: player.score + points, streak, doubleUsed: usedDouble ? true : player.doubleUsed }
    })
    persistGame({ ...game, players, phase: 'scoreboard', lastCorrect: correct, lastPoints: points })
  }

  const nextTurn = () => {
    const nextTurnIndex = game.turnIndex + 1
    const totalTurns = game.config.rounds * game.players.length
    if (nextTurnIndex >= totalTurns) {
      const historyEntry: GameHistoryEntry = {
        id: game.id,
        date: new Date().toISOString(),
        players: game.players.map((player) => ({ name: player.name, score: player.score })),
        rounds: game.config.rounds,
      }
      saveHistory([historyEntry, ...loadHistory()])
      clearActiveGame()
      navigate('/final', { state: { players: game.players, rounds: game.config.rounds } })
      return
    }
    const roundIndex = Math.floor(nextTurnIndex / game.players.length)
    const responderIndex = nextTurnIndex % game.players.length
    const guesserIndex = (responderIndex + 1) % game.players.length
    persistGame({
      ...game,
      turnIndex: nextTurnIndex,
      roundIndex,
      responderIndex,
      guesserIndex,
      phase: 'prepare',
      completedRounds: roundIndex,
      lastCorrect: undefined,
      lastPoints: undefined,
    })
  }

  return (
    <main className="page game-page">
      <div className="game-progress">
        <span>Ronda {Math.floor(game.turnIndex / game.players.length) + 1} de {game.config.rounds}</span>
        <div className="progress-track"><div style={{ width: `${((game.turnIndex + 1) / (game.config.rounds * game.players.length)) * 100}%` }} /></div>
      </div>

      {game.phase === 'prepare' && (
        <section className="panel turn-card">
          <p className="eyebrow">{responder.name} responde</p>
          <h1>{question.prompt}</h1>
          <form onSubmit={saveOriginal}>
            {question.type === 'multiple'
              ? <div className="option-grid">{question.options?.map((option) => (
                  <label className={`option ${answer === option ? 'selected' : ''}`} key={option}>
                    <input type="radio" name="original" value={option} checked={answer === option} onChange={(event) => setAnswer(event.target.value)} />
                    {option}
                  </label>
                ))}</div>
              : <textarea value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Escribí tu respuesta..." />}
            {error && <p className="form-error">{error}</p>}
            <button className="button primary full" type="submit">Ocultar y continuar</button>
          </form>
        </section>
      )}

      {game.phase === 'guess' && (
        <section className="panel turn-card">
          <p className="eyebrow">{guesser.name} adivina</p>
          <h1>{question.prompt}</h1>
          <form onSubmit={saveProposal}>
            {question.type === 'multiple'
              ? <div className="option-grid">{question.options?.map((option) => (
                  <label className={`option ${answer === option ? 'selected' : ''}`} key={option}>
                    <input type="radio" name="proposal" value={option} checked={answer === option} onChange={(event) => setAnswer(event.target.value)} />
                    {option}
                  </label>
                ))}</div>
              : <textarea value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder={`¿Qué respondió ${responder.name}?`} />}
            {error && <p className="form-error">{error}</p>}
            {!guesser.doubleUsed && <label className="double-toggle"><input id="double-score" type="checkbox" /> Usar comodín x2</label>}
            <button className="button primary full" type="submit">Confirmar respuesta</button>
          </form>
        </section>
      )}

      {game.phase === 'reveal' && reveal && (
        <section className="panel reveal-card">
          <p className="eyebrow">Revelación</p>
          <div className="answer-grid">
            <div><span>Respuesta de {responder.name}</span><strong>{reveal.originalAnswer}</strong></div>
            <div><span>Respuesta de {guesser.name}</span><strong>{reveal.proposedAnswer}</strong></div>
          </div>
          {question.type === 'written' ? (
            <div className="manual-validation">
              <p>{automaticCorrect ? 'Las respuestas coinciden.' : 'No coincide literalmente; ¿son suficientemente parecidas?'}</p>
              <div className="actions">
                <button className="button success" onClick={() => applyResult(true)}>Sí, válida</button>
                <button className="button danger" onClick={() => applyResult(false)}>No, inválida</button>
              </div>
            </div>
          ) : (
            <div className={`result-banner ${automaticCorrect ? 'correct' : 'incorrect'}`}>
              {automaticCorrect ? '¡Respuesta correcta! +10/20 puntos' : 'Respuesta incorrecta'}
              <button className="button primary" onClick={() => applyResult(automaticCorrect)}>Continuar</button>
            </div>
          )}
        </section>
      )}

      {game.phase === 'scoreboard' && (
        <section className="panel scoreboard">
          <p className="eyebrow">Marcador</p>
          <h1>{game.lastCorrect ? `¡Correcto! +${game.lastPoints} puntos` : 'Esta vez no sumó puntos'}</h1>
          <div className="score-list">
            {[...game.players].sort((a, b) => b.score - a.score).map((player, index) => (
              <div className="score-row" key={player.id}>
                <span>{index + 1}. {player.name}</span><strong>{player.score} pts</strong>
              </div>
            ))}
          </div>
          <button className="button primary full" onClick={nextTurn}>Siguiente turno</button>
        </section>
      )}
    </main>
  )
}
