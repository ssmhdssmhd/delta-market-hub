<p align="center">
  <img src="web/public/logo.svg" width="88" alt="Delta Market Hub" />
</p>

<h1 align="center">三角洲行情雷达 · DELTA MARKET HUB</h1>

<p align="center">
  版本 <b>v0.0.2</b> · 2026-12-12<br/>
  行情趋势 + 地图密码门的玩家自制辅助站（非官方）
</p>

---

## 项目简介

面向《三角洲行动》烽火地带玩家的数据工具：把**交易行行情**、**涨跌趋势预测**、**地图密码门位置与每日密码**集中到一个可离线运行的 Web 应用里，方便跑图前查密码、出手前看趋势。

- 纯前端渲染，数据以静态快照方式内置，无账号体系、不接触游戏客户端
- 趋势预测为多因子统计模型，输出方向、趋势分、置信度与 24H 区间，并给出可解释理由
- 所有数据都放在 `data/*.json`，替换文件即可接入自己的数据

> 仓库内置数据均为**示例数据**，用于演示取数、算法与交互流程，请以游戏内实际为准。

## 功能

| 模块 | 说明 |
| --- | --- |
| 作战总览 | 监测物品数、涨跌家数、24H 成交额、涨跌幅榜、今日密码、地图速览 |
| 市场行情 | 关键词搜索、分类筛选、涨跌幅/价格/成交量排序、14 日迷你走势、关注星标 |
| 物品详情 | 7/14/30 日价格曲线与悬浮读数、趋势分仪表、置信度、预测区间、因子拆解、买卖策略提示 |
| 地图与密码门 | 5 张烽火地带地图的示意图，密码门 / 撤离点 / 物资点 / 首领图层可切换，点位联动 |
| 每日密码 | 北京时间 08:00 轮换倒计时、一键复制、按地图分组、本地实测上报 |
| 关注列表 | 关注物品聚合、目标价提醒（本地触发提示） |
| 数据说明 | 数据来源、算法口径、免责声明、接入真实数据的方式、版本记录 |

## 快速开始

```bash
# 1. 安装依赖（前端）
npm install --prefix web

# 2. 同步 data/ 到前端静态目录
npm run data

# 3. 开发模式（默认 http://localhost:5173）
npm run dev

# 4. 生产构建（输出 web/dist）
npm run build

# 可选：本地 API 服务（默认 http://localhost:8787）
npm run server
```

要求 Node.js ≥ 18。`npm run dev` / `npm run build` 会自动先执行 `npm run data`。

## 目录结构

```
.
├── data/                     # 唯一数据源（JSON 快照）
│   ├── items.json            # 物品行情
│   ├── maps.json             # 地图与点位
│   └── codes.json            # 密码门与每日密码
├── scripts/sync-data.mjs     # data → web/public/data 同步脚本
├── server/
│   ├── index.mjs             # 零依赖本地 API（/api/market|maps|codes）
│   └── adapters/market-source.mjs  # 上游数据结构转换示例
├── web/                      # Vue 3 + Vite + TypeScript 前端
│   ├── src/lib/              # 序列生成、趋势算法、取码、存储
│   ├── src/components/       # 通用组件（图表、地图、密码卡等）
│   ├── src/views/            # 8 个页面
│   └── public/logo.svg       # 站点图标
└── .github/workflows/deploy.yml  # GitHub Actions 构建 + Pages 部署
```

## 数据格式

### items.json

```json
{
  "currency": "哈夫币",
  "updatedAt": "2026-12-12T08:00:00+08:00",
  "items": [
    {
      "id": "ammo_939_sp6",
      "name": "9x39mm SP-6 弹药",
      "category": "弹药",
      "tier": "金",
      "price": 4360,
      "volume24h": 41800,
      "trend": 0.78,
      "tags": ["消耗品", "高穿深"]
    }
  ]
}
```

- `tier`：`白 / 蓝 / 紫 / 金 / 红`
- `trend`：-1 ~ 1，用于历史曲线的整体偏向，可不填
- 历史曲线由 `id` 作为随机种子稳定生成；接入真实数据后可直接返回 `history` 数组并在 `lib/series.ts` 中使用

