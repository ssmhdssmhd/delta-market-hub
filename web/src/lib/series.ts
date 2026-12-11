import type { MarketItem, Point } from '../types'
import { gaussian, hashString, mulberry32 } from './random'

const DAY = 86_400_000

/**
 * 由「当前价 + 稳定种子」生成可复现的历史价格序列（日线）。
 * 接入真实数据源后，直接把 API 返回的 history 传进来即可，算法无需改动。
 */
export function buildSeries(item: MarketItem, days = 60, endAt = Date.now()): Point[] {
  const rnd = mulberry32(hashString(item.id))
  const bias = item.trend ?? (rnd() * 2 - 1) * 0.35
  const liquidity = 1 / (1 + item.volume24h / 220_000)
  const vol = (0.009 + rnd() * 0.02) * (0.55 + liquidity)
  const season = 0.003 + rnd() * 0.008
  const phase = rnd() * Math.PI * 2

  const raw: number[] = [1]
  for (let i = 1; i < days; i++) {
    const noise = gaussian(rnd) * vol
    const drift = bias * 0.0045
    const wave = Math.sin((i / 7) * Math.PI * 2 + phase) * season
    raw.push(raw[i - 1] * (1 + drift + noise + wave))
  }

  const scale = item.price / raw[raw.length - 1]
  return raw.map((value, index) => ({
    t: endAt - (days - 1 - index) * DAY,
    p: Math.max(1, Math.round(value * scale))
  }))
}

export function tail(series: Point[], days: number): Point[] {
  return series.slice(-Math.min(days, series.length))
}

export function changePct(series: Point[], days: number): number {
  if (series.length < 2) return 0
  const window = tail(series, days + 1)
  const first = window[0].p
  const last = window[window.length - 1].p
  if (!first) return 0
  return ((last - first) / first) * 100
}

export function highLow(series: Point[], days: number): { high: number; low: number } {
  const window = tail(series, days)
  return {
    high: Math.max(...window.map((p) => p.p)),
    low: Math.min(...window.map((p) => p.p))
  }
}
