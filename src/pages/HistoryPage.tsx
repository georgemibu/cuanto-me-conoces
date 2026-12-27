import { Link } from 'react-router-dom'
import { loadHistory } from '../services/storage'

export default function HistoryPage() {
  const history = loadHistory()
  return (
    <main className="page">
      <section className="panel history-panel">
        <p className="eyebrow">Tus partidas</p>
        <h1>Historial</h1>
        {!history.length && <p className="muted">Todavía no hay partidas finalizadas.</p>}
        <div className="history-list">
          {history.map((entry) => (
            <article className="history-card" key={entry.id}>
              <div>
                <strong>{new Date(entry.date).toLocaleDateString('es')}</strong>
                <span>{entry.rounds} rondas</span>
              </div>
              <ol>{[...entry.players].sort((a, b) => b.score - a.score).map((player) =>
                <li key={player.name}>{player.name} <b>{player.score} pts</b></li>)}</ol>
            </article>
          ))}
        </div>
        <Link className="button secondary" to="/">Volver al inicio</Link>
      </section>
    </main>
  )
}
