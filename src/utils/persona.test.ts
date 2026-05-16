import { describe, expect, it } from 'vitest'
import { buildPersona } from '@/utils/persona'

describe('buildPersona', () => {
  it('返回固定结构的人格标题与副标题', () => {
    const persona = buildPersona({
      genre: 'classical',
      seed: 'M-TEST',
      avgEnergy: 0.45,
      rhythmStability: 0.72,
      tempo: 108,
    })

    expect(persona.title.length).toBeGreaterThan(0)
    expect(persona.subtitle.length).toBeGreaterThan(0)
    expect(['高能涌动', '稳定律动', '漂浮游移']).toContain(persona.movementStyle)
  })
})
