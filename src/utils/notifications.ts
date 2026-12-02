export function notifyBreakComplete(): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return
  if (Notification.permission !== 'granted') return
  try {
    new Notification('FitQuest', {
      body: 'Перерву завершено — час рухатись!',
      icon: '/favicon.svg',
    })
  } catch {
    return
  }
}
