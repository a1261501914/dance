import type { SessionRecord } from '@/types/session'

interface PosterCardProps {
  session: SessionRecord
  qrDataUrl: string
}

export function PosterCard({ session, qrDataUrl }: PosterCardProps) {
  return (
    <div className="relative mx-auto flex min-h-[1480px] w-[1040px] overflow-hidden rounded-[48px] border border-white/10 bg-[#02070d] p-12 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(170,220,255,0.18),transparent_40%),radial-gradient(circle_at_bottom,rgba(90,130,255,0.12),transparent_32%)]" />
      <div className="absolute inset-0 opacity-60 [background-image:linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] [background-size:36px_36px]" />
      <div className="relative flex w-full flex-col justify-between gap-12">
        <div className="space-y-8">
          <p className="text-sm uppercase tracking-[0.45em] text-white/45">Motion Persona Poster</p>
          <div className="grid grid-cols-[1.2fr_0.8fr] gap-10">
            <div className="rounded-[40px] border border-white/10 bg-white/[0.03] p-10">
              <div className="h-[760px] rounded-[32px] bg-[radial-gradient(circle_at_top,rgba(178,228,255,0.16),transparent_42%),linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.02))]" />
            </div>
            <div className="space-y-6 rounded-[40px] border border-white/10 bg-white/[0.03] p-10">
              <h1 className="font-serif text-6xl leading-[1.05] tracking-[0.04em]">{session.personaTitle}</h1>
              <p className="text-lg leading-8 text-white/72">{session.personaSubtitle}</p>
              <div className="grid grid-cols-2 gap-4 pt-4 text-sm text-white/68">
                <div className="rounded-3xl border border-white/10 bg-black/30 p-4">
                  <p className="uppercase tracking-[0.26em] text-white/38">Genre</p>
                  <p className="mt-3 text-2xl text-white">{session.genre.toUpperCase()}</p>
                </div>
                <div className="rounded-3xl border border-white/10 bg-black/30 p-4">
                  <p className="uppercase tracking-[0.26em] text-white/38">BPM</p>
                  <p className="mt-3 text-2xl text-white">{session.tempo}</p>
                </div>
                <div className="rounded-3xl border border-white/10 bg-black/30 p-4">
                  <p className="uppercase tracking-[0.26em] text-white/38">Energy</p>
                  <p className="mt-3 text-2xl text-white">{Math.round(session.avgEnergy * 100)}</p>
                </div>
                <div className="rounded-3xl border border-white/10 bg-black/30 p-4">
                  <p className="uppercase tracking-[0.26em] text-white/38">Rhythm</p>
                  <p className="mt-3 text-2xl text-white">{Math.round(session.rhythmStability * 100)}</p>
                </div>
              </div>
              <div className="rounded-[32px] border border-sky-100/20 bg-black/30 p-6">
                <img src={qrDataUrl} alt="Replay QR Code" className="mx-auto h-56 w-56 rounded-2xl bg-white p-4" />
                <p className="mt-4 text-center text-sm tracking-[0.26em] text-white/48">SCAN TO REPLAY</p>
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-end justify-between border-t border-white/10 pt-8 text-white/46">
          <span className="text-sm uppercase tracking-[0.32em]">Your movement becomes a private sonic constellation</span>
          <span className="text-sm tracking-[0.26em]">{session.id}</span>
        </div>
      </div>
    </div>
  )
}
