import type { GenreMode, MotionMetrics } from '@/types/session'

export interface MusicSeedProfile {
  density: number
  complexity: number
  swing: number
  openness: number
  sparkle: number
  noise: number
  glitch: number
}

const layerMap: Record<GenreMode, string[]> = {
  classical: ['Strings Drone', 'Piano Arpeggio', 'Choir', 'Percussion', 'Cinematic Brass', 'High Strings', 'Sub Boom', 'Reverse Texture'],
  jazz: ['Atmosphere', 'Upright Bass', 'Brush Drum', 'Jazz Piano', 'Sax Texture', 'Vinyl Noise', 'Ride Cymbal', 'Chord Stabs', 'Delay FX'],
  pop: ['Ambient Pad', 'Bass', 'Kick', 'Snare', 'HiHat', 'Percussion', 'Arp', 'Lead', 'Sparkles', 'Noise FX', 'Vocal Texture', 'Reverse FX'],
}

function pushLayer(layers: string[], available: string[], index: number, condition: boolean) {
  const layer = available[index]
  if (condition && layer && !layers.includes(layer)) {
    layers.push(layer)
  }
}

export function mapMetricsToMusicState(genre: GenreMode, metrics: MotionMetrics, seedProfile: MusicSeedProfile) {
  const bpm = Math.round(66 + metrics.motionEnergy * 74 + seedProfile.density * 6)
  const filterCutoff = 720 + metrics.movementAmplitude * 3200 + seedProfile.sparkle * 600
  const volume = 0.16 + metrics.movementAmplitude * 0.46 + metrics.motionEnergy * 0.08
  const reverbMix = 0.16 + (1 - metrics.rhythmStability) * 0.14 + seedProfile.openness * 0.1
  const delayMix = 0.06 + metrics.movementChaos * 0.22 + seedProfile.glitch * 0.08
  const stereoWidth = 0.25 + metrics.movementAmplitude * 0.35 + seedProfile.openness * 0.22
  const drive = 0.04 + metrics.motionEnergy * 0.08 + seedProfile.noise * 0.06
  const harmonicOpen = 0.2 + metrics.movementAmplitude * 0.5 + seedProfile.openness * 0.25
  const density = 0.18 + metrics.motionEnergy * 0.55 + metrics.rhythmStability * 0.2 + seedProfile.density * 0.16
  const layers: string[] = []
  const available = layerMap[genre]

  if (!metrics.detected || metrics.motionEnergy < 0.06) {
    pushLayer(layers, available, 0, true)
    if (genre === 'classical') pushLayer(layers, available, 2, seedProfile.openness > 0.55)
    if (genre === 'jazz') pushLayer(layers, available, 5, seedProfile.noise > 0.45)
    if (genre === 'pop') pushLayer(layers, available, 8, seedProfile.sparkle > 0.5)
    return { bpm, filterCutoff, volume: 0.12, reverbMix, delayMix, stereoWidth, drive, harmonicOpen, density, layers }
  }

  pushLayer(layers, available, 0, true)
  pushLayer(layers, available, 1, metrics.motionEnergy > 0.12 || metrics.movementAmplitude > 0.22)
  pushLayer(layers, available, 2, density > 0.34)
  pushLayer(layers, available, 3, metrics.motionEnergy > 0.18)
  pushLayer(layers, available, 4, density > 0.42 || seedProfile.sparkle > 0.52)
  pushLayer(layers, available, 5, metrics.movementAmplitude > 0.36 || metrics.rhythmStability > 0.55)
  pushLayer(layers, available, 6, metrics.rhythmStability > 0.48 || seedProfile.density > 0.55)
  pushLayer(layers, available, 7, metrics.motionEnergy > 0.54 || metrics.dominantMovement === 'arms')
  pushLayer(layers, available, 8, metrics.movementChaos > 0.42 || seedProfile.glitch > 0.5)
  pushLayer(layers, available, 9, metrics.movementChaos > 0.62)
  pushLayer(layers, available, 10, metrics.movementAmplitude > 0.52 && seedProfile.openness > 0.48)
  pushLayer(layers, available, 11, metrics.motionEnergy > 0.74 || metrics.dominantMovement === 'legs')

  return {
    bpm,
    filterCutoff,
    volume: Math.min(0.72, volume),
    reverbMix: Math.min(0.48, reverbMix),
    delayMix: Math.min(0.34, delayMix),
    stereoWidth: Math.min(0.92, stereoWidth),
    drive: Math.min(0.24, drive),
    harmonicOpen: Math.min(0.95, harmonicOpen),
    density: Math.min(0.98, density),
    layers,
  }
}
