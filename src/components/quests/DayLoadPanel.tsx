import { DAY_KIND_LABEL, INTENSITY_FACTOR, INTENSITY_LABEL } from '../../game/constants'
import type { DayKind, Intensity } from '../../game/types'
import { Target } from '../Glyphs'

const INTENSITIES: Intensity[] = ['light', 'normal', 'intense']

interface DayLoadPanelProps {
  kind: DayKind
  load: number
  warm: number
  multipliers: { streak: number; habit: number; total: number }
  intensity: Intensity
  hasProgress: boolean
  onIntensity: (intensity: Intensity) => void
}

export function DayLoadPanel({
  kind,
  load,
  warm,
  multipliers,
  intensity,
  hasProgress,
  onIntensity,
}: DayLoadPanelProps) {
  return (
    <div className="panel quest-panel section-mb">
      <div className="quest-day-row">
        <div className="quest-day-info">
          <span className="quest-day-icon">
            <Target size={18} aria-hidden="true" />
          </span>
          <div>
            <div className="settings-label quest-day-title">{DAY_KIND_LABEL[kind]}</div>
            <div className="settings-hint">
              Навантаження дня ×{load.toFixed(2)}
              {warm < 1 && ` (цикл ×${warm} — розігрів, повний вплив з рівня 7)`}
            </div>
            <div className="settings-hint">
              Множник XP ×{multipliers.total.toFixed(2)} (серія ×{multipliers.streak.toFixed(2)} · звичка ×
              {multipliers.habit.toFixed(2)})
            </div>
          </div>
        </div>
        <div className="seg" aria-label="Інтенсивність дня">
          {INTENSITIES.map((value) => (
            <button
              key={value}
              type="button"
              className={intensity === value ? 'active' : ''}
              disabled={hasProgress}
              aria-pressed={intensity === value}
              onClick={() => onIntensity(value)}
            >
              {INTENSITY_LABEL[value]} ×{INTENSITY_FACTOR[value]}
            </button>
          ))}
        </div>
      </div>
      {hasProgress && (
        <div className="settings-hint quest-hint-tight">
          Інтенсивність закрита — декілька квестів уже виконано. Повернеться завтра.
        </div>
      )}
    </div>
  )
}
