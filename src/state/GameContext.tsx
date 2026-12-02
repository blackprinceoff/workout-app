import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react'
import {
  clearSave,
  createInitialState,
  exportState,
  isSickDayMarked,
  levelOf,
  loadState,
  normalizeState,
  rollover,
  saveState,
  sickTokensLeft,
} from './storage'
import { checkAchievements } from '../game/achievements'
import { applyBossStrike, revertBossStrike } from '../game/bosses'
import { shiftDateKey } from '../game/dates'
import { classNameFor, levelInfo, xpMultiplier } from '../game/leveling'
import { effectiveLoad, generateDailyQuests, swapFor, unlocksBetween } from '../game/quests'
import { DAILY_COMPLETE_BONUS, SWAPS_PER_DAY } from '../game/constants'
import type {
  BodyMeasurementEntry,
  DailyQuest,
  GameEvent,
  GameState,
  Intensity,
  MuscleGroup,
  QuestCategory,
  StatKey,
} from '../game/types'
import { playAchievement, playLevelUp, playQuest } from '../utils/sound'

type Action =
  | { type: 'COMPLETE_QUEST'; questId: string }
  | { type: 'UNCOMPLETE_QUEST'; questId: string }
  | { type: 'SET_INTENSITY'; intensity: Intensity }
  | { type: 'MARK_SICK_DAY' }
  | { type: 'SWAP_QUEST'; questId: string }
  | { type: 'SET_SORE_GROUPS'; groups: MuscleGroup[] }
  | { type: 'SET_NOTE'; date: string; text: string }
  | { type: 'CLEAR_EVENTS' }
  | { type: 'SET_NAME'; name: string }
  | { type: 'UPDATE_PROFILE'; age: number; heightCm: number; weightKg: number }
  | { type: 'ADD_WEIGHT'; valueKg: number }
  | { type: 'REMOVE_WEIGHT'; date: string }
  | { type: 'COMPLETE_ONBOARDING' }
  | { type: 'TOGGLE_SOUND' }
  | { type: 'TOGGLE_NOTIFICATIONS' }
    | { type: 'TOGGLE_THEME' }
    | { type: 'SET_LANGUAGE'; language: 'uk' | 'en' }
  | { type: 'IMPORT_STATE'; state: GameState }
  | { type: 'RESET' }
  | { type: 'ROLLOVER' }
   | { type: 'ADD_CUSTOM_QUEST'; title: string; category: QuestCategory; xp: number; stat?: StatKey }
   | { type: 'DELETE_CUSTOM_QUEST'; questId: string }
    | { type: 'SET_WATER'; count: number }
    | { type: 'SET_TARGET_WEIGHT'; weightKg: number }
    | { type: 'SET_VOLUME'; volume: number }
    | { type: 'SET_WATER_TARGET_GLASSES'; target: number }
    | { type: 'ADD_BODY_MEASUREMENTS'; entry: Omit<BodyMeasurementEntry, 'date'> }
    | { type: 'REMOVE_BODY_MEASUREMENTS'; date: string }
    | { type: 'TOGGLE_FAVORITE_EXERCISE'; templateId: string }
    | { type: 'SET_WEEKLY_TARGET_DAYS'; target: number }

function unlockAchievements(
  state: GameState,
  level: number,
  eventBuilder: (id: string) => GameEvent,
): GameState {
  const newly = checkAchievements(state, level)
  if (newly.length === 0) return state
  const unlockedAchievements = { ...state.unlockedAchievements }
  const events = [...state.events]
  for (const id of newly) {
    unlockedAchievements[id] = state.currentDate
    events.push(eventBuilder(id))
  }
  return { ...state, unlockedAchievements, events }
}

