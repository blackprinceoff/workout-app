import { Check, Flame, Trophy } from '../Glyphs'
import { personalRecords, streakMilestones } from '../../game/analytics'
import type { DailyQuest } from '../../game/types'

interface RecordsPanelProps {
  questsByDate: Record<string, DailyQuest[]>
  bestStreak: number
}

export function RecordsPanel({ questsByDate, bestStreak }: RecordsPanelProps) {
  const records = personalRecords(questsByDate)
  const milestones = streakMilestones(bestStreak)

  return (
    <>
      <div className="panel section-mb">
        <div className="panel-title">
          <Trophy size={16} /> Особисті рекорди
        </div>
        <p className="progress-note">Твої найкращі досягнення за весь час тренувань у FitQuest.</p>
        <div className="progress-stat-grid progress-stat-grid-2">
          <div className="progress-stat">
            <div className="progress-stat-label">Макс. квестів за день</div>
            <div className="progress-stat-value">{records.maxQuests}</div>
          </div>
          <div className="progress-stat">
            <div className="progress-stat-label">Макс. XP за день</div>
            <div className="progress-stat-value">{records.maxXp}</div>
          </div>
          <div className="progress-stat">
            <div className="progress-stat-label">Активних днів</div>
            <div className="progress-stat-value">{records.activeDays}</div>
          </div>
          <div className="progress-stat">
            <div className="progress-stat-label">Рекорд серії</div>
            <div className="progress-stat-value">{bestStreak} дн.</div>
          </div>
        </div>
      </div>

      <div className="panel section-mb">
        <div className="panel-title">
          <Flame size={16} /> Віхи серії
        </div>
        <p className="progress-note">
          Прогрес розблокування ключових віх серії тренувань. Твій рекорд:{' '}
          <strong className="progress-gold-text">{bestStreak} дн.</strong>
        </p>
        <div className="progress-stack">
          {milestones.map((milestone) => (
            <div
              key={milestone.days}
              className={`progress-milestone ${milestone.unlocked ? 'is-unlocked' : ''}`}
            >
              <div className="progress-milestone-head">
                <span className="progress-milestone-title">
                  {milestone.days} дн. — {milestone.title}
                </span>
                <span
                  className={`progress-milestone-status ${
                    milestone.unlocked ? 'tone-good' : 'progress-muted'
                  }`}
                >
                  {milestone.unlocked ? (
                    <>
                      <Check size={12} /> Досягнуто
                    </>
                  ) : (
                    `${bestStreak}/${milestone.days} (${milestone.progressPct}%)`
                  )}
                </span>
              </div>
              {!milestone.unlocked && (
                <div className="progress-bar progress-bar-thin">
                  <div
                    className="progress-bar-fill"
                    style={{ width: `${milestone.progressPct}%` }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
