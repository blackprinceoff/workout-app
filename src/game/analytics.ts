import { CATEGORY_LABELS } from './constants'
import { dateKey } from './dates'
import type {
  BodyMeasurementEntry,
  DailyQuest,
  PlayerProfile,
  QuestCategory,
  WeightEntry,
} from './types'

export type HeatLevel = 'l0' | 'l1' | 'l2' | 'l3' | 'l4'
export type Tone = 'good' | 'warn' | 'danger' | 'dim'
export type QuestStatusFilter = 'all' | 'done' | 'active'
export type QuestTypeFilter = 'all' | 'main' | 'custom'
export type SortOrder = 'desc' | 'asc'

export interface DayActivity {
  date: string
  total: number
  done: number
  active: boolean
  allDone: boolean
}

export interface ActivitySummary {
  activeDays: number
  perfectDays: number
  questsDone: number
  xpEarned: number
  avgXpPerDay: number
  maxQuests: number
  maxXp: number
}

export interface WeekGoalSummary {
  activeDays: number
  targetDays: number
  remainingDays: number
  progressPct: number
  reached: boolean
}

export interface MonthCell {
  dateStr: string
  dayNum: number
  inMonth: boolean
}

export interface MonthSummary {
  activeDays: number
  questsDone: number
  xpEarned: number
  caloriesBurned: number
}

export interface BmiInfo {
  value: number
  category: string
  tone: Tone
}

export interface EnergyInfo {
  bmr: number
  tdee: number
}

export interface WeightSnapshot {
  entries: WeightEntry[]
  latestWeight: number
  delta: number
  minWeight: number
  maxWeight: number
  avgWeight: number
  bmi: BmiInfo | null
  energy: EnergyInfo | null
  targetWeight: number | null
  toTargetKg: number | null
}

export interface WeightHistoryEntry extends WeightEntry {
  delta: number | null
}

export interface MuscleBalance {
  counts: Record<'push' | 'leg' | 'core', number>
  total: number
  shares: Record<'push' | 'leg' | 'core', number>
}

export interface CategoryBalanceRow {
  category: QuestCategory
  label: string
  count: number
  pct: number
}

export interface ExerciseStat {
  title: string
  category: QuestCategory
  count: number
  totalXp: number
}

export interface PersonalRecords {
  maxQuests: number
  maxXp: number
  activeDays: number
}

export interface WeekdayStats {
  counts: number[]
  totals: number[]
  avgPerDay: number[]
  maxAvg: number
  bestDayName: string
  labels: string[]
}

export interface ArchivedQuest {
  date: string
  title: string
  category: QuestCategory
  xp: number
  done: boolean
  main: boolean
  templateId: string
}

export interface QuestArchiveFilters {
  status: QuestStatusFilter
  category: QuestCategory | 'all'
  type: QuestTypeFilter
  search: string
}

export interface WaterSummary {
  entries: [string, number][]
  totalGlasses: number
  averageGlasses: number
  goalDays: number
}

export interface StreakMilestone {
  days: number
  title: string
  description: string
  unlocked: boolean
  progressPct: number
}

export const WEEKDAY_SHORT_LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд']
export const WEEKDAY_FULL_LABELS = [
  'Понеділок',
  'Вівторок',
  'Середа',
  'Четвер',
  "П'ятниця",
  'Субота',
  'Неділя',
]
export const MONTH_NAMES_UA = [
  'Січень',
  'Лютий',
  'Березень',
  'Квітень',
  'Травень',
  'Червень',
  'Липень',
  'Серпень',
  'Вересень',
  'Жовтень',
  'Листопад',
  'Грудень',
]

const STREAK_MILESTONES = [
  { days: 3, title: 'Караван не зупиняється', description: 'Серія 3 дні' },
  { days: 7, title: 'Тиждень воїна', description: 'Серія 7 днів' },
  { days: 14, title: 'Двічі по тижню', description: 'Серія 14 днів' },
  { days: 30, title: 'Місяць без пощади', description: 'Серія 30 днів' },
  { days: 66, title: 'Два місяці волі', description: 'Серія 66 днів' },
  { days: 100, title: 'Сотня', description: 'Серія 100 днів' },
]

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function clampPct(value: number): number {
  return Math.min(100, Math.max(0, value))
}

