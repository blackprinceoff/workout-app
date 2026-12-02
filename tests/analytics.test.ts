import { describe, expect, it } from 'vitest'
import {
  bmiInfo,
  buildMonthGrid,
  categoryBalance,
  countMainQuests,
  dayActivity,
  dayHeatLevel,
  energyInfo,
  exerciseStats,
  filterNotes,
  filterQuestArchive,
  hydrationSummary,
  muscleBalance,
  notesArchive,
  personalRecords,
  questArchive,
  questHeatLevel,
  sortBodyMeasurements,
  sortWeightHistory,
  streakMilestones,
  summarizeActivity,
  summarizeMonth,
  weekGoalSummary,
  weekdayStats,
  weightSnapshot,
} from '../src/game/analytics'
import {
  buildBodyMeasurementsCsv,
  buildExerciseStatsCsv,
  buildNotesTxt,
  buildQuestHistoryCsv,
  buildWaterHistoryCsv,
  buildWeightHistoryCsv,
} from '../src/game/reports'
import { toCsv } from '../src/utils/download'
import type { BodyMeasurementEntry, DailyQuest, QuestCategory } from '../src/game/types'

function quest(overrides: Partial<DailyQuest> = {}): DailyQuest {
  return {
    id: 'quest-1',
    templateId: 'template-1',
    variantId: 'variant-1',
    title: 'Присідання біля стіни',
    description: '',
    category: 'strength',
    difficulty: 1,
    xp: 10,
    main: false,
    done: true,
    completedAt: '2026-01-05T10:00:00.000Z',
    ...overrides,
  }
}

const profiles = { heightCm: 175, age: 30, weightKg: 80, targetWeightKg: 75 }

describe('Активність та календар', () => {
  it('рахує виконані квести дня', () => {
    const map = {
      '2026-01-05': [
        quest({ id: 'a', done: true, xp: 10 }),
        quest({ id: 'b', done: false, xp: 20 }),
      ],
    }
    expect(dayActivity(map, '2026-01-05')).toEqual({
      date: '2026-01-05',
      total: 2,
      done: 1,
      active: true,
      allDone: false,
    })
    expect(dayActivity(map, '2026-01-06')).toEqual({
      date: '2026-01-06',
      total: 0,
      done: 0,
      active: false,
      allDone: false,
    })
  })

  it('визначає рівень інтенсивності квестів', () => {
    expect(questHeatLevel(0)).toBe('l0')
    expect(questHeatLevel(1)).toBe('l1')
    expect(questHeatLevel(2)).toBe('l2')
    expect(questHeatLevel(4)).toBe('l3')
    expect(questHeatLevel(5)).toBe('l4')
  })

  it('визначає рівень дня для боса тижня', () => {
    expect(dayHeatLevel({ date: 'd', total: 0, done: 0, active: false, allDone: false })).toBe('l0')
    expect(dayHeatLevel({ date: 'd', total: 3, done: 1, active: true, allDone: false })).toBe('l2')
    expect(dayHeatLevel({ date: 'd', total: 3, done: 3, active: true, allDone: true })).toBe('l4')
  })

  it('підсумовує довільний діапазон днів', () => {
    const map = {
      '2026-01-05': [quest({ id: 'a', xp: 10 }), quest({ id: 'b', done: false, xp: 20 })],
      '2026-01-06': [quest({ id: 'c', xp: 15 }), quest({ id: 'd', xp: 15 })],
      '2026-01-07': [],
      '2026-01-08': [quest({ id: 'e', xp: 15 }), quest({ id: 'f', done: false })],
    }
    expect(
      summarizeActivity(map, ['2026-01-05', '2026-01-06', '2026-01-07', '2026-01-08']),
    ).toEqual({
      activeDays: 3,
      perfectDays: 1,
      questsDone: 4,
      xpEarned: 55,
      avgXpPerDay: 13,
      maxQuests: 2,
      maxXp: 30,
    })
  })

  it('розраховує тижневу ціль та залишок днів', () => {
    const map = {
      '2026-01-05': [quest({ done: true })],
      '2026-01-06': [quest({ done: false })],
    }
    expect(weekGoalSummary(map, ['2026-01-05', '2026-01-06'], 4)).toEqual({
      activeDays: 1,
      targetDays: 4,
      remainingDays: 3,
      progressPct: 25,
      reached: false,
    })
    expect(weekGoalSummary(map, ['2026-01-05'], 3).progressPct).toBe(33)
  })

  it('будує календарну сітку місяця з понеділка', () => {
    const cells = buildMonthGrid(2026, 2)
    expect(cells).toHaveLength(35)
    expect(cells[0]).toEqual({ dateStr: '2026-01-26', dayNum: 26, inMonth: false })
    expect(cells[6]).toEqual({ dateStr: '2026-02-01', dayNum: 1, inMonth: true })
    expect(cells[34]).toEqual({ dateStr: '2026-03-01', dayNum: 1, inMonth: false })
    expect(cells.filter((cell) => cell.inMonth)).toHaveLength(28)
  })

  it('підсумовує лише дні вибраного місяця', () => {
    const cells = buildMonthGrid(2026, 1)
    const map = {
      '2026-01-01': [quest({ xp: 10 }), quest({ xp: 10 })],
      '2026-01-02': [quest({ xp: 10 })],
      '2025-12-31': [quest({ xp: 1000 })],
    }
    expect(summarizeMonth(map, cells)).toEqual({
      activeDays: 2,
      questsDone: 3,
      xpEarned: 30,
      caloriesBurned: 105,
    })
  })
})

