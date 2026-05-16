import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { createSession } from '@/api/client'
import { useExperienceStore } from '@/store/experienceStore'

export default function GeneratingScreen() {
  const navigate = useNavigate()
  const summary = useExperienceStore((state) => state.currentSummary)
  const setSession = useExperienceStore((state) => state.setSession)

  useEffect(() => {
    if (!summary) {
      navigate('/style')
      return
    }

    const timer = window.setTimeout(async () => {
      const session = await createSession({
        ...summary,
        posterImage: '',
      })
      setSession(session)
      navigate(`/result/${session.id}`)
    }, 3600)

    return () => window.clearTimeout(timer)
  }, [navigate, setSession, summary])

  return (
    <main className="grid min-h-screen place-items-center bg-black px-10 text-white">
      <div className="w-full max-w-3xl rounded-[2.5rem] border border-white/10 bg-white/[0.03] p-14 text-center">
        <div className="mx-auto h-40 w-40 animate-pulse rounded-full bg-[radial-gradient(circle,rgba(184,228,255,0.78),rgba(90,150,255,0.12),transparent_70%)]" />
        <h1 className="mt-10 font-serif text-5xl leading-[1.1]">正在生成你的专属音乐人格...</h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-white/64">系统正在分析平均能量、节奏稳定性、动作风格与 tempo，并组合出专属标题、回放参数与海报基底。</p>
        <div className="mt-10 grid grid-cols-3 gap-4 text-left text-sm tracking-[0.24em] text-white/46">
          <div className="rounded-3xl border border-white/10 bg-black/30 p-4">音乐波形分析</div>
          <div className="rounded-3xl border border-white/10 bg-black/30 p-4">粒子重组</div>
          <div className="rounded-3xl border border-white/10 bg-black/30 p-4">生成分享资产</div>
        </div>
      </div>
    </main>
  )
}
