export type StatKey = 'strength' | 'endurance' | 'agility'

export type QuestCategory = 'strength' | 'core' | 'cardio' | 'mobility' | 'break'

export type Difficulty = 1 | 2 | 3

export type Intensity = 'light' | 'normal' | 'intense'

export type DayKind = 'recovery' | 'light' | 'normal' | 'hard'

export type QuestUnit = 'reps' | 'secs' | 'min' | 'fixed'

export type MuscleGroup = 'push' | 'leg' | 'core'

export interface QuestVariant {
  minLevel: number
  title: string
  note?: string
  range?: [number, number]
}

export interface QuestTemplate {
  id: string
  title: string
  category: QuestCategory
  muscle?: MuscleGroup
  rest?: boolean
  minLevel?: number
  difficulty: Difficulty
  stat?: StatKey
  baseXp: number
  main: boolean
  unit: QuestUnit
  sets?: number
  base?: number
  grow?: number
  cap?: number
  variants: QuestVariant[]
}

export interface DailyQuest {
  id: string
  templateId: string
  variantId: string
  title: string
  description: string
  category: QuestCategory
  muscle?: MuscleGroup
  difficulty: Difficulty
  stat?: StatKey
  xp: number
  main: boolean
  done: boolean
  completedAt: string | null
}

export interface PlayerProfile {
  name: string
  age: number
  heightCm: number
  weightKg: number
  targetWeightKg: number
}

export interface GameSettings {
  sound: boolean
  notifications: boolean
  theme: 'dark' | 'light'
  volume: number
  waterTargetGlasses: number
  weeklyTargetDays: number
  language: 'uk' | 'en'
}

export type GameEvent =
  | { type: 'levelup'; level: number; className: string }
  | { type: 'unlock'; items: { templateId: string; title: string; minLevel: number }[] }
  | { type: 'achievement'; achievementId: string }
  | { type: 'bossDefeated'; bossId: string; bossTitle: string; trophyTitle: string; rewardXp: number }
  | { type: 'dayComplete' }
  | { type: 'dayPartial' }
  | { type: 'newRecord'; streak: number }
  | { type: 'sickDay' }
  | { type: 'miss' }

export interface HabitPoint {
  date: string
  value: number
}

export interface WeightEntry {
  date: string
  valueKg: number
}

export interface BodyMeasurementEntry {
  date: string
  chest?: number
  waist?: number
  hips?: number
  arms?: number
  thighs?: number
}

export interface BossStrike {
  questId: string
  questTitle: string
  date: string
  damage: number
  weaknessHit: boolean
}

export interface BossBattle {
  weekKey: string
  bossId: string
  maxHp: number
  hpRemaining: number
  strikes: BossStrike[]
  defeatedAt: string | null
}

export interface BossTrophy {
  bossId: string
  weekKey: string
  defeatedAt: string
  totalDamage: number
  strikeCount: number
}

export interface BossState {
  active: BossBattle
  trophies: BossTrophy[]
}

export interface GameState {
  version: number
  createdAt: string
  currentDate: string
  profile: PlayerProfile
  settings: GameSettings
  dayIntensity: Intensity
  totalXp: number
  stats: Record<StatKey, number>
  habit: number
  bestHabit: number
  streak: number
  bestStreak: number
  daysCounted: number
  dayBonusClaimed: boolean
  totalQuestsDone: number
  perCategoryDone: Record<QuestCategory, number>
  questsByDate: Record<string, DailyQuest[]>
  unlockedAchievements: Record<string, string>
  sickUsed: string[]
  habitHistory: HabitPoint[]
  weightHistory: WeightEntry[]
  bodyMeasurements: BodyMeasurementEntry[]
  favoriteExerciseIds: string[]
  swapsUsed: number
  soreGroups: MuscleGroup[]
  notesByDate: Record<string, string>
  waterByDate: Record<string, number>
  onboardingDone: boolean
  boss: BossState
  events: GameEvent[]
}

export interface AchievementDef {
  id: string
  title: string
  description: string
  check: (state: GameState, level: number) => boolean
}

export interface LevelInfo {
  level: number
  className: string
  xpIntoLevel: number
  xpToNext: number
  progress: number
}