function completeOne(state: GameState, questId: string, done: boolean): GameState {
  const day = state.currentDate
  const quests = state.questsByDate[day]
  if (!quests) return state
  const idx = quests.findIndex((q) => q.id === questId)
  if (idx === -1) return state
  const q = quests[idx]
  if (q.done === done) return state

  const wasAllDone = quests.every((u) => u.done)
  const updated = [...quests]
  updated[idx] = {
    ...q,
    done,
    completedAt: done ? new Date().toISOString() : null,
  }
  const isAllDone = updated.every((u) => u.done)

  let next: GameState = {
    ...state,
    questsByDate: { ...state.questsByDate, [day]: updated },
  }

  if (done) {
    const gain = Math.max(1, Math.round(q.xp * xpMultiplier(state.streak, state.habit)))
    const stats = { ...next.stats }
    if (q.stat) stats[q.stat] += 1
    next = {
      ...next,
      totalXp: next.totalXp + gain,
      stats,
      totalQuestsDone: next.totalQuestsDone + 1,
      perCategoryDone: {
        ...next.perCategoryDone,
        [q.category]: next.perCategoryDone[q.category] + 1,
      },
    }

    const strike = applyBossStrike(next.boss, day, q, state.streak)
    if (strike) {
      const strikeEvents: GameEvent[] = strike.defeatedNow
        ? [
            ...next.events,
            {
              type: 'bossDefeated',
              bossId: strike.bossId,
              bossTitle: strike.bossTitle,
              trophyTitle: strike.trophyTitle,
              rewardXp: strike.rewardXp,
            },
          ]
        : next.events
      next = {
        ...next,
        boss: strike.state,
        totalXp: next.totalXp + strike.rewardXp,
        events: strikeEvents,
      }
    }

    const oldLevel = levelOf(state)
    const newLevel = levelOf(next)
    const events: GameEvent[] = [...next.events]
    if (newLevel > oldLevel) {
      events.push({ type: 'levelup', level: newLevel, className: classNameFor(newLevel) })
      const newItems = unlocksBetween(oldLevel, newLevel)
      if (newItems.length > 0) {
        events.push({
          type: 'unlock',
          items: newItems.map((t) => ({
            templateId: t.id,
            title: t.title,
            minLevel: t.minLevel ?? 1,
          })),
        })
      }
    }
    next = { ...next, events }

    next = unlockAchievements(next, newLevel, (id) => ({ type: 'achievement', achievementId: id }))

    if (isAllDone && !wasAllDone && !state.dayBonusClaimed) {
      next = {
        ...next,
        totalXp: next.totalXp + DAILY_COMPLETE_BONUS,
        dayBonusClaimed: true,
        events: [...next.events, { type: 'dayComplete' }],
      }
      next = unlockAchievements(next, levelOf(next), (id) => ({ type: 'achievement', achievementId: id }))
    }
  } else {
    const refund = Math.max(1, Math.round(q.xp * xpMultiplier(state.streak, state.habit)))
    const stats = { ...next.stats }
    if (q.stat) stats[q.stat] = Math.max(0, stats[q.stat] - 1)
    next = {
      ...next,
      totalXp: Math.max(0, next.totalXp - refund),
      stats,
      totalQuestsDone: Math.max(0, next.totalQuestsDone - 1),
      perCategoryDone: {
        ...next.perCategoryDone,
        [q.category]: Math.max(0, next.perCategoryDone[q.category] - 1),
      },
    }

    const revert = revertBossStrike(next.boss, day, questId)
    if (revert) {
      next = {
        ...next,
        boss: revert.state,
        totalXp: Math.max(0, next.totalXp - revert.refundXp),
      }
    }

    if (wasAllDone && !isAllDone && state.dayBonusClaimed) {
      next = {
        ...next,
        totalXp: Math.max(0, next.totalXp - DAILY_COMPLETE_BONUS),
        dayBonusClaimed: false,
      }
    }
  }

  return next
}

