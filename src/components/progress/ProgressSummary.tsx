import { CalendarDays, Flame, Medal, Swords, Trophy, Zap } from '../Glyphs'
import { countMainQuests } from '../../game/analytics'
import { buildQuestHistoryCsv } from '../../game/reports'
import { downloadTextFile } from '../../utils/download'
import type { DailyQuest } from '../../game/types'

interface ProgressSummaryProps {
  totalXp: number
  daysCounted: number
  streak: number
  questsByDate: Record<string, DailyQuest[]>
}

export function ProgressSummary({
  totalXp,
  daysCounted,
  streak,
  questsByDate,
}: ProgressSummaryProps) {
  const exportQuests = () => {
    downloadTextFile(
      'fitquest-quests-history.csv',
      buildQuestHistoryCsv(questsByDate),
      'text/csv;charset=utf-8;',
    )
  }

  return (
    <div className="panel section-mb">
      <div className="panel-title">
        <Medal size={16} /> Підсумки
      </div>
      <div className="progress-summary-list">
        <div className="progress-inline">
          <CalendarDays size={15} className="progress-dim-icon" /> Днів на шляху:{' '}
          <strong>{daysCounted}</strong>
        </div>
        <div className="progress-inline">
          <Swords size={15} className="progress-dim-icon" /> Основних тренувань виконано:{' '}
          <strong>{countMainQuests(questsByDate)}</strong>
        </div>
        <div className="progress-inline">
          <Trophy size={15} className="progress-dim-icon" /> Загальний XP:{' '}
          <strong>{Math.floor(totalXp)}</strong>
        </div>
        <div className="progress-inline">
          <Zap size={15} className="progress-dim-icon" /> Спалено енергії:{' '}
          <strong>{Math.round(totalXp * 0.75)} ккал</strong>
        </div>
        <div className="progress-inline">
          <Flame size={15} className="progress-dim-icon" /> Поточна серія: <strong>{streak}</strong>
        </div>
      </div>
      <div className="progress-export-row progress-export-top">
        <button type="button" className="btn btn-sm btn-ghost" onClick={exportQuests}>
          Експорт історії квестів у CSV
        </button>
      </div>
    </div>
  )
}
