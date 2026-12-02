import { useRef, useState } from 'react'
import { useGame } from '../state/GameContext'
import { formatUa } from '../game/dates'
import { levelInfo, powerScore } from '../game/leveling'
import { playAchievement } from '../utils/sound'
import {
  AtSign,
  Award,
  Bell,
  ClipboardList,
  Download,
  Link2,
  MessageCircle,
  Moon,
  Save,
  Scale,
  Settings as SettingsIcon,
  Sun,
  Upload,
  User,
  Volume2,
} from '../components/Glyphs'

export function Settings() {
  const {
    state,
    setName,
    updateProfile,
    addWeight,
    removeWeight,
    toggleSound,
    toggleNotifications,
    toggleTheme,
    setTargetWeight,
    setVolume,
    setWaterTargetGlasses,
    setWeeklyTargetDays,
    setLanguage,
    importState,
    resetGame,
    doExport,
    statsList,
  } = useGame()
  const fileRef = useRef<HTMLInputElement>(null)
  const [importError, setImportError] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [weightInput, setWeightInput] = useState(() => {
    const todayEntry = state.weightHistory.find((w) => w.date === state.currentDate)
    return String(todayEntry?.valueKg ?? state.weightHistory[state.weightHistory.length - 1]?.valueKg ?? state.profile.weightKg)
  })

  const handleSaveWeight = (e: React.FormEvent) => {
    e.preventDefault()
    const val = Number(weightInput)
    if (Number.isFinite(val) && val > 0) {
      addWeight(val)
      updateProfile(state.profile.age, state.profile.heightCm, val)
    }
  }

  const recent = state.weightHistory.slice(-6).reverse()

  const level = levelInfo(state.totalXp)
  const score = powerScore(state)
  const [copiedSummary, setCopiedSummary] = useState(false)

  const getSummaryText = () => {
    return [
      `FitQuest: ${state.profile.name} (${level.className}) — Рівень ${level.level}`,
      `Серія: ${state.streak} дн. (рекорд ${state.bestStreak})`,
      `Звичка: ${Math.round(state.habit)}/100 · Загалом XP: ${Math.floor(state.totalXp)}`,
      `Сила персонажа: ${score} · Квестів виконано: ${state.totalQuestsDone}`,
      ` «Шлях від дивана до легенди»`,
    ].join('\n')
  }

  const handleCopySummary = () => {
    navigator.clipboard.writeText(getSummaryText())
    setCopiedSummary(true)
    window.setTimeout(() => setCopiedSummary(false), 2000)
  }

  const handleShareTelegram = () => {
    const text = encodeURIComponent(getSummaryText())
    window.open(`https://t.me/share/url?url=${encodeURIComponent(window.location.origin)}&text=${text}`, '_blank')
  }

  const handleShareTwitter = () => {
    const text = encodeURIComponent(getSummaryText())
    window.open(`https://twitter.com/intent/tweet?text=${text}`, '_blank')
  }

  const handleWebShare = async () => {
    const text = getSummaryText()
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'FitQuest — Звіт Героя',
          text,
        })
        return
      } catch {
        // cancelled
      }
    }
    handleCopySummary()
  }

  const exportWeightCsv = () => {
    if (!state.weightHistory.length) return
    const rows = ['Дата,Вага (кг)']
    for (const w of state.weightHistory) {
      rows.push(`${w.date},${w.valueKg}`)
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'fitquest-weight-history.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const exportMarkdownReport = () => {
    const levelInfoObj = levelInfo(state.totalXp)
    const score = powerScore(state)
    const md = [
      `# FitQuest — Звіт Героя: ${state.profile.name}`,
      ``,
      `## Основні показники`,
      `- **Клас**: ${levelInfoObj.className} (Рівень ${levelInfoObj.level})`,
      `- **Загалом XP**: ${Math.floor(state.totalXp)}`,
      `- **Серія**: ${state.streak} дн. (рекорд: ${state.bestStreak} дн.)`,
      `- **Дисципліна**: ${Math.round(state.habit)}/100`,
      `- **Сила персонажа**: ${score}`,
      `- **Виконано квестів**: ${state.totalQuestsDone}`,
      `- **Днів у шляху**: ${state.daysCounted}`,
      ``,
      `## Характеристики`,
      ...statsList.map((s) => `- **${s.key}**: ${s.value}`),
      ``,
      `## Вага та тіло`,
      `- Поточна вага: ${state.profile.weightKg} кг (ціль: ${state.profile.targetWeightKg} кг)`,
      `- Записів ваги: ${state.weightHistory.length}`,
      `- Записів обхватів: ${state.bodyMeasurements.length}`,
      ``,
      `---`,
      `*Згенеровано у FitQuest — Шлях від дивана до легенди*`,
    ].join('\n')

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `fitquest-hero-report-${state.currentDate}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const exportWorkoutsAndAchievementsJson = () => {
    const data = {
      version: 1,
      exportedAt: state.currentDate,
      profile: {
        name: state.profile.name,
        level: levelInfo(state.totalXp).level,
        class: levelInfo(state.totalXp).className,
        totalXp: Math.floor(state.totalXp),
      },
      questsByDate: state.questsByDate,
      weightHistory: state.weightHistory,
      bodyMeasurements: state.bodyMeasurements,
      notesByDate: state.notesByDate,
      waterByDate: state.waterByDate,
      unlockedAchievements: state.unlockedAchievements,
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `fitquest-workouts-achievements-${state.currentDate}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const applyImport = async (file: File) => {
    const text = await file.text()
    const ok = importState(text)
    setImportError(!ok)
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <>
      <h1 className="page-title">
        <SettingsIcon size={24} strokeWidth={1.6} /> Налаштування
      </h1>
      <p className="page-sub">Герой, твій профіль та збереження</p>

      <div className="panel section-mb">
        <div className="panel-title">
          <User size={16} /> Про персонажа
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="profile-name">Ім'я</label>
            <input
              id="profile-name"
              value={state.profile.name}
              onChange={(e) => setName(e.target.value)}
              maxLength={24}
            />
          </div>
          <div className="field">
            <label htmlFor="profile-age">Вік</label>
            <input
              id="profile-age"
              type="number"
              value={state.profile.age}
              onChange={(e) =>
                updateProfile(
                  Number(e.target.value) || 0,
                  state.profile.heightCm,
                  state.profile.weightKg,
                )
              }
            />
          </div>
          <div className="field">
            <label htmlFor="profile-height">Зріст, см</label>
            <input
              id="profile-height"
              type="number"
              value={state.profile.heightCm}
              onChange={(e) =>
                updateProfile(
                  state.profile.age,
                  Number(e.target.value) || 0,
                  state.profile.weightKg,
                )
              }
            />
          </div>
          <div className="field">
            <label htmlFor="profile-weight">Вага, кг</label>
            <input
              id="profile-weight"
              type="number"
              value={state.profile.weightKg}
              onChange={(e) =>
                updateProfile(
                  state.profile.age,
                  state.profile.heightCm,
                  Number(e.target.value) || 0,
                )
              }
            />
          </div>
        </div>
      </div>

      <div className="panel section-mb">
        <div className="panel-title">
          <Scale size={16} /> Вага тіла
        </div>
        <div className="settings-row">
          <div>
            <div className="settings-label">Цільова вага</div>
            <div className="settings-hint">
              Встановіть бажану вагу для відстеження прогресу
            </div>
          </div>
        </div>
        <div className="form-grid" style={{ marginTop: 12 }}>
          <div className="field">
            <label htmlFor="target-weight">Цільова вага, кг</label>
            <input
              id="target-weight"
              type="number"
              min={30}
              max={400}
              step={0.1}
              value={state.profile.targetWeightKg}
              onChange={(e) => setTargetWeight(Number(e.target.value) || 0)}
            />
          </div>
        </div>

        <form onSubmit={handleSaveWeight} style={{ marginTop: 16, marginBottom: 16, borderTop: '1px solid var(--border-solid)', paddingTop: 14 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)', marginBottom: 8 }}>
            Записати вагу на сьогодні ({formatUa(state.currentDate)})
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
            <input
              type="number"
              step="0.1"
              min="30"
              max="400"
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              style={{ width: 120, padding: '6px 10px', borderRadius: 6, border: '1px solid var(--border-solid)', background: 'var(--surface-sub)', color: 'var(--text)', fontSize: 14 }}
            />
            <span style={{ fontSize: 13, color: 'var(--text-dim)' }}>кг</span>
            <button type="submit" className="btn btn-gold btn-sm">
              Зберегти вагу
            </button>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[-0.5, -0.1, +0.1, +0.5].map((delta) => (
              <button
                key={delta}
                type="button"
                className="btn btn-sm"
                style={{ background: 'var(--surface-sub)', color: 'var(--text)', border: '1px solid var(--border-solid)', fontSize: 12 }}
                onClick={() => {
                  const current = Number(weightInput) || state.profile.weightKg
                  const nextVal = Math.round((current + delta) * 10) / 10
                  setWeightInput(String(nextVal))
                  addWeight(nextVal)
                  updateProfile(state.profile.age, state.profile.heightCm, nextVal)
                }}
              >
                {delta > 0 ? `+${delta}` : delta} кг
              </button>
            ))}
          </div>
        </form>
        {recent.length > 0 && (
          <>
            <div style={{ marginTop: 8, display: 'grid', gap: 6 }}>
              {recent.map((w, i) => {
                const prev = state.weightHistory[state.weightHistory.length - 1 - i - 1]
                const delta = prev ? w.valueKg - prev.valueKg : null
                return (
                  <div
                    key={w.date}
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 14 }}
                  >
                    <span style={{ color: 'var(--text-dim)' }}>{formatUa(w.date)}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span>
                        <strong>{w.valueKg}</strong> кг
                        {delta !== null && delta !== 0 && (
                          <span
                            style={{
                              marginLeft: 8,
                              color: delta < 0 ? 'var(--good)' : 'var(--danger)',
                              fontSize: 12,
                            }}
                          >
                            {delta > 0 ? '+' : ''}
                            {delta.toFixed(1)}
                          </span>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeWeight(w.date)}
                        title="Видалити запис"
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-dim)',
                          cursor: 'pointer',
                          fontSize: 14,
                          padding: '0 4px',
                        }}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
            <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-sm"
                style={{ background: 'transparent', border: '1px solid var(--border-solid)', color: 'var(--text)' }}
                onClick={exportWeightCsv}
              >
                Експорт історії ваги у CSV
              </button>
            </div>
          </>
        )}
      </div>

      <div className="panel section-mb">
        <div className="panel-title">
          <Award size={16} /> Поділитися прогресом
        </div>
        <div className="settings-row" style={{ borderBottom: 'none', flexDirection: 'column', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <div className="settings-label">Звіт персонажа та соцмережі</div>
            <div className="settings-hint">Поділіться досягненнями у Telegram, X (Twitter) або скопіюйте у буфер обміну</div>
            {copiedSummary && (
              <div style={{ color: 'var(--good)', fontSize: 12, marginTop: 4 }}>
                Звіт скопійовано у буфер обміну!
              </div>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-gold btn-sm" onClick={handleCopySummary}>
              <ClipboardList size={14} /> Скопіювати звіт
            </button>
            <button className="btn btn-sm" style={{ background: 'var(--surface-sub)', border: '1px solid var(--border-solid)', color: 'var(--text)' }} onClick={handleShareTelegram}>
              <MessageCircle size={14} /> Telegram
            </button>
            <button className="btn btn-sm" style={{ background: 'var(--surface-sub)', border: '1px solid var(--border-solid)', color: 'var(--text)' }} onClick={handleShareTwitter}>
              <AtSign size={14} /> Twitter (X)
            </button>
            {typeof navigator !== 'undefined' && 'share' in navigator && (
              <button className="btn btn-sm" style={{ background: 'var(--surface-sub)', border: '1px solid var(--border-solid)', color: 'var(--text)' }} onClick={handleWebShare}>
                <Link2 size={14} /> Поділитись...
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="panel section-mb">
        <div className="panel-title">
          <Bell size={16} /> Сповіщення та звук
        </div>
        <div className="settings-row">
          <div>
            <div className="settings-label">Браузерні сповіщення</div>
            <div className="settings-hint">Нагадування про закінчення перерви та розминку</div>
          </div>
          <button
            type="button"
            className={`switch ${state.settings.notifications ? 'on' : ''}`}
            onClick={() => void toggleNotifications()}
            aria-label="Перемкнути сповіщення"
            aria-pressed={state.settings.notifications}
          />
        </div>
        <div className="settings-row" style={{ marginTop: 12 }}>
          <div>
            <div className="settings-label">Звукові ефекти</div>
            <div className="settings-hint">Фанфари та звуки при level-up і досягненнях</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: 'transparent', border: '1px solid var(--border-solid)', color: 'var(--text)' }}
              onClick={playAchievement}
              title="Перевірити звук"
            >
              <Volume2 size={14} /> Тест
            </button>
            <button
              type="button"
              className={`switch ${state.settings.sound ? 'on' : ''}`}
              onClick={toggleSound}
              aria-label="Перемкнути звук"
              aria-pressed={state.settings.sound}
            />
          </div>
        </div>
        {state.settings.sound && (
          <div className="settings-row" style={{ marginTop: 8, alignItems: 'center' }}>
            <div>
              <div className="settings-label" style={{ fontSize: 13 }}>Гучність звуку</div>
              <div className="settings-hint">Рівень гучності ефектів ({Math.round((state.settings.volume ?? 0.8) * 100)}%)</div>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={state.settings.volume ?? 0.8}
              onChange={(e) => setVolume(Number(e.target.value))}
              style={{ width: 120, accentColor: 'var(--gold)' }}
              aria-label="Гучність звуку"
            />
          </div>
        )}
        <div className="settings-row" style={{ marginTop: 12 }}>
          <div>
            <div className="settings-label">Ціль води на день (склянок)</div>
            <div className="settings-hint">Бажана кількість склянок (250 мл) щодня ({state.settings.waterTargetGlasses ?? 8} скл. / {Math.round((state.settings.waterTargetGlasses ?? 8) * 0.25 * 10) / 10} л)</div>
          </div>
          <input
            type="number"
            min="2"
            max="20"
            value={state.settings.waterTargetGlasses ?? 8}
            onChange={(e) => setWaterTargetGlasses(Number(e.target.value) || 8)}
            style={{ width: 80, padding: '6px 10px', borderRadius: 6, border: '1px solid var(--border-solid)', background: 'var(--surface-sub)', color: 'var(--text)', fontSize: 14, textAlign: 'center' }}
            aria-label="Ціль води на день"
          />
        </div>
        <div className="settings-row" style={{ marginTop: 12 }}>
          <div>
            <div className="settings-label">Тижнева мета тренувань (днів)</div>
            <div className="settings-hint">Бажана кількість активних днів тренувань на тиждень</div>
          </div>
          <input
            type="number"
            min="1"
            max="7"
            value={state.settings.weeklyTargetDays ?? 4}
            onChange={(e) => setWeeklyTargetDays(Number(e.target.value) || 4)}
            style={{ width: 80, padding: '6px 10px', borderRadius: 6, border: '1px solid var(--border-solid)', background: 'var(--surface-sub)', color: 'var(--text)', fontSize: 14, textAlign: 'center' }}
            aria-label="Тижнева мета тренувань"
          />
        </div>
        <div className="settings-row" style={{ marginTop: 12 }}>
          <div>
            <div className="settings-label">Мова інтерфейсу / Language</div>
            <div className="settings-hint">
              Поточна мова: {state.settings.language === 'en' ? 'English (EN)' : 'Українська (UA)'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={`btn btn-sm ${(!state.settings.language || state.settings.language === 'uk') ? 'btn-gold' : ''}`}
              style={state.settings.language === 'en' ? { background: 'var(--surface-sub)', color: 'var(--text)', border: '1px solid var(--border-solid)' } : undefined}
              onClick={() => setLanguage('uk')}
            >
              🇺🇦 UA
            </button>
            <button
              type="button"
              className={`btn btn-sm ${state.settings.language === 'en' ? 'btn-gold' : ''}`}
              style={state.settings.language !== 'en' ? { background: 'var(--surface-sub)', color: 'var(--text)', border: '1px solid var(--border-solid)' } : undefined}
              onClick={() => setLanguage('en')}
            >
              🇬🇧 EN
            </button>
          </div>
        </div>
        <div className="settings-row" style={{ marginTop: 12, borderBottom: 'none' }}>
          <div>
            <div className="settings-label">Тема інтерфейсу</div>
            <div className="settings-hint">
              Поточна тема: {state.settings.theme === 'light' ? 'Світла (Light)' : 'Темна (Dark)'}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            style={{ background: 'var(--surface-sub)', color: 'var(--text)', border: '1px solid var(--border-solid)' }}
            onClick={toggleTheme}
          >
            {state.settings.theme === 'light' ? (
              <>
                <Moon size={14} /> Темна
              </>
            ) : (
              <>
                <Sun size={14} /> Світла
              </>
            )}
          </button>
        </div>
      </div>

      <div className="panel section-mb">
        <div className="panel-title">
          <Save size={16} /> Збереження
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-label">Експорт прогресу</div>
            <div className="settings-hint">Скачати JSON — резервна копія на випадок очищення браузера</div>
          </div>
          <button className="btn btn-gold btn-sm" onClick={doExport}>
            <Download size={14} /> Експорт
          </button>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-label">Експорт журналів та досягнень (JSON)</div>
            <div className="settings-hint">Зберегти детальний JSON-файл історії квестів, ваги, нотаток та трофеїв</div>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            style={{ background: 'var(--surface-sub)', border: '1px solid var(--border-solid)', color: 'var(--text)' }}
            onClick={exportWorkoutsAndAchievementsJson}
          >
            <Download size={14} /> JSON Журнал
          </button>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-label">Експорт звіту у Markdown</div>
            <div className="settings-hint">Згенерувати текстовий звіт про героя та прогрес</div>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            style={{ background: 'var(--surface-sub)', border: '1px solid var(--border-solid)', color: 'var(--text)' }}
            onClick={exportMarkdownReport}
          >
            <Download size={14} /> Markdown
          </button>
        </div>

        <div className="settings-row" style={{ borderBottom: 'none' }}>
          <div>
            <div className="settings-label">Імпорт прогресу</div>
            <div className="settings-hint">Відновити з раніше збереженого файлу</div>
            {importError && (
              <div style={{ color: 'var(--danger)', fontSize: 12, marginTop: 4 }}>
                Помилка: некоректний файл.
              </div>
            )}
          </div>
          <button className="btn btn-sm" onClick={() => fileRef.current?.click()}>
            <Upload size={14} /> Імпорт
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void applyImport(f)
            }}
          />
        </div>

        <div className="divider" />

        <div className="settings-row" style={{ borderBottom: 'none' }}>
          <div>
            <div className="settings-label" style={{ color: 'var(--danger)' }}>
              Скинути гру
            </div>
            <div className="settings-hint">Повністю видалити весь прогрес. Безповоротно.</div>
          </div>
          {confirmReset ? (
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-danger btn-sm" onClick={resetGame}>
                Так, скинути
              </button>
              <button className="btn btn-sm" onClick={() => setConfirmReset(false)}>
                Скасувати
              </button>
            </div>
          ) : (
            <button className="btn btn-danger btn-sm" onClick={() => setConfirmReset(true)}>
              Скинути
            </button>
          )}
        </div>
      </div>

      <p className="empty-hint">FitQuest v1 · створено для програмиста, який став воїном</p>
    </>
  )
}