// oxlint-disable-next-line react/only-export-components
export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'COMPLETE_QUEST':
      return completeOne(state, action.questId, true)
    case 'UNCOMPLETE_QUEST':
      return completeOne(state, action.questId, false)
    case 'SET_INTENSITY': {
      if (action.intensity === state.dayIntensity) return state
      const today = state.currentDate
      const todayQuests = state.questsByDate[today] ?? []
      if (todayQuests.some((q) => q.done)) return state
      const level = levelOf(state)
      const yesterdayQuests = state.questsByDate[shiftDateKey(today, -1)] ?? []
      const lastStrengthIds = new Set(
        yesterdayQuests
          .filter((q) => q.category === 'strength' && q.main && q.done)
          .map((q) => q.templateId),
      )
      return {
        ...state,
        dayIntensity: action.intensity,
        swapsUsed: 0,
        questsByDate: {
          ...state.questsByDate,
          [today]: generateDailyQuests(
            today,
            level,
            action.intensity,
            false,
            new Set(state.soreGroups),
            lastStrengthIds,
          ),
        },
      }
    }
    case 'MARK_SICK_DAY': {
      const today = state.currentDate
      const todayQuests = state.questsByDate[today] ?? []
      if (state.sickUsed.includes(today)) {
        return { ...state, sickUsed: state.sickUsed.filter((d) => d !== today) }
      }
      if (todayQuests.some((q) => q.done)) return state
      if (sickTokensLeft(state) <= 0) return state
      return { ...state, sickUsed: [...state.sickUsed, today] }
    }
    case 'SWAP_QUEST': {
      const today = state.currentDate
      const quests = state.questsByDate[today] ?? []
      const idx = quests.findIndex((q) => q.id === action.questId)
      if (idx === -1) return state
      const target = quests[idx]
      if (target.done) return state
      if (state.swapsUsed >= SWAPS_PER_DAY) return state
      const level = levelOf(state)
      const eff = effectiveLoad(today, state.dayIntensity, level)
      const others = new Set(quests.filter((x) => x.id !== target.id).map((x) => x.templateId))
      const replacement = swapFor(target, level, eff, today, others, state.swapsUsed)
      if (replacement.id === target.id) return state
      const updated = [...quests]
      updated[idx] = replacement
      return {
        ...state,
        swapsUsed: state.swapsUsed + 1,
        questsByDate: { ...state.questsByDate, [today]: updated },
      }
    }
    case 'SET_SORE_GROUPS': {
      const today = state.currentDate
      const todayQuests = state.questsByDate[today] ?? []
      if (todayQuests.some((q) => q.done)) return state
      const level = levelOf(state)
      const sore = new Set(action.groups)
      const yesterdayQuests = state.questsByDate[shiftDateKey(today, -1)] ?? []
      const lastStrengthIds = new Set(
        yesterdayQuests
          .filter((q) => q.category === 'strength' && q.main && q.done)
          .map((q) => q.templateId),
      )
      return {
        ...state,
        soreGroups: action.groups,
        swapsUsed: 0,
        questsByDate: {
          ...state.questsByDate,
          [today]: generateDailyQuests(today, level, state.dayIntensity, false, sore, lastStrengthIds),
        },
      }
    }
    case 'SET_NOTE':
      return {
        ...state,
        notesByDate: {
          ...state.notesByDate,
          [action.date]: action.text,
        },
      }
    case 'SET_WATER': {
      const today = state.currentDate
      const count = Math.max(0, Math.min(20, action.count))
      return {
        ...state,
        waterByDate: {
          ...state.waterByDate,
          [today]: count,
        },
      }
    }
    case 'SET_TARGET_WEIGHT': {
      const w = Math.round(action.weightKg * 10) / 10
      if (!Number.isFinite(w) || w <= 0 || w > 500) return state
      return {
        ...state,
        profile: { ...state.profile, targetWeightKg: w },
      }
    }
    case 'CLEAR_EVENTS':
      return { ...state, events: [] }
    case 'SET_NAME':
      return { ...state, profile: { ...state.profile, name: action.name } }
    case 'UPDATE_PROFILE':
      return {
        ...state,
        profile: { ...state.profile, ...action },
      }
    case 'ADD_WEIGHT': {
      const { valueKg } = action
      if (!Number.isFinite(valueKg) || valueKg <= 0 || valueKg > 500) return state
      const rest = state.weightHistory.filter((w) => w.date !== state.currentDate)
      const next = [...rest, { date: state.currentDate, valueKg }].sort((a, b) =>
        a.date < b.date ? -1 : 1,
      )
      return { ...state, weightHistory: next.slice(-520) }
    }
    case 'REMOVE_WEIGHT':
      return {
        ...state,
        weightHistory: state.weightHistory.filter((w) => w.date !== action.date),
      }
    case 'ADD_BODY_MEASUREMENTS': {
      const rest = state.bodyMeasurements.filter((bm) => bm.date !== state.currentDate)
      const next = [...rest, { date: state.currentDate, ...action.entry }].sort((a, b) =>
        a.date < b.date ? -1 : 1,
      )
      return { ...state, bodyMeasurements: next.slice(-200) }
    }
    case 'REMOVE_BODY_MEASUREMENTS':
      return {
        ...state,
        bodyMeasurements: state.bodyMeasurements.filter((bm) => bm.date !== action.date),
      }
    case 'TOGGLE_FAVORITE_EXERCISE': {
      const id = action.templateId
      const favs = state.favoriteExerciseIds || []
      const nextFavs = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id]
      return { ...state, favoriteExerciseIds: nextFavs }
    }
    case 'TOGGLE_SOUND':
      return { ...state, settings: { ...state.settings, sound: !state.settings.sound } }
    case 'TOGGLE_NOTIFICATIONS':
      return { ...state, settings: { ...state.settings, notifications: !state.settings.notifications } }
    case 'SET_LANGUAGE':
      return {
        ...state,
        settings: {
          ...state.settings,
          language: action.language,
        },
      }
    case 'SET_VOLUME':
      return {
        ...state,
        settings: {
          ...state.settings,
          volume: Math.max(0, Math.min(1, action.volume)),
        },
      }
    case 'SET_WATER_TARGET_GLASSES':
      return {
        ...state,
        settings: {
          ...state.settings,
          waterTargetGlasses: Math.max(2, Math.min(30, action.target)),
        },
      }
    case 'SET_WEEKLY_TARGET_DAYS':
      return {
        ...state,
        settings: {
          ...state.settings,
          weeklyTargetDays: Math.max(1, Math.min(7, action.target)),
        },
      }
    case 'COMPLETE_ONBOARDING':
      return { ...state, onboardingDone: true }
    case 'IMPORT_STATE':
      return { ...action.state, events: [] }
    case 'RESET': {
      clearSave()
      return createInitialState()
    }
    case 'ROLLOVER':
      return rollover(state)
    case 'ADD_CUSTOM_QUEST': {
      const today = state.currentDate
      const todayQuests = state.questsByDate[today] ?? []
      const title = action.title.trim()
      if (!title) return state
      const newQuest: DailyQuest = {
        id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        templateId: 'custom',
        variantId: 'custom',
        title,
        description: 'Власний квест дня',
        category: action.category,
        difficulty: 2,
        stat: action.stat,
        xp: Math.max(5, Math.min(100, action.xp || 15)),
        main: false,
        done: false,
        completedAt: null,
      }
      return {
        ...state,
        questsByDate: {
          ...state.questsByDate,
          [today]: [...todayQuests, newQuest],
        },
      }
    }
    case 'DELETE_CUSTOM_QUEST': {
      const today = state.currentDate
      const todayQuests = state.questsByDate[today] ?? []
      const target = todayQuests.find((q) => q.id === action.questId)
      if (!target || target.templateId !== 'custom' || target.done) return state
      return {
        ...state,
        questsByDate: {
          ...state.questsByDate,
          [today]: todayQuests.filter((q) => q.id !== action.questId),
        },
      }
    }
    default:
      return state
  }
}

