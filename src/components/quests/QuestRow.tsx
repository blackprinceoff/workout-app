import type { DailyQuest } from '../../game/types'
import { CATEGORY_LABELS } from '../../game/constants'
import { CategoryGlyph, Check, RefreshCw, StatGlyph, X } from '../Glyphs'

interface QuestRowProps {
  quest: DailyQuest
  onToggle: (id: string) => void
  onSwap: (id: string) => void
  canSwap: boolean
  onDeleteCustom?: (id: string) => void
}

export function QuestRow({ quest, onToggle, onSwap, canSwap, onDeleteCustom }: QuestRowProps) {
  return (
    <div className={`quest-card ${quest.done ? 'done' : ''}`}>
      <button
        type="button"
        className="quest-check"
        onClick={() => onToggle(quest.id)}
        aria-label={quest.done ? 'Скасувати' : 'Виконати'}
      >
        <Check size={18} strokeWidth={3.2} style={{ display: quest.done ? 'block' : 'none' }} />
      </button>
      <div className="quest-main">
        <div className="quest-title-row">
          <span className="quest-title">{quest.title}</span>
          <span className="quest-cat">
            <CategoryGlyph category={quest.category} /> {CATEGORY_LABELS[quest.category]}
          </span>
          {quest.main && <span className="quest-cat quest-cat-main">основний</span>}
          {quest.templateId === 'custom' && <span className="quest-cat quest-cat-custom">власний</span>}
        </div>
        <div className="quest-desc">{quest.description}</div>
      </div>
      <div className="quest-meta">
        <div className="quest-xp">
          +{quest.xp} XP
          {quest.stat ? (
            <span>
              {' · '}
              <StatGlyph stat={quest.stat} />
            </span>
          ) : null}
        </div>
        <div className="pips">
          {[1, 2, 3].map((n) => (
            <span key={n} className={`pip ${n <= quest.difficulty ? 'on' : ''}`} />
          ))}
        </div>
        {canSwap && (
          <button
            type="button"
            className="quest-swap"
            onClick={() => onSwap(quest.id)}
            title="Замінити вправу"
            aria-label="Замінити вправу"
          >
            <RefreshCw size={14} />
          </button>
        )}
        {quest.templateId === 'custom' && !quest.done && onDeleteCustom && (
          <button
            type="button"
            className="quest-swap quest-delete"
            onClick={() => onDeleteCustom(quest.id)}
            title="Видалити власний квест"
            aria-label="Видалити власний квест"
          >
            <X size={14} />
          </button>
        )}
      </div>
    </div>
  )
}
