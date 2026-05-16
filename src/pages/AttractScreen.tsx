import { useNavigate } from 'react-router-dom'
import { SpectrumBars } from '@/components/SpectrumBars'
import { ParticleStage } from '@/three/ParticleStage'

export default function AttractScreen() {
  const navigate = useNavigate()
  const values = [0.12, 0.22, 0.44, 0.36, 0.62, 0.78, 0.54, 0.3, 0.2, 0.42, 0.7, 0.25]

  return (
    <main className="relative min-h-screen overflow-hidden bg-black text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(126,206,255,0.16),transparent_35%),radial-gradient(circle_at_bottom,rgba(68,82,160,0.16),transparent_30%)]" />
      <div className="absolute inset-0 opacity-60 [background-image:linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] [background-size:40px_40px]" />
      <div className="relative grid min-h-screen grid-cols-[1.15fr_0.85fr] gap-10 px-12 py-10">
        <div className="relative overflow-hidden rounded-[2.5rem] border border-white/10 bg-white/[0.03]">
          <ParticleStage idle mode="outline" className="h-full w-full" />
          <div className="absolute inset-x-0 bottom-0 p-8">
            <SpectrumBars values={values} />
          </div>
        </div>
        <div className="flex flex-col justify-between py-6">
          <div className="space-y-10">
            <p className="text-xs uppercase tracking-[0.44em] text-white/42">Interactive Installation</p>
            <div className="space-y-5">
              <h1 className="font-serif text-6xl leading-[1.04] tracking-[0.04em]">用你的身体创造专属音乐</h1>
              <p className="max-w-xl text-lg leading-8 text-white/66">
                站进黑色声场，30 秒内让动作、节奏、能量和姿态共同生成你的音乐人格、传播海报与扫码回放页。
              </p>
            </div>
          </div>
          <div className="space-y-6">
            <button
              type="button"
              onClick={() => navigate('/start')}
              className="inline-flex items-center rounded-full border border-sky-200/40 bg-sky-100/10 px-8 py-4 text-sm tracking-[0.32em] text-white transition hover:border-sky-100/70 hover:bg-sky-100/15"
            >
              开始体验
            </button>
            <p className="text-sm leading-7 text-white/42">黑色背景、蓝白 hologram 粒子人体、实时频谱与缓慢漂浮粒子在待机状态下持续吸引现场观众。</p>
          </div>
        </div>
      </div>
    </main>
  )
}
