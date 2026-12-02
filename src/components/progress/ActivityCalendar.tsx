import { useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Zap } from '../Glyphs'
import {
  MONTH_NAMES_UA,
  buildMonthGrid,
  dayActivity,
  questHeatLevel,
  summarizeMonth,
} from '../../game/analytics'
import { formatUa } from '../../game/dates'
import type { DailyQuest } from '../../game/types'

interface ActivityCalendarProps {
  questsByDate: Record<string, DailyQuest[]>
  currentDate: string
}

export function ActivityCalendar({ questsByDate, currentDate }: ActivityCalendarProps) {
  const [yearPart, monthPart] = currentDate.split('-').map(Number)
  const [selectedYear, setSelectedYear] = useState(yearPart)
  const [selectedMonth, setSelectedMonth] = useState(monthPart)
  const cells = buildMonthGrid(selectedYear, selectedMonth)
  const summary = summarizeMonth(questsByDate, cells)

  const moveMonth = (offset: number) => {
    const next = new Date(selectedYear, selectedMonth - 1 + offset, 1)
    setSelectedYear(next.getFullYear())
    setSelectedMonth(next.getMonth() + 1)
  }

  const resetMonth = () => {
    setSelectedYear(yearPart)
    setSelectedMonth(monthPart)
  }

  return (
    <>
      <div className="panel section-mb">
        <div className="panel-title progress-title-row">
          <span className="progress-title-label">
            <CalendarDays size={16} /> Календар активності ({MONTH_NAMES_UA[selectedMonth - 1]}{' '}
            {selectedYear})
          </span>
          <div className="progress-inline">
            <button
              type="button"
              onClick={() => moveMonth(-1)}
              className="btn btn-sm"
              aria-label="Попередній місяць"
            >
              <ChevronLeft size={14} />
            </button>
            <button type="button" onClick={resetMonth} className="btn btn-sm">
              Сьогодні
            </button>
            <button
              type="button"
              onClick={() => moveMonth(1)}
              className="btn btn-sm"
              aria-label="Наступний місяць"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
        <p className="progress-note">
          Календарна сітка місяця: інтенсивність виконання квестів за кожен день.
        </p>
        <div className="progress-calendar-weekdays">
          <span>Пн</span>
          <span>Вт</span>
          <span>Ср</span>
          <span>Чт</span>
          <span>Пт</span>
          <span>Сб</span>
          <span>Нд</span>
        </div>
        <div className="progress-calendar-grid">
          {cells.map((cell) => {
            const day = dayActivity(questsByDate, cell.dateStr)
            return (
              <div
                key={cell.dateStr}
                className={`heat-cell progress-calendar-cell ${questHeatLevel(day.done)} ${
                  cell.dateStr === currentDate ? 'today' : ''
                } ${cell.inMonth ? '' : 'is-outside'}`}
                title={`${formatUa(cell.dateStr)} · ${day.done} квестів`}
              >
                {cell.dayNum}
              </div>
            )
          })}
        </div>
      </div>

      <div className="panel section-mb">
        <div className="panel-title">
          <Zap size={16} /> Підсумок за {MONTH_NAMES_UA[selectedMonth - 1]} {selectedYear}
        </div>
        <p className="progress-note">Статистика тренувань та досягнень за обраний місяць.</p>
        <div className="progress-stat-grid progress-stat-grid-4">
          <div className="progress-stat">
            <div className="progress-stat-label">Активних днів</div>
            <div className="progress-stat-value">{summary.activeDays}</div>
          </div>
          <div className="progress-stat">
            <div className="progress-stat-label">Квестів</div>
            <div className="progress-stat-value">{summary.questsDone}</div>
          </div>
          <div className="progress-stat">
            <div className="progress-stat-label">XP зароблено</div>
            <div className="progress-stat-value">{summary.xpEarned}</div>
          </div>
          <div className="progress-stat">
            <div className="progress-stat-label">Енергія (ккал)</div>
            <div className="progress-stat-value">{summary.caloriesBurned}</div>
          </div>
        </div>
      </div>
    </>
  )
}
