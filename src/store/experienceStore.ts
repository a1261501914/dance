import { create } from 'zustand'
import type { ExperienceSummary, GenreMode, MotionMetrics, PoseLandmarkPoint, SessionRecord } from '@/types/session'

interface ExperienceState {
  genre: GenreMode
  liveMetrics: MotionMetrics
  liveLandmarks: Partial<Record<string, PoseLandmarkPoint>>
  currentSummary: ExperienceSummary | null
  currentSession: SessionRecord | null
  posterImage: string
  setGenre: (genre: GenreMode) => void
  setLiveMetrics: (metrics: MotionMetrics) => void
  setLiveLandmarks: (landmarks: Partial<Record<string, PoseLandmarkPoint>>) => void
  setSummary: (summary: ExperienceSummary | null) => void
  setSession: (session: SessionRecord | null) => void
  setPosterImage: (posterImage: string) => void
  reset: () => void
}

const defaultMetrics: MotionMetrics = {
  motionEnergy: 0,
  movementAmplitude: 0,
  rhythmStability: 0,
  dominantMovement: 'balanced',
  armEnergy: 0,
  torsoEnergy: 0,
  legEnergy: 0,
  beatPulse: false,
  bpm: 72,
  activeLayers: ['Ambient'],
  movementChaos: 0,
  detected: false,
}

export const useExperienceStore = create<ExperienceState>((set) => ({
  genre: 'pop',
  liveMetrics: defaultMetrics,
  liveLandmarks: {},
  currentSummary: null,
  currentSession: null,
  posterImage: '',
  setGenre: (genre) => set({ genre }),
  setLiveMetrics: (liveMetrics) => set({ liveMetrics }),
  setLiveLandmarks: (liveLandmarks) => set({ liveLandmarks }),
  setSummary: (currentSummary) => set({ currentSummary }),
  setSession: (currentSession) => set({ currentSession }),
  setPosterImage: (posterImage) => set({ posterImage }),
  reset: () =>
    set({
      liveMetrics: defaultMetrics,
      liveLandmarks: {},
      currentSummary: null,
      currentSession: null,
      posterImage: '',
    }),
}))
