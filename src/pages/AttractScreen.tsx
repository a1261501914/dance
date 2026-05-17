import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SpectrumBars } from '@/components/SpectrumBars'
import { InteractiveMusicEngine } from '@/music/InteractiveMusicEngine'
import { IdleParticleHuman } from '@/three/IdleParticleHuman'

export default function AttractScreen() {
  const navigate = useNavigate()
  const [values, setValues] = useState([0.12, 0.22, 0.44, 0.36, 0.62, 0.78, 0.54, 0.3, 0.2, 0.42, 0.7, 0.25])
  const engineRef = useRef<InteractiveMusicEngine | null>(null)
  const ambientDots = [
    'left-[9%] top-[7%] h-2 w-2 opacity-25',
    'left-[24%] top-[27%] h-3.5 w-3.5 opacity-20',
    'left-[78%] top-[17%] h-2.5 w-2.5 opacity-30',
    'left-[14%] bottom-[11%] h-4 w-4 opacity-18',
    'left-[81%] bottom-[21%] h-5 w-5 opacity-22',
    'left-[69%] bottom-[8%] h-2.5 w-2.5 opacity-28',
    'left-[31%] bottom-[16%] h-3 w-3 opacity-16',
  ]

  useEffect(() => {
    const engine = new InteractiveMusicEngine()
    engine.setGenre('pop')
    engine.setSeed('IDLE-ATTRACT')
    engine.setMode('idle', 0.01)
    engine.updateIdleIntensity(0.7)
    engine.start().catch(() => undefined)
    engineRef.current = engine

    const unlock = () => {
      engine.start().catch(() => undefined)
      engine.setMode('idle', 0.6)
      engine.updateIdleIntensity(0.78)
    }

    const timer = window.setInterval(() => {
      setValues(engine.getSpectrum().slice(0, 12))
    }, 140)

    window.addEventListener('pointerdown', unlock, { passive: true })
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('pointerdown', unlock)
      engine.dispose()
    }
  }, [])

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#02050b] text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(189,227,255,0.12),transparent_28%),radial-gradient(circle_at_50%_45%,rgba(117,171,255,0.08),transparent_35%),linear-gradient(180deg,#07111d_0%,#02050b_35%,#000000_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.035),transparent_44%)]" />

      {ambientDots.map((dot, index) => (
        <span
          key={dot}
          className={`absolute rounded-full bg-white blur-[1px] animate-pulse ${dot}`}
          style={{ animationDelay: `${index * 0.45}s`, animationDuration: `${2.8 + index * 0.35}s` }}
        />
      ))}

      <div className="relative mx-auto flex min-h-screen max-w-[1400px] items-center justify-center px-6 py-10 md:px-10">
        <div className="relative flex min-h-[860px] w-full items-center justify-center overflow-hidden rounded-[2.6rem] border border-white/8 bg-[linear-gradient(180deg,rgba(255,255,255,0.04),rgba(255,255,255,0.01))] shadow-[0_0_80px_rgba(43,92,185,0.12)]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_18%,rgba(190,233,255,0.12),transparent_22%),radial-gradient(circle_at_50%_58%,rgba(122,169,255,0.08),transparent_26%)]" />

          <div className="absolute inset-x-0 top-[2%] bottom-[7%] flex justify-center">
            <div className="h-full w-full max-w-[820px] opacity-95">
              <IdleParticleHuman className="h-full w-full" />
            </div>
          </div>

          <div className="relative z-10 flex w-full max-w-[1160px] flex-col items-center text-center">
            <div className="rounded-full border border-white/12 bg-white/[0.06] px-6 py-3 text-[12px] uppercase tracking-[0.46em] text-white/62 shadow-[0_8px_30px_rgba(0,0,0,0.28)] backdrop-blur-md">
              Motion Music Installation
            </div>

            <h1 className="mt-14 max-w-[1280px] text-[56px] font-black leading-[0.95] tracking-[-0.04em] text-white drop-shadow-[0_8px_28px_rgba(0,0,0,0.45)] md:text-[88px] lg:text-[108px]">
              用你的身体创造专属音乐
            </h1>

            <p className="mt-8 max-w-[980px] text-xl leading-9 text-white/82 md:text-[22px]">
              30 秒内，动作会被转译成节奏、人格标题、海报与可分享的专属回放页面。
            </p>

            <p className="mt-6 text-base tracking-[0.24em] text-white/56 md:text-lg">轻触任意位置激活空间声场</p>

            <button
              type="button"
              onClick={() => navigate('/start')}
              className="mt-12 inline-flex items-center rounded-full border border-white/14 bg-white/[0.06] px-10 py-4 text-2xl tracking-[0.08em] text-white shadow-[0_18px_48px_rgba(0,0,0,0.35)] backdrop-blur-md transition hover:border-sky-100/36 hover:bg-white/[0.1]"
            >
              开始体验 <span className="ml-3 text-3xl leading-none">→</span>
            </button>

            <div className="mt-16 w-full max-w-[540px] rounded-[1.8rem] border border-white/8 bg-black/18 px-6 py-5 backdrop-blur-sm">
              <SpectrumBars values={values} />
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
