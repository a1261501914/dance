import { ParticleStage } from '@/three/ParticleStage'

interface IdleParticleHumanProps {
  className?: string
}

export function IdleParticleHuman({ className }: IdleParticleHumanProps) {
  return (
    <div className={className ?? 'relative h-full w-full'}>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_10%,rgba(169,221,255,0.16),transparent_30%),radial-gradient(circle_at_50%_40%,rgba(88,124,255,0.12),transparent_42%),radial-gradient(circle_at_50%_100%,rgba(255,255,255,0.04),transparent_38%)]" />
      <div className="absolute inset-0 opacity-45 [background-image:radial-gradient(circle,rgba(255,255,255,0.18)_1px,transparent_1.2px)] [background-size:38px_38px]" />
      <ParticleStage idle mode="cloud" className="relative h-full w-full" />
    </div>
  )
}