function init(): GameState {
  const loaded = loadState()
  if (!loaded) return createInitialState()
  return rollover(normalizeState(loaded) ?? createInitialState())
}

interface GameContextValue {
  state: GameState
  todayQuests: DailyQuest[]
  level: ReturnType<typeof levelInfo>
  statsList: { key: StatKey; value: number }[]
  completeQuest: (questId: string) => void
  undoQuest: (questId: string) => void
  setIntensity: (intensity: Intensity) => void
  markSickDay: () => void
  sickTokensLeft: number
  sickDayMarked: boolean
  swapQuest: (questId: string) => void
  setSoreGroups: (groups: MuscleGroup[]) => void
  setNote: (text: string, date?: string) => void
  swapsLeft: number
  setName: (name: string) => void
  updateProfile: (age: number, heightCm: number, weightKg: number) => void
  addWeight: (valueKg: number) => void
  removeWeight: (date: string) => void
  completeOnboarding: () => void
  toggleSound: () => void
  toggleNotifications: () => void
  toggleTheme: () => void
  importState: (json: string) => boolean
  resetGame: () => void
  doExport: () => void
  addCustomQuest: (title: string, category: QuestCategory, xp: number, stat?: StatKey) => void
  deleteCustomQuest: (questId: string) => void
   waterCount: number
   setWater: (count: number) => void
    setTargetWeight: (weightKg: number) => void
    setVolume: (volume: number) => void
    setWaterTargetGlasses: (target: number) => void
    addBodyMeasurements: (entry: Omit<BodyMeasurementEntry, 'date'>) => void
    removeBodyMeasurements: (date: string) => void
     toggleFavoriteExercise: (templateId: string) => void
     setWeeklyTargetDays: (target: number) => void
     setLanguage: (language: 'uk' | 'en') => void
    }

