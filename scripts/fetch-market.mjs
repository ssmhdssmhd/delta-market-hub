#!/usr/bin/env node
/**
 * 同步三角洲行动交易行真实行情 → data/items.json
 *
 * 使用社区开放的交易行数据接口（数据与官方小程序同源，图标来自 playerhub.df.qq.com）。
 * 需要在环境变量中提供 token：
 *
 *   SJZ_TOKEN=xxxx node scripts/fetch-market.mjs
 *
 * 可选环境变量：
 *   SJZ_API_BASE   接口根地址，默认 https://orzice.com/workApi
 *   SJZ_LIMIT      每页数量（接口限制 10~20），默认 20
 *   SJZ_MAX_PAGES  最多翻页数，默认 6（约 120 件物品）
 *   SJZ_SORT       排序，默认 2-2（金额从高到低）；1-1 今日涨幅升序，1-2 降序
 *   SJZ_CURVE_LIMIT 为前 N 件高价值物品拉取小时曲线（每次 1 点资源），默认 8，0 表示关闭
 *
 * 说明：每次请求会消耗接口资源点数，请控制同步频率（建议 30 分钟一次）。
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ITEMS_FILE = path.join(ROOT, 'data', 'items.json')

const API_BASE = (process.env.SJZ_API_BASE || 'https://orzice.com/workApi').replace(/\/+$/, '')
const TOKEN = (process.env.SJZ_TOKEN || '').trim()
const LIMIT = Math.min(20, Math.max(10, Number(process.env.SJZ_LIMIT || 20)))
const MAX_PAGES = Math.max(1, Number(process.env.SJZ_MAX_PAGES || 6))
const SORT = process.env.SJZ_SORT || '2-2'
const CURVE_LIMIT = Math.max(0, Number(process.env.SJZ_CURVE_LIMIT || 8))
const DRY_RUN = process.argv.includes('--dry-run')

const TIER_BY_GRADE = { 0: '白', 1: '白', 2: '蓝', 3: '紫', 4: '金', 5: '红', 6: '红' }

const CATEGORY_RULES = [
  [/弹药|子弹|弹匣|榴弹|火箭|手雷/, '弹药'],
  [/急救|止血|手术|肾上|止痛|医疗|药剂|绷带/, '医疗'],
  [/瞄准镜|消音|握把|枪托|枪管|弹鼓|配件|倍镜|激光|热成像/, '配件'],
  [/钥匙|门禁|卡片|硬盘|情报|档案|U盘/, '钥匙情报'],
  [/雕像|瓷器|怀表|相机|指南针|图纸|古董|邮票|唱片|收藏/, '收藏品'],
  [/合金|碳纤维|电子|电池|胶带|材料|零件|布料|金属|树脂/, '材料']
]

function categoryOf(name, fallback) {
  for (const [pattern, category] of CATEGORY_RULES) {
    if (pattern.test(name)) return category
  }
  return fallback || '其他'
}

function tierOf(grade) {
  return TIER_BY_GRADE[Number(grade)] || '蓝'
}

function changePct(current, past) {
  const now = Number(current) || 0
  const before = Number(past) || 0
  if (!before) return null
  return Number((((now - before) / before) * 100).toFixed(2))
}

async function requestPage(page) {
  const url = new URL(`${API_BASE}/v1/sjz_api/item_list_pro`)
  url.searchParams.set('p', String(page))
  url.searchParams.set('limit', String(LIMIT))
  url.searchParams.set('key1', '全部')
  url.searchParams.set('key2', '全部')
  url.searchParams.set('sort', SORT)
  url.searchParams.set('token', TOKEN)

  const res = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'delta-market-hub/0.0.3' }
  })
  if (!res.ok) throw new Error(`接口返回 ${res.status} ${res.statusText}`)
  const body = await res.json()
  if (body.code !== 0) throw new Error(`接口错误：${body.msg || body.code}`)
  return Array.isArray(body.data) ? body.data : []
}

/** 小时曲线接口：id 使用第三代数据 ID（oid） */
async function requestCurve(oid) {
  const url = new URL(`${API_BASE}/v1/sjz_api/hour`)
  url.searchParams.set('id', String(oid))
  url.searchParams.set('isYC', '1')
  url.searchParams.set('token', TOKEN)

  const res = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'delta-market-hub/0.0.4' }
  })
  if (!res.ok) throw new Error(`曲线接口 ${res.status} ${res.statusText}`)
  const body = await res.json()
  if (body.code !== 0) throw new Error(`曲线接口错误：${body.msg || body.message || body.code}`)
  return body.data ?? null
}

/** 解析“12-23 16时”，按北京时间转为毫秒时间戳（CI 为 UTC，需显式 -8 小时） */
function parseHourLabel(label) {
  const matched = /^(\d{1,2})-(\d{1,2})\s+(\d{1,2})时$/.exec(String(label).trim())
  if (!matched) return null
  const month = Number(matched[1]) - 1
  const day = Number(matched[2])
  const hour = Number(matched[3])
  const now = Date.now()
  let timestamp = Date.UTC(new Date().getUTCFullYear(), month, day, hour - 8)
  if (timestamp - now > 31 * 86_400_000) {
    timestamp = Date.UTC(new Date().getUTCFullYear() - 1, month, day, hour - 8)
  }
  return timestamp
}

