import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AttractScreen from '@/pages/AttractScreen'
import ExperienceScreen from '@/pages/ExperienceScreen'
import GeneratingScreen from '@/pages/GeneratingScreen'
import PosterScreen from '@/pages/PosterScreen'
import ReplayScreen from '@/pages/ReplayScreen'
import ResultScreen from '@/pages/ResultScreen'
import StartScreen from '@/pages/StartScreen'
import StyleSelectScreen from '@/pages/StyleSelectScreen'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AttractScreen />} />
        <Route path="/start" element={<StartScreen />} />
        <Route path="/style" element={<StyleSelectScreen />} />
        <Route path="/experience" element={<ExperienceScreen />} />
        <Route path="/generating" element={<GeneratingScreen />} />
        <Route path="/result/:id" element={<ResultScreen />} />
        <Route path="/poster/:id" element={<PosterScreen />} />
        <Route path="/replay/:id" element={<ReplayScreen />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