export function questHeatLevel(done: number): HeatLevel {
  if (done <= 0) return 'l0'
  if (done === 1) return 'l1'
  if (done === 2) return 'l2'
  if (done <= 4) return 'l3'
  return 'l4'
}

export function dayHeatLevel(day: DayActivity): HeatLevel {
  if (day.total === 0 || !day.active) return 'l0'
  if (day.allDone) return 'l4'
  return 'l2'
}

export function dayActivity(questsByDate: Record<string, DailyQuest[]>, date: string): DayActivity {
  const quests = questsByDate[date] ?? []
  const total = quests.length
  const done = quests.filter((quest) => quest.done).length
  return {
    date,
    total,
    done,
    active: done > 0,
    allDone: total > 0 && done === total,
  }
}

export function summarizeActivity(
  questsByDate: Record<string, DailyQuest[]>,
  dates: string[],
): ActivitySummary {
  let activeDays = 0
  let perfectDays = 0
  let questsDone = 0
  let xpEarned = 0
  let maxQuests = 0
  let maxXp = 0

  for (const date of dates) {
    const day = dayActivity(questsByDate, date)
    if (day.active) activeDays++
    if (day.allDone) perfectDays++
    questsDone += day.done
    const dayXp = (questsByDate[date] ?? [])
      .filter((quest) => quest.done)
      .reduce((sum, quest) => sum + quest.xp, 0)
    xpEarned += dayXp
    if (day.done > maxQuests) maxQuests = day.done
    if (dayXp > maxXp) maxXp = dayXp
  }

  return {
    activeDays,
    perfectDays,
    questsDone,
    xpEarned: Math.floor(xpEarned),
    avgXpPerDay: Math.floor(xpEarned / Math.max(1, dates.length)),
    maxQuests,
    maxXp: Math.floor(maxXp),
  }
}

export function weekGoalSummary(
  questsByDate: Record<string, DailyQuest[]>,
  dates: string[],
  targetDays: number,
): WeekGoalSummary {
  const target = Math.max(1, targetDays)
  const activeDays = dates.filter((date) => dayActivity(questsByDate, date).active).length
  return {
    activeDays,
    targetDays: target,
    remainingDays: Math.max(0, target - activeDays),
    progressPct: clampPct(Math.round((activeDays / target) * 100)),
    reached: activeDays >= target,
  }
}

export function buildMonthGrid(year: number, month: number): MonthCell[] {
  const firstOfMonth = new Date(year, month - 1, 1)
  const daysInMonth = new Date(year, month, 0).getDate()
  const leading = (firstOfMonth.getDay() + 6) % 7
  const cells: MonthCell[] = []

  for (let offset = leading; offset > 0; offset--) {
    const date = new Date(year, month - 1, 1 - offset)
    cells.push({ dateStr: dateKey(date), dayNum: date.getDate(), inMonth: false })
  }

  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      dateStr: dateKey(new Date(year, month - 1, day)),
      dayNum: day,
      inMonth: true,
    })
  }

  while (cells.length % 7 !== 0) {
    const date = new Date(year, month - 1, daysInMonth + (cells.length - leading - daysInMonth) + 1)
    cells.push({ dateStr: dateKey(date), dayNum: date.getDate(), inMonth: false })
  }

  return cells
}

export function summarizeMonth(
  questsByDate: Record<string, DailyQuest[]>,
  cells: MonthCell[],
): MonthSummary {
  const dates = cells.filter((cell) => cell.inMonth).map((cell) => cell.dateStr)
  const summary = summarizeActivity(questsByDate, dates)
  let caloriesBurned = 0
  for (const date of dates) {
    const dayXp = (questsByDate[date] ?? [])
      .filter((quest) => quest.done)
      .reduce((sum, quest) => sum + quest.xp, 0)
    caloriesBurned += Math.round(dayXp * 3.5)
  }
  return {
    activeDays: summary.activeDays,
    questsDone: summary.questsDone,
    xpEarned: summary.xpEarned,
    caloriesBurned,
  }
}

export function bmiInfo(weightKg: number, heightCm: number): BmiInfo | null {
  if (weightKg <= 0 || heightCm <= 0) return null
  const heightM = heightCm / 100
  const value = round1(weightKg / (heightM * heightM))
  if (value < 18.5) return { value, category: 'Недостатня вага', tone: 'warn' }
  if (value < 25) return { value, category: 'Норма', tone: 'good' }
  if (value < 30) return { value, category: 'Надмірна вага', tone: 'warn' }
  return { value, category: 'Ожиріння', tone: 'danger' }
}

