import { describe, expect, it } from 'vitest'
import {
  WEEKLY_BOSSES,
  applyBossStrike,
  bossDamage,
  bossDefinition,
  bossForWeek,
  bossPhase,
  createBossState,
  normalizeBossState,
  revertBossStrike,
  startOfWeek,
  weekKeyFor,
} from '../src/game/bosses'
import type { BossBattle, DailyQuest } from '../src/game/types'

const MONDAY = '2026-01-05'

function quest(patch: Partial<DailyQuest> = {}): DailyQuest {
  return {
    id: 'quest-1',
    templateId: 'pushup',
    variantId: 'l1',
    title: 'Віджимання',
    description: '',
    category: 'strength',
    difficulty: 2,
    xp: 20,
    main: true,
    done: false,
    completedAt: null,
    ...patch,
  }
}

function battle(patch: Partial<BossBattle> = {}): BossBattle {
  return {
    weekKey: MONDAY,
    bossId: 'iron_colossus',
    maxHp: 380,
    hpRemaining: 380,
    strikes: [],
    defeatedAt: null,
    ...patch,
  }
}

describe('bosses — тижневий розклад', () => {
  it('Тиждень починається з понеділка', () => {
    expect(startOfWeek('2026-01-07')).toBe('2026-01-05')
    expect(startOfWeek('2026-01-05')).toBe('2026-01-05')
    expect(startOfWeek('2026-01-11')).toBe('2026-01-05')
  })

  it('Бос тижня детерміновано ротується каталогом', () => {
    expect(bossForWeek('2026-01-05').id).toBe('iron_colossus')
    expect(bossForWeek('2026-01-12').id).toBe('smog_wraith')
    expect(bossForWeek('2026-01-05')).toBe(bossForWeek('2026-01-05'))
    const weeks = ['2026-01-05', '2026-01-12', '2026-01-19', '2026-01-26', '2026-02-02', '2026-02-09']
    const rotated = weeks.map((week) => bossForWeek(week).id)
    expect(new Set(rotated).size).toBe(WEEKLY_BOSSES.length)
  })

  it('Каталог містить унікальні id та додатні характеристики', () => {
    const ids = WEEKLY_BOSSES.map((boss) => boss.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const boss of WEEKLY_BOSSES) {
      expect(boss.maxHp).toBeGreaterThan(0)
      expect(boss.armor).toBeGreaterThanOrEqual(0)
      expect(boss.rewardXp).toBeGreaterThan(0)
    }
  })

  it('bossDefinition знаходить боса за id', () => {
    expect(bossDefinition('smog_wraith')?.title).toBe('Димний Привид')
    expect(bossDefinition('unknown')).toBeUndefined()
  })
})

describe('bosses — фази бою', () => {
  it('Фаза визначається часткою HP', () => {
    expect(bossPhase(100, 100)).toBe('armored')
    expect(bossPhase(61, 100)).toBe('armored')
    expect(bossPhase(60, 100)).toBe('cracked')
    expect(bossPhase(30, 100)).toBe('enraged')
    expect(bossPhase(0, 100)).toBe('defeated')
    expect(bossPhase(5, 0)).toBe('defeated')
  })
})

describe('bosses — шкода від квестів', () => {
  const boss = bossDefinition('iron_colossus')!

  it('Слабкість до категорії підсилює удар', () => {
    const weak = bossDamage(quest({ category: 'strength' }), boss, boss.maxHp)
    const normal = bossDamage(quest({ category: 'core' }), boss, boss.maxHp)
    expect(weak.weaknessHit).toBe(true)
    expect(normal.weaknessHit).toBe(false)
    expect(weak.damage).toBeGreaterThan(normal.damage)
  })

  it('Броня послаблюється у пізніх фазах', () => {
    const armored = bossDamage(quest({ category: 'core' }), boss, boss.maxHp)
    const cracked = bossDamage(quest({ category: 'core' }), boss, boss.maxHp * 0.5)
    const enraged = bossDamage(quest({ category: 'core' }), boss, boss.maxHp * 0.2)
    expect(cracked.damage).toBeGreaterThanOrEqual(armored.damage)
    expect(enraged.damage).toBeGreaterThan(cracked.damage)
  })

  it('Мінімальна шкода не падає нижче трьох', () => {
    const heavy = { ...boss, armor: 100 }
    const result = bossDamage(quest({ xp: 1, difficulty: 1, main: false }), heavy, heavy.maxHp)
    expect(result.damage).toBe(3)
  })

  it('Серія підвищує шкоду, але має стелю', () => {
    const baseHit = bossDamage(quest(), boss, boss.maxHp, 0)
    const streakHit = bossDamage(quest(), boss, boss.maxHp, 5)
    const cappedHit = bossDamage(quest(), boss, boss.maxHp, 100)
    expect(streakHit.damage).toBeGreaterThan(baseHit.damage)
    expect(cappedHit.damage).toBe(bossDamage(quest(), boss, boss.maxHp, 15).damage)
  })
})

