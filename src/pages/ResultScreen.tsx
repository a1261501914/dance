import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { fetchSession } from '@/api/client'
import { ParticlePortrait } from '@/components/ParticlePortrait'
import { SpectrumBars } from '@/components/SpectrumBars'
import { InteractiveMusicEngine } from '@/music/InteractiveMusicEngine'
import { useExperienceStore } from '@/store/experienceStore'
import type { MotionMetrics, SessionRecord } from '@/types/session'

function buildPlaybackMetrics(session: SessionRecord): MotionMetrics {
  return {
    motionEnergy: session.avgEnergy,
    movementAmplitude: session.avgAmplitude,
    rhythmStability: session.rhythmStability,
    dominantMovement: session.dominantMovement,
    armEnergy: session.dominantMovement === 'arms' ? 0.72 : 0.26,
    torsoEnergy: session.dominantMovement === 'torso' ? 0.68 : 0.24,
    legEnergy: session.dominantMovement === 'legs' ? 0.74 : 0.28,
    beatPulse: session.avgEnergy > 0.3,
    bpm: session.tempo,
    activeLayers: session.layers,
    movementChaos: 1 - session.rhythmStability,
    detected: true,
  }
}

export default function ResultScreen() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const sessionFromStore = useExperienceStore((state) => state.currentSession)
  const setSession = useExperienceStore((state) => state.setSession)
  const [session, setLocalSession] = useState<SessionRecord | null>(sessionFromStore)
  const [playing, setPlaying] = useState(false)
  const [spectrum, setSpectrum] = useState(Array.from({ length: 20 }, () => 0.12))
  const engineRef = useRef<InteractiveMusicEngine | null>(null)

  useEffect(() => {
    if (sessionFromStore?.id === id) {
      setLocalSession(sessionFromStore)
      return
    }
    fetchSession(id).then((record) => {
      setLocalSession(record)
      setSession(record)
    })
  }, [id, sessionFromStore, setSession])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSpectrum(engineRef.current?.getSpectrum().slice(0, 20) ?? Array.from({ length: 20 }, () => 0.12))
    }, 150)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => () => engineRef.current?.dispose(), [])

  const togglePlay = async () => {
    if (!session) return
    if (!playing) {
      const engine = new InteractiveMusicEngine()
      engine.setGenre(session.genre)
      engine.setSeed(session.seed)
      await engine.start()
      engine.update(buildPlaybackMetrics(session))
      engineRef.current = engine
      setPlaying(true)
      return
    }
    engineRef.current?.dispose()
    engineRef.current = null
    setPlaying(false)
  }

  if (!session) {
    return <main className="grid min-h-screen place-items-center bg-black text-white">正在加载结果页面...</main>
  }

  return (
    <main className="min-h-screen bg-black px-10 py-8 text-white">
      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-8">
          <ParticlePortrait landmarks={session.coverPose} />
          <SpectrumBars values={spectrum} />
        </div>
        <aside className="space-y-6 rounded-[2.5rem] border border-white/10 bg-white/[0.03] p-8">
          <p className="text-xs uppercase tracking-[0.42em] text-white/42">Result Screen</p>
          <h1 className="font-serif text-5xl leading-[1.06]">{session.personaTitle}</h1>
          <p className="text-lg leading-8 text-white/64">{session.personaSubtitle}</p>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="rounded-3xl border border-white/10 bg-black/30 p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-white/40">BPM</p>
              <p className="mt-3 text-3xl">{session.tempo}</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-black/30 p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-white/40">Energy</p>
              <p className="mt-3 text-3xl">{Math.round(session.avgEnergy * 100)}</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-black/30 p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-white/40">Rhythm</p>
              <p className="mt-3 text-3xl">{Math.round(session.rhythmStability * 100)}</p>
            </div>
          </div>
          <div className="rounded-[2rem] border border-white/10 bg-black/30 p-6">
            <p className="text-sm uppercase tracking-[0.28em] text-white/42">Music Player</p>
            <div className="mt-5 flex flex-wrap gap-4">
              <button type="button" onClick={togglePlay} className="rounded-full border border-sky-200/40 bg-sky-100/10 px-6 py-3 text-sm tracking-[0.22em]">
                {playing ? '暂停音乐' : '播放音乐'}
              </button>
              <button type="button" onClick={() => navigate(`/poster/${session.id}`)} className="rounded-full border border-white/15 px-6 py-3 text-sm tracking-[0.22em] text-white/78">
                生成海报
              </button>
              <button type="button" onClick={() => navigate('/style')} className="rounded-full border border-white/15 px-6 py-3 text-sm tracking-[0.22em] text-white/78">
                再来一次
              </button>
            </div>
          </div>
          <p className="text-sm leading-7 text-white/52">当前激活 Layer：{session.layers.join(' / ')}</p>
        </aside>
      </div>
    </main>
  )
}