describe('Метрики тіла', () => {
  it('класифікує індекс маси тіла', () => {
    expect(bmiInfo(50, 170)).toEqual({ value: 17.3, category: 'Недостатня вага', tone: 'warn' })
    expect(bmiInfo(70, 175)).toEqual({ value: 22.9, category: 'Норма', tone: 'good' })
    expect(bmiInfo(90, 175)).toEqual({ value: 29.4, category: 'Надмірна вага', tone: 'warn' })
    expect(bmiInfo(110, 175)).toEqual({ value: 35.9, category: 'Ожиріння', tone: 'danger' })
    expect(bmiInfo(70, 0)).toBeNull()
  })

  it('розраховує базальний та добовий енергообмін', () => {
    expect(energyInfo(70, 175, 30)).toEqual({ bmr: 1566, tdee: 2427 })
    expect(energyInfo(70, 175, 0)).toBeNull()
  })

  it('агрегує історію ваги та цільову різницю', () => {
    const snapshot = weightSnapshot(
      [
        { date: '2026-01-01', valueKg: 80 },
        { date: '2026-01-02', valueKg: 78.5 },
        { date: '2026-01-03', valueKg: 79.5 },
      ],
      profiles,
    )
    expect(snapshot.latestWeight).toBe(79.5)
    expect(snapshot.delta).toBe(-0.5)
    expect(snapshot.minWeight).toBe(78.5)
    expect(snapshot.maxWeight).toBe(80)
    expect(snapshot.avgWeight).toBe(79.3)
    expect(snapshot.toTargetKg).toBe(4.5)
    expect(snapshot.bmi?.category).toBe('Надмірна вага')
    expect(snapshot.energy?.bmr).toBe(1661)
  })

  it('сортує історію ваги та додає дельти у хронології', () => {
    const history = [
      { date: '2026-01-01', valueKg: 80 },
      { date: '2026-01-03', valueKg: 79 },
      { date: '2026-01-02', valueKg: 81.5 },
    ]
    expect(sortWeightHistory(history, 'asc')).toEqual([
      { date: '2026-01-01', valueKg: 80, delta: null },
      { date: '2026-01-02', valueKg: 81.5, delta: 1.5 },
      { date: '2026-01-03', valueKg: 79, delta: -2.5 },
    ])
    expect(sortWeightHistory(history, 'desc').map((entry) => entry.date)).toEqual([
      '2026-01-03',
      '2026-01-02',
      '2026-01-01',
    ])
  })

  it('сортує заміри тіла за датою', () => {
    const entries: BodyMeasurementEntry[] = [
      { date: '2026-01-02', waist: 80 },
      { date: '2026-01-04', waist: 79 },
      { date: '2026-01-03', waist: 79.5 },
    ]
    expect(sortBodyMeasurements(entries, 'asc').map((entry) => entry.date)).toEqual([
      '2026-01-02',
      '2026-01-03',
      '2026-01-04',
    ])
    expect(sortBodyMeasurements(entries, 'desc')[0].date).toBe('2026-01-04')
  })
})

