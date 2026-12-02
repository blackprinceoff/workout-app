import { Crown, Flame, TrendingUp } from '../Glyphs'
import {
  dayActivity,
  dayHeatLevel,
  summarizeActivity,
  weekGoalSummary,
} from '../../game/analytics'
import { lastNDays, weekdayShort } from '../../game/dates'
import type { DailyQuest } from '../../game/types'

interface WeeklyActivityPanelProps {
  questsByDate: Record<string, DailyQuest[]>
  currentDate: string
  weeklyTarget: number
}

export function WeeklyActivityPanel({
  questsByDate,
  currentDate,
  weeklyTarget,
}: WeeklyActivityPanelProps) {
  const days = lastNDays(7, currentDate)
  const summary = summarizeActivity(questsByDate, days)
  const goal = weekGoalSummary(questsByDate, days, weeklyTarget)

  return (
    <>
      <div className="panel section-mb">
        <div className="panel-title">
          <Crown size={16} /> Бос тижня
        </div>
        <p className="progress-note">
          Сім днів без прогулів — і ти перемагаєш тижневого боса. Золота клітинка — повністю
          виконаний день.
        </p>
        <div className="progress-week">
          {days.map((date) => {
            const day = dayActivity(questsByDate, date)
            return (
              <div
                key={date}
                className={`heat-cell ${dayHeatLevel(day)} ${date === currentDate ? 'today' : ''}`}
                title={`${weekdayShort(date)} ${date} · ${day.done}/${day.total} квестів`}
              />
            )
          })}
        </div>
        <div className="settings-hint progress-week-foot">
          {summary.perfectDays === 7 ? (
            <span className="progress-gold-text">Бос переможений — тиждень без прогулів!</span>
          ) : (
            <>Переможних днів: {summary.perfectDays}/7</>
          )}
        </div>
      </div>

      <div className="panel section-mb">
        <div className="panel-title">
          <Flame size={16} /> Тижнева мета тренувань
        </div>
        <div className="progress-row progress-row-spaced">
          <span className="progress-muted">Активних днів за останні 7 днів:</span>
          <span className="progress-gold-text">
            {goal.activeDays} / {goal.targetDays} днів
          </span>
        </div>
        <div className="progress-track">
          <div
            className={`progress-fill ${goal.reached ? 'is-complete' : ''}`}
            style={{ width: `${goal.progressPct}%` }}
          />
        </div>
        <div className="progress-foot-note">
          {goal.reached
            ? 'Вітаємо! Тижневу мету тренувань досягнуто!'
            : `Ще ${goal.remainingDays} днів до виконання тижневої мети.`}
        </div>
      </div>

      <div className="panel section-mb">
        <div className="panel-title">
          <TrendingUp size={16} /> Підсумок останніх 7 днів
        </div>
        <p className="progress-note">Аналітика твоїх результатів за останній тиждень.</p>
        <div className="progress-stat-grid progress-stat-grid-4">
          <div className="progress-stat">
            <div className="progress-stat-label">XP за 7 днів</div>
            <div className="progress-stat-value">{summary.xpEarned}</div>
          </div>
          <div className="progress-stat">
            <div className="progress-stat-label">Сер. XP / день</div>
            <div className="progress-stat-value">{summary.avgXpPerDay}</div>
          </div>
          <div className="progress-stat">
            <div className="progress-stat-label">Квестів за 7 дн</div>
            <div className="progress-stat-value">{summary.questsDone}</div>
          </div>
          <div className="progress-stat">
            <div className="progress-stat-label">Активні дні</div>
            <div className="progress-stat-value">{summary.activeDays}/7</div>
          </div>
        </div>
      </div>
    </>
  )
}
