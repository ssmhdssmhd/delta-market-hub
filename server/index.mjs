/**
 * 零依赖本地 API 服务：
 *  - /api/market  行情快照
 *  - /api/maps    地图与点位
 *  - /api/codes   每日密码
 *  - /data/*      静态数据文件
 *
 * 设置 MARKET_UPSTREAM=https://example.com/items.json 后，
 * /api/market 会直接代理远端行情结构，便于接入真实数据源。
 */
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PORT = Number(process.env.PORT || 8787)
const UPSTREAM = (process.env.MARKET_UPSTREAM || '').trim()

const ROUTES = new Map([
  ['/api/market', 'data/items.json'],
  ['/api/maps', 'data/maps.json'],
  ['/api/codes', 'data/codes.json']
])

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,OPTIONS'
  })
  res.end(body)
}

async function readJSON(relativePath) {
  const raw = await readFile(path.join(ROOT, relativePath), 'utf8')
  return JSON.parse(raw)
}

async function proxyUpstream() {
  const res = await fetch(UPSTREAM, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`upstream ${res.status}`)
  return res.json()
}

const server = createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    send(res, 204, '')
    return
  }
  if (req.method !== 'GET') {
    send(res, 405, JSON.stringify({ error: 'Method Not Allowed' }))
    return
  }

  const url = new URL(req.url, `http://${req.headers.host}`)
  const pathname = url.pathname

  if (pathname === '/api/health') {
    send(res, 200, JSON.stringify({ ok: true, upstream: Boolean(UPSTREAM), time: new Date().toISOString() }))
    return
  }

  if (pathname === '/api/market' && UPSTREAM) {
    try {
      const data = await proxyUpstream()
      send(res, 200, JSON.stringify(data))
    } catch (error) {
      send(res, 502, JSON.stringify({ error: `代理上游失败：${error.message}` }))
    }
    return
  }

  const file = ROUTES.get(pathname)
  if (file) {
    try {
      const data = await readJSON(file)
      send(res, 200, JSON.stringify(data))
    } catch (error) {
      send(res, 500, JSON.stringify({ error: `读取数据失败：${error.message}` }))
    }
    return
  }

  if (pathname.startsWith('/data/') && !pathname.includes('..')) {
    try {
      const raw = await readFile(path.join(ROOT, pathname), 'utf8')
      send(res, 200, raw)
    } catch {
      send(res, 404, JSON.stringify({ error: 'Not Found' }))
    }
    return
  }

  send(res, 404, JSON.stringify({ error: 'Not Found' }))
})

server.listen(PORT, () => {
  console.log(`[api] http://localhost:${PORT}${UPSTREAM ? `（行情代理：${UPSTREAM}）` : '（本地快照）'}`)
})
