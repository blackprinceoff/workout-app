export const REST_PRESETS = [30, 45, 60, 90, 120] as const
export const BREAK_PRESETS = [3, 5, 10] as const
export const HOLD_PRESETS = [30, 45, 60, 90] as const

export interface TabataConfig {
  workSec: number
  restSec: number
  rounds: number
}

export type TabataPhase = 'idle' | 'work' | 'rest' | 'finished'

export interface TabataState {
  phase: TabataPhase
  round: number
  timeLeft: number
}

export interface TabataTick {
  state: TabataState
  phaseEnded: boolean
}

export const TABATA_PRESETS: { label: string; config: TabataConfig }[] = [
  { label: 'Tabata (20/10 x8)', config: { workSec: 20, restSec: 10, rounds: 8 } },
  { label: 'HIIT (30/15 x6)', config: { workSec: 30, restSec: 15, rounds: 6 } },
]

export function formatTimerLabel(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec))
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return minutes > 0 ? `${minutes}хв ${seconds < 10 ? '0' : ''}${seconds}с` : `${seconds}с`
}

export function formatClock(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec))
  const minutes = String(Math.floor(safe / 60)).padStart(2, '0')
  const seconds = String(safe % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}

export function formatStopwatch(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec))
  const hours = Math.floor(safe / 3600)
  const minutes = String(Math.floor((safe % 3600) / 60)).padStart(2, '0')
  const seconds = String(safe % 60).padStart(2, '0')
  return hours > 0 ? `${String(hours).padStart(2, '0')}:${minutes}:${seconds}` : `${minutes}:${seconds}`
}

export function initialTabata(config: TabataConfig): TabataState {
  return { phase: 'idle', round: 1, timeLeft: config.workSec }
}

export function startTabata(config: TabataConfig): TabataState {
  return { phase: 'work', round: 1, timeLeft: config.workSec }
}

export function tickTabata(state: TabataState, config: TabataConfig): TabataTick {
  if (state.phase !== 'work' && state.phase !== 'rest') {
    return { state, phaseEnded: false }
  }
  if (state.timeLeft > 1) {
    return { state: { ...state, timeLeft: state.timeLeft - 1 }, phaseEnded: false }
  }
  if (state.phase === 'work') {
    if (state.round >= config.rounds) {
      return { state: { phase: 'finished', round: state.round, timeLeft: 0 }, phaseEnded: true }
    }
    return { state: { phase: 'rest', round: state.round, timeLeft: config.restSec }, phaseEnded: true }
  }
  return {
    state: { phase: 'work', round: state.round + 1, timeLeft: config.workSec },
    phaseEnded: true,
  }
}

export function tabataPhaseLabel(phase: TabataPhase): string {
  if (phase === 'work') return 'Робота (HIIT)'
  if (phase === 'rest') return 'Відпочинок'
  if (phase === 'finished') return 'Тренування завершено'
  return 'Tabata / HIIT Таймер'
}
