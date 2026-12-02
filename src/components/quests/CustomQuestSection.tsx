import { useState, type FormEvent } from 'react'
import { CATEGORY_LABELS } from '../../game/constants'
import {
  CUSTOM_QUEST_PRESETS,
  QUEST_CATEGORIES,
  TRAINING_ROUTINES,
} from '../../game/questBoard'
import { QUEST_TEMPLATES } from '../../game/quests'
import type { QuestCategory, StatKey } from '../../game/types'
import { Dumbbell } from '../Glyphs'
import { ExerciseCatalog } from './ExerciseCatalog'

const STAT_OPTIONS: { value: StatKey | ''; label: string }[] = [
  { value: 'strength', label: 'Сила (Strength)' },
  { value: 'endurance', label: 'Витривалість (Endurance)' },
  { value: 'agility', label: 'Спритність (Agility)' },
  { value: '', label: 'Без атрибута' },
]

interface CustomQuestSectionProps {
  level: number
  addCustomQuest: (title: string, category: QuestCategory, xp: number, stat?: StatKey) => void
}

export function CustomQuestSection({ level, addCustomQuest }: CustomQuestSectionProps) {
  const [showForm, setShowForm] = useState(false)
  const [showCatalog, setShowCatalog] = useState(false)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<QuestCategory>('strength')
  const [xp, setXp] = useState(15)
  const [stat, setStat] = useState<StatKey | ''>('strength')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) return
    addCustomQuest(trimmed, category, Number(xp) || 15, stat || undefined)
    setTitle('')
    setShowForm(false)
  }

  const addPreset = (presetTitle: string, presetCategory: QuestCategory, presetXp: number, presetStat: StatKey) => {
    addCustomQuest(presetTitle, presetCategory, presetXp, presetStat)
    setShowForm(false)
  }

  const addRoutine = (index: number) => {
    for (const quest of TRAINING_ROUTINES[index].quests) {
      addCustomQuest(quest.title, quest.category, quest.xp, quest.stat)
    }
    setShowForm(false)
  }

  return (
    <div className="panel quest-panel quest-custom-section">
      {!showForm ? (
        <div className="quest-custom-launchers">
          <button
            type="button"
            className="btn btn-sm quest-custom-launch"
            onClick={() => setShowForm(true)}
          >
            + Додати власний квест на сьогодні
          </button>
          <button
            type="button"
            className="btn btn-sm quest-custom-launch"
            onClick={() => setShowCatalog(true)}
          >
            <Dumbbell size={16} aria-hidden="true" /> Каталог та енциклопедія вправ ({QUEST_TEMPLATES.length})
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="quest-custom-form">
          <div className="quest-panel-title">Швидкі шаблони власних квестів</div>
          <div className="quest-custom-grid">
            {CUSTOM_QUEST_PRESETS.map((preset) => (
              <button
                key={preset.title}
                type="button"
                className="btn btn-sm quest-preset"
                onClick={() => addPreset(preset.title, preset.category, preset.xp, preset.stat)}
              >
                + {preset.title} (+{preset.xp} XP)
              </button>
            ))}
          </div>
          <div className="quest-panel-title quest-form-gap">Готові комплекси тренувань (Рутини)</div>
          <div className="quest-custom-grid">
            {TRAINING_ROUTINES.map((routine, index) => (
              <button
                key={routine.name}
                type="button"
                className="btn btn-sm quest-preset"
                onClick={() => addRoutine(index)}
              >
                + {routine.name} ({routine.quests.length} впр.)
              </button>
            ))}
          </div>
          <div className="quest-panel-title quest-form-gap">Або створити власний квест вручну</div>
          <div className="field">
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Наприклад: 30 віджимань / Розтяжка"
              maxLength={40}
              required
            />
          </div>
          <div className="quest-custom-fields">
            <div className="field quest-custom-category">
              <label htmlFor="custom-quest-category">Категорія</label>
              <select
                id="custom-quest-category"
                value={category}
                onChange={(event) => setCategory(event.target.value as QuestCategory)}
                className="quest-board-select quest-select-full"
              >
                {QUEST_CATEGORIES.map((value) => (
                  <option key={value} value={value}>
                    {CATEGORY_LABELS[value]}
                  </option>
                ))}
              </select>
            </div>
            <div className="field quest-custom-xp">
              <label htmlFor="custom-quest-xp">XP</label>
              <input
                id="custom-quest-xp"
                type="number"
                min={5}
                max={50}
                value={xp}
                onChange={(event) => setXp(Number(event.target.value) || 15)}
              />
            </div>
            <div className="field quest-custom-stat">
              <label htmlFor="custom-quest-stat">Атрибут</label>
              <select
                id="custom-quest-stat"
                value={stat}
                onChange={(event) => setStat(event.target.value as StatKey | '')}
                className="quest-board-select quest-select-full"
              >
                {STAT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="quest-form-actions">
            <button type="button" className="btn btn-sm" onClick={() => setShowForm(false)}>
              Скасувати
            </button>
            <button type="submit" className="btn btn-gold btn-sm">
              Додати
            </button>
          </div>
        </form>
      )}
      {showCatalog && <ExerciseCatalog level={level} onClose={() => setShowCatalog(false)} />}
    </div>
  )
}
