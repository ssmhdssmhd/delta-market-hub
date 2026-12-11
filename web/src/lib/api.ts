import type { CodeBook, MapCatalog, MarketSnapshot } from '../types'

const API_BASE = ((import.meta.env.VITE_API_BASE as string | undefined) || '').replace(/\/+$/, '')
const STATIC_BASE = import.meta.env.BASE_URL || './'

function endpoint(staticPath: string, apiPath: string): string {
  return API_BASE ? `${API_BASE}${apiPath}` : `${STATIC_BASE}${staticPath}`
}

async function getJSON<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`请求失败 ${res.status} · ${url}`)
  return (await res.json()) as T
}

export const apiMode: 'live' | 'snapshot' = API_BASE ? 'live' : 'snapshot'

export function fetchMarket(): Promise<MarketSnapshot> {
  return getJSON<MarketSnapshot>(endpoint('data/items.json', '/api/market'))
}

export function fetchMaps(): Promise<MapCatalog> {
  return getJSON<MapCatalog>(endpoint('data/maps.json', '/api/maps'))
}

export function fetchCodes(): Promise<CodeBook> {
  return getJSON<CodeBook>(endpoint('data/codes.json', '/api/codes'))
}
