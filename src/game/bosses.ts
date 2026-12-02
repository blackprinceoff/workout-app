import { dateKey } from './dates'
import type {
  BossBattle,
  BossState,
  BossStrike,
  BossTrophy,
  DailyQuest,
  QuestCategory,
} from './types'

export interface BossDefinition {
  id: string
  title: string
  epithet: string
  role: string
  description: string
  maxHp: number
  armor: number
  weakness: QuestCategory
  weaknessHint: string
  victoryMessage: string
  trophyTitle: string
  trophyDetail: string
  rewardXp: number
}

export type BossPhase = 'armored' | 'cracked' | 'enraged' | 'defeated'

export interface BossDamage {
  damage: number
  weaknessHit: boolean
}

export interface BossStrikeOutcome {
  state: BossState
  damage: number
  weaknessHit: boolean
  defeatedNow: boolean
  rewardXp: number
  bossId: string
  bossTitle: string
  trophyTitle: string
}

export interface BossRevertOutcome {
  state: BossState
  refundXp: number
  wasDefeated: boolean
  bossId: string
}

export const WEEKLY_BOSSES: BossDefinition[] = [
  {
    id: 'iron_colossus',
    title: 'Залізний Колос',
    epithet: 'Страж Іржавих Кіл',
    role: 'Тримає силу та рухливість у залізних лещатах',
    description:
      'Велетень з уламків старих тренажерів. Його броня глушить удари, доки вона не трісне від наполегливості.',
    maxHp: 380,
    armor: 20,
    weakness: 'strength',
    weaknessHint: 'Силові квести пробивають броню на 50% сильніше',
    victoryMessage: 'Колос розсипався на брухт: сила твоїх повторів перемогла іржу.',
    trophyTitle: 'Серце Колоса',
    trophyDetail: 'Уламок гарячого металу, що досі вібрує від кожного підходу.',
    rewardXp: 120,
  },
  {
    id: 'smog_wraith',
    title: 'Димний Привид',
    epithet: 'Володар Сидячого Туману',
    role: 'Підкрадається до спини й очей у нерухомості',
    description:
      'Сірий туман, що згущується навколо того, хто забув встати. Його тіло розвіюється від руху та перерв.',
    maxHp: 340,
    armor: 12,
    weakness: 'break',
    weaknessHint: 'Перерви від сидіння розвіюють туман на 50% сильніше',
    victoryMessage: 'Туман розвіявся: кожна перерва стала ударом світла по примару.',
    trophyTitle: 'Ковток Чистого Повітря',
    trophyDetail: 'Флакон із туманом, що більше ніколи не згуститься.',
    rewardXp: 100,
  },
  {
    id: 'breath_chimera',
    title: 'Химера Дихання',
    epithet: 'Триголова Пульсуюча',
    role: 'Випробовує серце, темп і волю до руху',
    description:
      'Три голови б\'ються в різних ритмах. Лише рівне кардіо змушує їх замовкнути одночасно.',
    maxHp: 420,
    armor: 16,
    weakness: 'cardio',
    weaknessHint: 'Кардіо-квести збивають подих Химери на 50% сильніше',
    victoryMessage: 'Серце б\'ється рівно: Химера визнала твою витривалість.',
    trophyTitle: 'Ритм Серця',
    trophyDetail: 'Кристал, що пульсує в темпі твого найкращого кардіо.',
    rewardXp: 130,
  },
  {
    id: 'core_specter',
    title: 'Спектр Ядра',
    epithet: 'Хранитель Рівноваги',
    role: 'Ловить найменшу нестабільність кору',
    description:
      'Привид, що тримає невидимий центр ваги. Його контури тремтять від планок і скручувань.',
    maxHp: 360,
    armor: 14,
    weakness: 'core',
    weaknessHint: 'Квести на кор пробивають Спектра на 50% сильніше',
    victoryMessage: 'Центр ваги витримав: Спектр розчинився у променях твоїх планок.',
    trophyTitle: 'Ядро Рівноваги',
    trophyDetail: 'Сфера, що не падає, бо ти навчився тримати баланс.',
    rewardXp: 110,
  },
  {
    id: 'tension_hydra',
    title: 'Гідра Напруги',
    epithet: 'Багатоголова Скутість',
    role: 'Затягує суглоби у вузли затисків',
    description:
      'Кожна голова Гідри тримає свою ділянку тіла в напрузі. Глибока мобільність відсікає їх одну за одною.',
    maxHp: 330,
    armor: 10,
    weakness: 'mobility',
    weaknessHint: 'Квести на розтяжку послаблюють Гідру на 50% сильніше',
    victoryMessage: 'Усі голови розслаблені: Гідра розтанула у твоїй глибокій розтяжці.',
    trophyTitle: 'Перо Розслаблення',
    trophyDetail: 'Легке перо, що нагадує про силу м\'якого руху.',
    rewardXp: 100,
  },
  {
    id: 'thorn_warden',
    title: 'Терновий Страж',
    epithet: 'Останній Бар\'єр',
    role: 'Оточує шлях шипами й вимагає повної віддачі',
    description:
      'Найбільш броньований бос тижня. Його шипи ламаються лише від важких силових і кор-квестів.',
    maxHp: 440,
    armor: 18,
    weakness: 'strength',
    weaknessHint: 'Силові квести ламають шипи Стража на 50% сильніше',
    victoryMessage: 'Шипи опали: Терновий Страж відступив перед твоєю наполегливістю.',
    trophyTitle: 'Шип Переможця',
    trophyDetail: 'Темний шип, що став знаком перемоги над власним лімітом.',
    rewardXp: 140,
  },
]

