import type { ExperienceSummary, GenreMode } from '@/types/session'
import { createSeededRandom } from '@/utils/prng'

const titleBank: Record<GenreMode, string[]> = {
  classical: ['星轨沉思者', '量子咏叹体', '引力弦海旅人', '蓝白回声体'],
  jazz: ['午夜流动体', '量子爵士漫游者', '玻璃都会摆渡人', '光晕即兴者'],
  pop: ['霓虹脉冲', '电磁舞感体', '超频能量舱', '星云心跳者'],
}

const subtitleBank = ['你的动作在黑色空间里写出了一首独有的乐章', '节奏、幅度与能量共同塑造了这段专属人格频谱', '这是属于你身体运动特征的声场签名']

export function buildPersona(summary: Pick<ExperienceSummary, 'genre' | 'seed' | 'avgEnergy' | 'rhythmStability' | 'tempo'>) {
  const random = createSeededRandom(`${summary.seed}:${summary.genre}`)
  const titles = titleBank[summary.genre]
  const title = titles[Math.floor(random() * titles.length)] ?? titles[0]
  const subtitle = subtitleBank[Math.floor(random() * subtitleBank.length)] ?? subtitleBank[0]
  return {
    title,
    subtitle,
    movementStyle: summary.avgEnergy > 0.68 ? '高能涌动' : summary.rhythmStability > 0.62 ? '稳定律动' : '漂浮游移',
  }
}
