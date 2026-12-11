<script setup lang="ts">
import { computed } from 'vue'
import { doors, itemViews, maps, state } from '../store'
import { dateTimeLabel } from '../lib/format'
import Icon from '../components/Icon.vue'

const updated = computed(() => (state.snapshot ? dateTimeLabel(state.snapshot.updatedAt) : '—'))

const changelog = [
  {
    version: 'v0.0.4',
    date: '2026-12-12',
    items: [
      '接入小时价格曲线接口（72 个真实小时点 + 平台未来预测）',
      '详情页支持预测虚线与「平台预测」数值，区间改为按真实时间筛选',
      '同步脚本新增 SJZ_CURVE_LIMIT，可为前 N 件高价值物品拉取曲线',
      '修正小时级数据的区间高低点与采样点统计'
    ]
  },
  {
    version: 'v0.0.3',
    date: '2026-12-12',
    items: [
      '接入三角洲交易行真实行情同步脚本（scripts/fetch-market.mjs）',
      '新增每 30 分钟定时同步工作流，数据更新后自动重建部署',
      '真实历史锚点（30 日 / 7 日 / 当前）替代模拟曲线，24H 涨幅按真实时间差计算',
      '物品列表与详情页展示官方图标、真实数据标识，成交量缺失时显示占位符'
    ]
  },
  {
    version: 'v0.0.2',
    date: '2026-12-12',
    items: [
      '修正物品详情页采样点数量显示（改为按当前区间统计）',
      '部署验证：总览 / 行情 / 物品详情 / 地图 / 每日密码全链路通过'
    ]
  },
  {
    version: 'v0.0.1',
    date: '2026-12-12',
    items: [
      '初始化仓库与 Vue 3 + Vite + TypeScript 前端工程',
      '行情模块：30 件种子物品、分类筛选、搜索、涨跌榜',
      '趋势预测：MA5/MA20、线性斜率、RSI(14)、MACD 多因子打分',
      '地图模块：5 张烽火地带地图、密码门/撤离点/物资点/首领点位',
      '每日密码：北京时间 08:00 轮换、倒计时、一键复制、本地实测上报',
      '关注与价格提醒、离线快照与本地缓存',
      'GitHub Actions 自动构建并部署到 GitHub Pages'
    ]
  }
]
</script>

