import { useEffect, useState } from 'react'
import { useGame } from '../../state/GameContext'
import { classNameFor, levelInfo } from '../../game/leveling'
import {
  BREAK_PRESETS,
  HOLD_PRESETS,
  REST_PRESETS,
  TABATA_PRESETS,
  formatClock,
  formatStopwatch,
  formatTimerLabel,
  initialTabata,
  startTabata,
  tabataPhaseLabel,
  tickTabata,
  type TabataConfig,
} from '../../game/timers'
import { playTimerDone } from '../../utils/sound'
import { notifyBreakComplete } from '../../utils/notifications'
import { Flame, Timer } from '../Glyphs'

export function RestTimer() {
  const [seconds, setSeconds] = useState(60)
  const [timeLeft, setTimeLeft] = useState(60)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setRunning(false)
          playTimerDone()
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [running])

  const selectPreset = (next: number) => {
    setSeconds(next)
    setTimeLeft(next)
    setRunning(false)
  }

  const toggleRun = () => {
    if (timeLeft <= 0) setTimeLeft(seconds)
    setRunning((prev) => !prev)
  }

  const reset = () => {
    setRunning(false)
    setTimeLeft(seconds)
  }

  return (
    <div className="panel quest-panel section-mb">
      <div className="quest-timer-head">
        <div className="quest-timer-title">
          <Timer size={16} aria-hidden="true" /> Таймер відпочинку між підходами
        </div>
        <div className="quest-timer-presets">
          {REST_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              className={`btn btn-sm quest-preset ${seconds === preset ? 'active' : ''}`}
              onClick={() => selectPreset(preset)}
            >
              {preset >= 60 ? `${preset / 60}хв` : `${preset}с`}
            </button>
          ))}
        </div>
      </div>
      <div className="quest-timer-body">
        <div className={`quest-timer-value ${timeLeft === 0 ? 'is-done' : ''}`}>
          {formatTimerLabel(timeLeft)}
        </div>
        <div className="quest-timer-actions">
          <button type="button" className="btn btn-sm btn-gold" onClick={toggleRun}>
            {running ? 'Пауза' : timeLeft === 0 ? 'Повторити' : 'Старт'}
          </button>
          <button type="button" className="btn btn-sm quest-ghost" onClick={reset}>
            Скинути
          </button>
        </div>
      </div>
    </div>
  )
}

