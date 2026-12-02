import { describe, expect, it } from 'vitest'
import { reducer } from '../src/state/GameContext'
import { createInitialState } from '../src/state/storage'
import { generateDailyQuests } from '../src/game/quests'
import type { DailyQuest, GameState, MuscleGroup } from '../src/game/types'
import { createBossState } from '../src/game/bosses'

const MONDAY = '2026-09-21'

function stateFor(patch: Partial<GameState> = {}): GameState {
  return { ...createInitialState(), currentDate: MONDAY, ...patch }
}

describe('reducer — SET_INTENSITY', () => {
  it('Зберігає позначені «болячі» групи при зміні інтенсивності', () => {
    const sore: MuscleGroup[] = ['push']
    const s = stateFor({
      soreGroups: sore,
      dayIntensity: 'normal',
      questsByDate: {
        [MONDAY]: generateDailyQuests(MONDAY, 1, 'normal', false, new Set(sore)),
      },
    })
    const next = reducer(s, { type: 'SET_INTENSITY', intensity: 'light' })
    expect(next.dayIntensity).toBe('light')
    expect(next.soreGroups).toEqual(sore)
    for (const q of next.questsByDate[MONDAY]) {
      if (q.category === 'strength') expect(q.muscle).not.toBe('push')
    }
  })

  it('Зміна інтенсивності скидає лічильник замін (як чек-ін болю)', () => {
    const s = stateFor({
      dayIntensity: 'normal',
      swapsUsed: 2,
      questsByDate: { [MONDAY]: generateDailyQuests(MONDAY, 4, 'normal') },
    })
    const next = reducer(s, { type: 'SET_INTENSITY', intensity: 'intense' })
    expect(next.swapsUsed).toBe(0)
  })

  it('Ігнорує зміну, якщо квест дня вже виконано', () => {
    const quests = generateDailyQuests(MONDAY, 1, 'normal', false)
    quests[0] = { ...quests[0], done: true, completedAt: new Date().toISOString() }
    const s = stateFor({ dayIntensity: 'normal', questsByDate: { [MONDAY]: quests } })
    const next = reducer(s, { type: 'SET_INTENSITY', intensity: 'intense' })
    expect(next.dayIntensity).toBe('normal')
    expect(next.questsByDate[MONDAY]).toEqual(quests)
  })

  it('Зміна інтенсивності змінює набір дня (детерміновано від інтенсивності)', () => {
    const s = stateFor({
      dayIntensity: 'normal',
      questsByDate: { [MONDAY]: generateDailyQuests(MONDAY, 4, 'normal') },
    })
    const next = reducer(s, { type: 'SET_INTENSITY', intensity: 'intense' } as const)
    expect(next.questsByDate[MONDAY].map((q) => q.id)).not.toEqual(s.questsByDate[MONDAY].map((q) => q.id))
    const again = reducer(next, { type: 'SET_INTENSITY', intensity: 'normal' } as const)
    expect(again.dayIntensity).toBe('normal')
  })
})

describe('reducer — MARK_SICK_DAY', () => {
  it('Позначає день «хворим» і скасовує за повторного виклику', () => {
    const s = stateFor({ sickUsed: [], questsByDate: { [MONDAY]: generateDailyQuests(MONDAY, 1, 'normal') } })
    const marked = reducer(s, { type: 'MARK_SICK_DAY' })
    expect(marked.sickUsed).toContain(MONDAY)
    const unmarked = reducer(marked, { type: 'MARK_SICK_DAY' })
    expect(unmarked.sickUsed).toEqual([])
  })

  it('Не дозволяє позначити, якщо сьогодні вже є виконаний квест', () => {
    const quests = generateDailyQuests(MONDAY, 1, 'normal', false)
    quests[0] = { ...quests[0], done: true, completedAt: new Date().toISOString() }
    const s = stateFor({ sickUsed: [], questsByDate: { [MONDAY]: quests } })
    const next = reducer(s, { type: 'MARK_SICK_DAY' })
    expect(next.sickUsed).toEqual([])
  })
})

