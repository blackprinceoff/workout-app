import { describe, expect, it } from 'vitest'
import {
  formatClock,
  formatStopwatch,
  formatTimerLabel,
  initialTabata,
  startTabata,
  tickTabata,
  type TabataConfig,
  type TabataState,
} from '../src/game/timers'

const CONFIG: TabataConfig = { workSec: 20, restSec: 10, rounds: 3 }

describe('formatTimerLabel', () => {
  it('Показує секунди без хвилин', () => {
    expect(formatTimerLabel(45)).toBe('45с')
    expect(formatTimerLabel(0)).toBe('0с')
  })

  it('Показує хвилини з двозначними секундами', () => {
    expect(formatTimerLabel(60)).toBe('1хв 00с')
    expect(formatTimerLabel(65)).toBe('1хв 05с')
    expect(formatTimerLabel(125)).toBe('2хв 05с')
  })

  it('Не допускає від’ємних значень', () => {
    expect(formatTimerLabel(-15)).toBe('0с')
  })
})

describe('formatClock', () => {
  it('Форматує хвилини та секунди', () => {
    expect(formatClock(300)).toBe('05:00')
    expect(formatClock(65)).toBe('01:05')
    expect(formatClock(9)).toBe('00:09')
  })

  it('Клампує від’ємні значення до нуля', () => {
    expect(formatClock(-1)).toBe('00:00')
  })
})

describe('formatStopwatch', () => {
  it('Показує хвилини й секунди до години', () => {
    expect(formatStopwatch(65)).toBe('01:05')
    expect(formatStopwatch(3599)).toBe('59:59')
  })

  it('Додає години після 3600 секунд', () => {
    expect(formatStopwatch(3600)).toBe('01:00:00')
    expect(formatStopwatch(3661)).toBe('01:01:01')
  })
})

describe('Tabata state machine', () => {
  it('Стартує з першого робочого раунду', () => {
    expect(initialTabata(CONFIG)).toEqual({ phase: 'idle', round: 1, timeLeft: 20 })
    expect(startTabata(CONFIG)).toEqual({ phase: 'work', round: 1, timeLeft: 20 })
  })

  it('Зменшує таймер у межах фази', () => {
    const running: TabataState = { phase: 'work', round: 1, timeLeft: 5 }
    const tick = tickTabata(running, CONFIG)
    expect(tick.state).toEqual({ phase: 'work', round: 1, timeLeft: 4 })
    expect(tick.phaseEnded).toBe(false)
  })

  it('Після роботи переходить у відпочинок зі своєю тривалістю', () => {
    const tick = tickTabata({ phase: 'work', round: 1, timeLeft: 1 }, CONFIG)
    expect(tick.state).toEqual({ phase: 'rest', round: 1, timeLeft: 10 })
    expect(tick.phaseEnded).toBe(true)
  })

  it('Після відпочинку збільшує раунд', () => {
    const tick = tickTabata({ phase: 'rest', round: 1, timeLeft: 1 }, CONFIG)
    expect(tick.state).toEqual({ phase: 'work', round: 2, timeLeft: 20 })
    expect(tick.phaseEnded).toBe(true)
  })

  it('Завершує тренування після останнього раунду', () => {
    const tick = tickTabata({ phase: 'work', round: 3, timeLeft: 1 }, CONFIG)
    expect(tick.state).toEqual({ phase: 'finished', round: 3, timeLeft: 0 })
    expect(tick.phaseEnded).toBe(true)
  })

  it('Не рухає таймер у стані idle або finished', () => {
    const idle: TabataState = { phase: 'idle', round: 1, timeLeft: 20 }
    const finished: TabataState = { phase: 'finished', round: 3, timeLeft: 0 }
    expect(tickTabata(idle, CONFIG)).toEqual({ state: idle, phaseEnded: false })
    expect(tickTabata(finished, CONFIG)).toEqual({ state: finished, phaseEnded: false })
  })
})
