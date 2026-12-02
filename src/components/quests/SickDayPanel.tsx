interface SickDayPanelProps {
  marked: boolean
  tokensLeft: number
  hasProgress: boolean
  onToggle: () => void
}

export function SickDayPanel({ marked, tokensLeft, hasProgress, onToggle }: SickDayPanelProps) {
  return (
    <div className="panel quest-panel quest-sick-panel">
      <div className="quest-sick-row">
        <button
          type="button"
          className={`sick-toggle ${marked ? 'active' : ''}`}
          onClick={onToggle}
          disabled={!marked && (hasProgress || tokensLeft <= 0)}
          aria-pressed={marked}
        >
          {marked ? 'Скасувати запис «хворого дня»' : 'Позначити день «хворим»'}
        </button>
        <div className="settings-hint">
          {marked
            ? 'Завтра серія заморозиться, звичка −5 замість −10. Токен повернеться, якщо все ж потренуєшся.'
            : `Токенів: ${tokensLeft}/3 за 30 днів. Заморожує серію без згорання (звичка −5).`}
        </div>
      </div>
    </div>
  )
}
