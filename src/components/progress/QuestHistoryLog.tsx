import { useState } from 'react'
import { Check, Swords } from '../Glyphs'
import {
  filterQuestArchive,
  questArchive,
  type QuestStatusFilter,
  type QuestTypeFilter,
} from '../../game/analytics'
import { CATEGORY_LABELS } from '../../game/constants'
import { formatUa } from '../../game/dates'
import type { DailyQuest, QuestCategory } from '../../game/types'

interface QuestHistoryLogProps {
  questsByDate: Record<string, DailyQuest[]>
}

export function QuestHistoryLog({ questsByDate }: QuestHistoryLogProps) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<QuestStatusFilter>('all')
  const [category, setCategory] = useState<QuestCategory | 'all'>('all')
  const [type, setType] = useState<QuestTypeFilter>('all')
  const archive = questArchive(questsByDate)
  const filtered = filterQuestArchive(archive, { status, category, type, search })

  return (
    <div className="panel section-mb">
      <div className="panel-title progress-title-row">
        <span className="progress-title-label">
          <Swords size={16} /> Історія квестів ({filtered.length}/{archive.length})
        </span>
        <div className="progress-filter-row">
          <input
            type="search"
            placeholder="Пошук квестів..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Пошук квестів"
            className="progress-search"
          />
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as QuestStatusFilter)}
            aria-label="Статус квестів"
            className="progress-select"
          >
            <option value="all">Усі статуси</option>
            <option value="done">Виконані</option>
            <option value="active">Активні</option>
          </select>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value as QuestCategory | 'all')}
            aria-label="Категорія квестів"
            className="progress-select"
          >
            <option value="all">Усі категорії</option>
            {(Object.keys(CATEGORY_LABELS) as QuestCategory[]).map((key) => (
              <option key={key} value={key}>
                {CATEGORY_LABELS[key]}
              </option>
            ))}
          </select>
          <select
            value={type}
            onChange={(event) => setType(event.target.value as QuestTypeFilter)}
            aria-label="Тип квестів"
            className="progress-select"
          >
            <option value="all">Усі типи</option>
            <option value="main">Основні</option>
            <option value="custom">Власні</option>
          </select>
        </div>
      </div>
      <p className="progress-note">
        Архів усіх квестів із можливістю пошуку за назвою, датою чи категорією.
      </p>
      {filtered.length === 0 ? (
        <div className="progress-empty">Не знайдено квестів за обраними фільтрами.</div>
      ) : (
        <div className="progress-scroll progress-scroll-archive">
          {filtered.slice(0, 100).map((quest, index) => (
            <div key={`${quest.date}-${index}-${quest.title}`} className="progress-list-row">
              <div>
                <div className="progress-inline progress-quest-meta">
                  <span className="progress-quest-date">{formatUa(quest.date)}</span>
                  <span className="progress-category-badge">{CATEGORY_LABELS[quest.category]}</span>
                </div>
                <div className="progress-list-title">{quest.title}</div>
              </div>
              <div className="progress-list-side">
                <div className="progress-gold-text">+{quest.xp} XP</div>
                <div className={`progress-card-meta ${quest.done ? 'tone-good' : ''}`}>
                  {quest.done ? (
                    <>
                      <Check size={11} /> Виконано
                    </>
                  ) : (
                    'Активний'
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
