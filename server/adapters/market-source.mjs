/**
 * 采集适配器示例：把第三方/自建数据源的返回结构转换成 data/items.json 的结构。
 * 真实实现里可以在这里做定时抓取、去重、写入快照，或直接在 server/index.mjs 中调用。
 */

export function normalizeMarket(raw, meta = {}) {
  const items = (raw.items ?? raw.data ?? []).map((entry) => ({
    id: String(entry.id ?? entry.itemId ?? entry.name),
    name: entry.name ?? entry.itemName ?? '未命名物品',
    category: entry.category ?? '材料',
    tier: entry.tier ?? entry.rarity ?? '蓝',
    price: Math.round(Number(entry.price ?? entry.avgPrice ?? 0)),
    volume24h: Math.round(Number(entry.volume24h ?? entry.volume ?? 0)),
    trend: Number(entry.trend ?? 0),
    tags: entry.tags ?? []
  }))

  return {
    source: meta.source ?? 'upstream',
    currency: meta.currency ?? '哈夫币',
    market: meta.market ?? '交易行',
    updatedAt: new Date().toISOString(),
    items
  }
}
