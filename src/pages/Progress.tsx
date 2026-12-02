import { useGame } from '../state/GameContext'
import { levelInfo, powerScore } from '../game/leveling'
import { lastNDays } from '../game/dates'
import { summarizeActivity } from '../game/analytics'
import { BarChart3, Printer } from '../components/Glyphs'
import { WeeklyActivityPanel } from '../components/progress/WeeklyActivityPanel'
import { ActivityCalendar } from '../components/progress/ActivityCalendar'
import { ActivityMap } from '../components/progress/ActivityMap'
import { TrainingBalance } from '../components/progress/TrainingBalance'
import { RecordsPanel } from '../components/progress/RecordsPanel'
import { ExerciseFrequencyPanel } from '../components/progress/ExerciseFrequencyPanel'
import { CareerPanel } from '../components/progress/CareerPanel'
import { WeightSection } from '../components/progress/WeightSection'
import { HydrationSection } from '../components/progress/HydrationSection'
import { BodyMeasurementsSection } from '../components/progress/BodyMeasurementsSection'
import { NotesJournal } from '../components/progress/NotesJournal'
import { QuestHistoryLog } from '../components/progress/QuestHistoryLog'
import { ProgressSummary } from '../components/progress/ProgressSummary'

export function Progress() {
  const { state, addBodyMeasurements, removeBodyMeasurements } = useGame()
  const level = levelInfo(state.totalXp)
  const recent = summarizeActivity(state.questsByDate, lastNDays(14, state.currentDate))
  const weeklyTarget = state.settings.weeklyTargetDays ?? 4

  return (
    <>
      <div className="progress-head">
        <div>
          <h1 className="page-title progress-head-title">
            <BarChart3 size={24} strokeWidth={1.6} /> Прогрес
          </h1>
          <p className="page-sub progress-head-sub">Статистика твого шляху до дисципліни</p>
        </div>
        <div className="progress-actions">
          <button type="button" className="btn btn-sm" onClick={() => window.print()}>
            <Printer size={14} /> Друк звіту
          </button>
        </div>
      </div>

      <div className="grid-stats section-mb">
        <div className="kpi">
          <div className="kpi-value">{state.streak}</div>
          <div className="kpi-label">Серія (днів)</div>
        </div>
        <div className="kpi">
          <div className="kpi-value">{state.bestStreak}</div>
          <div className="kpi-label">Рекорд</div>
        </div>
        <div className="kpi">
          <div className="kpi-value">{state.totalQuestsDone}</div>
          <div className="kpi-label">Квестів виконано</div>
        </div>
        <div className="kpi">
          <div className="kpi-value">{powerScore(state)}</div>
          <div className="kpi-label">Сила персонажа</div>
        </div>
        <div className="kpi">
          <div className="kpi-value">{recent.perfectDays}</div>
          <div className="kpi-label">Ідеальних днів (14 дн)</div>
        </div>
      </div>

      <WeeklyActivityPanel
        questsByDate={state.questsByDate}
        currentDate={state.currentDate}
        weeklyTarget={weeklyTarget}
      />
      <ActivityCalendar questsByDate={state.questsByDate} currentDate={state.currentDate} />
      <ActivityMap questsByDate={state.questsByDate} currentDate={state.currentDate} />
      <TrainingBalance
        questsByDate={state.questsByDate}
        perCategoryDone={state.perCategoryDone}
      />
      <RecordsPanel questsByDate={state.questsByDate} bestStreak={state.bestStreak} />
      <ExerciseFrequencyPanel questsByDate={state.questsByDate} />
      <CareerPanel level={level} />
      <WeightSection history={state.weightHistory} profile={state.profile} />
      <HydrationSection
        waterByDate={state.waterByDate}
        targetGlasses={state.settings.waterTargetGlasses ?? 8}
      />
      <BodyMeasurementsSection
        measurements={state.bodyMeasurements}
        currentDate={state.currentDate}
        onAdd={addBodyMeasurements}
        onRemove={removeBodyMeasurements}
      />
      <NotesJournal notesByDate={state.notesByDate} currentDate={state.currentDate} />
      <QuestHistoryLog questsByDate={state.questsByDate} />
      <ProgressSummary
        totalXp={state.totalXp}
        daysCounted={state.daysCounted}
        streak={state.streak}
        questsByDate={state.questsByDate}
      />
    </>
  )
}
