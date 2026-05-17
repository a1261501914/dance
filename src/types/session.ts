export type GenreMode = 'classical' | 'jazz' | 'pop'

export type DominantMovement = 'arms' | 'torso' | 'legs' | 'balanced'

export interface PoseLandmarkPoint {
  x: number
  y: number
  z: number
  visibility: number
}

export interface MotionMetrics {
  motionEnergy: number
  movementAmplitude: number
  rhythmStability: number
  dominantMovement: DominantMovement
  armEnergy: number
  torsoEnergy: number
  legEnergy: number
  beatPulse: boolean
  bpm: number
  activeLayers: string[]
  movementChaos: number
  detected: boolean
}

export interface ExperienceSummary {
  id: string
  genre: GenreMode
  seed: string
  personaTitle: string
  personaSubtitle: string
  avgEnergy: number
  avgAmplitude: number
  rhythmStability: number
  dominantMovement: DominantMovement
  tempo: number
  layers: string[]
  movementStyle: string
  coverPose: Partial<Record<string, PoseLandmarkPoint>>
}

export interface SessionRecord extends ExperienceSummary {
  posterImage?: string
  createdAt: string
}
