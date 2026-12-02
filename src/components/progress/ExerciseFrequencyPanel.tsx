import { CalendarDays, Medal } from '../Glyphs'
import { buildExerciseStatsCsv } from '../../game/reports'
import { exerciseStats, weekdayStats } from '../../game/analytics'
import { downloadTextFile } from '../../utils/download'
import { CATEGORY_LABELS } from '../../game/constants'
import type { DailyQuest } from '../../game/types'

interface ExerciseFrequencyPanelProps {
  questsByDate: Record<string, DailyQuest[]>
}

export function ExerciseFrequencyPanel({ questsByDate }: ExerciseFrequencyPanelProps) {
  const stats = exerciseStats(questsByDate)
  const top = stats.slice(0, 5)
  const weekdays = weekdayStats(questsByDate)

  const exportStats = () => {
    downloadTextFile(
      'fitquest-exercise-stats.csv',
      buildExerciseStatsCsv(stats),
      'text/csv;charset=utf-8;',
    )
  }

  return (
    <>
      <div className="panel section-mb">
        <div className="panel-title">
          <Medal size={16} /> Найчастіші вправи
        </div>
        <p className="progress-note">Топ вправ, які ти виконував найчастіше за весь час.</p>
        {top.length === 0 ? (
          <div className="progress-empty">Ще немає виконаних квестів. Почни тренування!</div>
        ) : (
          <>
            <div className="progress-stack">
              {top.map((exercise, index) => (
                <div key={exercise.title} className="progress-list-row">
                  <div className="progress-inline">
                    <span className={`progress-rank ${index === 0 ? 'is-first' : ''}`}>
                      #{index + 1}
                    </span>
                    <div>
                      <div className="progress-list-title">{exercise.title}</div>
                      <div className="progress-card-meta">
                        Категорія: {CATEGORY_LABELS[exercise.category]}
                      </div>
                    </div>
                  </div>
                  <div className="progress-list-side">
                    <div className="progress-gold-text">{exercise.count} разів</div>
                    <div className="progress-card-meta">+{Math.floor(exercise.totalXp)} XP</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="progress-export-row">
              <button type="button" className="btn btn-sm btn-ghost" onClick={exportStats}>
                Експорт статистики вправ у CSV
              </button>
            </div>
          </>
        )}
      </div>

      <div className="panel section-mb">
        <div className="panel-title">
          <CalendarDays size={16} /> Ефективність за днями тижня
        </div>
        <p className="progress-note">
          Середня кількість виконаних квестів за кожен день тижня. Найпродуктивніший день:{' '}
          <strong className="progress-gold-text">{weekdays.bestDayName}</strong>.
        </p>
        <div className="progress-weekday-chart">
          {weekdays.avgPerDay.map((value, index) => {
            const label = weekdays.labels[index]
            const isBest = value === Math.max(...weekdays.avgPerDay) && value > 0
            return (
              <div key={label} className="progress-weekday-col">
                <span className="progress-weekday-value">{value > 0 ? value : ''}</span>
                <div
                  className={`progress-weekday-bar ${isBest ? 'is-best' : ''}`}
                  style={{ height: `${Math.max(4, (value / weekdays.maxAvg) * 100)}%` }}
                  title={`${label}: сер. ${value} квестів`}
                />
                <span className="progress-weekday-label">{label}</span>
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}
