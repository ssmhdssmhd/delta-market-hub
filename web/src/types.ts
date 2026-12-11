export type Tier = '白' | '蓝' | '紫' | '金' | '红'

export type Category = '弹药' | '医疗' | '配件' | '材料' | '钥匙情报' | '收藏品'

export interface MarketItem {
  id: string
  oid?: number
  name: string
  category: Category | string
  tier: Tier
  price: number
  volume24h: number
  trend?: number
  tags?: string[]
  grade?: number
  icon?: string
  day7Price?: number
  day30Price?: number
  day7Change?: number | null
  day30Change?: number | null
  history?: Point[]
  forecast?: Point[]
}

export interface MarketSnapshot {
  source: string
  currency: string
  market: string
  updatedAt: string
  syncedItems?: number
  items: MarketItem[]
}

export type ZoneTone = 'water' | 'forest' | 'urban' | 'industrial' | 'field' | 'hill'

export interface Zone {
  name: string
  tone: ZoneTone
  points: string
}

export interface MapMarker {
  id: string
  name: string
  x: number
  y: number
  note?: string
  area?: string
  grid?: string
  doorType?: string
  hint?: string
  type?: string
}

export interface GameMap {
  id: string
  name: string
  nameEn: string
  mode: string
  difficulty: string
  size: string
  accent: string
  desc: string
  zones: Zone[]
  keypads: MapMarker[]
  extracts: MapMarker[]
  loot: MapMarker[]
  bosses: MapMarker[]
}

export interface MapCatalog {
  source: string
  coordinateSystem: string
  maps: GameMap[]
}

export interface DoorCode {
  doorId: string
  mapId: string
  mapName: string
  name: string
  area: string
  rotation: 'daily' | 'fixed'
  codes: string[]
  verified: boolean
  source: string
  updatedAt: string
  note: string
}

export interface CodeBook {
  source: string
  rotation: {
    type: string
    resetHour: number
    timezone: string
    note: string
  }
  doors: DoorCode[]
}

export interface Point {
  t: number
  p: number
}

export type Direction = 'up' | 'down' | 'flat'

export interface Reason {
  label: string
  detail: string
  direction: Direction
  weight: number
}

export interface Prediction {
  direction: Direction
  score: number
  confidence: number
  expectedPct: number
  low: number
  high: number
  action: 'buy' | 'sell' | 'watch'
  actionText: string
  reasons: Reason[]
  volatility: number
}

export interface ItemView extends MarketItem {
  series: Point[]
  spark: number[]
  change24h: number | null
  change7d: number
  prediction: Prediction
  updatedAt: string
  isReal: boolean
}
