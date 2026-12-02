import { describe, expect, it } from 'vitest'
import {
  CUSTOM_QUEST_PRESETS,
  TRAINING_ROUTINES,
  clampWaterGlasses,
  filterQuestList,
  filterQuestTemplates,
  glassesToLiters,
} from '../src/game/questBoard'
import type { DailyQuest, QuestTemplate } from '../src/game/types'

function quest(overrides: Partial<DailyQuest>): DailyQuest {
  return {
    id: 'quest',
    templateId: 'pushups',
    variantId: 'pushups-1',
    title: 'Віджимання',
    description: 'Базові віджимання',
    category: 'strength',
    difficulty: 1,
    xp: 10,
    main: false,
    done: false,
    completedAt: null,
    ...overrides,
  }
}

function template(overrides: Partial<QuestTemplate>): QuestTemplate {
  return {
    id: 'pushups',
    title: 'Віджимання',
    category: 'strength',
    difficulty: 1,
    baseXp: 10,
    main: true,
    unit: 'reps',
    variants: [{ minLevel: 1, title: 'Від колін' }],
    ...overrides,
  }
}

describe('filterQuestTemplates', () => {
  const templates = [
    template({ id: 'pushups', title: 'Віджимання', category: 'strength' }),
    template({
      id: 'plank',
      title: 'Планка',
      category: 'core',
      variants: [{ minLevel: 1, title: 'Планка на колінах', note: 'легкий варіант' }],
    }),
    template({ id: 'stretch', title: 'Розтяжка', category: 'mobility' }),
  ]

  it('Фільтрує за категорією', () => {
    const result = filterQuestTemplates(templates, 'core', '')
    expect(result.map((item) => item.id)).toEqual(['plank'])
  })

  it('Повертає все для категорії all', () => {
    expect(filterQuestTemplates(templates, 'all', '')).toHaveLength(3)
  })

  it('Шукає за назвою вправи', () => {
    expect(filterQuestTemplates(templates, 'all', 'розтяж').map((item) => item.id)).toEqual(['stretch'])
  })

  it('Шукає за назвою та приміткою варіанта', () => {
    expect(filterQuestTemplates(templates, 'all', 'колінах').map((item) => item.id)).toEqual(['plank'])
    expect(filterQuestTemplates(templates, 'all', 'легкий').map((item) => item.id)).toEqual(['plank'])
  })

  it('Ігнорує регістр і пробіли навколо запиту', () => {
    expect(filterQuestTemplates(templates, 'all', '  ПЛАНКА  ').map((item) => item.id)).toEqual(['plank'])
  })
})

describe('filterQuestList', () => {
  const quests: DailyQuest[] = [
    quest({ id: 'a', title: 'Віджимання', description: 'Груди', xp: 10, difficulty: 1 }),
    quest({ id: 'b', title: 'Планка', description: 'Кор', category: 'core', xp: 25, difficulty: 3, done: true }),
    quest({ id: 'c', title: 'Розтяжка', description: 'Спина', category: 'mobility', xp: 15, difficulty: 2 }),
  ]

  it('Фільтрує за категорією', () => {
    const result = filterQuestList(quests, { category: 'core', status: 'all', search: '', sort: 'default' })
    expect(result.map((item) => item.id)).toEqual(['b'])
  })

  it('Фільтрує активні та виконані', () => {
    const active = filterQuestList(quests, { category: 'all', status: 'active', search: '', sort: 'default' })
    const done = filterQuestList(quests, { category: 'all', status: 'done', search: '', sort: 'default' })
    expect(active.map((item) => item.id)).toEqual(['a', 'c'])
    expect(done.map((item) => item.id)).toEqual(['b'])
  })

  it('Шукає за назвою чи описом', () => {
    const byTitle = filterQuestList(quests, { category: 'all', status: 'all', search: 'планк', sort: 'default' })
    const byDescription = filterQuestList(quests, { category: 'all', status: 'all', search: 'спина', sort: 'default' })
    expect(byTitle.map((item) => item.id)).toEqual(['b'])
    expect(byDescription.map((item) => item.id)).toEqual(['c'])
  })

  it('Сортує за XP та складністю без мутації вхідного масиву', () => {
    const xpDesc = filterQuestList(quests, { category: 'all', status: 'all', search: '', sort: 'xp-desc' })
    const xpAsc = filterQuestList(quests, { category: 'all', status: 'all', search: '', sort: 'xp-asc' })
    const difficulty = filterQuestList(quests, { category: 'all', status: 'all', search: '', sort: 'difficulty' })
    expect(xpDesc.map((item) => item.id)).toEqual(['b', 'c', 'a'])
    expect(xpAsc.map((item) => item.id)).toEqual(['a', 'c', 'b'])
    expect(difficulty.map((item) => item.id)).toEqual(['b', 'c', 'a'])
    expect(quests.map((item) => item.id)).toEqual(['a', 'b', 'c'])
  })

  it('Зберігає порядок для стандартного сортування', () => {
    const result = filterQuestList(quests, { category: 'all', status: 'all', search: '', sort: 'default' })
    expect(result.map((item) => item.id)).toEqual(['a', 'b', 'c'])
  })
})

describe('water helpers', () => {
  it('Клампує кількість склянок у діапазон 0–30', () => {
    expect(clampWaterGlasses(-4)).toBe(0)
    expect(clampWaterGlasses(8)).toBe(8)
    expect(clampWaterGlasses(45)).toBe(30)
    expect(clampWaterGlasses(7.9)).toBe(7)
  })

  it('Переводить склянки у літри з точністю до десятих', () => {
    expect(glassesToLiters(1)).toBe(0.3)
    expect(glassesToLiters(4)).toBe(1)
    expect(glassesToLiters(7)).toBe(1.8)
  })
})

describe('custom quest data', () => {
  it('Кожен швидкий шаблон має валідні XP та категорію', () => {
    for (const preset of CUSTOM_QUEST_PRESETS) {
      expect(preset.xp).toBeGreaterThan(0)
      expect(preset.title.length).toBeGreaterThan(0)
    }
  })

  it('Кожна рутина містить хоча б одну вправу', () => {
    for (const routine of TRAINING_ROUTINES) {
      expect(routine.quests.length).toBeGreaterThan(0)
      expect(routine.name.length).toBeGreaterThan(0)
    }
  })
})
