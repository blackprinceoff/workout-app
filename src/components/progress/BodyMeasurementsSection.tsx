import { useState, type FormEvent } from 'react'
import { Ruler, X } from '../Glyphs'
import { sortBodyMeasurements, type SortOrder } from '../../game/analytics'
import { buildBodyMeasurementsCsv } from '../../game/reports'
import { downloadTextFile } from '../../utils/download'
import { formatUa } from '../../game/dates'
import type { BodyMeasurementEntry } from '../../game/types'

interface BodyMeasurementsSectionProps {
  measurements: BodyMeasurementEntry[]
  currentDate: string
  onAdd: (entry: Omit<BodyMeasurementEntry, 'date'>) => void
  onRemove: (date: string) => void
}

interface MeasurementFields {
  chest: string
  waist: string
  hips: string
  arms: string
  thighs: string
}

const EMPTY_FIELDS: MeasurementFields = {
  chest: '',
  waist: '',
  hips: '',
  arms: '',
  thighs: '',
}

const FIELD_CONFIG: { key: keyof MeasurementFields; label: string }[] = [
  { key: 'chest', label: 'Груди' },
  { key: 'waist', label: 'Талія' },
  { key: 'hips', label: 'Стегна' },
  { key: 'arms', label: 'Руки' },
  { key: 'thighs', label: 'Ноги' },
]

function toOptionalNumber(value: string): number | undefined {
  if (!value.trim()) return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : undefined
}

export function BodyMeasurementsSection({
  measurements,
  currentDate,
  onAdd,
  onRemove,
}: BodyMeasurementsSectionProps) {
  const [fields, setFields] = useState<MeasurementFields>(EMPTY_FIELDS)
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')
  const sorted = sortBodyMeasurements(measurements, sortOrder)

  const handleSave = (event: FormEvent) => {
    event.preventDefault()
    onAdd({
      chest: toOptionalNumber(fields.chest),
      waist: toOptionalNumber(fields.waist),
      hips: toOptionalNumber(fields.hips),
      arms: toOptionalNumber(fields.arms),
      thighs: toOptionalNumber(fields.thighs),
    })
    setFields(EMPTY_FIELDS)
  }

  const exportMeasurements = () => {
    downloadTextFile(
      'fitquest-body-measurements.csv',
      buildBodyMeasurementsCsv(measurements),
      'text/csv;charset=utf-8;',
    )
  }

  return (
    <div className="panel section-mb">
      <div className="panel-title">
        <Ruler size={16} /> Вимірювання тіла (обхвати, см)
      </div>
      <p className="progress-note">
        Записуй параметри обхватів для відстеження прогресу трансформації тіла.
      </p>
      <form onSubmit={handleSave}>
        <div className="progress-form-grid">
          {FIELD_CONFIG.map((field) => (
            <div key={field.key} className="field">
              <label htmlFor={`measure-${field.key}`}>{field.label}</label>
              <input
                id={`measure-${field.key}`}
                type="number"
                step="0.5"
                placeholder="см"
                value={fields[field.key]}
                onChange={(event) =>
                  setFields((current) => ({ ...current, [field.key]: event.target.value }))
                }
              />
            </div>
          ))}
        </div>
        <button type="submit" className="btn btn-gold progress-form-submit">
          Зберегти заміри на сьогодні ({formatUa(currentDate)})
        </button>
      </form>

      {measurements.length === 0 ? (
        <div className="progress-empty progress-empty-left">
          Ще немає збережених замірів. Введи показники вище та натисни зберегти.
        </div>
      ) : (
        <>
          <div className="progress-row progress-row-spaced">
            <span className="progress-card-meta">Історія замірів:</span>
            <button
              type="button"
              onClick={() => setSortOrder((order) => (order === 'desc' ? 'asc' : 'desc'))}
              className="btn btn-sm btn-ghost"
            >
              {sortOrder === 'desc' ? 'Спочатку новіші' : 'Спочатку старіші'}
            </button>
          </div>
          <div className="progress-scroll">
            {sorted.map((entry) => (
              <div key={entry.date} className="progress-card progress-card-row">
                <div>
                  <div className="progress-card-title">{formatUa(entry.date)}</div>
                  <div className="progress-card-meta progress-inline">
                    {entry.chest !== undefined && (
                      <span>
                        Груди: <strong className="progress-strong">{entry.chest}</strong> см
                      </span>
                    )}
                    {entry.waist !== undefined && (
                      <span>
                        Талія: <strong className="progress-strong">{entry.waist}</strong> см
                      </span>
                    )}
                    {entry.hips !== undefined && (
                      <span>
                        Стегна: <strong className="progress-strong">{entry.hips}</strong> см
                      </span>
                    )}
                    {entry.arms !== undefined && (
                      <span>
                        Руки: <strong className="progress-strong">{entry.arms}</strong> см
                      </span>
                    )}
                    {entry.thighs !== undefined && (
                      <span>
                        Ноги: <strong className="progress-strong">{entry.thighs}</strong> см
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemove(entry.date)}
                  className="btn btn-sm btn-danger"
                  title="Видалити заміри"
                  aria-label="Видалити заміри"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
          <div className="progress-export-row">
            <button type="button" className="btn btn-sm btn-ghost" onClick={exportMeasurements}>
              Експорт замірів тіла у CSV
            </button>
          </div>
        </>
      )}
    </div>
  )
}