export const BOSS_PHASE_LABEL: Record<BossPhase, string> = {
  armored: 'Броня міцна',
  cracked: 'Тріщини в броні',
  enraged: 'Лють',
  defeated: 'Переможений',
}

const WEEK_ANCHOR = Date.UTC(2026, 0, 5)
const WEEK_MS = 7 * 24 * 60 * 60 * 1000
const BOSS_STRIKE_LOG_CAP = 80
const BOSS_TROPHY_CAP = 60
const BOSS_MIN_DAMAGE = 3
const BOSS_WEAKNESS_MULTIPLIER = 1.5
const BOSS_MAIN_MULTIPLIER = 1.25
const BOSS_STREAK_STEP = 0.01
const BOSS_STREAK_CAP = 0.15

function parseDateKey(key: string): [number, number, number] | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key)
  if (!match) return null
  return [Number(match[1]), Number(match[2]), Number(match[3])]
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function startOfWeek(date: string): string {
  const parts = parseDateKey(date) ?? parseDateKey(dateKey())!
  const [year, month, day] = parts
  const cursor = new Date(year, month - 1, day)
  const offset = (cursor.getDay() + 6) % 7
  cursor.setDate(cursor.getDate() - offset)
  return dateKey(cursor)
}

export function weekKeyFor(date: string): string {
  return startOfWeek(date)
}

function weekIndex(weekKey: string): number {
  const parts = parseDateKey(weekKey)
  if (!parts) return 0
  const [year, month, day] = parts
  return Math.round((Date.UTC(year, month - 1, day) - WEEK_ANCHOR) / WEEK_MS)
}

export function bossForWeek(weekKey: string): BossDefinition {
  const index = ((weekIndex(weekKey) % WEEKLY_BOSSES.length) + WEEKLY_BOSSES.length) % WEEKLY_BOSSES.length
  return WEEKLY_BOSSES[index]
}

export function bossDefinition(id: string): BossDefinition | undefined {
  return WEEKLY_BOSSES.find((boss) => boss.id === id)
}

export function bossPhase(hpRemaining: number, maxHp: number): BossPhase {
  if (maxHp <= 0 || hpRemaining <= 0) return 'defeated'
  const ratio = hpRemaining / maxHp
  if (ratio <= 0.3) return 'enraged'
  if (ratio <= 0.6) return 'cracked'
  return 'armored'
}

