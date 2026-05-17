import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { fetchSession } from '@/api/client'
import { ParticlePortrait } from '@/components/ParticlePortrait'
import { SpectrumBars } from '@/components/SpectrumBars'
import { InteractiveMusicEngine } from '@/music/InteractiveMusicEngine'
import type { MotionMetrics, SessionRecord } from '@/types/session'

function playbackMetrics(session: SessionRecord): MotionMetrics {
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

export default function ReplayScreen() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [session, setSession] = useState<SessionRecord | null>(null)
  const [playing, setPlaying] = useState(false)
  const [spectrum, setSpectrum] = useState(Array.from({ length: 18 }, () => 0.14))
  const engineRef = useRef<InteractiveMusicEngine | null>(null)

  useEffect(() => {
    fetchSession(id).then(setSession)
  }, [id])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSpectrum(engineRef.current?.getSpectrum().slice(0, 18) ?? Array.from({ length: 18 }, () => 0.14))
    }, 150)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => () => engineRef.current?.dispose(), [])

  const handlePlayback = async () => {
    if (!session) return
    if (!playing) {
      const engine = new InteractiveMusicEngine()
      engine.setGenre(session.genre)
      engine.setSeed(session.seed)
      await engine.start()
      engine.update(playbackMetrics(session))
      engineRef.current = engine
      setPlaying(true)
    } else {
      engineRef.current?.dispose()
      engineRef.current = null
      setPlaying(false)
    }
  }

  if (!session) {
    return <main className="grid min-h-screen place-items-center bg-black text-white">正在加载回放页面...</main>
  }

  return (
    <main className="min-h-screen bg-black px-10 py-8 text-white">
      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-8">
          <ParticlePortrait landmarks={session.coverPose} />
          <SpectrumBars values={spectrum} />
          {session.posterImage ? <img src={session.posterImage} alt="Poster" className="rounded-[2rem] border border-white/10" /> : null}
        </div>
        <aside className="space-y-6 rounded-[2.5rem] border border-white/10 bg-white/[0.03] p-8">
          <p className="text-xs uppercase tracking-[0.42em] text-white/42">Replay Screen</p>
          <h1 className="font-serif text-5xl leading-[1.08]">{session.personaTitle}</h1>
          <p className="text-lg leading-8 text-white/64">{session.personaSubtitle}</p>
          <div className="rounded-[2rem] border border-white/10 bg-black/30 p-6">
            <p className="text-sm uppercase tracking-[0.24em] text-white/40">专属回放播放器</p>
            <button type="button" onClick={handlePlayback} className="mt-5 rounded-full border border-sky-200/40 bg-sky-100/10 px-6 py-3 text-sm tracking-[0.2em]">
              {playing ? '暂停回放' : '播放回放'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-3xl border border-white/10 bg-black/30 p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-white/40">Genre</p>
              <p className="mt-3 text-2xl">{session.genre.toUpperCase()}</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-black/30 p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-white/40">Seed</p>
              <p className="mt-3 text-lg">{session.seed}</p>
            </div>
          </div>
          <button type="button" onClick={() => navigate('/')} className="rounded-full border border-white/15 px-6 py-3 text-sm tracking-[0.22em] text-white/78">
            我也要生成
          </button>
        </aside>
      </div>
    </main>
  )
}
