import { Route, Routes } from 'react-router-dom'
import HomePage from './pages/HomePage'
import ConfigPage from './pages/ConfigPage'
import GamePage from './pages/GamePage'
import HistoryPage from './pages/HistoryPage'
import FinalPage from './pages/FinalPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/config" element={<ConfigPage />} />
      <Route path="/game" element={<GamePage />} />
      <Route path="/final" element={<FinalPage />} />
      <Route path="/history" element={<HistoryPage />} />
      <Route path="*" element={<HomePage />} />
    </Routes>
  )
}
