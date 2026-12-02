import { useState } from 'react'
import { Scale } from '../Glyphs'
import { sortWeightHistory, weightSnapshot, type SortOrder } from '../../game/analytics'
import { buildWeightHistoryCsv } from '../../game/reports'
import { downloadTextFile } from '../../utils/download'
import { formatUa } from '../../game/dates'
import type { PlayerProfile, WeightEntry } from '../../game/types'

interface WeightSectionProps {
  history: WeightEntry[]
  profile: Pick<PlayerProfile, 'heightCm' | 'age' | 'weightKg' | 'targetWeightKg'>
}

export function WeightSection({ history, profile }: WeightSectionProps) {
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')
  if (history.length === 0) return null

  const snapshot = weightSnapshot(history, profile)
  const sorted = sortWeightHistory(history, sortOrder)
  const chartEntries = history.slice(-14)
  const span = snapshot.maxWeight - snapshot.minWeight || 1

  const exportHistory = () => {
    downloadTextFile(
      'fitquest-weight-history.csv',
      buildWeightHistoryCsv(history),
      'text/csv;charset=utf-8;',
    )
  }

  return (
    <div className="panel section-mb">
      <div className="panel-title">
        <Scale size={16} /> Динаміка ваги тіла
      </div>
      <p className="progress-note">Історія вимірювань ваги ({history.length} записів).</p>
      <div className="progress-row progress-row-spaced">
        <span>
          Початкова: <strong>{history[0].valueKg} кг</strong> ({formatUa(history[0].date)})
        </span>
        <span>
          Поточна: <strong>{snapshot.latestWeight} кг</strong>
        </span>
        {snapshot.delta !== 0 && (
          <span
            className={snapshot.delta < 0 ? 'tone-good' : 'tone-danger'}
          >
            {snapshot.delta > 0 ? '+' : ''}
            {snapshot.delta.toFixed(1)} кг
          </span>
        )}
      </div>

      {history.length > 1 && (
        <div className="progress-weight-chart">
          {chartEntries.map((entry) => {
            const heightPct = Math.max(
              15,
              Math.min(100, ((entry.valueKg - snapshot.minWeight) / span) * 75 + 25),
            )
            return (
              <div key={entry.date} className="progress-weight-col">
                <div className="progress-weight-value">{entry.valueKg}</div>
                <div
                  className="progress-weight-bar"
                  style={{ height: `${heightPct}%` }}
                  title={`${formatUa(entry.date)}: ${entry.valueKg} кг`}
                />
                <div className="progress-weight-date">{entry.date.slice(5)}</div>
              </div>
            )
          })}
        </div>
      )}

      <div className="progress-inline-stats">
        <div>
          <div className="progress-stat-label">Мінімум</div>
          <strong>{snapshot.minWeight} кг</strong>
        </div>
        <div>
          <div className="progress-stat-label">Максимум</div>
          <strong>{snapshot.maxWeight} кг</strong>
        </div>
        <div>
          <div className="progress-stat-label">Середня</div>
          <strong>{snapshot.avgWeight} кг</strong>
        </div>
      </div>

      {snapshot.bmi && (
        <div className="progress-info-row">
          <span className="progress-muted">Індекс маси тіла (ІМТ):</span>
          <span>
            <strong>{snapshot.bmi.value}</strong>{' '}
            <span className={`tone-${snapshot.bmi.tone}`}>({snapshot.bmi.category})</span>
          </span>
        </div>
      )}

      {snapshot.energy && (
        <div className="progress-info-row">
          <span className="progress-muted">Енергообмін (BMR / TDEE):</span>
          <span>
            <strong>{snapshot.energy.bmr} ккал</strong>{' '}
            <span className="progress-muted">(база)</span> /{' '}
            <strong className="progress-gold-text">{snapshot.energy.tdee} ккал</strong>{' '}
            <span className="progress-muted">(норма)</span>
          </span>
        </div>
      )}

      {snapshot.targetWeight !== null && snapshot.toTargetKg !== null && (
        <div className="progress-info-row">
          <span className="progress-muted">Цільова вага:</span>
          <span>
            <strong>{snapshot.targetWeight} кг</strong>{' '}
            <span className="progress-muted">({snapshot.toTargetKg} кг до цілі)</span>
          </span>
        </div>
      )}

      <div className="progress-row progress-row-spaced">
        <span className="progress-card-meta">Історія вимірювань:</span>
        <button
          type="button"
          onClick={() => setSortOrder((order) => (order === 'desc' ? 'asc' : 'desc'))}
          className="btn btn-sm btn-ghost"
        >
          {sortOrder === 'desc' ? 'Спочатку новіші' : 'Спочатку старіші'}
        </button>
      </div>
      <div className="progress-scroll progress-scroll-short">
        {sorted.map((entry) => (
          <div key={entry.date} className="progress-history-row">
            <span>{formatUa(entry.date)}</span>
            <span>
              <strong className="progress-strong">{entry.valueKg}</strong> кг
              {entry.delta !== null && entry.delta !== 0 && (
                <span
                  className={`progress-delta ${
                    entry.delta < 0 ? 'tone-good' : 'tone-danger'
                  }`}
                >
                  {entry.delta > 0 ? '+' : ''}
                  {entry.delta.toFixed(1)}
                </span>
              )}
            </span>
          </div>
        ))}
      </div>
      <div className="progress-export-row">
        <button type="button" className="btn btn-sm btn-ghost" onClick={exportHistory}>
          Експорт історії ваги у CSV
        </button>
      </div>
    </div>
  )
}
