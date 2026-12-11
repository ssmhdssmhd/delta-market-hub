#!/usr/bin/env node
/**
 * 把 data/ 下的种子数据同步到 web/public/data/，
 * 前端以静态资源方式读取，仓库只保留一份数据源。
 */
import { copyFile, mkdir, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const from = path.join(root, 'data')
const to = path.join(root, 'web', 'public', 'data')

async function main() {
  await mkdir(to, { recursive: true })
  const files = (await readdir(from)).filter((f) => f.endsWith('.json'))
  await Promise.all(files.map((f) => copyFile(path.join(from, f), path.join(to, f))))
  console.log(`[data] 已同步 ${files.length} 个数据文件 -> web/public/data`)
}

main().catch((err) => {
  console.error('[data] 同步失败：', err)
  process.exit(1)
})
