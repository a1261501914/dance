import { useEffect, useRef, useState } from 'react'
import html2canvas from 'html2canvas'
import QRCode from 'qrcode'
import { useNavigate, useParams } from 'react-router-dom'
import { fetchSession, updatePoster } from '@/api/client'
import { PosterCard } from '@/poster/PosterCard'
import { useExperienceStore } from '@/store/experienceStore'
import type { SessionRecord } from '@/types/session'

export default function PosterScreen() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const sessionFromStore = useExperienceStore((state) => state.currentSession)
  const setPosterImage = useExperienceStore((state) => state.setPosterImage)
  const [session, setSession] = useState<SessionRecord | null>(sessionFromStore)
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [poster, setPoster] = useState(sessionFromStore?.posterImage ?? '')
  const cardRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (sessionFromStore?.id === id) {
      setSession(sessionFromStore)
      return
    }
    fetchSession(id).then(setSession)
  }, [id, sessionFromStore])

  useEffect(() => {
    if (!session) return
    QRCode.toDataURL(`${window.location.origin}/replay/${session.id}`, { margin: 1, width: 280 }).then(setQrDataUrl)
  }, [session])

  useEffect(() => {
    if (!session || !qrDataUrl || !cardRef.current || poster) return
    window.setTimeout(async () => {
      const canvas = await html2canvas(cardRef.current as HTMLDivElement, { backgroundColor: '#000000', scale: 1 })
      const dataUrl = canvas.toDataURL('image/png')
      setPoster(dataUrl)
      setPosterImage(dataUrl)
      await updatePoster(session.id, dataUrl)
    }, 180)
  }, [poster, qrDataUrl, session, setPosterImage])

  if (!session) {
    return <main className="grid min-h-screen place-items-center bg-black text-white">正在加载海报...</main>
  }

  return (
    <main className="min-h-screen bg-black px-8 py-8 text-white">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="font-serif text-4xl">Poster Screen</h1>
          <div className="flex gap-4">
            <button type="button" onClick={() => navigate(`/result/${session.id}`)} className="rounded-full border border-white/15 px-5 py-3 text-sm tracking-[0.2em] text-white/78">
              返回结果页
            </button>
            {poster ? (
              <a href={poster} download={`${session.id}-poster.png`} className="rounded-full border border-sky-200/40 bg-sky-100/10 px-5 py-3 text-sm tracking-[0.2em]">
                下载海报
              </a>
            ) : null}
          </div>
        </div>
        <div ref={cardRef} className="origin-top-left scale-[0.62]">
          <PosterCard session={session} qrDataUrl={qrDataUrl} />
        </div>
      </div>
    </main>
  )
}
