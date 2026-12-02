import { useState } from 'react'
import { NotebookPen } from '../Glyphs'
import { filterNotes, notesArchive } from '../../game/analytics'
import { buildNotesTxt } from '../../game/reports'
import { downloadTextFile } from '../../utils/download'
import { formatUa } from '../../game/dates'

interface NotesJournalProps {
  notesByDate: Record<string, string>
  currentDate: string
}

export function NotesJournal({ notesByDate, currentDate }: NotesJournalProps) {
  const [search, setSearch] = useState('')
  const notes = notesArchive(notesByDate)
  if (notes.length === 0) return null

  const filtered = filterNotes(notes, search)

  const exportNotes = () => {
    downloadTextFile(
      `fitquest-daily-notes-${currentDate}.txt`,
      buildNotesTxt(notes),
    )
  }

  return (
    <div className="panel section-mb">
      <div className="panel-title progress-title-row">
        <span className="progress-title-label">
          <NotebookPen size={15} /> Журнал нотаток дня ({filtered.length}/{notes.length})
        </span>
        <input
          type="search"
          placeholder="Пошук у нотатках..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Пошук у нотатках"
          className="progress-search"
        />
      </div>
      <p className="progress-note">Архів записів самопочуття та рефлексії тренувань.</p>
      {filtered.length === 0 ? (
        <div className="progress-empty progress-empty-left">
          Нічого не знайдено за запитом "{search}".
        </div>
      ) : (
        <>
          <div className="progress-scroll progress-scroll-tall">
            {filtered.map(([date, text]) => (
              <div key={date} className="progress-card">
                <div className="progress-card-title">{formatUa(date)}</div>
                <div className="progress-note-text">{text}</div>
              </div>
            ))}
          </div>
          <div className="progress-export-row">
            <button type="button" className="btn btn-sm btn-ghost" onClick={exportNotes}>
              Експорт нотаток у TXT
            </button>
          </div>
        </>
      )}
    </div>
  )
}