describe('reducer — ADD_WEIGHT', () => {
  it('Додає запис за поточну дату, зберігаючи історію', () => {
    const s = stateFor({ weightHistory: [{ date: '2026-09-14', valueKg: 80 }] })
    const next = reducer(s, { type: 'ADD_WEIGHT', valueKg: 79.5 })
    expect(next.weightHistory).toEqual([
      { date: '2026-09-14', valueKg: 80 },
      { date: MONDAY, valueKg: 79.5 },
    ])
  })

  it('Замінює попередній запис за ту саму дату', () => {
    const s = stateFor({ weightHistory: [{ date: MONDAY, valueKg: 80 }] })
    const next = reducer(s, { type: 'ADD_WEIGHT', valueKg: 79.3 })
    expect(next.weightHistory).toEqual([{ date: MONDAY, valueKg: 79.3 }])
  })

  it('Ігнорує невалідні значення', () => {
    const s = stateFor({ weightHistory: [] })
    expect(reducer(s, { type: 'ADD_WEIGHT', valueKg: -5 })).toBe(s)
    expect(reducer(s, { type: 'ADD_WEIGHT', valueKg: NaN })).toBe(s)
    expect(reducer(s, { type: 'ADD_WEIGHT', valueKg: 600 })).toBe(s)
  })
})

describe('reducer — SWAP_QUEST', () => {
  it('Заміна витрачає лічильник і не чіпає виконані квести', () => {
    const quests = generateDailyQuests(MONDAY, 5, 'normal', true)
    const s = stateFor({ swapsUsed: 0, questsByDate: { [MONDAY]: quests } })
    const target = quests[0]
    const next = reducer(s, { type: 'SWAP_QUEST', questId: target.id })
    expect(next.swapsUsed).toBe(1)
    expect(next.questsByDate[MONDAY].some((q) => q.id === target.id)).toBe(false)
  })

  it('Ігнорує заміну вже виконаного квеста', () => {
    const quests = generateDailyQuests(MONDAY, 5, 'normal', true)
    const done = { ...quests[2], done: true, completedAt: new Date().toISOString() }
    quests[2] = done
    const s = stateFor({ swapsUsed: 0, questsByDate: { [MONDAY]: quests } })
    const next = reducer(s, { type: 'SWAP_QUEST', questId: done.id })
    expect(next.swapsUsed).toBe(0)
    expect(next.questsByDate[MONDAY].some((q) => q.id === done.id)).toBe(true)
  })

  it('Ігнорує заміну, коли ліміт замін на день вичерпано', () => {
    const quests = generateDailyQuests(MONDAY, 5, 'normal', true)
    const s = stateFor({ swapsUsed: 3, questsByDate: { [MONDAY]: quests } })
    const next = reducer(s, { type: 'SWAP_QUEST', questId: quests[0].id })
    expect(next.swapsUsed).toBe(3)
    expect(next.questsByDate[MONDAY].map((q) => q.id)).toEqual(quests.map((q) => q.id))
  })
})

describe('reducer — COMPLETE_ONBOARDING', () => {
  it('Скидання гри вмикає onboarding знову, завершення — вимикає', () => {
    const fresh = createInitialState()
    expect(fresh.onboardingDone).toBe(false)
    const next = reducer(fresh, { type: 'COMPLETE_ONBOARDING' })
    expect(next.onboardingDone).toBe(true)
    expect(next.totalXp).toBe(0)
  })
})

describe('reducer — CUSTOM_QUESTS', () => {
  it('Додає власний квест на день та дозволяє видалити його, якщо не виконано', () => {
    const s = stateFor({ questsByDate: { [MONDAY]: generateDailyQuests(MONDAY, 1, 'normal') } })
    const countBefore = s.questsByDate[MONDAY].length
    const next = reducer(s, {
      type: 'ADD_CUSTOM_QUEST',
      title: 'Власна вправа',
      category: 'strength',
      xp: 20,
      stat: 'strength',
    })
    const questsToday = next.questsByDate[MONDAY]
    expect(questsToday.length).toBe(countBefore + 1)
    const custom = questsToday.find((q) => q.templateId === 'custom')
    expect(custom).toBeDefined()
    expect(custom?.title).toBe('Власна вправа')
    expect(custom?.xp).toBe(20)

    const deleted = reducer(next, { type: 'DELETE_CUSTOM_QUEST', questId: custom!.id })
    expect(deleted.questsByDate[MONDAY].length).toBe(countBefore)
  })
})