function curveToPoints(curve) {
  const labels = Array.isArray(curve?.a) ? curve.a : []
  const prices = Array.isArray(curve?.b) ? curve.b : []
  const points = []
  labels.forEach((label, index) => {
    const t = parseHourLabel(label)
    const p = Number(prices[index])
    if (t && p > 0) points.push({ t, p })
  })
  return points.sort((a, b) => a.t - b.t)
}

function curveToForecast(curve, history) {
  const predicted = Array.isArray(curve?.yc) ? curve.yc : []
  if (!predicted.length || !history.length) return []
  const last = history[history.length - 1]
  return predicted
    .map((value, index) => ({ t: last.t + (index + 1) * 3_600_000, p: Number(value) }))
    .filter((point) => point.p > 0)
}

async function readExisting() {  try {
    const raw = await readFile(ITEMS_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    return parsed.items ?? []
  } catch {
    return []
  }
}

/** 以真实锚点（30 天前 / 7 天前 / 现在）生成历史序列，避免使用模拟曲线 */
function buildHistory(entry, previous) {
  const now = Date.now()
  const day = 86_400_000
  const points = Array.isArray(previous?.history) ? previous.history.slice(-58) : []

  if (!points.length) {
    if (entry.day30Price) points.push({ t: now - 30 * day, p: entry.day30Price })
    if (entry.day7Price) points.push({ t: now - 7 * day, p: entry.day7Price })
  }
  points.push({ t: now, p: entry.price })
  return points.sort((a, b) => a.t - b.t)
}

async function main() {
  if (!TOKEN) {
    console.error('[market] 缺少 SJZ_TOKEN，请在环境变量或仓库 Secrets 中配置')
    process.exit(1)
  }

  const existing = await readExisting()
  const existingById = new Map(existing.map((item) => [item.id, item]))
  const existingByName = new Map(existing.map((item) => [item.name, item]))

  const rows = []
  for (let page = 1; page <= MAX_PAGES; page++) {
    const data = await requestPage(page)
    rows.push(...data)
    console.log(`[market] 第 ${page} 页：${data.length} 件`)
    if (data.length < LIMIT) break
    await new Promise((resolve) => setTimeout(resolve, 400))
  }

  if (!rows.length) {
    console.error('[market] 未获取到任何物品，保留原有数据')
    process.exit(1)
  }

  const items = rows
    .map((raw) => {
      const oid = Number(raw.oid) || 0
      const id = `sjz_${oid || raw.id}`
      const previous = existingById.get(id) ?? existingByName.get(raw.name)
      const price = Number(raw.price) || 0
      if (!price) return null

      const entry = {
        id,
        oid,
        name: String(raw.name || '未命名物品'),
        category: categoryOf(String(raw.name || ''), previous?.category),
        tier: tierOf(raw.grade),
        grade: Number(raw.grade) || 0,
        price,
        volume24h: Number(raw.volume24h) || 0,
        icon: raw.pic || previous?.icon || '',
        day7Price: Number(raw.day_7_price) || 0,
        day30Price: Number(raw.day_30_price) || 0,
        day7Change: changePct(price, raw.day_7_price),
        day30Change: changePct(price, raw.day_30_price),
        tags: [raw.isGet === '1' ? '可在交易行交易' : '不可上架'],
        history: []
      }
      entry.history = buildHistory(entry, previous)
      return entry
    })
    .filter(Boolean)

  const total = items.length

  if (CURVE_LIMIT > 0) {
    const targets = items.slice(0, CURVE_LIMIT)
    let enriched = 0
    for (const item of targets) {
      if (!item.oid) continue
      try {
        const curve = await requestCurve(item.oid)
        const points = curveToPoints(curve)
        if (points.length >= 12) {
          item.history = points
          const forecast = curveToForecast(curve, points)
          if (forecast.length) item.forecast = forecast
          enriched += 1
        }
      } catch (error) {
        console.warn(`[market] 曲线获取失败（${item.name}）：${error.message}`)
      }
      await new Promise((resolve) => setTimeout(resolve, 300))
    }
    console.log(`[market] 小时曲线：成功补充 ${enriched} 件`)
  }

  const snapshot = {
    source: '三角洲行动交易行（社区接口同步，与官方小程序同源）',
    currency: '哈夫币',
    market: '交易行',
    updatedAt: new Date().toISOString(),
    syncedItems: total,
    items
  }

  if (DRY_RUN) {
    console.log(`[market] dry-run：获取 ${total} 件，示例：`)
    console.log(items.slice(0, 5).map((item) => `${item.name} ${item.price}`).join('\n'))
    return
  }

  await mkdir(path.dirname(ITEMS_FILE), { recursive: true })
  await writeFile(ITEMS_FILE, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8')
  console.log(`[market] 已写入 ${total} 件物品 → data/items.json`)
}

main().catch((error) => {
  console.error('[market] 同步失败：', error.message)
  process.exit(1)
})
