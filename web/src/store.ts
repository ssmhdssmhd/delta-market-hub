import { computed, reactive } from 'vue'
import type {
  CodeBook,
  DoorCode,
  GameMap,
  ItemView,
  MapCatalog,
  MarketItem,
  MarketSnapshot,
  Point
} from './types'
import { apiMode, fetchCodes, fetchMaps, fetchMarket } from './lib/api'
import { buildSeries } from './lib/series'
import { predict } from './lib/predict'
import { KEYS, readJSON, writeJSON, type CodeSubmission, type PriceAlert } from './lib/storage'

const seriesCache = new Map<string, Point[]>()
const DAY = 86_400_000

/** 优先使用接口同步的真实历史锚点，缺失时才回退到稳定模拟曲线 */
function resolveSeries(item: MarketItem): { series: Point[]; isReal: boolean } {
  if (Array.isArray(item.history) && item.history.length >= 2) {
    const series = item.history
      .filter((point) => Number.isFinite(point.t) && Number.isFinite(point.p))
      .slice()
      .sort((a, b) => a.t - b.t)
    if (series.length >= 2) return { series, isReal: true }
  }
  let series = seriesCache.get(item.id)
  if (!series) {
    series = buildSeries(item)
    seriesCache.set(item.id, series)
  }
  return { series, isReal: false }
}

/** 取指定时间之前最近的一个价格点，用于计算真实 24H / 7D 涨幅 */
function priceBefore(series: Point[], span: number): number | null {
  const target = Date.now() - span
  let price: number | null = null
  for (const point of series) {
    if (point.t <= target) price = point.p
    else break
  }
  return price
}

export const state = reactive({
  loading: true,
  loaded: false,
  error: '',
  snapshot: null as MarketSnapshot | null,
  catalog: null as MapCatalog | null,
  codeBook: null as CodeBook | null,
  mode: apiMode
})

export const itemViews = computed<ItemView[]>(() => {
  const snapshot = state.snapshot
  if (!snapshot) return []
  return snapshot.items.map((item) => {
    const { series, isReal } = resolveSeries(item)
    const last = series[series.length - 1]?.p ?? item.price
    const base24 = priceBefore(series, DAY)
    const base7 = priceBefore(series, DAY * 7)
    return {
      ...item,
      series,
      spark: series.slice(-14).map((p) => p.p),
      change24h: base24 ? ((last - base24) / base24) * 100 : null,
      change7d: base7 ? ((last - base7) / base7) * 100 : item.day7Change ?? 0,
      prediction: predict(series),
      updatedAt: snapshot.updatedAt,
      isReal
    }
  })
})

export const itemMap = computed(() => new Map(itemViews.value.map((item) => [item.id, item])))

export const maps = computed<GameMap[]>(() => state.catalog?.maps ?? [])

export const doors = computed<DoorCode[]>(() => state.codeBook?.doors ?? [])

export const marketStats = computed(() => {
  const list = itemViews.value
  const up = list.filter((item) => item.prediction.direction === 'up').length
  const down = list.filter((item) => item.prediction.direction === 'down').length
  const flat = list.length - up - down
  const turnover = list.reduce((sum, item) => sum + item.price * item.volume24h, 0)
  const sorted = [...list].sort((a, b) => (b.change24h ?? -Infinity) - (a.change24h ?? -Infinity))
  return {
    total: list.length,
    up,
    down,
    flat,
    turnover,
    gainer: sorted[0],
    loser: sorted[sorted.length - 1],
    highValue: [...list].sort((a, b) => b.price - a.price).slice(0, 5)
  }
})

export const watchState = reactive<{ ids: string[] }>({
  ids: readJSON<string[]>(KEYS.watchlist, [])
})

export function isWatched(id: string): boolean {
  return watchState.ids.includes(id)
}

export function toggleWatch(id: string): boolean {
  const index = watchState.ids.indexOf(id)
  if (index >= 0) watchState.ids.splice(index, 1)
  else watchState.ids.unshift(id)
  writeJSON(KEYS.watchlist, watchState.ids)
  return index < 0
}

export const alertState = reactive<{ list: PriceAlert[] }>({
  list: readJSON<PriceAlert[]>(KEYS.alerts, [])
})

export function setAlert(alert: PriceAlert): void {
  const next = alertState.list.filter((item) => item.itemId !== alert.itemId)
  next.push(alert)
  alertState.list.splice(0, alertState.list.length, ...next)
  writeJSON(KEYS.alerts, alertState.list)
}

export function removeAlert(itemId: string): void {
  const next = alertState.list.filter((item) => item.itemId !== itemId)
  alertState.list.splice(0, alertState.list.length, ...next)
  writeJSON(KEYS.alerts, alertState.list)
}

export const submissionState = reactive<{ map: Record<string, CodeSubmission> }>({
  map: readJSON<Record<string, CodeSubmission>>(KEYS.submissions, {})
})

export function submitCode(doorId: string, code: string): void {
  submissionState.map[doorId] = { code, at: Date.now() }
  writeJSON(KEYS.submissions, submissionState.map)
}

export function submittedCode(doorId: string): CodeSubmission | undefined {
  return submissionState.map[doorId]
}

export const alertHits = computed(() => {
  const hits: { alert: PriceAlert; item: ItemView }[] = []
  for (const alert of alertState.list) {
    const item = itemMap.value.get(alert.itemId)
    if (!item) continue
    if (alert.kind === 'above' && item.price >= alert.price) hits.push({ alert, item })
    if (alert.kind === 'below' && item.price <= alert.price) hits.push({ alert, item })
  }
  return hits
})

export async function loadAll(force = false): Promise<void> {
  if (state.loaded && !force) return
  state.loading = true
  state.error = ''
  seriesCache.clear()

  const [market, catalog, codes] = await Promise.allSettled([fetchMarket(), fetchMaps(), fetchCodes()])
  const errors: string[] = []

  if (market.status === 'fulfilled') state.snapshot = market.value
  else errors.push('行情数据加载失败')

  if (catalog.status === 'fulfilled') state.catalog = catalog.value
  else errors.push('地图数据加载失败')

  if (codes.status === 'fulfilled') state.codeBook = codes.value
  else errors.push('密码数据加载失败')

  state.error = errors.join(' / ')
  state.loading = false
  state.loaded = true
}
