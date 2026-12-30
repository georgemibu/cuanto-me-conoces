import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { Player } from '../types/game'

interface FinalState { players?: Player[]; rounds?: number }

export default function FinalPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const state = (location.state as FinalState | null) ?? {}
  const players = state.players ?? []
  if (!players.length) {
    return <main className="page"><section className="panel"><h1>No hay resultado disponible</h1><Link className="button primary" to="/">Inicio</Link></section></main>
  }
  const ranking = [...players].sort((a, b) => b.score - a.score)
  const winner = ranking[0]
  const topScore = ranking[0].score
  const ties = ranking.filter((player) => player.score === topScore)

  return (
    <main className="page">
      <section className="panel final-panel">
        <p className="eyebrow">Partida finalizada</p>
        <h1>{ties.length > 1 ? 'Hubo empate' : `Ganó ${winner.name}`}</h1>
        <p className="winner-score">{topScore} puntos</p>
        <div className="podium">
          {ranking.map((player, index) => (
            <div className={`podium-row place-${index + 1}`} key={player.id}>
              <span>{index + 1}</span><strong>{player.name}</strong><b>{player.score} pts</b>
            </div>
          ))}
        </div>
        <div className="stats">
          <div><strong>{state.rounds ?? 0}</strong><span>rondas</span></div>
          <div><strong>{players.length}</strong><span>jugadores</span></div>
          <div><strong>{Math.max(...players.map((player) => player.bestStreak))}</strong><span>mejor racha final</span></div>
        </div>
        <div className="actions">
          <button className="button primary" onClick={() => navigate('/config')}>Iniciar revancha</button>
          <Link className="button secondary" to="/">Volver al inicio</Link>
        </div>
      </section>
    </main>
  )
}
