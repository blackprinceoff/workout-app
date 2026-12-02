import type { DailyQuest, QuestCategory, QuestTemplate, StatKey } from './types'

export interface CustomQuestPreset {
  title: string
  category: QuestCategory
  xp: number
  stat: StatKey
}

export interface TrainingRoutine {
  name: string
  quests: CustomQuestPreset[]
}

export type QuestStatusFilter = 'all' | 'active' | 'done'
export type QuestSort = 'default' | 'xp-desc' | 'xp-asc' | 'difficulty'

export interface QuestFilter {
  category: QuestCategory | 'all'
  status: QuestStatusFilter
  search: string
  sort: QuestSort
}

export const QUEST_CATEGORIES: QuestCategory[] = ['strength', 'core', 'cardio', 'mobility', 'break']

export const CUSTOM_QUEST_PRESETS: CustomQuestPreset[] = [
  { title: 'Планка 60с', category: 'core', xp: 15, stat: 'strength' },
  { title: '50 Віджимань', category: 'strength', xp: 20, stat: 'strength' },
  { title: 'Кардіо 15 хв', category: 'cardio', xp: 25, stat: 'endurance' },
  { title: 'Ранкова розтяжка', category: 'mobility', xp: 15, stat: 'agility' },
]

export const TRAINING_ROUTINES: TrainingRoutine[] = [
  {
    name: 'Силовий комплекс',
    quests: [
      { title: 'Віджимання від підлоги', category: 'strength', xp: 20, stat: 'strength' },
      { title: 'Глибокі присідання', category: 'strength', xp: 15, stat: 'strength' },
      { title: 'Планка класична', category: 'core', xp: 15, stat: 'endurance' },
    ],
  },
  {
    name: 'Прес та кор',
    quests: [
      { title: 'Планка класична', category: 'core', xp: 15, stat: 'endurance' },
      { title: 'Скручування на прес', category: 'core', xp: 15, stat: 'strength' },
    ],
  },
  {
    name: 'Мобільність',
    quests: [
      { title: 'Ранкова розтяжка', category: 'mobility', xp: 15, stat: 'agility' },
      { title: 'Обертання суглобів', category: 'mobility', xp: 10, stat: 'agility' },
    ],
  },
]

export function filterQuestTemplates(
  templates: QuestTemplate[],
  category: QuestCategory | 'all',
  search: string,
): QuestTemplate[] {
  const byCategory = category === 'all' ? templates : templates.filter((t) => t.category === category)
  const query = search.trim().toLowerCase()
  if (!query) return byCategory
  return byCategory.filter(
    (t) =>
      t.title.toLowerCase().includes(query) ||
      t.variants.some(
        (v) =>
          v.title.toLowerCase().includes(query) || (v.note ? v.note.toLowerCase().includes(query) : false),
      ),
  )
}

export function filterQuestList(quests: DailyQuest[], filter: QuestFilter): DailyQuest[] {
  const byCategory =
    filter.category === 'all' ? quests : quests.filter((q) => q.category === filter.category)
  const byStatus =
    filter.status === 'all'
      ? byCategory
      : byCategory.filter((q) => (filter.status === 'done' ? q.done : !q.done))
  const query = filter.search.trim().toLowerCase()
  const searched = query
    ? byStatus.filter(
        (q) => q.title.toLowerCase().includes(query) || q.description.toLowerCase().includes(query),
      )
    : byStatus
  if (filter.sort === 'xp-desc') return [...searched].sort((a, b) => b.xp - a.xp)
  if (filter.sort === 'xp-asc') return [...searched].sort((a, b) => a.xp - b.xp)
  if (filter.sort === 'difficulty') return [...searched].sort((a, b) => b.difficulty - a.difficulty)
  return searched
}

export function clampWaterGlasses(count: number): number {
  return Math.max(0, Math.min(30, Math.floor(count)))
}

export function glassesToLiters(glasses: number): number {
  return Math.round(glasses * 0.25 * 10) / 10
}
