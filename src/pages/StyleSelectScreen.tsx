import { useEffect, useMemo, useRef } from 'react'
import * as Tone from 'tone'
import { useNavigate } from 'react-router-dom'
import { ModeCard } from '@/components/ModeCard'
import { InteractiveMusicEngine } from '@/music/InteractiveMusicEngine'
import { useExperienceStore } from '@/store/experienceStore'
import type { GenreMode } from '@/types/session'

const modes: { mode: GenreMode; title: string; keywords: string }[] = [
  { mode: 'classical', title: 'Classical', keywords: '史诗、空间感、情绪流动' },
  { mode: 'jazz', title: 'Jazz', keywords: '自由、摇摆、午夜都市' },
  { mode: 'pop', title: 'Pop', keywords: '节奏、电子、能量' },
]

export default function StyleSelectScreen() {
  const navigate = useNavigate()
  const setGenre = useExperienceStore((state) => state.setGenre)
  const engineRef = useRef<InteractiveMusicEngine | null>(null)

  useEffect(() => {
    engineRef.current = new InteractiveMusicEngine()
    return () => engineRef.current?.dispose()
  }, [])

  const cards = useMemo(() => modes, [])

  const handlePreview = async (mode: GenreMode) => {
    await engineRef.current?.preview(mode)
  }

  const handleSelect = async (mode: GenreMode) => {
    setGenre(mode)
    await Tone.start()
    navigate('/experience')
  }

  return (
    <main className="min-h-screen bg-black px-12 py-10 text-white">
      <div className="mx-auto max-w-7xl space-y-10">
        <div className="space-y-4">
          <p className="text-xs uppercase tracking-[0.42em] text-white/40">Style Select</p>
          <h1 className="font-serif text-5xl leading-[1.08]">选择你想进入的音乐宇宙</h1>
          <p className="max-w-3xl text-lg leading-8 text-white/66">每张卡片都可以触发 3 秒试听。点击任意风格后，系统会立刻进入 30 秒实时动作体验。</p>
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          {cards.map((item) => (
            <ModeCard
              key={item.mode}
              mode={item.mode}
              title={item.title}
              keywords={item.keywords}
              onPreview={() => handlePreview(item.mode)}
              onSelect={() => handleSelect(item.mode)}
            />
          ))}
        </div>
      </div>
    </main>
  )
}
