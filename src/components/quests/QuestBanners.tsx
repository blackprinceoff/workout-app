import { useState } from 'react'
import { Flame, Shield, Sparkles } from '../Glyphs'

interface QuestBannersProps {
  missedYesterday: boolean
  allDone: boolean
  showNudge: boolean
  habit: number
}

export function QuestBanners({ missedYesterday, allDone, showNudge, habit }: QuestBannersProps) {
  const [dismissed, setDismissed] = useState(false)

  return (
    <>
      {missedYesterday && !dismissed && (
        <div className="nudge quest-miss-banner">
          <Flame size={18} color="var(--danger)" aria-hidden="true" />
          <span>
            <strong>Вчора день було пропущено.</strong> Серія згоріла, але новий день — це новий шанс.
            Навіть один квест сьогодні поверне тебе в ритм!
          </span>
          <button
            type="button"
            className="btn btn-sm quest-banner-dismiss"
            onClick={() => setDismissed(true)}
            aria-label="Зрозуміло"
          >
            Зрозуміло
          </button>
        </div>
      )}

      {allDone && (
        <div className="done-banner quest-complete-banner">
          <Sparkles size={18} aria-hidden="true" /> Усі квести виконано! День зараховано: +40 XP, вранці
          +5 до дисципліни
        </div>
      )}

      {showNudge && (
        <div className="nudge quest-nudge-banner">
          <Shield size={16} aria-hidden="true" />
          <span>
            Звичка {Math.round(habit)}/100. Навіть один основний квест дасть +5 вранці. Почни з
            перерви — і закрий день.
          </span>
        </div>
      )}
    </>
  )
}