<template>
  <section class="page-head">
    <div>
      <h1 class="page-title">数据说明</h1>
      <p class="page-desc">了解数据来源、趋势算法口径、免责声明，以及如何把示例数据替换为真实行情。</p>
    </div>
  </section>

  <section class="grid cols-4">
    <div class="stat">
      <span class="label">数据模式</span>
      <span class="value" style="font-size: 18px; color: var(--accent)">
        {{ (state.snapshot?.source ?? '').includes('交易行') ? '真实行情' : '离线快照' }}
      </span>
      <span class="hint">SJZ_TOKEN 控制同步</span>
    </div>
    <div class="stat">
      <span class="label">快照时间</span>
      <span class="value" style="font-size: 15px">{{ updated }}</span>
      <span class="hint">data/items.json updatedAt</span>
    </div>
    <div class="stat">
      <span class="label">物品 / 地图</span>
      <span class="value">{{ itemViews.length }} / {{ maps.length }}</span>
      <span class="hint">密码门 {{ doors.length }} 个</span>
    </div>
    <div class="stat">
      <span class="label">当前版本</span>
      <span class="value">v0.0.4</span>
      <span class="hint">预览版</span>
    </div>
  </section>

  <section class="grid cols-2">
    <div class="card">
      <div class="card-head">
        <span class="title">数据来源与免责声明</span>
      </div>
      <div class="card-body about-text">
        <p>
          本项目是玩家自制的 <strong>非官方辅助工具</strong>，不接入游戏客户端、不读取游戏内存、
          不修改任何游戏资源，仅做数据整理与可视化。
        </p>
        <p>
          仓库内置的行情价格、密码与地图点位均为 <strong>示例数据</strong>，用于演示取数、
          趋势算法与交互流程，可能与游戏内真实数值不同。请以游戏内显示为准。
        </p>
        <p>
          当前行情来源：<strong>{{ state.snapshot?.source ?? '本地快照' }}</strong>。
          配置 <code>SJZ_TOKEN</code> 后，仓库会每 30 分钟同步一次交易行真实价格与 7 日 / 30 日历史锚点。
        </p>
        <p>
          行情预测基于历史价格统计，无法预知版本更新、活动与官方调价。任何买卖决策及其后果由使用者自行承担。
        </p>
        <p class="text-dim">
          若你整理了点位或密码数据，欢迎直接替换 <code>data/</code> 下的 JSON 文件并提交 PR。
        </p>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <span class="title">趋势算法口径</span>
        <span class="sub">predict.ts</span>
      </div>
      <div class="card-body about-text">
        <p>趋势分 = 0.34 × 均线结构 + 0.30 × 短期斜率 + 0.20 × RSI + 0.16 × MACD，范围 -100 ~ 100。</p>
        <ul>
          <li><strong>均线结构</strong>：MA5 相对 MA20 的偏离度，判断多空排列。</li>
          <li><strong>短期斜率</strong>：最近 10 个采样点线性回归斜率，折算为每日涨跌幅。</li>
          <li><strong>RSI(14)</strong>：识别超买（≥70）与超卖（≤30）。</li>
          <li><strong>MACD(12,26)</strong>：快慢均线差值占现价比例，衡量动量。</li>
        </ul>
        <p>
          置信度由因子一致性（同向因子占比）与近 20 日波动率共同决定；24H 预测区间为
          预期涨跌幅 ± 波动带，波动越大区间越宽。
        </p>
      </div>
    </div>
  </section>

  <div class="card">
    <div class="card-head">
      <span class="title">接入真实数据</span>
      <span class="sub">两种方式</span>
    </div>
    <div class="card-body about-text">
      <p>
        <strong>方式一：替换离线快照。</strong>
        按 <code>data/items.json</code> 结构写入当前价格与 24H 成交量，执行
        <code>npm run data</code> 同步到前端即可；历史曲线会按物品 id 稳定生成，
        你也可以在接口层直接返回真实 <code>history</code>。
      </p>
      <p>
        <strong>方式二：启用 API 服务。</strong>
        仓库自带零依赖 Node 服务（<code>server/index.mjs</code>），启动后把采集逻辑写入
        <code>server/adapters/</code>，前端通过环境变量指向它：
      </p>
      <pre class="code-block"># 启动本地 API（默认 8787 端口）
npm run server

# 构建时指定 API 地址
VITE_API_BASE=http://localhost:8787 npm run build</pre>
      <p class="text-dim">
        采集第三方数据时请遵守目标站点的 robots.txt 与使用条款，控制请求频率，不要使用任何游戏账号凭据。
      </p>
    </div>
  </div>

  <div class="card">
    <div class="card-head">
      <span class="title">版本记录</span>
    </div>
    <div class="card-body">
      <div v-for="entry in changelog" :key="entry.version" class="log-entry">
        <div class="log-head">
          <b class="mono">{{ entry.version }}</b>
          <span class="text-dim mono">{{ entry.date }}</span>
        </div>
        <ul class="log-list">
          <li v-for="line in entry.items" :key="line">
            <Icon name="check" :size="12" />
            <span>{{ line }}</span>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<style scoped>
.about-text {
  display: flex;
  flex-direction: column;
  gap: 9px;
  font-size: 12.5px;
  color: var(--muted);
  line-height: 1.8;
}

.about-text strong {
  color: var(--text);
  font-weight: 600;
}

.about-text ul {
  margin: 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

code {
  font-family: var(--mono);
  font-size: 11.5px;
  color: var(--accent-2);
  background: rgba(242, 161, 59, 0.09);
  padding: 1px 5px;
  border-radius: 4px;
}

.code-block {
  margin: 0;
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid var(--line);
  background: rgba(0, 0, 0, 0.35);
  font-family: var(--mono);
  font-size: 11.5px;
  color: #b7c6bc;
  overflow-x: auto;
  line-height: 1.7;
}

.log-entry {
  border-left: 2px solid rgba(242, 161, 59, 0.4);
  padding-left: 12px;
}

.log-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 6px;
}

.log-head b {
  font-size: 14px;
  color: var(--accent-2);
}

.log-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.log-list li {
  display: flex;
  gap: 7px;
  align-items: flex-start;
  font-size: 12px;
  color: var(--muted);
  line-height: 1.6;
}

.log-list svg {
  margin-top: 4px;
  color: var(--up);
  flex: none;
}
</style>
