import type { Direction, Point, Prediction, Reason } from '../types'

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
const mean = (arr: number[]) => arr.reduce((sum, v) => sum + v, 0) / arr.length

function stdev(arr: number[]): number {
  if (arr.length < 2) return 0
  const m = mean(arr)
  return Math.sqrt(mean(arr.map((v) => (v - m) ** 2)))
}

function ema(arr: number[], period: number): number {
  if (!arr.length) return 0
  const k = 2 / (period + 1)
  let value = arr[0]
  for (let i = 1; i < arr.length; i++) value = arr[i] * k + value * (1 - k)
  return value
}

function slope(arr: number[]): number {
  const n = arr.length
  if (n < 2) return 0
  const xm = (n - 1) / 2
  const ym = mean(arr)
  let num = 0
  let den = 0
  for (let i = 0; i < n; i++) {
    num += (i - xm) * (arr[i] - ym)
    den += (i - xm) ** 2
  }
  return den === 0 ? 0 : num / den
}

function rsi(arr: number[], period = 14): number {
  if (arr.length < period + 1) return 50
  const window = arr.slice(-(period + 1))
  let gain = 0
  let loss = 0
  for (let i = 1; i < window.length; i++) {
    const diff = window[i] - window[i - 1]
    if (diff >= 0) gain += diff
    else loss -= diff
  }
  if (loss === 0) return 100
  const rs = gain / period / (loss / period)
  return 100 - 100 / (1 + rs)
}

function dirOf(score: number): Direction {
  if (score > 8) return 'up'
  if (score < -8) return 'down'
  return 'flat'
}

function fmt(value: number): string {
  return value >= 1000 ? Math.round(value).toLocaleString('zh-CN') : value.toFixed(1)
}

export function trendLabel(direction: Direction): string {
  if (direction === 'up') return '看涨'
  if (direction === 'down') return '看跌'
  return '震荡'
}

/**
 * 多因子趋势打分：
 * 1) MA5 / MA20 趋势结构  2) 近 7 日线性斜率
 * 3) RSI(14) 超买超卖     4) MACD(12,26) 动量
 * 输出方向、置信度、24h 预测区间与可解释理由。
 */
export function predict(series: Point[]): Prediction {
  const prices = series.map((p) => p.p)
  const price = prices[prices.length - 1] || 1

  if (prices.length < 3) {
    return {
      direction: 'flat',
      score: 0,
      confidence: 0.2,
      expectedPct: 0,
      low: price,
      high: price,
      action: 'watch',
      actionText: '样本不足，暂时观望',
      reasons: [{ label: '样本量', detail: '历史价格点不足，无法给出稳定判断', direction: 'flat', weight: 0 }],
      volatility: 0
    }
  }

  const ma5 = mean(prices.slice(-5))
  const ma20 = mean(prices.slice(-Math.min(20, prices.length)))
  const maDiffPct = (ma5 / ma20 - 1) * 100
  const maScore = clamp(maDiffPct * 20, -100, 100)

  const recent = prices.slice(-Math.min(10, prices.length))
  const spanDays = Math.max(0.25, (series[series.length - 1].t - series[0].t) / 86_400_000)
  const stepDays = prices.length > 1 ? Math.max(0.25, spanDays / (prices.length - 1)) : 1
  const slopePct = (slope(recent) / price) * 100 / stepDays
  const slopeScore = clamp(slopePct * 32, -100, 100)

  const rsiValue = rsi(prices.slice(-30))
  const rsiScore = clamp((rsiValue - 50) * 3, -100, 100)

  const macdSeries = prices.slice(-Math.min(45, prices.length))
  const macd = ema(macdSeries, 12) - ema(macdSeries, 26)
  const macdPct = (macd / price) * 100
  const macdScore = clamp(macdPct * 25, -100, 100)

  const returns = prices.slice(1).map((p, i) => p / prices[i] - 1)
  const volatility = stdev(returns.slice(-20))

  const score = Math.round(0.34 * maScore + 0.3 * slopeScore + 0.2 * rsiScore + 0.16 * macdScore)
  const direction = dirOf(score)

  const subs = [
    {
      label: '均线结构',
      detail: `MA5 ${fmt(ma5)} / MA20 ${fmt(ma20)}（${maDiffPct >= 0 ? '+' : ''}${maDiffPct.toFixed(2)}%）`,
      direction: dirOf(maScore),
      weight: maScore
    },
    {
      label: '短期动能',
      detail: `近 10 日斜率 ${slopePct >= 0 ? '+' : ''}${slopePct.toFixed(2)}% / 日`,
      direction: dirOf(slopeScore),
      weight: slopeScore
    },
    {
      label: 'RSI(14)',
      detail: `${rsiValue.toFixed(1)}${rsiValue >= 70 ? ' · 超买区间' : rsiValue <= 30 ? ' · 超卖区间' : ' · 中性区间'}`,
      direction: dirOf(rsiScore),
      weight: rsiScore
    },
    {
      label: 'MACD 动量',
      detail: `${macd >= 0 ? '多头' : '空头'}（${macd >= 0 ? '+' : ''}${macdPct.toFixed(2)}%）`,
      direction: dirOf(macdScore),
      weight: macdScore
    }
  ]

  const voters = subs.filter((s) => Math.abs(s.weight) > 5)
  const agree = voters.filter((s) => s.direction === direction).length
  const agreement = voters.length ? agree / voters.length : 0.5
  const sparse = prices.length < 8 ? 0.7 : 1
  const confidence = clamp((0.42 + 0.4 * agreement - volatility * 6) * sparse, 0.22, 0.94)

  const expectedPct = direction === 'flat'
    ? clamp(slopePct * 0.2, -3, 3)
    : clamp(score * 0.06 + slopePct * 0.4, -25, 25)
  const width = 2.4 + volatility * 100 * 0.9
  const low = Math.max(1, Math.round(price * (1 + (expectedPct - width) / 100)))
  const high = Math.round(price * (1 + (expectedPct + width) / 100))

  let action: Prediction['action'] = 'watch'
  let actionText = '横盘整理，等待明确信号'
  if (score >= 32) {
    action = 'buy'
    actionText = '趋势向上，可分批囤货'
  } else if (score >= 10) {
    action = 'watch'
    actionText = '偏强运行，小仓位试单'
  } else if (score <= -32) {
    action = 'sell'
    actionText = '趋势走弱，建议尽快出货'
  } else if (score <= -10) {
    action = 'watch'
    actionText = '偏弱震荡，优先落袋为安'
  }

  const reasons: Reason[] = subs
    .slice()
    .sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))
    .map(({ label, detail, direction: d, weight }) => ({ label, detail, direction: d, weight: Math.round(weight) }))

  return {
    direction,
    score,
    confidence,
    expectedPct,
    low,
    high,
    action,
    actionText,
    reasons,
    volatility
  }
}
