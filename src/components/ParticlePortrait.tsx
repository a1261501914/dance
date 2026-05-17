import type { PoseLandmarkPoint } from '@/types/session'
import { HumanOutline } from '@/components/HumanOutline'

interface ParticlePortraitProps {
  landmarks?: Partial<Record<string, PoseLandmarkPoint>>
}

export function ParticlePortrait({ landmarks }: ParticlePortraitProps) {
  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-black/60">
      <HumanOutline className="h-[320px] w-full" landmarks={landmarks} idle={!landmarks || !Object.keys(landmarks).length} />
    </div>
  )
}
