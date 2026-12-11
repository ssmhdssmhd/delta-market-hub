const PREFIX = 'dmh:'

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeJSON<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    /* 隐私模式下忽略写入失败 */
  }
}

export interface PriceAlert {
  itemId: string
  price: number
  kind: 'above' | 'below'
}

export interface CodeSubmission {
  code: string
  at: number
}

export const KEYS = {
  watchlist: 'watchlist',
  alerts: 'alerts',
  submissions: 'submissions'
} as const
