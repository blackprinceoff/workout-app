import { Check, Droplets } from '../Glyphs'
import { hydrationSummary } from '../../game/analytics'
import { buildWaterHistoryCsv } from '../../game/reports'
import { downloadTextFile } from '../../utils/download'
import { formatUa } from '../../game/dates'

interface HydrationSectionProps {
  waterByDate: Record<string, number>
  targetGlasses: number
}

export function HydrationSection({ waterByDate, targetGlasses }: HydrationSectionProps) {
  const summary = hydrationSummary(waterByDate, targetGlasses)
  if (summary.entries.length === 0) return null

  const target = Math.max(1, targetGlasses)
  const exportHistory = () => {
    downloadTextFile(
      'fitquest-water-history.csv',
      buildWaterHistoryCsv(summary.entries),
      'text/csv;charset=utf-8;',
    )
  }

  return (
    <div className="panel section-mb">
      <div className="panel-title">
        <Droplets size={16} /> Статистика гідратації
      </div>
      <p className="progress-note">
        Споживання води за весь час тренувань (ціль — {target} склянок /{' '}
        {Math.round(target * 0.25 * 10) / 10} л на день).
      </p>
      <div className="progress-stat-grid progress-stat-grid-2">
        <div className="progress-stat progress-stat-left">
          <div className="progress-stat-label">Всього випито</div>
          <div className="progress-stat-value">
            {summary.totalGlasses} скл.{' '}
            <span className="progress-stat-note">
              ({Math.round(summary.totalGlasses * 0.25 * 10) / 10} л)
            </span>
          </div>
        </div>
        <div className="progress-stat progress-stat-left">
          <div className="progress-stat-label">Середнє на день</div>
          <div className="progress-stat-value">
            {summary.averageGlasses} скл.{' '}
            <span className="progress-stat-note">
              ({Math.round(summary.averageGlasses * 0.25 * 10) / 10} л)
            </span>
          </div>
        </div>
      </div>
      <div className="progress-scroll progress-scroll-short">
        {summary.entries.slice(0, 5).map(([date, count]) => (
          <div key={date} className="progress-history-row">
            <span>{formatUa(date)}</span>
            <span>
              <strong className={count >= target ? 'progress-gold-text' : 'progress-strong'}>
                {count}
              </strong>{' '}
              / {target} склянок
              {count >= target && (
                <span className="progress-delta tone-good">
                  <Check size={11} /> ціль
                </span>
              )}
            </span>
          </div>
        ))}
      </div>
      <div className="progress-export-row">
        <button type="button" className="btn btn-sm btn-ghost" onClick={exportHistory}>
          Експорт історії води у CSV
        </button>
      </div>
    </div>
  )
}
