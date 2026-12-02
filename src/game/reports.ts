import { CATEGORY_LABELS } from './constants'
import { formatUa } from './dates'
import type { BodyMeasurementEntry, DailyQuest, WeightEntry } from './types'
import type { ExerciseStat } from './analytics'
import { toCsv } from '../utils/download'

export function buildBodyMeasurementsCsv(entries: BodyMeasurementEntry[]): string {
  const rows: (string | number)[][] = [
    ['Дата', 'Груди (см)', 'Талія (см)', 'Стегна (см)', 'Руки (см)', 'Ноги (см)'],
  ]
  for (const entry of entries) {
    rows.push([
      entry.date,
      entry.chest ?? '',
      entry.waist ?? '',
      entry.hips ?? '',
      entry.arms ?? '',
      entry.thighs ?? '',
    ])
  }
  return toCsv(rows)
}

export function buildWeightHistoryCsv(entries: WeightEntry[]): string {
  const rows: (string | number)[][] = [['Дата', 'Вага (кг)']]
  for (const entry of entries) rows.push([entry.date, entry.valueKg])
  return toCsv(rows)
}

export function buildWaterHistoryCsv(entries: [string, number][]): string {
  const rows: (string | number)[][] = [['Дата', 'Склянок', 'Літрів']]
  for (const [date, count] of entries) {
    rows.push([date, count, Math.round(count * 0.25 * 10) / 10])
  }
  return toCsv(rows)
}

export function buildNotesTxt(notes: [string, string][]): string {
  return notes
    .map(([date, text]) => `--- ${formatUa(date)} (${date}) ---\n${text}\n`)
    .join('\n')
}

export function buildQuestHistoryCsv(questsByDate: Record<string, DailyQuest[]>): string {
  const rows: (string | number)[][] = [['Дата', 'Назва квесту', 'Категорія', 'XP', 'Статус']]
  for (const [date, quests] of Object.entries(questsByDate)) {
    for (const quest of quests) {
      rows.push([
        date,
        quest.title,
        CATEGORY_LABELS[quest.category],
        quest.xp,
        quest.done ? 'Виконано' : 'Активний',
      ])
    }
  }
  return toCsv(rows)
}

export function buildExerciseStatsCsv(stats: ExerciseStat[]): string {
  const rows: (string | number)[][] = [
    ['Вправа', 'Категорія', 'Кількість виконань', 'Зароблено XP'],
  ]
  for (const stat of stats) {
    rows.push([stat.title, CATEGORY_LABELS[stat.category], stat.count, Math.floor(stat.totalXp)])
  }
  return toCsv(rows)
}
