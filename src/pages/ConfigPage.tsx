import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { questionCategories, questions } from '../data/questions'
import { filterQuestions } from '../game/utils'
import type { Category, Difficulty, GameConfig } from '../types/game'

export default function ConfigPage() {
  const navigate = useNavigate()
  const [names, setNames] = useState(['', ''])
  const [categories, setCategories] = useState<Category[]>([...questionCategories])
  const [rounds, setRounds] = useState(5)
  const [difficulty, setDifficulty] = useState<'Todas' | Difficulty>('Todas')
  const [error, setError] = useState('')

  const updateName = (index: number, value: string) => {
    setNames((current) => current.map((name, i) => i === index ? value : name))
  }

  const toggleCategory = (category: Category) => {
    setCategories((current) => current.includes(category)
      ? current.filter((item) => item !== category)
      : [...current, category])
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const cleanNames = names.map((name) => name.trim()).filter(Boolean)
    if (cleanNames.length !== 2) return setError('Esta versión requiere exactamente dos participantes.')
    if (cleanNames.some((name, i) => cleanNames.findIndex((item) => item.toLowerCase() === name.toLowerCase()) !== i))
      return setError('Los nombres deben ser diferentes.')
    if (!categories.length) return setError('Seleccioná al menos una categoría.')
    const pool = filterQuestions(questions, categories, difficulty)
    const maxTandas = Math.floor(pool.length / 5)
    if (pool.length < 5) return setError('Necesitás al menos 5 preguntas con los filtros actuales.')
    if (rounds > maxTandas) return setError(`Solo hay preguntas suficientes para ${maxTandas} tanda(s) sin repetir.`)
    const config: GameConfig = { players: cleanNames, categories, rounds, difficulty }
    navigate('/game', { state: { config } })
  }

  return (
    <main className="page">
      <form className="panel config-panel" onSubmit={submit}>
        <p className="eyebrow">Nueva partida</p>
        <h1>Configuración</h1>
        {error && <p className="form-error" role="alert">{error}</p>}
        <fieldset>
          <legend>Participantes</legend>
          {names.map((name, index) => (
            <label className="field" key={index}>
              <span>Jugador {index + 1}</span>
              <input value={name} onChange={(event) => updateName(index, event.target.value)} placeholder={`Nombre ${index + 1}`} />
            </label>
          ))}
          <p className="muted">La nueva mecánica está diseñada para dos participantes.</p>
        </fieldset>
        <fieldset>
          <legend>Categorías</legend>
          <div className="chip-grid">
            {questionCategories.map((category) => (
              <label className={`chip ${categories.includes(category) ? 'selected' : ''}`} key={category}>
                <input type="checkbox" checked={categories.includes(category)} onChange={() => toggleCategory(category)} />
                {category}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="config-row">
          <label className="field">
            <span>Rondas</span>
            <select value={rounds} onChange={(event) => setRounds(Number(event.target.value))}>
              {[3, 5, 8, 10].map((count) => <option key={count} value={count}>{count}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Dificultad</span>
            <select value={difficulty} onChange={(event) => setDifficulty(event.target.value as 'Todas' | Difficulty)}>
              <option>Todas</option><option>Fácil</option><option>Media</option><option>Difícil</option>
            </select>
          </label>
        </div>
        <button className="button primary full" type="submit">Comenzar partida</button>
      </form>
    </main>
  )
}
