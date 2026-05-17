import type { GenreMode } from '@/types/session'
import { hashString } from '@/utils/prng'

interface MotionSeedInput {
  genre: GenreMode
  energyTrail: number[]
  amplitudeTrail: number[]
  rhythmTrail: number[]
  bodyRatio: number
  dominantMovement: string
}

export function generateMotionSeed(input: MotionSeedInput) {
  const compact = [
    input.genre,
    input.bodyRatio.toFixed(3),
    input.dominantMovement,
    input.energyTrail.slice(0, 12).map((value) => value.toFixed(3)).join('-'),
    input.amplitudeTrail.slice(0, 12).map((value) => value.toFixed(3)).join('-'),
    input.rhythmTrail.slice(0, 12).map((value) => value.toFixed(3)).join('-'),
  ].join('|')

  return `M-${hashString(compact).toString(36).toUpperCase()}`
}
