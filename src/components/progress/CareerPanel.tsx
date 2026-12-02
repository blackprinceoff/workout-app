import { Check, Crown } from '../Glyphs'
import { CLASS_BY_LEVEL } from '../../game/constants'
import type { LevelInfo } from '../../game/types'

interface CareerPanelProps {
  level: LevelInfo
}

export function CareerPanel({ level }: CareerPanelProps) {
  return (
    <div className="panel section-mb">
      <div className="panel-title">
        <Crown size={16} /> Кар'єра героя (Класи)
      </div>
      <p className="progress-note">Етапи еволюції твого класу у FitQuest залежно від рівня.</p>
      <div className="progress-stack">
        {CLASS_BY_LEVEL.map((career) => {
          const next = CLASS_BY_LEVEL.find((item) => item.minLevel > career.minLevel)
          const unlocked = level.level >= career.minLevel
          const current = unlocked && (!next || level.level < next.minLevel)
          return (
            <div key={career.minLevel} className={`progress-class-row ${current ? 'is-current' : ''}`}>
              <div className="progress-inline">
                <span className="progress-class-level">{career.minLevel} р.</span>
                <span className={`progress-class-name ${unlocked ? '' : 'is-locked'}`}>
                  {career.name}
                </span>
              </div>
              <div>
                {current ? (
                  <span className="progress-badge">Поточний клас</span>
                ) : unlocked ? (
                  <span className="progress-class-status tone-good">
                    <Check size={11} /> Відкрито
                  </span>
                ) : (
                  <span className="progress-class-status progress-muted">
                    {career.minLevel - level.level} рівнів до розблокування
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
