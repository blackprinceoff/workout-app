import type { MuscleGroup } from '../../game/types'

const SORE_OPTIONS: { key: MuscleGroup; label: string }[] = [
  { key: 'push', label: 'Руки/плечі' },
  { key: 'leg', label: 'Ноги' },
  { key: 'core', label: 'Спина/кор' },
]

interface BodyCheckInProps {
  soreGroups: MuscleGroup[]
  disabled: boolean
  onToggle: (group: MuscleGroup) => void
}

export function BodyCheckIn({ soreGroups, disabled, onToggle }: BodyCheckInProps) {
  return (
    <div className="panel quest-panel section-mb">
      <div className="quest-panel-title">Чек-ін: що сьогодні болить чи не в формі?</div>
      <div className="chips">
        {SORE_OPTIONS.map((option) => (
          <button
            key={option.key}
            type="button"
            className={`chip ${soreGroups.includes(option.key) ? 'active' : ''}`}
            disabled={disabled}
            aria-pressed={soreGroups.includes(option.key)}
            onClick={() => onToggle(option.key)}
          >
            {option.label}
          </button>
        ))}
      </div>
      <div className="settings-hint quest-hint-tight">
        Позначені групи автоматично виключаються з силових квестів сьогодні. Якщо болить усе — день
        стане легшим, у стилі відновлення. Позначення тримаються до кінця дня й скидаються наступного.
      </div>
    </div>
  )
}
