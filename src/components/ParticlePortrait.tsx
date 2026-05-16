import type { PoseLandmarkPoint } from '@/types/session'
import { ParticleStage } from '@/three/ParticleStage'

interface ParticlePortraitProps {
  landmarks?: Partial<Record<string, PoseLandmarkPoint>>
}

export function ParticlePortrait({ landmarks }: ParticlePortraitProps) {
  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-black/60">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(176,226,255,0.18),transparent_50%)]" />
      <ParticleStage className="h-[320px] w-full" landmarks={landmarks} mode="outline" idle={!landmarks || !Object.keys(landmarks).length} />
    </div>
  )
}
