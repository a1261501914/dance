import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SpectrumBars } from '@/components/SpectrumBars'
import { StickFigure } from '@/components/StickFigure'
import { InteractiveMusicEngine } from '@/music/InteractiveMusicEngine'
import { usePoseAnalyzer } from '@/pose/usePoseAnalyzer'
import { useExperienceStore } from '@/store/experienceStore'
import type { ExperienceSummary } from '@/types/session'
import { createSessionId } from '@/utils/ids'
import { generateMotionSeed } from '@/utils/motionSeed'
import { buildPersona } from '@/utils/persona'

export default function ExperienceScreen() {
  const navigate = useNavigate()
  const genre = useExperienceStore((state) => state.genre)
  const setLiveMetrics = useExperienceStore((state) => state.setLiveMetrics)
  const setLiveLandmarks = useExperienceStore((state) => state.setLiveLandmarks)
  const setSummary = useExperienceStore((state) => state.setSummary)
  const { videoRef, metrics, landmarks, permissionError } = usePoseAnalyzer(true)
  const engineRef = useRef<InteractiveMusicEngine | null>(null)
  const [countdown, setCountdown] = useState(30)
  const [spectrum, setSpectrum] = useState(Array.from({ length: 20 }, () => 0.12))
  const [idleMode, setIdleMode] = useState(true)
  const [sessionStarted, setSessionStarted] = useState(false)
  const summaryRef = useRef({ energy: [] as number[], amplitude: [] as number[], rhythm: [] as number[] })
  const latestMetricsRef = useRef(metrics)
  const latestLandmarksRef = useRef(landmarks)
  const lastDetectedAtRef = useRef(performance.now())
  const sessionStartedRef = useRef(false)

  latestMetricsRef.current = metrics
  latestLandmarksRef.current = landmarks

  useEffect(() => {
    const engine = new InteractiveMusicEngine()
    engine.setGenre(genre)
    engine.setMode('idle', 0.01)
    engine.updateIdleIntensity(0.72)
    engineRef.current = engine
    engine.start().catch(() => undefined)
    return () => engine.dispose()
  }, [genre])

  useEffect(() => {
    setLiveMetrics(metrics)
    setLiveLandmarks(landmarks)
    if (metrics.detected) {
      lastDetectedAtRef.current = performance.now()
      if (!sessionStartedRef.current) {
        sessionStartedRef.current = true
        setSessionStarted(true)
      }
      setIdleMode(false)
      engineRef.current?.setMode('experience', 0.9)
      engineRef.current?.update(metrics)
      summaryRef.current.energy.push(metrics.motionEnergy)
      summaryRef.current.amplitude.push(metrics.movementAmplitude)
      summaryRef.current.rhythm.push(metrics.rhythmStability)
      return
    }

    const absentMs = performance.now() - lastDetectedAtRef.current
    const nextIdle = absentMs > 5000
    setIdleMode(nextIdle)
    if (nextIdle) {
      if (sessionStartedRef.current) {
        sessionStartedRef.current = false
        setSessionStarted(false)
        setCountdown(30)
        summaryRef.current = { energy: [], amplitude: [], rhythm: [] }
      }
      engineRef.current?.setMode('idle', 1.2)
      engineRef.current?.updateIdleIntensity(0.8)
    } else {
      engineRef.current?.updateIdleIntensity(0.45)
    }
  }, [landmarks, metrics, setLiveLandmarks, setLiveMetrics])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSpectrum(engineRef.current?.getSpectrum().slice(0, 20) ?? Array.from({ length: 20 }, () => 0.12))
    }, 120)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!sessionStarted || idleMode) return
    const timer = window.setInterval(() => {
      setCountdown((current) => {
        if (current <= 1) {
          window.clearInterval(timer)
          const snapshotMetrics = latestMetricsRef.current
          const snapshotLandmarks = latestLandmarksRef.current
          const avg = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0)
          const energy = avg(summaryRef.current.energy)
          const amplitude = avg(summaryRef.current.amplitude)
          const rhythm = avg(summaryRef.current.rhythm)
          const bodyRatio =
            snapshotLandmarks.leftShoulder && snapshotLandmarks.rightShoulder && snapshotLandmarks.leftHip && snapshotLandmarks.rightHip
              ? Math.abs(snapshotLandmarks.rightShoulder.x - snapshotLandmarks.leftShoulder.x) /
                Math.max(0.01, Math.abs(snapshotLandmarks.rightHip.y - snapshotLandmarks.leftShoulder.y))
              : 1
          const seed = generateMotionSeed({
            genre,
            energyTrail: summaryRef.current.energy,
            amplitudeTrail: summaryRef.current.amplitude,
            rhythmTrail: summaryRef.current.rhythm,
            bodyRatio,
            dominantMovement: snapshotMetrics.dominantMovement,
          })
          const tempo = Math.round(72 + energy * 68)
          const draft: ExperienceSummary = {
            id: createSessionId(),
            genre,
            seed,
            personaTitle: '',
            personaSubtitle: '',
            avgEnergy: energy,
            avgAmplitude: amplitude,
            rhythmStability: rhythm,
            dominantMovement: snapshotMetrics.dominantMovement,
            tempo,
            layers: engineRef.current?.getActiveLayers() ?? snapshotMetrics.activeLayers,
            movementStyle: '',
            coverPose: snapshotLandmarks,
          }
          const persona = buildPersona({
            genre,
            seed,
            avgEnergy: draft.avgEnergy,
            rhythmStability: draft.rhythmStability,
            tempo: draft.tempo,
          })
          draft.personaTitle = persona.title
          draft.personaSubtitle = persona.subtitle
          draft.movementStyle = persona.movementStyle
          engineRef.current?.dispose()
          setSummary(draft)
          navigate('/generating')
          return 0
        }
        return current - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [genre, idleMode, navigate, sessionStarted, setSummary])

  const stats = useMemo(
    () => [
      { label: 'BPM', value: metrics.bpm },
      { label: 'Motion Energy', value: Math.round(metrics.motionEnergy * 100) },
      { label: '当前风格', value: genre.toUpperCase() },
      { label: '当前状态', value: idleMode ? 'Idle Mode' : 'Experience Mode' },
      { label: '激活 Layer', value: (engineRef.current?.getActiveLayers() ?? metrics.activeLayers).join(', ') },
    ],
    [genre, idleMode, metrics],
  )

  return (
    <main className="relative min-h-screen overflow-hidden bg-black text-white">
      <video ref={videoRef} className="hidden" playsInline muted />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(170,220,255,0.12),transparent_36%)]" />
      <div className="relative grid min-h-screen grid-cols-[1.2fr_0.8fr] gap-8 px-10 py-8">
        <div className="relative rounded-[2.5rem] border border-white/10 bg-white/[0.03]">
          {idleMode ? <StickFigure className="relative h-full w-full" idle /> : <StickFigure landmarks={landmarks} className="h-full w-full" />}
          {idleMode ? (
            <div className="pointer-events-none absolute inset-x-0 bottom-8 flex justify-center">
              <div className="rounded-full border border-sky-100/20 bg-black/35 px-6 py-3 text-sm tracking-[0.28em] text-white/70">
                等待身体唤醒数字生命
              </div>
            </div>
          ) : null}
        </div>
        <aside className="flex flex-col gap-5">
          <div className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-6">
            <p className="text-xs uppercase tracking-[0.34em] text-white/40">Countdown</p>
            <p className="mt-4 font-serif text-7xl">{countdown}</p>
            {!sessionStarted ? <p className="mt-3 text-sm text-white/48">检测到人体后开始 30 秒正式体验</p> : null}
          </div>
          <div className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-6">
            <p className="text-xs uppercase tracking-[0.34em] text-white/40">实时参数</p>
            <div className="mt-4 space-y-4 text-sm text-white/72">
              {stats.map((item) => (
                <div key={item.label} className="flex items-start justify-between gap-4 border-b border-white/8 pb-3">
                  <span>{item.label}</span>
                  <span className="max-w-[14rem] text-right text-white">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
          <SpectrumBars values={spectrum} />
          <div className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-6 text-sm leading-7 text-white/60">
            {permissionError ||
              (idleMode
                ? '当前为 Idle Mode：Ambient 热场音乐与数字舞者正在待机，镜头前无人超过 5 秒后会自动进入该状态。'
                : '系统正在根据动作速度、幅度、节奏稳定性与主要动作区域驱动实时音乐与鼓点互动。')}
          </div>
        </aside>
      </div>
    </main>
  )
}