describe('Тренувальний баланс та рекорди', () => {
  it('рахує розподіл м’язових груп лише для виконаних квестів', () => {
    const map = {
      '2026-01-05': [
        quest({ muscle: 'push' }),
        quest({ muscle: 'push' }),
        quest({ muscle: 'leg' }),
        quest({ muscle: 'core', done: false }),
      ],
    }
    expect(muscleBalance(map)).toEqual({
      counts: { push: 2, leg: 1, core: 0 },
      total: 3,
      shares: { push: (2 / 3) * 100, leg: (1 / 3) * 100, core: 0 },
    })
  })

  it('рахує відсотки категорій', () => {
    const perCategory = {
      strength: 3,
      core: 1,
      cardio: 0,
      mobility: 0,
      break: 0,
    } satisfies Record<QuestCategory, number>
    const rows = categoryBalance(perCategory)
    expect(rows.find((row) => row.category === 'strength')).toMatchObject({
      label: 'Силові',
      count: 3,
      pct: 75,
    })
    expect(rows.find((row) => row.category === 'core')?.pct).toBe(25)
  })

  it('агрегує вправи за кількістю та XP', () => {
    const map = {
      '2026-01-05': [
        quest({ templateId: 'pushup', title: 'Віджимання', xp: 10 }),
        quest({ templateId: 'pushup', title: 'Віджимання', xp: 10 }),
        quest({ templateId: 'plank', title: 'Планка', category: 'core', xp: 15 }),
        quest({ templateId: 'skip', title: 'Пропущено', done: false, xp: 50 }),
      ],
      '2026-01-06': [quest({ templateId: 'plank', title: 'Планка', category: 'core', xp: 15 })],
    }
    expect(exerciseStats(map)).toEqual([
      { title: 'Планка', category: 'core', count: 2, totalXp: 30 },
      { title: 'Віджимання', category: 'strength', count: 2, totalXp: 20 },
    ])
  })

  it('визначає найпродуктивніший день тижня', () => {
    const map = {
      '2026-01-05': [quest({ done: true }), quest({ done: true })],
      '2026-01-06': [quest({ done: true }), quest({ done: false })],
      '2026-01-12': [quest({ done: true })],
    }
    const stats = weekdayStats(map)
    expect(stats.counts[0]).toBe(3)
    expect(stats.counts[1]).toBe(1)
    expect(stats.totals[0]).toBe(2)
    expect(stats.avgPerDay[0]).toBe(1.5)
    expect(stats.avgPerDay[1]).toBe(1)
    expect(stats.bestDayName).toBe('Понеділок')
  })

  it('рахує особисті рекорди та активні дні', () => {
    const map = {
      '2026-01-05': [quest({ xp: 10 }), quest({ xp: 15 })],
      '2026-01-06': [quest({ xp: 50 })],
      '2026-01-07': [],
    }
    expect(personalRecords(map)).toEqual({ maxQuests: 2, maxXp: 50, activeDays: 2 })
  })

  it('рахує виконані основні тренування', () => {
    const map = {
      '2026-01-05': [
        quest({ main: true, done: true }),
        quest({ main: true, done: false }),
        quest({ main: false, done: true }),
      ],
    }
    expect(countMainQuests(map)).toBe(1)
  })

  it('відкриває віхи серії пропорційно прогресу', () => {
    const milestones = streakMilestones(15)
    expect(milestones).toHaveLength(6)
    expect(milestones[0]).toMatchObject({ days: 3, unlocked: true, progressPct: 100 })
    expect(milestones[2]).toMatchObject({ days: 14, unlocked: true, progressPct: 100 })
    expect(milestones[3]).toMatchObject({ days: 30, unlocked: false, progressPct: 50 })
  })
})

