import { useGame } from '../../state/GameContext'
import { clampWaterGlasses, glassesToLiters } from '../../game/questBoard'
import { playAchievement } from '../../utils/sound'
import { Droplets, GlassWater } from '../Glyphs'

export function QuestsWaterWidget() {
  const { state, setWater } = useGame()
  const waterCount = state.waterByDate[state.currentDate] ?? 0
  const target = state.settings.waterTargetGlasses ?? 8
  const slots = Math.max(target, waterCount, 8)

  const updateWaterCount = (next: number) => {
    const clamped = clampWaterGlasses(next)
    if (waterCount < target && clamped >= target && state.settings.sound) {
      void playAchievement()
    }
    setWater(clamped)
  }

  return (
    <div className="panel quest-panel section-mb">
      <div className="quest-timer-head">
        <div className="quest-timer-title">
          <Droplets size={16} aria-hidden="true" /> Гідратація під час тренування
        </div>
        <div className="quest-water-meta">
          {waterCount} / {target} скл. ({glassesToLiters(waterCount)} л)
        </div>
      </div>
      <div className="quest-water-row">
        {Array.from({ length: slots }).map((_, index) => {
          const filled = index < waterCount
          return (
            <button
              key={index}
              type="button"
              className={`quest-water-glass ${filled ? 'filled' : ''}`}
              onClick={() => updateWaterCount(filled ? index : index + 1)}
              title={`Склянка ${index + 1} (250 мл)`}
              aria-label={`Склянка ${index + 1} (250 мл)`}
            >
              <GlassWater size={14} aria-hidden="true" />
            </button>
          )
        })}
        <div className="quest-water-actions">
          <button
            type="button"
            className="btn btn-sm quest-ghost"
            onClick={() => updateWaterCount(waterCount + 1)}
          >
            +250мл
          </button>
          <button
            type="button"
            className="btn btn-sm btn-gold"
            onClick={() => updateWaterCount(waterCount + 2)}
          >
            +500мл
          </button>
        </div>
      </div>
    </div>
  )
}
