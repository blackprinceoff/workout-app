import { Shield, Trophy } from '../Glyphs'
import { categoryBalance, muscleBalance } from '../../game/analytics'
import type { DailyQuest, QuestCategory } from '../../game/types'

interface TrainingBalanceProps {
  questsByDate: Record<string, DailyQuest[]>
  perCategoryDone: Record<QuestCategory, number>
}

export function TrainingBalance({ questsByDate, perCategoryDone }: TrainingBalanceProps) {
  const muscles = muscleBalance(questsByDate)
  const categories = categoryBalance(perCategoryDone)

  return (
    <>
      <div className="panel section-mb">
        <div className="panel-title">
          <Shield size={16} /> Баланс м'язових груп
        </div>
        <p className="progress-note">
          Розподіл виконаних силових вправ за групами м'язів (руки/плечі, ноги, спина/кор).
        </p>
        <div className="progress-stat-grid progress-stat-grid-3 progress-stat-grid-tight">
          <div className="progress-stat">
            <div className="progress-stat-value">{muscles.counts.push}</div>
            <div className="progress-stat-label">Руки / плечі</div>
          </div>
          <div className="progress-stat">
            <div className="progress-stat-value">{muscles.counts.leg}</div>
            <div className="progress-stat-label">Ноги</div>
          </div>
          <div className="progress-stat">
            <div className="progress-stat-value">{muscles.counts.core}</div>
            <div className="progress-stat-label">Спина / кор</div>
          </div>
        </div>
        <div className="progress-muscle-bar">
          <div
            className="progress-muscle-push"
            style={{ width: `${muscles.shares.push}%` }}
            title={`Push: ${muscles.counts.push}`}
          />
          <div
            className="progress-muscle-leg"
            style={{ width: `${muscles.shares.leg}%` }}
            title={`Leg: ${muscles.counts.leg}`}
          />
          <div
            className="progress-muscle-core"
            style={{ width: `${muscles.shares.core}%` }}
            title={`Core: ${muscles.counts.core}`}
          />
        </div>
      </div>

      <div className="panel section-mb">
        <div className="panel-title">
          <Trophy size={16} /> Квести за категоріями
        </div>
        <p className="progress-note">
          Загальна кількість виконаних квестів за типами активності.
        </p>
        <div className="progress-stack">
          {categories.map((row) => (
            <div key={row.category} className="progress-breakdown-row">
              <div className="progress-breakdown-head">
                <span>{row.label}</span>
                <span className="progress-muted">
                  {row.count} ({row.pct}%)
                </span>
              </div>
              <div className="progress-bar">
                <div className="progress-bar-fill" style={{ width: `${row.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
