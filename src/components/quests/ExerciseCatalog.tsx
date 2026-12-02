import { useState } from 'react'
import { CATEGORY_LABELS } from '../../game/constants'
import { QUEST_CATEGORIES, filterQuestTemplates } from '../../game/questBoard'
import { QUEST_TEMPLATES } from '../../game/quests'
import type { QuestCategory } from '../../game/types'
import { Check, Dumbbell, X } from '../Glyphs'

interface ExerciseCatalogProps {
  level: number
  onClose: () => void
}

export function ExerciseCatalog({ level, onClose }: ExerciseCatalogProps) {
  const [category, setCategory] = useState<QuestCategory | 'all'>('all')
  const [search, setSearch] = useState('')
  const templates = filterQuestTemplates(QUEST_TEMPLATES, category, search)

  return (
    <div className="overlay" onClick={onClose}>
      <div
        className="modal quest-catalog"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Енциклопедія вправ"
      >
        <div className="quest-catalog-head">
          <div className="quest-catalog-title">
            <Dumbbell size={20} aria-hidden="true" /> Енциклопедія вправ ({QUEST_TEMPLATES.length})
          </div>
          <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Закрити">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <p className="quest-catalog-intro">
          Усі вправи та варіанти, які зустрічаються у FitQuest. З твоїм рівнем ({level}) розблоковані
          відповідні варіації.
        </p>

        <div className="quest-catalog-filters">
          <input
            type="text"
            placeholder="Пошук вправи..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Пошук вправи"
            className="quest-board-search"
          />
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value as QuestCategory | 'all')}
            aria-label="Категорія вправ"
            className="quest-board-select"
          >
            <option value="all">Усі категорії</option>
            {QUEST_CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {CATEGORY_LABELS[value]}
              </option>
            ))}
          </select>
        </div>

        <div className="quest-catalog-list">
          {templates.map((template) => (
            <div key={template.id} className="quest-catalog-item">
              <div className="quest-catalog-item-head">
                <span className="quest-catalog-name">{template.title}</span>
                <div className="quest-catalog-meta">
                  <span>{CATEGORY_LABELS[template.category]}</span>
                  <span>·</span>
                  <span className="quest-catalog-xp">+{template.baseXp} XP</span>
                </div>
              </div>
              {template.muscle && (
                <div className="quest-catalog-group">
                  Група м'язів:{' '}
                  <strong>
                    {template.muscle === 'push'
                      ? 'Руки/плечі'
                      : template.muscle === 'leg'
                        ? 'Ноги'
                        : 'Спина/кор'}
                  </strong>
                </div>
              )}
              <div className="quest-catalog-group">Варіанти виконання за рівнем:</div>
              <div className="quest-catalog-variants">
                {template.variants.map((variant) => {
                  const unlocked = level >= variant.minLevel
                  return (
                    <div
                      key={`${variant.minLevel}-${variant.title}`}
                      className={`quest-catalog-variant ${unlocked ? 'unlocked' : ''}`}
                    >
                      <div>
                        <span className="quest-catalog-variant-title">
                          {variant.minLevel} р. — {variant.title}
                        </span>
                        {variant.note && (
                          <span className="quest-catalog-variant-note">({variant.note})</span>
                        )}
                      </div>
                      <div>
                        {unlocked ? (
                          <span className="quest-catalog-status is-unlocked">
                            <Check size={11} aria-hidden="true" /> Доступно
                          </span>
                        ) : (
                          <span className="quest-catalog-status">
                            ще {variant.minLevel - level} рівнів
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="quest-catalog-foot">
          <button type="button" className="btn btn-gold btn-sm" onClick={onClose}>
            Закрити
          </button>
        </div>
      </div>
    </div>
  )
}
