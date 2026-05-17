import { describe, expect, it } from 'vitest'
import { generateMotionSeed } from '@/utils/motionSeed'

describe('generateMotionSeed', () => {
  it('在相同输入下生成稳定 seed', () => {
    const input = {
      genre: 'pop' as const,
      energyTrail: [0.2, 0.3, 0.55],
      amplitudeTrail: [0.12, 0.4, 0.62],
      rhythmTrail: [0.5, 0.56, 0.58],
      bodyRatio: 1.08,
      dominantMovement: 'arms',
    }
    expect(generateMotionSeed(input)).toBe(generateMotionSeed(input))
  })

  it('在不同输入下生成不同 seed', () => {
    const first = generateMotionSeed({
      genre: 'jazz',
      energyTrail: [0.2],
      amplitudeTrail: [0.2],
      rhythmTrail: [0.2],
      bodyRatio: 1,
      dominantMovement: 'balanced',
    })
    const second = generateMotionSeed({
      genre: 'jazz',
      energyTrail: [0.8],
      amplitudeTrail: [0.2],
      rhythmTrail: [0.2],
      bodyRatio: 1,
      dominantMovement: 'balanced',
    })
    expect(first).not.toBe(second)
  })
})
