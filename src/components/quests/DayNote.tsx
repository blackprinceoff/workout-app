import { NotebookPen } from '../Glyphs'

const NOTE_PRESETS = [
  'Чудове тренування, повний заряд!',
  'Важкий день, але я впорався!',
  'Легкий день відновлення.',
  'Бадьорий і продуктивний день.',
]

interface DayNoteProps {
  note: string
  onChange: (note: string) => void
}

export function DayNote({ note, onChange }: DayNoteProps) {
  return (
    <div className="panel quest-panel section-mb">
      <div className="quest-panel-title">
        <NotebookPen size={14} aria-hidden="true" /> Нотатка дня / Самопочуття
      </div>
      <div className="quest-note-presets">
        {NOTE_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            className="btn btn-sm quest-preset"
            onClick={() => onChange(note ? `${note} ${preset}` : preset)}
          >
            {preset}
          </button>
        ))}
      </div>
      <textarea
        value={note}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Як пройшло тренування? Самопочуття, ваги, думки..."
        maxLength={300}
        className="quest-note-input"
      />
      <div className="settings-hint quest-hint-tight">Зберігається автоматично для цього дня.</div>
    </div>
  )
}