### maps.json

归一化坐标（0-100），`zones` 为区域多边形，`keypads / extracts / loot / bosses` 为点位数组，`id` 与 `codes.json` 的 `doorId` 一一对应。

### codes.json

```json
{
  "rotation": { "resetHour": 8, "timezone": "Asia/Shanghai" },
  "doors": [
    {
      "doorId": "zd-k1",
      "mapId": "zero_dam",
      "rotation": "daily",
      "codes": ["4821", "7365", "1594", "6207", "3908"],
      "verified": false
    }
  ]
}
```

取码规则：`codes[日期序号 % codes.length]`，日期按北京时间计算并在 `resetHour` 切换；`rotation: "fixed"` 的门始终取第一个值。

## 趋势预测算法

`web/src/lib/predict.ts` 对最近 30 个采样点计算四个因子：

| 因子 | 权重 | 说明 |
| --- | --- | --- |
| 均线结构 | 0.34 | MA5 相对 MA20 的偏离度 |
| 短期动能 | 0.30 | 近 10 个点线性回归斜率，折算每日涨跌 |
| RSI(14) | 0.20 | 超买（≥70）/ 超卖（≤30）修正 |
| MACD 动量 | 0.16 | EMA12 − EMA26 占现价比例 |

- 趋势分：各因子归一到 -100 ~ 100 后加权求和
- 方向：> 8 看涨，< -8 看跌，其余震荡
- 置信度：因子一致性 × 0.4 + 基准 0.42 − 波动率惩罚，限制在 25% ~ 94%
- 24H 区间：预期涨跌幅 ± 波动带（波动越大区间越宽）

## 接入真实数据

**方式一：更新快照**

按上面的结构覆盖 `data/*.json`，提交后由 Actions 自动构建。

**方式二：启用 API 服务**

```bash
# 本地服务，读取 data/ 下的快照
npm run server

# 代理远端行情（结构需与 items.json 一致）
MARKET_UPSTREAM=https://your-source/items.json npm run server

# 前端构建时指向 API
VITE_API_BASE=http://localhost:8787 npm run build
```

采集第三方数据时请遵守目标站点的 robots.txt 与使用条款，控制请求频率，**不要使用任何游戏账号凭据**。

## 部署

仓库已配置 [deploy.yml](.github/workflows/deploy.yml)：推送到 `main` 后自动安装依赖、构建并发布到 GitHub Pages。

首次部署需在仓库 **Settings → Pages → Build and deployment** 中将 Source 设为 **GitHub Actions**。

## 版本记录

### v0.0.2 · 2026-12-12

- 修正物品详情页采样点数量显示，改为按当前所选区间统计
- 部署验证通过：总览 / 行情列表 / 物品详情 / 地图详情 / 每日密码全链路
- 线上地址：https://ssmhdssmhd.github.io/delta-market-hub/

### v0.0.1 · 2026-12-12

- 初始化仓库与 Vue 3 + Vite + TypeScript 工程
- 行情模块：30 件种子物品、分类筛选、搜索、涨跌榜
- 趋势预测：均线结构 / 斜率 / RSI / MACD 多因子打分与可解释理由
- 地图模块：5 张烽火地带地图、密码门 / 撤离点 / 物资点 / 首领图层
- 每日密码：08:00 轮换、倒计时、复制、本地实测上报
- 关注与价格提醒、离线快照缓存
- GitHub Actions 自动构建并部署 GitHub Pages

版本号规则：`v0.0.1 → v0.0.2 → … → v0.0.99 → v0.1.0`，百位进一位。

## 免责声明

本项目为玩家自制、非营利的非官方工具，与游戏开发/发行方无任何关联。不读取游戏内存、不修改游戏文件、不提供任何破坏公平性的功能。所有数据与预测仅供参考，使用者需自行承担相关决策风险。

Logo 统一使用 GitHub `MXLOGO` 仓库素材，替换时请覆盖 `web/public/logo.svg` 保持尺寸一致。