function armorScale(phase: BossPhase): number {
  if (phase === 'enraged') return 0.5
  if (phase === 'cracked') return 0.8
  return 1
}

export function createBossBattle(weekKey: string): BossBattle {
  const definition = bossForWeek(weekKey)
  return {
    weekKey,
    bossId: definition.id,
    maxHp: definition.maxHp,
    hpRemaining: definition.maxHp,
    strikes: [],
    defeatedAt: null,
  }
}

export function createBossState(date: string): BossState {
  return { active: createBossBattle(weekKeyFor(date)), trophies: [] }
}

export function ensureBossState(state: BossState | undefined, date: string): BossState {
  const weekKey = weekKeyFor(date)
  if (!state || !state.active) return createBossState(date)
  if (state.active.weekKey === weekKey) return state
  return { ...state, active: createBossBattle(weekKey) }
}

function isStrike(value: unknown): value is BossStrike {
  if (!value || typeof value !== 'object') return false
  const strike = value as Record<string, unknown>
  return (
    typeof strike.questId === 'string' &&
    typeof strike.questTitle === 'string' &&
    typeof strike.date === 'string' &&
    parseDateKey(strike.date) !== null &&
    typeof strike.damage === 'number' &&
    Number.isFinite(strike.damage) &&
    strike.damage > 0 &&
    typeof strike.weaknessHit === 'boolean'
  )
}

function isTrophy(value: unknown): value is BossTrophy {
  if (!value || typeof value !== 'object') return false
  const trophy = value as Record<string, unknown>
  return (
    typeof trophy.bossId === 'string' &&
    bossDefinition(trophy.bossId) !== undefined &&
    typeof trophy.weekKey === 'string' &&
    parseDateKey(trophy.weekKey) !== null &&
    typeof trophy.defeatedAt === 'string' &&
    parseDateKey(trophy.defeatedAt) !== null &&
    typeof trophy.totalDamage === 'number' &&
    Number.isFinite(trophy.totalDamage) &&
    trophy.totalDamage >= 0 &&
    typeof trophy.strikeCount === 'number' &&
    Number.isFinite(trophy.strikeCount) &&
    trophy.strikeCount >= 0
  )
}

function normalizeActive(raw: unknown, weekKey: string): BossBattle {
  const fallback = createBossBattle(weekKey)
  if (!raw || typeof raw !== 'object') return fallback
  const value = raw as Record<string, unknown>
  if (value.weekKey !== weekKey) return fallback
  const definition = typeof value.bossId === 'string' ? bossDefinition(value.bossId) : undefined
  if (!definition) return fallback
  const hpRemaining =
    typeof value.hpRemaining === 'number' && Number.isFinite(value.hpRemaining)
      ? clamp(value.hpRemaining, 0, definition.maxHp)
      : definition.maxHp
  const strikes = Array.isArray(value.strikes)
    ? value.strikes.filter(isStrike).slice(-BOSS_STRIKE_LOG_CAP)
    : []
  const defeatedAt = typeof value.defeatedAt === 'string' ? value.defeatedAt : null
  return {
    weekKey,
    bossId: definition.id,
    maxHp: definition.maxHp,
    hpRemaining,
    strikes,
    defeatedAt: hpRemaining === 0 ? defeatedAt : null,
  }
}

function normalizeTrophies(raw: unknown): BossTrophy[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const trophies: BossTrophy[] = []
  for (const item of raw) {
    if (!isTrophy(item) || seen.has(item.weekKey)) continue
    seen.add(item.weekKey)
    trophies.push({
      bossId: item.bossId,
      weekKey: item.weekKey,
      defeatedAt: item.defeatedAt,
      totalDamage: Math.round(item.totalDamage),
      strikeCount: Math.round(item.strikeCount),
    })
  }
  return trophies.slice(-BOSS_TROPHY_CAP)
}

export function normalizeBossState(raw: unknown, date: string): BossState {
  const weekKey = weekKeyFor(date)
  if (!raw || typeof raw !== 'object') return createBossState(date)
  const value = raw as Record<string, unknown>
  return {
    active: normalizeActive(value.active, weekKey),
    trophies: normalizeTrophies(value.trophies),
  }
}