describe('bosses — удари та трофеї', () => {
  it('Удар зменшує HP та пише запис у лог', () => {
    const state = { active: battle(), trophies: [] }
    const outcome = applyBossStrike(state, MONDAY, quest(), 0)
    expect(outcome).not.toBeNull()
    expect(outcome!.damage).toBeGreaterThan(0)
    expect(outcome!.state.active.hpRemaining).toBe(battle().hpRemaining - outcome!.damage)
    expect(outcome!.state.active.strikes).toHaveLength(1)
    expect(outcome!.state.active.strikes[0].questId).toBe('quest-1')
    expect(outcome!.state.active.strikes[0].weaknessHit).toBe(true)
    expect(outcome!.rewardXp).toBe(0)
    expect(outcome!.defeatedNow).toBe(false)
  })

  it('Останній удар перемагає боса, дає нагороду й трофей', () => {
    const state = { active: battle({ hpRemaining: 5 }), trophies: [] }
    const outcome = applyBossStrike(state, MONDAY, quest(), 0)
    expect(outcome!.defeatedNow).toBe(true)
    expect(outcome!.state.active.hpRemaining).toBe(0)
    expect(outcome!.state.active.defeatedAt).toBe(MONDAY)
    expect(outcome!.rewardXp).toBe(bossDefinition('iron_colossus')!.rewardXp)
    expect(outcome!.state.trophies).toHaveLength(1)
    expect(outcome!.state.trophies[0].bossId).toBe('iron_colossus')
    expect(outcome!.state.trophies[0].weekKey).toBe(MONDAY)
    expect(outcome!.state.trophies[0].strikeCount).toBe(1)
  })

  it('Переможеного боса більше не атакують', () => {
    const state = { active: battle({ hpRemaining: 0, defeatedAt: MONDAY }), trophies: [] }
    expect(applyBossStrike(state, MONDAY, quest(), 0)).toBeNull()
  })

  it('Скасування квесту повертає HP і знімає трофей, якщо бос знову живий', () => {
    const state = { active: battle({ hpRemaining: 5 }), trophies: [] }
    const outcome = applyBossStrike(state, MONDAY, quest(), 0)!
    const revert = revertBossStrike(outcome.state, MONDAY, 'quest-1')
    expect(revert).not.toBeNull()
    expect(revert!.wasDefeated).toBe(true)
    expect(revert!.refundXp).toBe(outcome.rewardXp)
    expect(revert!.state.active.hpRemaining).toBeGreaterThan(0)
    expect(revert!.state.active.defeatedAt).toBeNull()
    expect(revert!.state.active.strikes).toHaveLength(0)
    expect(revert!.state.trophies).toHaveLength(0)
  })

  it('Скасування звичайного удару повертає HP без нагороди', () => {
    const state = { active: battle(), trophies: [] }
    const outcome = applyBossStrike(state, MONDAY, quest(), 0)!
    const revert = revertBossStrike(outcome.state, MONDAY, 'quest-1')!
    expect(revert.wasDefeated).toBe(false)
    expect(revert.refundXp).toBe(0)
    expect(revert.state.active.hpRemaining).toBe(battle().hpRemaining)
  })

  it('Скасування без відповідного удару нічого не змінює', () => {
    expect(revertBossStrike({ active: battle(), trophies: [] }, MONDAY, 'missing')).toBeNull()
  })

  it('Новий тиждень створює нового боса без втрати трофеїв', () => {
    const defeated = applyBossStrike({ active: battle({ hpRemaining: 1 }), trophies: [] }, MONDAY, quest(), 0)!
    const nextWeek = '2026-01-12'
    const outcome = applyBossStrike(defeated.state, nextWeek, quest(), 0)!
    expect(outcome.state.active.weekKey).toBe(nextWeek)
    expect(outcome.state.active.bossId).toBe('smog_wraith')
    expect(outcome.state.active.hpRemaining).toBe(
      bossDefinition('smog_wraith')!.maxHp - outcome.damage,
    )
    expect(outcome.state.trophies).toHaveLength(1)
  })
})

describe('bosses — нормалізація та створення', () => {
  it('createBossState обирає боса поточного тижня', () => {
    const state = createBossState('2026-01-07')
    expect(state.active.weekKey).toBe(weekKeyFor('2026-01-07'))
    expect(state.active.bossId).toBe(bossForWeek(state.active.weekKey).id)
    expect(state.active.hpRemaining).toBe(state.active.maxHp)
    expect(state.trophies).toEqual([])
  })

  it('normalizeBossState відновлює дефолт для сміття', () => {
    const state = normalizeBossState({ active: 'bad', trophies: 'bad' }, MONDAY)
    expect(state.active.weekKey).toBe(MONDAY)
    expect(state.active.hpRemaining).toBe(state.active.maxHp)
    expect(state.trophies).toEqual([])
  })

  it('normalizeBossState відкидає чужі тижні та зіпсовані записи', () => {
    const state = normalizeBossState(
      {
        active: {
          weekKey: '2025-12-29',
          bossId: 'iron_colossus',
          hpRemaining: 100,
          strikes: [],
          defeatedAt: null,
        },
        trophies: [
          { bossId: 'unknown', weekKey: MONDAY, defeatedAt: MONDAY, totalDamage: 10, strikeCount: 1 },
          { bossId: 'iron_colossus', weekKey: MONDAY, defeatedAt: MONDAY, totalDamage: 10, strikeCount: 1 },
          { bossId: 'iron_colossus', weekKey: MONDAY, defeatedAt: MONDAY, totalDamage: 10, strikeCount: 1 },
        ],
      },
      MONDAY,
    )
    expect(state.active.weekKey).toBe(MONDAY)
    expect(state.active.hpRemaining).toBe(state.active.maxHp)
    expect(state.trophies).toHaveLength(1)
    expect(state.trophies[0].bossId).toBe('iron_colossus')
  })

  it('normalizeBossState обмежує HP діапазоном боса', () => {
    const state = normalizeBossState(
      {
        active: {
          weekKey: MONDAY,
          bossId: 'iron_colossus',
          hpRemaining: 9999,
          strikes: [],
          defeatedAt: null,
        },
        trophies: [],
      },
      MONDAY,
    )
    expect(state.active.hpRemaining).toBe(bossDefinition('iron_colossus')!.maxHp)
  })
})
