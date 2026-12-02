import { useGame } from '../state/GameContext'
import { NUDGE_HABIT_BELOW } from '../game/constants'
import { formatUa, shiftDateKey } from '../game/dates'
import { dayKindOf, effectiveLoad, warmFactor } from '../game/quests'
import { xpMultiplierParts } from '../game/leveling'
import type { MuscleGroup } from '../game/types'
import { ScrollText } from '../components/Glyphs'
import { DayLoadPanel } from '../components/quests/DayLoadPanel'
import { BodyCheckIn } from '../components/quests/BodyCheckIn'
import { RestTimer, TabataTimer, BreakTimer, ExerciseHoldTimer, WorkoutStopwatch } from '../components/quests/WorkoutTimers'
import { QuestsWaterWidget } from '../components/quests/QuestsWaterWidget'
import { DayNote } from '../components/quests/DayNote'
import { QuestBanners } from '../components/quests/QuestBanners'
import { QuestBoard } from '../components/quests/QuestBoard'
import { CustomQuestSection } from '../components/quests/CustomQuestSection'
import { SickDayPanel } from '../components/quests/SickDayPanel'

export function Quests() {
  const {
    state,
    todayQuests,
    completeQuest,
    undoQuest,
    setIntensity,
    markSickDay,
    sickTokensLeft,
    sickDayMarked,
    swapQuest,
    setSoreGroups,
    setNote,
    swapsLeft,
    level,
    addCustomQuest,
    deleteCustomQuest,
  } = useGame()

  const allDone = todayQuests.length > 0 && todayQuests.every((quest) => quest.done)
  const kind = dayKindOf(state.currentDate)
  const warm = warmFactor(level.level)
  const load = effectiveLoad(state.currentDate, state.dayIntensity, level.level)
  const mult = xpMultiplierParts(state.streak, state.habit)
  const hasProgress = todayQuests.some((quest) => quest.done)
  const currentNote = state.notesByDate[state.currentDate] || ''
  const isEvening = new Date().getHours() >= 18
  const showNudge = state.habit < NUDGE_HABIT_BELOW && !hasProgress && isEvening

  const yesterdayKey = shiftDateKey(state.currentDate, -1)
  const yesterdayQuests = state.questsByDate[yesterdayKey]
  const missedYesterday =
    Boolean(yesterdayQuests) &&
    yesterdayQuests.length > 0 &&
    !yesterdayQuests.some((quest) => quest.main && quest.done) &&
    !state.sickUsed.includes(yesterdayKey) &&
    !hasProgress

  const toggleSore = (key: MuscleGroup) => {
    const next = state.soreGroups.includes(key)
      ? state.soreGroups.filter((group) => group !== key)
      : [...state.soreGroups, key]
    setSoreGroups(next)
  }

  return (
    <>
      <h1 className="page-title">
        <ScrollText size={24} strokeWidth={1.6} aria-hidden="true" /> Квести дня
      </h1>
      <p className="page-sub">{formatUa(state.currentDate)} · виконавши всі, отримаєш бонус +40 XP</p>

      <DayLoadPanel
        kind={kind}
        load={load}
        warm={warm}
        multipliers={mult}
        intensity={state.dayIntensity}
        hasProgress={hasProgress}
        onIntensity={setIntensity}
      />

      <BodyCheckIn soreGroups={state.soreGroups} disabled={hasProgress} onToggle={toggleSore} />

      <RestTimer />
      <TabataTimer />
      <QuestsWaterWidget />
      <DayNote note={currentNote} onChange={setNote} />

      <QuestBanners
        missedYesterday={missedYesterday}
        allDone={allDone}
        showNudge={showNudge}
        habit={state.habit}
      />

      <QuestBoard
        quests={todayQuests}
        swapsLeft={swapsLeft}
        onComplete={completeQuest}
        onUndo={undoQuest}
        onSwap={swapQuest}
        onDeleteCustom={deleteCustomQuest}
      />

      <CustomQuestSection level={level.level} addCustomQuest={addCustomQuest} />

      <BreakTimer />
      <ExerciseHoldTimer />
      <WorkoutStopwatch />

      <SickDayPanel
        marked={sickDayMarked}
        tokensLeft={sickTokensLeft}
        hasProgress={hasProgress}
        onToggle={markSickDay}
      />

      <p className="empty-hint quest-footer-hint">
        Дисципліна росте на +5 за кожен завершений день, +2 за день чесного «мінімуму» (тільки
        перерви), і падає на −10 за повний прогул. Звичка формується за ~21 день. Рівні 1–2 — один
        підхід на вправу. Болить м'яз — познач у чек-іні або заміни вправу. Можеш скасувати квест,
        натиснувши на виконаний.
      </p>
    </>
  )
}
