import type { GenreMode } from '@/types/session'

interface ModeCardProps {
  mode: GenreMode
  title: string
  keywords: string
  onPreview: () => void
  onSelect: () => void
}

export function ModeCard({ title, keywords, onPreview, onSelect }: ModeCardProps) {
  return (
    <button
      type="button"
      onMouseEnter={onPreview}
      onFocus={onPreview}
      onClick={onSelect}
      className="group relative overflow-hidden rounded-[2rem] border border-white/12 bg-white/[0.04] p-6 text-left transition duration-300 hover:-translate-y-1 hover:border-sky-200/50 hover:bg-white/[0.07]"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(170,220,255,0.2),transparent_58%)] opacity-80" />
      <div className="relative space-y-5">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.34em] text-white/45">3 秒试听</p>
          <h3 className="font-serif text-3xl tracking-[0.06em] text-white">{title}</h3>
        </div>
        <div className="flex h-28 items-end gap-2">
          {Array.from({ length: 12 }).map((_, index) => (
            <span
              key={index}
              className="w-full rounded-full bg-gradient-to-t from-sky-300/10 to-white/70 transition duration-300 group-hover:from-sky-300/40"
              style={{ height: `${32 + ((index * 17) % 58)}%` }}
            />
          ))}
        </div>
        <p className="max-w-xs text-sm leading-7 text-white/68">{keywords}</p>
      </div>
    </button>
  )
}
