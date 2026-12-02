import { CalendarDays, TrendingUp } from '../Glyphs'
import {
  dayActivity,
  questHeatLevel,
  type HeatLevel,
} from '../../game/analytics'
import { formatUa, lastNDays, weekdayShort } from '../../game/dates'
import type { DailyQuest } from '../../game/types'

interface ActivityMapProps {
  questsByDate: Record<string, DailyQuest[]>
  currentDate: string
}

function mapTone(done: number, total: number): string {
  if (done >= 4 || (total > 0 && done === total)) return 'is-gold'
  if (done >= 2) return 'is-gold-dim'
  if (done === 1) return 'is-raised'
  return 'is-empty'
}

export function ActivityMap({ questsByDate, currentDate }: ActivityMapProps) {
  const days14 = lastNDays(14, currentDate)
  const days30 = lastNDays(30, currentDate)
  const days35 = lastNDays(35, currentDate)
  const doneOn = (date: string) => dayActivity(questsByDate, date).done
  const maxPerDay = Math.max(5, ...days14.map(doneOn))

  return (
    <>
      <div className="grid-2 section-mb">
        <div className="panel">
          <div className="panel-title">
            <CalendarDays size={16} /> Останні 35 днів
          </div>
          <p className="progress-note">
            Клітинка = кількість квестів за день. Золота — найкращі дні.
          </p>
          <div className="heatmap-grid">
            {days35.map((date) => {
              const done = doneOn(date)
              const level: HeatLevel = questHeatLevel(done)
              return (
                <div
                  key={date}
                  className={`heat-cell ${level} ${date === currentDate ? 'today' : ''}`}
                  title={`${weekdayShort(date)} ${date} · ${done} квестів`}
                >
                  {done > 0 ? done : ''}
                </div>
              )
            })}
          </div>
        </div>

        <div className="panel">
          <div className="panel-title">
            <TrendingUp size={16} /> Квестів за день (14 днів)
          </div>
          <div className="chart">
            {days14.map((date) => {
              const done = doneOn(date)
              return (
                <div className="chart-col" key={date}>
                  <div
                    className="chart-bar"
                    style={{ height: `${(done / maxPerDay) * 100}%` }}
                    title={`${date}: ${done}`}
                  />
                  <div className="chart-label">
                    {new Date(`${date}T00:00:00`).toLocaleDateString('uk-UA', {
                      day: '2-digit',
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="panel section-mb">
        <div className="panel-title">
          <CalendarDays size={16} /> Карта активності (останні 30 днів)
        </div>
        <p className="progress-note">Інтенсивність виконаних квестів за останній місяць.</p>
        <div className="progress-map-grid">
          {days30.map((date) => {
            const day = dayActivity(questsByDate, date)
            return (
              <div
                key={date}
                className={`progress-map-cell ${mapTone(day.done, day.total)}`}
                title={`${formatUa(date)}: виконано ${day.done}/${day.total} квестів`}
              >
                <div className="progress-map-day">{date.slice(8)}</div>
                <div className="progress-map-value">{day.done > 0 ? `${day.done}в` : '—'}</div>
              </div>
            )
          })}
        </div>
        <div className="progress-map-foot">
          <span>30 днів тому</span>
          <span>Сьогодні</span>
        </div>
      </div>
    </>
  )
}