describe('reducer — SET_LANGUAGE', () => {
  it('Змінює мову інтерфейсу', () => {
    const s = stateFor()
    expect(s.settings.language).toBe('uk')
    const next = reducer(s, { type: 'SET_LANGUAGE', language: 'en' })
    expect(next.settings.language).toBe('en')
    const back = reducer(next, { type: 'SET_LANGUAGE', language: 'uk' })
    expect(back.settings.language).toBe('uk')
  })
})

function bossQuest(patch: Partial<DailyQuest> = {}): DailyQuest {
  return {
    id: 'boss-quest',
    templateId: 'pushup',
    variantId: 'l1',
    title: 'Віджимання',
    description: '',
    category: 'strength',
    difficulty: 2,
    stat: 'strength',
    xp: 20,
    main: true,
    done: false,
    completedAt: null,
    ...patch,
  }
}

describe('reducer — тижневий бос', () => {
  it('Виконаний квест завдає шкоди босу та пише удар у лог', () => {
    const boss = createBossState(MONDAY)
    const q = bossQuest()
    const s = stateFor({ boss, questsByDate: { [MONDAY]: [q] } })
    const next = reducer(s, { type: 'COMPLETE_QUEST', questId: q.id })
    expect(next.boss.active.hpRemaining).toBeLessThan(boss.active.hpRemaining)
    expect(next.boss.active.strikes).toHaveLength(1)
    expect(next.boss.active.strikes[0].questId).toBe(q.id)
  })

  it('Скасування квесту повертає здоров\'я боса', () => {
    const boss = createBossState(MONDAY)
    const q = bossQuest()
    const s = stateFor({ boss, questsByDate: { [MONDAY]: [q] } })
    const done = reducer(s, { type: 'COMPLETE_QUEST', questId: q.id })
    const undone = reducer(done, { type: 'UNCOMPLETE_QUEST', questId: q.id })
    expect(undone.boss.active.hpRemaining).toBe(boss.active.hpRemaining)
    expect(undone.boss.active.strikes).toHaveLength(0)
  })

  it('Перемога над босом дає трофей, нагороду XP і подію', () => {
    const boss = createBossState(MONDAY)
    const q = bossQuest()
    const s = stateFor({
      boss: { ...boss, active: { ...boss.active, hpRemaining: 1 } },
      questsByDate: { [MONDAY]: [q] },
    })
    const next = reducer(s, { type: 'COMPLETE_QUEST', questId: q.id })
    expect(next.boss.active.hpRemaining).toBe(0)
    expect(next.boss.trophies).toHaveLength(1)
    const event = next.events.find((e) => e.type === 'bossDefeated')
    expect(event).toBeDefined()
    if (event?.type === 'bossDefeated') {
      expect(event.rewardXp).toBeGreaterThan(0)
    }
    expect(next.totalXp).toBeGreaterThan(s.totalXp + 20)
  })

  it('Скасування переможного квесту знімає трофей і нагороду', () => {
    const boss = createBossState(MONDAY)
    const q = bossQuest()
    const s = stateFor({
      boss: { ...boss, active: { ...boss.active, hpRemaining: 1 } },
      questsByDate: { [MONDAY]: [q] },
    })
    const won = reducer(s, { type: 'COMPLETE_QUEST', questId: q.id })
    const undone = reducer(won, { type: 'UNCOMPLETE_QUEST', questId: q.id })
    expect(undone.boss.trophies).toHaveLength(0)
    expect(undone.boss.active.hpRemaining).toBe(1)
    expect(undone.totalXp).toBe(s.totalXp)
  })
})