import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { questions } from '../data/questions'
import { applyTandaScores, createEmptyTanda, multipleChoiceCorrect } from '../game/gameEngine'
import { filterQuestions, shuffle, writtenMatch } from '../game/utils'
import { clearActiveGame, loadActiveGame, loadHistory, saveActiveGame, saveHistory } from '../services/storage'
import type { ActiveGame, GameConfig, GameHistoryEntry, Player } from '../types/game'

interface LocationState { config?: GameConfig }

export default function GamePage() {
  const location = useLocation()
  const navigate = useNavigate()
  const state = (location.state as LocationState | null)?.config
  const [game, setGame] = useState<ActiveGame | null>(() => loadActiveGame())
  const [answer, setAnswer] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (game || !state) return
    const pool = shuffle(filterQuestions(questions, state.categories, state.difficulty)).slice(0, 5)
    if (pool.length < 5) {
      setError('No hay suficientes preguntas para comenzar una tanda.')
      return
    }
    const players: [Player, Player] = [
      { id: crypto.randomUUID(), name: state.players[0], score: 0, streak: 0, bestStreak: 0, doubleUsed: false },
      { id: crypto.randomUUID(), name: state.players[1], score: 0, streak: 0, bestStreak: 0, doubleUsed: false },
    ]
    const created: ActiveGame = {
      id: crypto.randomUUID(),
      config: state,
      players,
      phase: 'answering_player_1',
      tandaNumber: 1,
      questionIndex: 0,
      usedQuestionIds: pool.map((question) => question.id),
      tanda: createEmptyTanda(pool),
      questions: pool,
      turnIndex: 0,
      responderIndex: 0,
      guesserIndex: 1,
    }
    setGame(created)
    saveActiveGame(created)
  }, [game, state])

  useEffect(() => {
    if (game) saveActiveGame(game)
  }, [game])

  const persistGame = (next: ActiveGame) => {
    setGame(next)
    saveActiveGame(next)
  }

  if (!game) {
    return (
      <main className="page"><section className="panel">
        <h1>No hay partida activa</h1>
        {error && <p className="form-error">{error}</p>}
        <button className="button primary" onClick={() => navigate('/config')}>Configurar partida</button>
      </section></main>
    )
  }

  if (!game.tanda) {
    return (
      <main className="page"><section className="panel">
        <h1>Esta partida guardada pertenece al motor anterior</h1>
        <button className="button primary" onClick={() => { clearActiveGame(); navigate('/config') }}>Nueva partida</button>
      </section></main>
    )
  }

  const tanda = game.tanda
  const questionIndex = game.questionIndex ?? 0
  const question = tanda.questions[questionIndex]
  const player1 = game.players[0]
  const player2 = game.players[1]

  const ready = () => {
    if (!game.transitionTo) return
    persistGame({ ...game, phase: game.transitionTo, transitionTo: undefined })
    setAnswer('')
    setError('')
  }

  const saveAnswer = (event: FormEvent) => {
    event.preventDefault()
    if (!answer.trim()) return setError('Ingresá una respuesta.')
    const playerIndex = game.phase === 'answering_player_1' ? 0 : 1
    const answers: [string[], string[]] = [
      [...tanda.answers[0]],
      [...tanda.answers[1]],
    ]
    answers[playerIndex][questionIndex] = answer.trim()
    const nextTanda = { ...tanda, answers }
    if (questionIndex < 4) {
      persistGame({ ...game, tanda: nextTanda, questionIndex: questionIndex + 1 })
    } else if (playerIndex === 0) {
      persistGame({ ...game, tanda: nextTanda, questionIndex: 0, phase: 'transition', transitionTo: 'answering_player_2' })
    } else {
      persistGame({ ...game, tanda: nextTanda, questionIndex: 0, phase: 'transition', transitionTo: 'guessing_player_1' })
    }
    setAnswer('')
    setError('')
  }

  const savePrediction = (event: FormEvent) => {
    event.preventDefault()
    if (!answer.trim()) return setError('Elegí o escribí una predicción.')
    const guesserIndex = game.phase === 'guessing_player_1' ? 0 : 1
    const predictions: [string[], string[]] = [
      [...tanda.predictions[0]],
      [...tanda.predictions[1]],
    ]
    predictions[guesserIndex][questionIndex] = answer.trim()
    const nextTanda = { ...tanda, predictions }
    if (questionIndex < 4) {
      persistGame({ ...game, tanda: nextTanda, questionIndex: questionIndex + 1 })
    } else if (guesserIndex === 0) {
      persistGame({ ...game, tanda: nextTanda, questionIndex: 0, phase: 'transition', transitionTo: 'guessing_player_2' })
    } else {
      persistGame({ ...game, tanda: nextTanda, questionIndex: 0, phase: 'reveal', transitionTo: undefined })
    }
    setAnswer('')
    setError('')
  }

  const setDouble = (guesserIndex: 0 | 1, value: boolean) => {
    if (game.players[guesserIndex].doubleUsed) return
    const doubleRequested: [boolean, boolean] = [...tanda.doubleRequested]
    doubleRequested[guesserIndex] = value
    persistGame({ ...game, tanda: { ...tanda, doubleRequested } })
  }

  const validateWritten = (guesserIndex: 0 | 1, index: number, valid: boolean) => {
    const writtenValidations: [Array<boolean | null>, Array<boolean | null>] = [
      [...tanda.writtenValidations[0]],
      [...tanda.writtenValidations[1]],
    ]
    writtenValidations[guesserIndex][index] = valid
    persistGame({ ...game, tanda: { ...tanda, writtenValidations } })
  }

  const manualComplete = tanda.questions.every((item, index) =>
    item.type === 'multiple' ||
    (tanda.writtenValidations[0][index] !== null && tanda.writtenValidations[1][index] !== null),
  )

  const finalizeTanda = () => {
    if (tanda.scored || !manualComplete) return
    const correctPredictions: [boolean[], boolean[]] = [[], []]
    tanda.questions.forEach((item, index) => {
      if (item.type === 'multiple') {
        correctPredictions[0][index] = multipleChoiceCorrect(tanda.answers[1][index], tanda.predictions[0][index])
        correctPredictions[1][index] = multipleChoiceCorrect(tanda.answers[0][index], tanda.predictions[1][index])
      } else {
        correctPredictions[0][index] = tanda.writtenValidations[0][index] === true
        correctPredictions[1][index] = tanda.writtenValidations[1][index] === true
      }
    })
    const scoredTanda = { ...tanda, correctPredictions, scored: true }
    const beforeScores = [game.players[0].score, game.players[1].score]
    const scoredPlayers = applyTandaScores([game.players[0], game.players[1]], scoredTanda)
    scoredTanda.pointsEarned = [scoredPlayers[0].score - beforeScores[0], scoredPlayers[1].score - beforeScores[1]]
    persistGame({ ...game, players: scoredPlayers, tanda: scoredTanda, phase: 'next_round' })
  }

  const nextTanda = () => {
    if (game.tandaNumber !== undefined && game.tandaNumber >= game.config.rounds) {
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
    const used = new Set(game.usedQuestionIds ?? [])
    const available = shuffle(filterQuestions(questions, game.config.categories, game.config.difficulty))
      .filter((item) => !used.has(item.id))
    if (available.length < 5) {
      persistGame({ ...game, phase: 'next_round' })
      setError('Ya no quedan suficientes preguntas nuevas para otra tanda sin repetir.')
      return
    }
    const pool = available.slice(0, 5)
    persistGame({
      ...game,
      phase: 'answering_player_1',
      tandaNumber: (game.tandaNumber ?? 1) + 1,
      questionIndex: 0,
      usedQuestionIds: [...used, ...pool.map((item) => item.id)],
      tanda: createEmptyTanda(pool),
      questions: pool,
    })
  }

  const phaseLabel = game.phase === 'answering_player_1'
    ? `${player1.name} responde`
    : game.phase === 'answering_player_2'
      ? `${player2.name} responde`
      : game.phase === 'guessing_player_1'
        ? `${player1.name} adivina a ${player2.name}`
        : game.phase === 'guessing_player_2'
          ? `${player2.name} adivina a ${player1.name}`
          : ''

  const transitionName = game.transitionTo === 'answering_player_1'
    ? player1.name
    : game.transitionTo === 'answering_player_2'
      ? player2.name
      : game.transitionTo === 'guessing_player_1'
        ? player1.name
        : game.transitionTo === 'guessing_player_2'
          ? player2.name
          : 'el siguiente jugador'

  return (
    <main className="page game-page">
      <div className="game-progress">
        <span>Tanda {(game.tandaNumber ?? 1)} de {game.config.rounds} · {phaseLabel}</span>
        <div className="progress-track"><div style={{ width: `${((questionIndex + 1) / 5) * 100}%` }} /></div>
      </div>

      {game.phase === 'transition' && (
        <section className="panel turn-card transition-card">
          <p className="eyebrow">Cambio de turno</p>
          <h1>{transitionName}, es tu turno</h1>
          <p>Pasá el dispositivo. Cuando estés listo/a, ocultá esta pantalla y continuá.</p>
          <button className="button primary full" onClick={ready}>Estoy listo/a</button>
        </section>
      )}

      {(game.phase === 'answering_player_1' || game.phase === 'answering_player_2') && question && (
        <section className="panel turn-card">
          <p className="eyebrow">{phaseLabel}</p>
          <h1>{question.prompt}</h1>
          <p>Pregunta {questionIndex + 1} de 5</p>
          <form onSubmit={saveAnswer}>
            {question.type === 'multiple'
              ? <div className="option-grid">{question.options?.map((option) => (
                  <label className={`option ${answer === option ? 'selected' : ''}`} key={option}>
                    <input type="radio" name="answer" value={option} checked={answer === option} onChange={(event) => setAnswer(event.target.value)} />
                    {option}
                  </label>
                ))}</div>
              : <textarea value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Escribí tu respuesta..." />}
            {error && <p className="form-error">{error}</p>}
            <button className="button primary full" type="submit">Guardar respuesta</button>
          </form>
        </section>
      )}

      {(game.phase === 'guessing_player_1' || game.phase === 'guessing_player_2') && question && (
        <section className="panel turn-card">
          <p className="eyebrow">{phaseLabel}</p>
          <h1>{question.prompt}</h1>
          <p>Predicción {questionIndex + 1} de 5</p>
          <form onSubmit={savePrediction}>
            {question.type === 'multiple'
              ? <div className="option-grid">{question.options?.map((option) => (
                  <label className={`option ${answer === option ? 'selected' : ''}`} key={option}>
                    <input type="radio" name="prediction" value={option} checked={answer === option} onChange={(event) => setAnswer(event.target.value)} />
                    {option}
                  </label>
                ))}</div>
              : <textarea value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Escribí tu predicción..." />}
            {error && <p className="form-error">{error}</p>}
            {!(game.phase === 'guessing_player_1' ? player1.doubleUsed : player2.doubleUsed) && (
              <label className="double-toggle">
                <input
                  type="checkbox"
                  checked={tanda.doubleRequested[game.phase === 'guessing_player_1' ? 0 : 1]}
                  onChange={(event) => setDouble(game.phase === 'guessing_player_1' ? 0 : 1, event.target.checked)}
                />
                Usar comodín x2
              </label>
            )}
            <button className="button primary full" type="submit">Guardar predicción</button>
          </form>
        </section>
      )}

      {game.phase === 'reveal' && (
        <section className="panel reveal-card">
          <p className="eyebrow">Resultados de la tanda</p>
          <h1>{player1.name} y {player2.name}</h1>
          <div className="tanda-results">
            {tanda.questions.map((item, index) => {
              const autoP1 = item.type === 'multiple'
                ? multipleChoiceCorrect(tanda.answers[1][index], tanda.predictions[0][index])
                : writtenMatch(tanda.answers[1][index], tanda.predictions[0][index])
              const autoP2 = item.type === 'multiple'
                ? multipleChoiceCorrect(tanda.answers[0][index], tanda.predictions[1][index])
                : writtenMatch(tanda.answers[0][index], tanda.predictions[1][index])
              return (
                <article className="history-card result-row" key={item.id}>
                  <div><strong>{item.prompt}</strong></div>
                  <div>
                    <span>{player1.name} respondió: <b>{tanda.answers[0][index]}</b></span>
                    <span>{player2.name} respondió: <b>{tanda.answers[1][index]}</b></span>
                    <span>{player1.name} predijo a {player2.name}: <b>{tanda.predictions[0][index]}</b></span>
                    <span>{player2.name} predijo a {player1.name}: <b>{tanda.predictions[1][index]}</b></span>
                  </div>
                  {item.type === 'written' ? (
                    <div className="manual-validation">
                      <p>Comparación orientativa: P1→P2 {autoP1 ? 'parecida' : 'no coincide'}; P2→P1 {autoP2 ? 'parecida' : 'no coincide'}</p>
                      <p><b>{player2.name}</b>, ¿la predicción de {player1.name} es válida?</p>
                      <div className="actions">
                        <button className="button success" onClick={() => validateWritten(0, index, true)}>Sí</button>
                        <button className="button danger" onClick={() => validateWritten(0, index, false)}>No</button>
                      </div>
                      <span>Validación: {tanda.writtenValidations[0][index] === null ? 'Pendiente' : tanda.writtenValidations[0][index] ? 'Sí' : 'No'}</span>
                      <p><b>{player1.name}</b>, ¿la predicción de {player2.name} es válida?</p>
                      <div className="actions">
                        <button className="button success" onClick={() => validateWritten(1, index, true)}>Sí</button>
                        <button className="button danger" onClick={() => validateWritten(1, index, false)}>No</button>
                      </div>
                      <span>Validación: {tanda.writtenValidations[1][index] === null ? 'Pendiente' : tanda.writtenValidations[1][index] ? 'Sí' : 'No'}</span>
                    </div>
                  ) : (
                    <div>
                      <span>{player1.name}: {tanda.correctPredictions[0]?.[index] ?? (tanda.answers[1][index] === tanda.predictions[0][index] ? 'Correcto' : 'Incorrecto')}</span>
                      <span>{player2.name}: {tanda.correctPredictions[1]?.[index] ?? (tanda.answers[0][index] === tanda.predictions[1][index] ? 'Correcto' : 'Incorrecto')}</span>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
          <button className="button primary full" onClick={finalizeTanda} disabled={!manualComplete}>
            Confirmar resultados y puntajes
          </button>
        </section>
      )}

      {game.phase === 'next_round' && (
        <section className="panel scoreboard">
          <p className="eyebrow">Tanda finalizada</p>
          <h1>Puntos de la tanda</h1>
          <div className="score-list">
            <div className="score-row"><span>{player1.name}</span><strong>{tanda.pointsEarned[0]} pts · total {player1.score}</strong></div>
            <div className="score-row"><span>{player2.name}</span><strong>{tanda.pointsEarned[1]} pts · total {player2.score}</strong></div>
          </div>
          {error && <p className="form-error">{error}</p>}
          <button className="button primary full" onClick={nextTanda}>
            {game.tandaNumber !== undefined && game.tandaNumber >= game.config.rounds ? 'Ver resultado final' : 'Comenzar siguiente tanda'}
          </button>
        </section>
      )}
    </main>
  )
}
