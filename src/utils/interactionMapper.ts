import type { GenreMode, MotionMetrics } from '@/types/session'

const layerMap: Record<GenreMode, string[]> = {
  classical: ['Strings Pad', 'Piano Arpeggio', 'High Strings', 'Percussion'],
  jazz: ['Walking Bass', 'Brush Drum', 'Piano Chords', 'Sax Melody'],
  pop: ['Pad', 'Kick/Snare', 'Bass', 'Lead Synth'],
}

export function mapMetricsToMusicState(genre: GenreMode, metrics: MotionMetrics) {
  const bpm = Math.round(72 + metrics.motionEnergy * 68)
  const layers = layerMap[genre].filter((_, index) => {
    if (index === 0) return true
    if (index === 1) return metrics.motionEnergy > 0.16
    if (index === 2) return metrics.movementAmplitude > 0.32
    return metrics.rhythmStability > 0.42 || metrics.motionEnergy > 0.6
  })

  return {
    bpm,
    filterCutoff: 900 + metrics.movementAmplitude * 2800,
    volume: 0.18 + metrics.movementAmplitude * 0.5,
    reverbMix: 0.12 + (1 - metrics.rhythmStability) * 0.22,
    layers,
  }
}