describe('Архіви квестів, нотаток та води', () => {
  const map = {
    '2026-01-05': [
      quest({ id: 'a', title: 'Віджимання', main: true, done: true, xp: 10 }),
      quest({ id: 'b', title: 'Власна прогулянка', templateId: 'custom', category: 'cardio', done: false }),
    ],
    '2026-01-06': [
      quest({ id: 'c', title: 'Планка', category: 'core', done: true, xp: 20 }),
    ],
  }

  it('розгортає архів квестів від новіших дат', () => {
    const archive = questArchive(map)
    expect(archive).toHaveLength(3)
    expect(archive[0]).toMatchObject({ date: '2026-01-06', title: 'Планка' })
  })

  it('фільтрує архів за статусом, категорією, типом і пошуком', () => {
    const archive = questArchive(map)
    expect(
      filterQuestArchive(archive, {
        status: 'done',
        category: 'all',
        type: 'all',
        search: '',
      }),
    ).toHaveLength(2)
    expect(
      filterQuestArchive(archive, {
        status: 'all',
        category: 'cardio',
        type: 'all',
        search: '',
      })[0].title,
    ).toBe('Власна прогулянка')
    expect(
      filterQuestArchive(archive, {
        status: 'all',
        category: 'all',
        type: 'main',
        search: '',
      }),
    ).toHaveLength(1)
    expect(
      filterQuestArchive(archive, {
        status: 'all',
        category: 'all',
        type: 'custom',
        search: '',
      })[0].title,
    ).toBe('Власна прогулянка')
    expect(
      filterQuestArchive(archive, {
        status: 'all',
        category: 'all',
        type: 'all',
        search: 'силов',
      }),
    ).toHaveLength(1)
    expect(
      filterQuestArchive(archive, {
        status: 'all',
        category: 'all',
        type: 'all',
        search: '2026-01-06',
      }),
    ).toHaveLength(1)
  })

  it('фільтрує порожні та пошукові нотатки', () => {
    const notes = notesArchive({
      '2026-01-05': 'Легке тренування',
      '2026-01-06': '   ',
      '2026-01-07': 'Болить спина',
    })
    expect(notes).toEqual([
      ['2026-01-07', 'Болить спина'],
      ['2026-01-05', 'Легке тренування'],
    ])
    expect(filterNotes(notes, 'спина')).toEqual([['2026-01-07', 'Болить спина']])
    expect(filterNotes(notes, '01-05')).toEqual([['2026-01-05', 'Легке тренування']])
    expect(filterNotes(notes, '')).toHaveLength(2)
  })

  it('підсумовує гідратацію та дні досягнення цілі', () => {
    const summary = hydrationSummary(
      {
        '2026-01-05': 8,
        '2026-01-06': 4,
        '2026-01-07': 9,
      },
      8,
    )
    expect(summary.entries.map(([date]) => date)).toEqual([
      '2026-01-07',
      '2026-01-06',
      '2026-01-05',
    ])
    expect(summary.totalGlasses).toBe(21)
    expect(summary.averageGlasses).toBe(7)
    expect(summary.goalDays).toBe(2)
  })
})

describe('Побудова звітів', () => {
  it('екранує коми, лапки та переноси рядків у CSV', () => {
    expect(
      toCsv([
        ['Назва', 'XP'],
        ['Присідання, "легкі"', 10],
        ['Рядок\nз переносом', 20],
      ]),
    ).toBe('Назва,XP\n"Присідання, ""легкі""",10\n"Рядок\nз переносом",20')
  })

  it('формує CSV історії ваги та замірів', () => {
    expect(buildWeightHistoryCsv([{ date: '2026-01-05', valueKg: 79.5 }])).toBe(
      'Дата,Вага (кг)\n2026-01-05,79.5',
    )
    expect(
      buildBodyMeasurementsCsv([
        { date: '2026-01-05', chest: 100, waist: 80 },
        { date: '2026-01-06' },
      ]),
    ).toBe('Дата,Груди (см),Талія (см),Стегна (см),Руки (см),Ноги (см)\n2026-01-05,100,80,,,\n2026-01-06,,,,,')
  })

  it('формує CSV води та історії квестів', () => {
    expect(buildWaterHistoryCsv([['2026-01-05', 8]])).toBe(
      'Дата,Склянок,Літрів\n2026-01-05,8,2',
    )
    const csv = buildQuestHistoryCsv({
      '2026-01-05': [quest({ title: 'Планка', category: 'core', xp: 15, done: false })],
    })
    expect(csv).toBe('Дата,Назва квесту,Категорія,XP,Статус\n2026-01-05,Планка,Кор,15,Активний')
  })

  it('формує текст нотаток із датою', () => {
    const text = buildNotesTxt([['2026-01-05', 'Перший запис']])
    expect(text).toContain('2026-01-05')
    expect(text).toContain('Перший запис')
  })

  it('формує CSV статистики вправ', () => {
    expect(
      buildExerciseStatsCsv([
        { title: 'Віджимання', category: 'strength', count: 3, totalXp: 45.6 },
      ]),
    ).toBe('Вправа,Категорія,Кількість виконань,Зароблено XP\nВіджимання,Силові,3,45')
  })
})
