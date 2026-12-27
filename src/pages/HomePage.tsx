import { Link } from 'react-router-dom'

export default function HomePage() {
  return (
    <main className="page home-page">
      <section className="hero-card">
        <div className="brand-mark">¿?</div>
        <p className="eyebrow">El juego para conocerse de verdad</p>
        <h1>¿Cuánto me conocés?</h1>
        <p className="home-description">
          Respondé, intentá adivinar y descubrí quién conoce mejor a quién.
        </p>
        <div className="hero-actions">
          <Link className="button primary" to="/config">Comenzar una partida</Link>
          <Link className="button secondary" to="/history">Ver historial</Link>
        </div>
      </section>
    </main>
  )
}
