import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function StartScreen() {
  const navigate = useNavigate()
  const [requesting, setRequesting] = useState(false)
  const [error, setError] = useState('')

  const handleStart = async () => {
    setRequesting(true)
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      stream.getTracks().forEach((track) => track.stop())
      navigate('/style')
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : '请先允许摄像头权限')
    } finally {
      setRequesting(false)
    }
  }

  return (
    <main className="min-h-screen bg-black px-12 py-10 text-white">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-6xl flex-col justify-between rounded-[2.5rem] border border-white/10 bg-white/[0.03] p-12">
        <div className="space-y-6">
          <p className="text-xs uppercase tracking-[0.42em] text-white/40">Start Screen</p>
          <h1 className="font-serif text-5xl leading-[1.08]">30 秒动作音乐生成体验</h1>
          <p className="max-w-3xl text-lg leading-8 text-white/68">你的动作会变成独一无二的音乐。系统会在体验结束后生成专属人格标题、专属海报与二维码回放页面。</p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr]">
          <div className="rounded-[2rem] border border-white/10 bg-black/30 p-8">
            <p className="text-sm uppercase tracking-[0.28em] text-white/42">权限请求</p>
            <p className="mt-4 text-base leading-7 text-white/66">首次进入会请求摄像头权限，原始画面不会显示在屏幕上，也不会上传或录制。</p>
            {error ? <p className="mt-4 text-sm text-rose-300">{error}</p> : null}
          </div>
          <div className="rounded-[2rem] border border-white/10 bg-black/30 p-8">
            <p className="text-sm uppercase tracking-[0.28em] text-white/42">体验说明</p>
            <ul className="mt-4 space-y-3 text-base leading-7 text-white/66">
              <li>保持身体完整进入取景区域。</li>
              <li>系统会根据动作速度、幅度和节奏稳定性演化音乐。</li>
              <li>体验时长固定 30 秒，结束后会自动生成结果页。</li>
            </ul>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handleStart}
            disabled={requesting}
            className="rounded-full border border-sky-200/40 bg-sky-100/10 px-8 py-4 text-sm tracking-[0.28em] text-white transition hover:border-sky-100/70 hover:bg-sky-100/15 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {requesting ? '正在请求权限' : '进入风格选择'}
          </button>
          <button type="button" onClick={() => navigate('/')} className="text-sm tracking-[0.28em] text-white/42 transition hover:text-white/78">
            返回待机页
          </button>
        </div>
      </div>
    </main>
  )
}