export function bossDamage(
  quest: DailyQuest,
  boss: BossDefinition,
  hpRemaining: number,
  streak = 0,
): BossDamage {
  const phase = bossPhase(hpRemaining, boss.maxHp)
  const weaknessHit = quest.category === boss.weakness
  const base = 6 + quest.xp * 0.3 + quest.difficulty * 2
  const streakScale = 1 + Math.min(Math.max(streak, 0) * BOSS_STREAK_STEP, BOSS_STREAK_CAP)
  const raw =
    base *
    (quest.main ? BOSS_MAIN_MULTIPLIER : 1) *
    (weaknessHit ? BOSS_WEAKNESS_MULTIPLIER : 1) *
    streakScale
  const damage = Math.max(
    BOSS_MIN_DAMAGE,
    Math.round(raw * (1 - (boss.armor * armorScale(phase)) / 100)),
  )
  return { damage, weaknessHit }
}

export function applyBossStrike(
  state: BossState | undefined,
  date: string,
  quest: DailyQuest,
  streak: number,
): BossStrikeOutcome | null {
  const current = ensureBossState(state, date)
  if (current.active.hpRemaining <= 0) return null
  const definition = bossDefinition(current.active.bossId)
  if (!definition) return null

  const { damage, weaknessHit } = bossDamage(quest, definition, current.active.hpRemaining, streak)
  const appliedDamage = Math.min(damage, current.active.hpRemaining)
  const strikes = [
    ...current.active.strikes,
    { questId: quest.id, questTitle: quest.title, date, damage: appliedDamage, weaknessHit },
  ].slice(-BOSS_STRIKE_LOG_CAP)
  const hpRemaining = Math.max(0, current.active.hpRemaining - appliedDamage)
  const defeatedNow = hpRemaining === 0
  const active: BossBattle = {
    ...current.active,
    hpRemaining,
    strikes,
    defeatedAt: defeatedNow ? date : null,
  }
  const trophies = defeatedNow
    ? [
        ...current.trophies,
        {
          bossId: definition.id,
          weekKey: active.weekKey,
          defeatedAt: date,
          totalDamage: strikes.reduce((sum, strike) => sum + strike.damage, 0),
          strikeCount: strikes.length,
        },
      ].slice(-BOSS_TROPHY_CAP)
    : current.trophies

  return {
    state: { active, trophies },
    damage: appliedDamage,
    weaknessHit,
    defeatedNow,
    rewardXp: defeatedNow ? definition.rewardXp : 0,
    bossId: definition.id,
    bossTitle: definition.title,
    trophyTitle: definition.trophyTitle,
  }
}

export function revertBossStrike(
  state: BossState | undefined,
  date: string,
  questId: string,
): BossRevertOutcome | null {
  const current = ensureBossState(state, date)
  let index = -1
  for (let i = current.active.strikes.length - 1; i >= 0; i -= 1) {
    if (current.active.strikes[i].questId === questId) {
      index = i
      break
    }
  }
  if (index === -1) return null

  const strike = current.active.strikes[index]
  const strikes = current.active.strikes.filter((_, i) => i !== index)
  const wasDefeated = current.active.hpRemaining === 0
  const hpRemaining = Math.min(current.active.maxHp, current.active.hpRemaining + strike.damage)
  const definition = bossDefinition(current.active.bossId)
  const trophies =
    wasDefeated && hpRemaining > 0
      ? current.trophies.filter((trophy) => trophy.weekKey !== current.active.weekKey)
      : current.trophies

  return {
    state: {
      active: {
        ...current.active,
        hpRemaining,
        strikes,
        defeatedAt: hpRemaining === 0 ? current.active.defeatedAt : null,
      },
      trophies,
    },
    refundXp: wasDefeated && hpRemaining > 0 ? definition?.rewardXp ?? 0 : 0,
    wasDefeated,
    bossId: current.active.bossId,
  }
}