export function TabataTimer() {
  const [config, setConfig] = useState<TabataConfig>(TABATA_PRESETS[0].config)
  const [tabata, setTabata] = useState(() => initialTabata(TABATA_PRESETS[0].config))
  const [running, setRunning] = useState(false)
  const ticking = running && tabata.phase !== 'finished'

  useEffect(() => {
    if (!ticking) return
    const id = window.setInterval(() => {
      setTabata((prev) => {
        const next = tickTabata(prev, config)
        if (next.phaseEnded) playTimerDone()
        return next.state
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [ticking, config])

  const applyPreset = (next: TabataConfig) => {
    setConfig(next)
    setTabata(initialTabata(next))
    setRunning(false)
  }

  const toggleRun = () => {
    if (tabata.phase === 'idle' || tabata.phase === 'finished') {
      setTabata(startTabata(config))
      setRunning(true)
      return
    }
    setRunning((prev) => !prev)
  }

  const reset = () => {
    setRunning(false)
    setTabata(initialTabata(config))
  }

  const tone =
    tabata.phase === 'work'
      ? 'is-work'
      : tabata.phase === 'rest'
        ? 'is-rest'
        : tabata.phase === 'finished'
          ? 'is-done'
          : ''
  const startLabel = ticking
    ? 'Пауза'
    : tabata.phase === 'finished'
      ? 'Повторити'
      : tabata.phase === 'idle'
        ? 'Старт Tabata'
        : 'Продовжити'

  return (
    <div className="panel quest-panel section-mb">
      <div className="quest-timer-head">
        <div className="quest-timer-title">
          <Flame size={16} aria-hidden="true" /> Tabata / HIIT Інтервальний таймер
        </div>
        <div className="quest-timer-presets">
          {TABATA_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className={`btn btn-sm quest-preset ${
                config.workSec === preset.config.workSec &&
                config.restSec === preset.config.restSec &&
                config.rounds === preset.config.rounds
                  ? 'active'
                  : ''
              }`}
              onClick={() => applyPreset(preset.config)}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>
      <div className="quest-timer-body">
        <div>
          <div className={`quest-timer-phase ${tone}`}>
            {tabataPhaseLabel(tabata.phase)}
            {tabata.phase === 'work' || tabata.phase === 'rest'
              ? ` · Раунд ${tabata.round}/${config.rounds}`
              : ''}
          </div>
          <div className={`quest-timer-value quest-timer-value-lg ${tone}`}>
            {formatTimerLabel(tabata.timeLeft)}
          </div>
        </div>
        <div className="quest-timer-actions">
          <button type="button" className="btn btn-sm btn-gold" onClick={toggleRun}>
            {startLabel}
          </button>
          <button type="button" className="btn btn-sm quest-ghost" onClick={reset}>
            Скинути
          </button>
        </div>
      </div>
    </div>
  )
}

export function BreakTimer() {
  const { state } = useGame()
  const [duration, setDuration] = useState(5)
  const [seconds, setSeconds] = useState(5 * 60)
  const [running, setRunning] = useState(false)
  const [done, setDone] = useState(false)
  const currentLevel = levelInfo(state.totalXp).level

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          setRunning(false)
          setDone(true)
          return duration * 60
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [running, duration])

  useEffect(() => {
    if (done && state.settings.sound) playTimerDone()
  }, [done, state.settings.sound])

  useEffect(() => {
    if (done && state.settings.notifications) notifyBreakComplete()
  }, [done, state.settings.notifications])

  useEffect(() => {
    if (running) {
      document.title = `(${formatClock(seconds)}) FitQuest — Перерва`
      return
    }
    document.title = `FitQuest — ${classNameFor(currentLevel)} · ${currentLevel}`
  }, [running, seconds, currentLevel])

  const selectPreset = (minutes: number) => {
    setDuration(minutes)
    setSeconds(minutes * 60)
    setDone(false)
  }

  return (
    <div className="panel quest-panel section-mb quest-timer-spaced">
      <div className="quest-timer-head">
        <div className="quest-timer-title">
          <Timer size={20} color="var(--gold-dim)" aria-hidden="true" />
          <div>
            <div className="settings-label">Перерва ({duration} хв)</div>
            <div className="settings-hint">Відійди від стільця і порухайся</div>
          </div>
        </div>
        <div className="quest-timer-body quest-timer-body-flat">
          {!running && !done && (
            <div className="quest-timer-presets">
              {BREAK_PRESETS.map((minutes) => (
                <button
                  key={minutes}
                  type="button"
                  className={`btn btn-sm quest-preset ${duration === minutes ? 'active' : ''}`}
                  onClick={() => selectPreset(minutes)}
                >
                  {minutes}хв
                </button>
              ))}
            </div>
          )}
          <div className={`quest-timer-value quest-timer-value-lg ${done ? 'is-done' : ''}`}>
            {formatClock(seconds)}
          </div>
          <button
            type="button"
            className="btn btn-gold btn-sm"
            onClick={() => {
              setDone(false)
              setRunning((prev) => !prev)
            }}
          >
            {running ? 'Пауза' : 'Старт'}
          </button>
          <button
            type="button"
            className="btn btn-sm quest-ghost"
            onClick={() => {
              setRunning(false)
              setDone(false)
              setSeconds(duration * 60)
            }}
          >
            Скинути
          </button>
        </div>
      </div>
      {done && <div className="settings-hint quest-timer-note">Перерву завершено — час рухатись!</div>}
    </div>
  )
}

export function ExerciseHoldTimer() {
  const { state } = useGame()
  const [durationSec, setDurationSec] = useState(30)
  const [seconds, setSeconds] = useState(30)
  const [running, setRunning] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          setRunning(false)
          setDone(true)
          return durationSec
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [running, durationSec])

  useEffect(() => {
    if (done && state.settings.sound) playTimerDone()
  }, [done, state.settings.sound])

  return (
    <div className="panel quest-panel section-mb quest-timer-spaced">
      <div className="quest-timer-head">
        <div className="quest-timer-title">
          <Timer size={20} color="var(--success)" aria-hidden="true" />
          <div>
            <div className="settings-label">Таймер вправ ({durationSec}с)</div>
            <div className="settings-hint">Для планки, розтяжки чи утримання</div>
          </div>
        </div>
        <div className="quest-timer-body quest-timer-body-flat">
          {!running && !done && (
            <div className="quest-timer-presets">
              {HOLD_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`btn btn-sm quest-preset ${durationSec === preset ? 'active' : ''}`}
                  onClick={() => {
                    setDurationSec(preset)
                    setSeconds(preset)
                  }}
                >
                  {preset}с
                </button>
              ))}
            </div>
          )}
          <div className={`quest-timer-value quest-timer-value-lg ${done ? 'is-done' : ''}`}>
            {formatClock(seconds)}
          </div>
          <button
            type="button"
            className="btn btn-gold btn-sm"
            onClick={() => {
              setDone(false)
              setRunning((prev) => !prev)
            }}
          >
            {running ? 'Пауза' : 'Старт'}
          </button>
          <button
            type="button"
            className="btn btn-sm quest-ghost"
            onClick={() => {
              setRunning(false)
              setDone(false)
              setSeconds(durationSec)
            }}
          >
            Скинути
          </button>
        </div>
      </div>
      {done && <div className="settings-hint quest-timer-note">Час вичерпано! Чудове утримання!</div>}
    </div>
  )
}

export function WorkoutStopwatch() {
  const [seconds, setSeconds] = useState(0)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      setSeconds((prev) => prev + 1)
    }, 1000)
    return () => window.clearInterval(id)
  }, [running])

  return (
    <div className="panel quest-panel section-mb quest-timer-spaced">
      <div className="quest-timer-head">
        <div className="quest-timer-title">
          <Timer size={20} color="var(--gold)" aria-hidden="true" />
          <div>
            <div className="settings-label">Секундомір тренування</div>
            <div className="settings-hint">Вимірюй тривалість поточної сесії</div>
          </div>
        </div>
        <div className="quest-timer-body quest-timer-body-flat">
          <div className="quest-timer-value quest-timer-value-lg">{formatStopwatch(seconds)}</div>
          <button
            type="button"
            className="btn btn-gold btn-sm"
            onClick={() => setRunning((prev) => !prev)}
          >
            {running ? 'Пауза' : 'Старт'}
          </button>
          <button
            type="button"
            className="btn btn-sm quest-ghost"
            onClick={() => {
              setRunning(false)
              setSeconds(0)
            }}
          >
            Скинути
          </button>
        </div>
      </div>
    </div>
  )
}