export function energyInfo(weightKg: number, heightCm: number, age: number): EnergyInfo | null {
  if (weightKg <= 0 || heightCm <= 0 || age <= 0) return null
  const bmr = Math.round(10 * weightKg + 6.25 * heightCm - 5 * age - 78)
  return { bmr, tdee: Math.round(bmr * 1.55) }
}

export function weightSnapshot(
  history: WeightEntry[],
  profile: Pick<PlayerProfile, 'heightCm' | 'age' | 'weightKg' | 'targetWeightKg'>,
): WeightSnapshot {
  const latestWeight = history[history.length - 1]?.valueKg ?? profile.weightKg
  const values = history.map((entry) => entry.valueKg)
  const total = values.reduce((sum, value) => sum + value, 0)
  const targetWeight = profile.targetWeightKg > 0 ? profile.targetWeightKg : null
  return {
    entries: history,
    latestWeight,
    delta: history.length > 1 ? round1(latestWeight - history[0].valueKg) : 0,
    minWeight: values.length > 0 ? Math.min(...values) : 0,
    maxWeight: values.length > 0 ? Math.max(...values) : 0,
    avgWeight: values.length > 0 ? round1(total / values.length) : 0,
    bmi: bmiInfo(latestWeight, profile.heightCm),
    energy: energyInfo(latestWeight, profile.heightCm, profile.age),
    targetWeight,
    toTargetKg:
      targetWeight === null ? null : round1(Math.abs(latestWeight - targetWeight)),
  }
}

export function sortWeightHistory(history: WeightEntry[], order: SortOrder): WeightHistoryEntry[] {
  const chronological = [...history].sort((a, b) => a.date.localeCompare(b.date))
  const mapped = chronological.map((entry, index) => ({
    ...entry,
    delta: index > 0 ? round1(entry.valueKg - chronological[index - 1].valueKg) : null,
  }))
  return order === 'desc' ? mapped.reverse() : mapped
}

export function sortBodyMeasurements(
  entries: BodyMeasurementEntry[],
  order: SortOrder,
): BodyMeasurementEntry[] {
  return [...entries].sort((a, b) =>
    order === 'desc' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date),
  )
}

export function muscleBalance(questsByDate: Record<string, DailyQuest[]>): MuscleBalance {
  const counts = { push: 0, leg: 0, core: 0 }
  for (const quests of Object.values(questsByDate)) {
    for (const quest of quests) {
      if (quest.done && quest.muscle) counts[quest.muscle]++
    }
  }
  const total = counts.push + counts.leg + counts.core
  return {
    counts,
    total,
    shares: {
      push: total > 0 ? (counts.push / total) * 100 : 0,
      leg: total > 0 ? (counts.leg / total) * 100 : 0,
      core: total > 0 ? (counts.core / total) * 100 : 0,
    },
  }
}

export function categoryBalance(
  perCategoryDone: Record<QuestCategory, number>,
): CategoryBalanceRow[] {
  const categories = Object.keys(CATEGORY_LABELS) as QuestCategory[]
  const total = categories.reduce((sum, category) => sum + (perCategoryDone[category] ?? 0), 0)
  return categories.map((category) => {
    const count = perCategoryDone[category] ?? 0
    return {
      category,
      label: CATEGORY_LABELS[category],
      count,
      pct: total > 0 ? Math.round((count / total) * 100) : 0,
    }
  })
}

export function personalRecords(questsByDate: Record<string, DailyQuest[]>): PersonalRecords {
  const summary = summarizeActivity(questsByDate, Object.keys(questsByDate))
  return {
    maxQuests: summary.maxQuests,
    maxXp: summary.maxXp,
    activeDays: summary.activeDays,
  }
}