const GameContext = createContext<GameContextValue | null>(null)

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, init)

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.settings.theme)
  }, [state.settings.theme])

  useEffect(() => {
    const timer = setInterval(() => dispatch({ type: 'ROLLOVER' }), 30_000)
    return () => clearInterval(timer)
  }, [])

  const todayQuests = useMemo(
    () => state.questsByDate[state.currentDate] ?? [],
    [state.questsByDate, state.currentDate],
  )
  const level = useMemo(() => levelInfo(state.totalXp), [state.totalXp])

  const statsList: { key: StatKey; value: number }[] = useMemo(
    () => (Object.keys(state.stats) as StatKey[]).map((k) => ({ key: k, value: state.stats[k] })),
    [state.stats],
  )

  useEffect(() => {
    if (state.events.length === 0) return
    playSoundsForEvents(state.events, state.settings.sound)
    const t = setTimeout(() => dispatch({ type: 'CLEAR_EVENTS' }), 6000)
    return () => clearTimeout(t)
  }, [state.events, state.settings.sound])

  const value: GameContextValue = useMemo(
    () => ({
      state,
      todayQuests,
      level,
      statsList,
      completeQuest: (questId) => {
        if (state.settings.sound) {
          playQuest()
        }
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(40)
        }
        dispatch({ type: 'COMPLETE_QUEST', questId })
      },
      undoQuest: (questId) => dispatch({ type: 'UNCOMPLETE_QUEST', questId }),
      setIntensity: (intensity) => dispatch({ type: 'SET_INTENSITY', intensity }),
      markSickDay: () => dispatch({ type: 'MARK_SICK_DAY' }),
      sickTokensLeft: sickTokensLeft(state),
      sickDayMarked: isSickDayMarked(state),
      swapQuest: (questId) => dispatch({ type: 'SWAP_QUEST', questId }),
      setSoreGroups: (groups) => dispatch({ type: 'SET_SORE_GROUPS', groups }),
      setNote: (text, date) => dispatch({ type: 'SET_NOTE', date: date || state.currentDate, text }),
      swapsLeft: Math.max(0, SWAPS_PER_DAY - state.swapsUsed),
      setName: (name) => dispatch({ type: 'SET_NAME', name }),
      updateProfile: (age, heightCm, weightKg) =>
        dispatch({ type: 'UPDATE_PROFILE', age, heightCm, weightKg }),
      addWeight: (valueKg) => dispatch({ type: 'ADD_WEIGHT', valueKg }),
      removeWeight: (date) => dispatch({ type: 'REMOVE_WEIGHT', date }),
      completeOnboarding: () => dispatch({ type: 'COMPLETE_ONBOARDING' }),
      toggleSound: () => dispatch({ type: 'TOGGLE_SOUND' }),
      toggleNotifications: async () => {
        if (!state.settings.notifications && typeof window !== 'undefined' && 'Notification' in window) {
          if (Notification.permission === 'default') {
            const perm = await Notification.requestPermission()
            if (perm !== 'granted') return
          } else if (Notification.permission === 'denied') {
            return
          }
        }
        dispatch({ type: 'TOGGLE_NOTIFICATIONS' })
      },
      toggleTheme: () => dispatch({ type: 'TOGGLE_THEME' }),
      importState: (json) => {
        try {
          const parsed = normalizeState(JSON.parse(json))
          if (!parsed) return false
          dispatch({ type: 'IMPORT_STATE', state: rollover(parsed) })
          return true
        } catch {
          return false
        }
      },
      resetGame: () => dispatch({ type: 'RESET' }),
      doExport: () => exportState(state),
      addCustomQuest: (title, category, xp, stat) =>
        dispatch({ type: 'ADD_CUSTOM_QUEST', title, category, xp, stat }),
      deleteCustomQuest: (questId) => dispatch({ type: 'DELETE_CUSTOM_QUEST', questId }),
       waterCount: state.waterByDate[state.currentDate] ?? 0,
       setWater: (count) => dispatch({ type: 'SET_WATER', count }),
       setTargetWeight: (weightKg) => dispatch({ type: 'SET_TARGET_WEIGHT', weightKg }),
       setVolume: (volume) => dispatch({ type: 'SET_VOLUME', volume }),
       setWaterTargetGlasses: (target) => dispatch({ type: 'SET_WATER_TARGET_GLASSES', target }),
       addBodyMeasurements: (entry) => dispatch({ type: 'ADD_BODY_MEASUREMENTS', entry }),
       removeBodyMeasurements: (date) => dispatch({ type: 'REMOVE_BODY_MEASUREMENTS', date }),
       toggleFavoriteExercise: (templateId) => dispatch({ type: 'TOGGLE_FAVORITE_EXERCISE', templateId }),
       setWeeklyTargetDays: (target) => dispatch({ type: 'SET_WEEKLY_TARGET_DAYS', target }),
       setLanguage: (language) => dispatch({ type: 'SET_LANGUAGE', language }),
      }),
    [state, level, statsList, todayQuests],
  )

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}

// oxlint-disable-next-line react/only-export-components
export function useGame(): GameContextValue {
  const ctx = useContext(GameContext)
  if (!ctx) throw new Error('useGame must be used within GameProvider')
  return ctx
}

function playSoundsForEvents(events: GameEvent[], enabled: boolean) {
  if (!enabled) return
  const hasLevelUp = events.some((e) => e.type === 'levelup')
  const hasBossWin = events.some((e) => e.type === 'bossDefeated')
  const hasBossWeek = events.some((e) => e.type === 'achievement' && e.achievementId === 'boss_week')
  const hasAchievement = events.some((e) => e.type === 'achievement')
  if (hasLevelUp || hasBossWin || hasBossWeek) void playLevelUp()
  else if (hasAchievement) void playAchievement()
  else if (events.some((e) => e.type === 'dayComplete')) void playAchievement()
  else if (events.some((e) => e.type === 'dayPartial')) void playQuest()
}