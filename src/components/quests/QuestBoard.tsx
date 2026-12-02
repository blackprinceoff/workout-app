import { useMemo, useState } from 'react'
import type { DailyQuest, QuestCategory } from '../../game/types'
import { CATEGORY_LABELS, SWAPS_PER_DAY } from '../../game/constants'
import {
  QUEST_CATEGORIES,
  filterQuestList,
  type QuestSort,
  type QuestStatusFilter,
} from '../../game/questBoard'
import { QuestRow } from './QuestRow'

interface QuestBoardProps {
  quests: DailyQuest[]
  swapsLeft: number
  onComplete: (id: string) => void
  onUndo: (id: string) => void
  onSwap: (id: string) => void
  onDeleteCustom: (id: string) => void
}

export function QuestBoard({
  quests,
  swapsLeft,
  onComplete,
  onUndo,
  onSwap,
  onDeleteCustom,
}: QuestBoardProps) {
  const [category, setCategory] = useState<QuestCategory | 'all'>('all')
  const [status, setStatus] = useState<QuestStatusFilter>('all')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<QuestSort>('default')

  const visible = useMemo(
    () => filterQuestList(quests, { category, status, search, sort }),
    [quests, category, status, search, sort],
  )
  const activeCount = quests.filter((quest) => !quest.done).length
  const doneCount = quests.length - activeCount

  return (
    <>
      <div className="quest-board-toolbar">
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Пошук квестів за назвою чи описом..."
          aria-label="Пошук квестів"
          className="quest-board-search"
        />
        <select
          value={sort}
          onChange={(event) => setSort(event.target.value as QuestSort)}
          aria-label="Сортування квестів"
          className="quest-board-select"
        >
          <option value="default">Сортування: стандартне</option>
          <option value="xp-desc">За XP (від більших)</option>
          <option value="xp-asc">За XP (від менших)</option>
          <option value="difficulty">За складністю</option>
        </select>
      </div>

      <div className="chips quest-chips">
        <button
          type="button"
          className={`chip ${status === 'all' ? 'active' : ''}`}
          onClick={() => setStatus('all')}
        >
          Усі статуси
        </button>
        <button
          type="button"
          className={`chip ${status === 'active' ? 'active' : ''}`}
          onClick={() => setStatus('active')}
        >
          Активні ({activeCount})
        </button>
        <button
          type="button"
          className={`chip ${status === 'done' ? 'active' : ''}`}
          onClick={() => setStatus('done')}
        >
          Виконані ({doneCount})
        </button>
      </div>

      <div className="chips quest-chips quest-chips-wide">
        <button
          type="button"
          className={`chip ${category === 'all' ? 'active' : ''}`}
          onClick={() => setCategory('all')}
        >
          Усі ({quests.length})
        </button>
        {QUEST_CATEGORIES.map((value) => {
          const count = quests.filter((quest) => quest.category === value).length
          if (count === 0) return null
          return (
            <button
              key={value}
              type="button"
              className={`chip ${category === value ? 'active' : ''}`}
              onClick={() => setCategory(value)}
            >
              {CATEGORY_LABELS[value]} ({count})
            </button>
          )
        })}
      </div>

      <div className="panel pquest-list quest-list-panel">
        {visible.length === 0 ? (
          <div className="quest-list-empty">Немає квестів у цій категорії.</div>
        ) : (
          visible.map((quest) => (
            <QuestRow
              key={quest.id}
              quest={quest}
              onToggle={quest.done ? onUndo : onComplete}
              onSwap={onSwap}
              canSwap={!quest.done && swapsLeft > 0}
              onDeleteCustom={onDeleteCustom}
            />
          ))
        )}
        <div className="settings-hint quest-list-hint">
          Замінено вправ сьогодні: {SWAPS_PER_DAY - swapsLeft}/{SWAPS_PER_DAY} — заміна дає
          альтернативу з тієї ж групи чи легшої сім'ї (XP перераховується під нову вправу).
        </div>
      </div>
    </>
  )
}