export function exerciseStats(questsByDate: Record<string, DailyQuest[]>): ExerciseStat[] {
  const map = new Map<string, ExerciseStat>()
  for (const quests of Object.values(questsByDate)) {
    for (const quest of quests) {
      if (!quest.done) continue
      const key = quest.templateId || quest.title
      const existing = map.get(key)
      if (existing) {
        existing.count++
        existing.totalXp += quest.xp
      } else {
        map.set(key, {
          title: quest.title,
          category: quest.category,
          count: 1,
          totalXp: quest.xp,
        })
      }
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || b.totalXp - a.totalXp)
}

function weekdayIndex(date: string): number {
  const [year, month, day] = date.split('-').map(Number)
  const index = new Date(year, month - 1, day).getDay() - 1
  return index === -1 ? 6 : index
}

export function weekdayStats(questsByDate: Record<string, DailyQuest[]>): WeekdayStats {
  const counts = [0, 0, 0, 0, 0, 0, 0]
  const totals = [0, 0, 0, 0, 0, 0, 0]
  for (const [date, quests] of Object.entries(questsByDate)) {
    const index = weekdayIndex(date)
    totals[index]++
    counts[index] += quests.filter((quest) => quest.done).length
  }
  const avgPerDay = counts.map((count, index) =>
    totals[index] > 0 ? round1(count / totals[index]) : 0,
  )
  const maxAvg = Math.max(1, ...avgPerDay)
  const bestIndex = avgPerDay.indexOf(Math.max(...avgPerDay))
  return {
    counts,
    totals,
    avgPerDay,
    maxAvg,
    bestDayName: WEEKDAY_FULL_LABELS[bestIndex],
    labels: WEEKDAY_SHORT_LABELS,
  }
}

export function questArchive(questsByDate: Record<string, DailyQuest[]>): ArchivedQuest[] {
  const archive: ArchivedQuest[] = []
  for (const [date, quests] of Object.entries(questsByDate)) {
    for (const quest of quests) {
      archive.push({
        date,
        title: quest.title,
        category: quest.category,
        xp: quest.xp,
        done: quest.done,
        main: quest.main,
        templateId: quest.templateId,
      })
    }
  }
  return archive.sort((a, b) => b.date.localeCompare(a.date))
}

export function filterQuestArchive(
  archive: ArchivedQuest[],
  filters: QuestArchiveFilters,
): ArchivedQuest[] {
  const query = filters.search.trim().toLowerCase()
  return archive.filter((entry) => {
    if (filters.status === 'done' && !entry.done) return false
    if (filters.status === 'active' && entry.done) return false
    if (filters.category !== 'all' && entry.category !== filters.category) return false
    if (filters.type === 'main' && !entry.main) return false
    if (filters.type === 'custom' && entry.templateId !== 'custom') return false
    if (!query) return true
    return (
      entry.title.toLowerCase().includes(query) ||
      entry.date.includes(query) ||
      CATEGORY_LABELS[entry.category].toLowerCase().includes(query)
    )
  })
}

export function notesArchive(notesByDate: Record<string, string>): [string, string][] {
  return Object.entries(notesByDate)
    .filter(([, text]) => text.trim().length > 0)
    .sort(([a], [b]) => b.localeCompare(a))
}

export function filterNotes(notes: [string, string][], search: string): [string, string][] {
  const query = search.trim().toLowerCase()
  if (!query) return notes
  return notes.filter(
    ([date, text]) => date.includes(query) || text.toLowerCase().includes(query),
  )
}

export function hydrationSummary(
  waterByDate: Record<string, number>,
  targetGlasses: number,
): WaterSummary {
  const target = Math.max(1, targetGlasses)
  const entries = Object.entries(waterByDate).sort(([a], [b]) => b.localeCompare(a))
  const totalGlasses = entries.reduce((sum, [, count]) => sum + count, 0)
  return {
    entries,
    totalGlasses,
    averageGlasses: entries.length > 0 ? round1(totalGlasses / entries.length) : 0,
    goalDays: entries.filter(([, count]) => count >= target).length,
  }
}

export function countMainQuests(questsByDate: Record<string, DailyQuest[]>): number {
  let total = 0
  for (const quests of Object.values(questsByDate)) {
    total += quests.filter((quest) => quest.main && quest.done).length
  }
  return total
}

export function streakMilestones(bestStreak: number): StreakMilestone[] {
  return STREAK_MILESTONES.map((milestone) => ({
    ...milestone,
    unlocked: bestStreak >= milestone.days,
    progressPct: clampPct(Math.round((bestStreak / milestone.days) * 100)),
  }))
}
