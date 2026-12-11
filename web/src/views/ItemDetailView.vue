<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { isWatched, itemMap, toggleWatch } from '../store'
import { dateTimeLabel, formatPrice, pctOrDash, signedPct, volumeLabel } from '../lib/format'
import PriceChart from '../components/PriceChart.vue'
import Sparkline from '../components/Sparkline.vue'
import TrendBadge from '../components/TrendBadge.vue'
import Icon from '../components/Icon.vue'

const route = useRoute()
const id = computed(() => String(route.params.id))
const item = computed(() => itemMap.value.get(id.value))
const range = ref(7)

const points = computed(() => {
  if (!item.value) return []
  const cutoff = Date.now() - range.value * 86_400_000
  const filtered = item.value.series.filter((point) => point.t >= cutoff)
  return filtered.length >= 2 ? filtered : item.value.series
})

const rangeChange = computed(() => {
  const list = points.value
  if (list.length < 2) return 0
  const first = list[0].p
  return first ? ((list[list.length - 1].p - first) / first) * 100 : 0
})

const color = computed(() => (rangeChange.value >= 0 ? '#4fd18b' : '#f2555a'))

const stats = computed(() => {
  if (!item.value) return null
  const prices = item.value.series.map((p) => p.p)
  const high = Math.max(...points.value.map((p) => p.p))
  const low = Math.min(...points.value.map((p) => p.p))
  const ma5 = prices.slice(-5).reduce((s, v) => s + v, 0) / 5
  const ma20 = prices.slice(-20).reduce((s, v) => s + v, 0) / 20
  return { high, low, ma5, ma20 }
})

const watched = computed(() => (item.value ? isWatched(item.value.id) : false))
const knobLeft = computed(() => `${((item.value?.prediction.score ?? 0) + 100) / 2}%`)
</script>

<template>
  <div v-if="!item" class="empty">
    <strong>未找到该物品</strong>
    <span>它可能已下架，或链接有误</span>
    <router-link to="/market" class="btn sm" style="margin-top: 8px">返回行情</router-link>
  </div>

  <template v-else>
    <section class="page-head">
      <div style="min-width: 0">
        <div class="crumb">
          <router-link to="/market">市场行情</router-link>
          <Icon name="chevron" :size="12" />
          <span>{{ item.category }}</span>
        </div>
        <h1 class="page-title" style="display: flex; align-items: center; gap: 10px">
          <span class="tier" :data-tier="item.tier" style="width: 24px; height: 24px; font-size: 12px">
            {{ item.tier }}
          </span>
          <img
            v-if="item.icon"
            class="item-icon lg"
            :src="item.icon"
            :alt="item.name"
            loading="lazy"
          />
          {{ item.name }}
        </h1>
        <div class="chips" style="margin-top: 8px">
          <span class="tag" :class="{ 'tag-live': item.isReal }">
            {{ item.isReal ? '真实行情' : '示例数据' }}
          </span>
          <span v-for="tag in item.tags ?? []" :key="tag" class="tag">{{ tag }}</span>
          <span class="tag">更新 {{ dateTimeLabel(item.updatedAt) }}</span>
        </div>
      </div>
      <div class="spacer"></div>
      <button class="btn" :class="{ primary: watched }" @click="toggleWatch(item.id)">
        <Icon name="star" :size="15" :fill="watched" />
        {{ watched ? '已关注' : '关注物品' }}
      </button>
    </section>

    <section class="detail-grid">
      <div class="card">
        <div class="card-head">
          <span class="title">价格走势</span>
          <span class="sub">{{ range }} 日 · {{ points.length }} 个采样点</span>
          <span v-if="item.forecast?.length" class="badge flat">虚线为平台预测</span>
          <div class="spacer"></div>
          <div class="chips">
            <button
              v-for="option in [7, 14, 30]"
              :key="option"
              class="chip"
              :class="{ active: range === option }"
              @click="range = option"
            >
              {{ option }}D
            </button>
          </div>
        </div>
        <div class="card-body">
          <div class="price-head">
            <div>
              <div class="price-now mono">
                {{ formatPrice(item.price) }}
                <span class="unit">哈夫币</span>
              </div>
              <div class="price-change">
                <span class="mono" :class="(item.change24h ?? 0) >= 0 ? 'text-up' : 'text-down'">
                  {{ pctOrDash(item.change24h) }} 24H
                </span>
                <span class="mono" :class="item.change7d >= 0 ? 'text-up' : 'text-down'">
                  {{ signedPct(item.change7d) }} 7D
                </span>
                <span class="mono" :class="rangeChange >= 0 ? 'text-up' : 'text-down'">
                  {{ signedPct(rangeChange) }} {{ range }}D
                </span>
              </div>
            </div>
            <TrendBadge :direction="item.prediction.direction" :score="item.prediction.score" />
          </div>

          <PriceChart :points="points" :forecast="item.forecast ?? []" :color="color" />
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <span class="title">趋势预测</span>
          <span class="sub">24H 展望</span>
        </div>
        <div class="card-body" style="display: flex; flex-direction: column; gap: 14px">
          <div class="score-line">
            <div>
              <div class="text-dim" style="font-size: 11px; letter-spacing: 1px">TREND SCORE</div>
              <div class="mono" style="font-size: 26px; font-weight: 700; line-height: 1.2">
                {{ item.prediction.score > 0 ? '+' : '' }}{{ item.prediction.score }}
                <span class="text-dim" style="font-size: 12px">/ 100</span>
              </div>
            </div>
            <div style="text-align: right">
              <div class="text-dim" style="font-size: 11px">置信度</div>
              <div class="mono" style="font-size: 17px; font-weight: 600">
                {{ Math.round(item.prediction.confidence * 100) }}%
              </div>
            </div>
          </div>

          <div>
            <div class="score-bar">
              <span class="score-knob" :style="{ left: knobLeft }"></span>
            </div>
            <div class="score-scale mono">
              <span>看跌 -100</span>
              <span>0</span>
              <span>+100 看涨</span>
            </div>
          </div>

          <div class="forecast">
            <div class="forecast-row">
              <span>24H 预期波动</span>
              <b class="mono" :class="item.prediction.expectedPct >= 0 ? 'text-up' : 'text-down'">
                {{ signedPct(item.prediction.expectedPct) }}
              </b>
            </div>
            <div class="forecast-row">
              <span>预测区间</span>
              <b class="mono">
                {{ formatPrice(item.prediction.low) }} ~ {{ formatPrice(item.prediction.high) }}
              </b>
            </div>
            <div class="forecast-row">
              <span>操作建议</span>
              <b :class="`advice-${item.prediction.action}`">{{ item.prediction.actionText }}</b>
            </div>
            <div v-if="item.forecast?.length" class="forecast-row">
              <span>平台预测（近期）</span>
              <b class="mono">{{ formatPrice(item.forecast[item.forecast.length - 1].p) }}</b>
            </div>
          </div>

          <div>
            <div class="text-dim" style="font-size: 11px; letter-spacing: 1px; margin-bottom: 8px">
              因子拆解
            </div>
            <ul class="reason-list">
              <li v-for="reason in item.prediction.reasons" :key="reason.label">
                <span class="reason-mark" :class="reason.direction"></span>
                <span>
                  <b>{{ reason.label }}</b> · {{ reason.detail }}
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <section class="grid cols-2">
      <div class="card">
        <div class="card-head">
          <span class="title">关键指标</span>
          <span class="sub">{{ range }} 日窗口</span>
        </div>
        <div class="card-body">
          <div class="kv">
            <div class="cell">
              <div class="k">区间最高</div>
              <div class="v text-up">{{ formatPrice(stats?.high ?? 0) }}</div>
            </div>
            <div class="cell">
              <div class="k">区间最低</div>
              <div class="v text-down">{{ formatPrice(stats?.low ?? 0) }}</div>
            </div>
            <div class="cell">
              <div class="k">MA5</div>
              <div class="v">{{ formatPrice(stats?.ma5 ?? 0) }}</div>
            </div>
            <div class="cell">
              <div class="k">MA20</div>
              <div class="v">{{ formatPrice(stats?.ma20 ?? 0) }}</div>
            </div>
            <div class="cell">
              <div class="k">24H 成交量</div>
              <div class="v">{{ volumeLabel(item.volume24h) }}</div>
            </div>
            <div class="cell">
              <div class="k">日均波动率</div>
              <div class="v">{{ (item.prediction.volatility * 100).toFixed(2) }}%</div>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <span class="title">买卖策略提示</span>
          <span class="sub">基于趋势分自动生成</span>
        </div>
        <div class="card-body" style="display: flex; flex-direction: column; gap: 12px">
          <div class="strategy" :class="item.prediction.action">
            <strong>{{ item.prediction.actionText }}</strong>
            <span>
              趋势分 {{ item.prediction.score }}，置信度
              {{ Math.round(item.prediction.confidence * 100) }}%。
              {{
                item.prediction.direction === 'up'
                  ? '若价格回踩 MA5 不破，可分批建仓；跌破 MA20 则止损离场。'
                  : item.prediction.direction === 'down'
                    ? '反弹至 MA5 附近优先减仓，避免在下跌通道内补仓。'
                    : '区间内高抛低吸，等待放量突破后再跟进。'
              }}
            </span>
          </div>
          <div class="trend-mini">
            <span class="text-dim" style="font-size: 11px">近 14 日</span>
            <Sparkline :values="item.spark" :width="160" :height="34" />
          </div>
          <p class="text-dim" style="font-size: 11.5px; line-height: 1.7">
            提示：预测基于历史价格统计，不含版本更新、活动与官方调价等外部冲击，请结合游戏内实际情况决策。
          </p>
        </div>
      </div>
    </section>
  </template>
</template>

<style scoped>
.crumb {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  color: var(--dim);
  margin-bottom: 6px;
}

.crumb a:hover {
  color: var(--accent-2);
}

.detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.65fr) minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

.price-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 6px;
}

.price-now {
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.5px;
  line-height: 1.15;
}

.unit {
  font-size: 11px;
  color: var(--dim);
  font-family: var(--sans);
  letter-spacing: 0;
  margin-left: 4px;
}

.price-change {
  display: flex;
  gap: 12px;
  font-size: 11.5px;
  margin-top: 4px;
}

.score-line {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 10px;
}

.score-scale {
  display: flex;
  justify-content: space-between;
  font-size: 9.5px;
  color: var(--dim);
  margin-top: 6px;
}

.forecast {
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 4px 12px;
  background: rgba(255, 255, 255, 0.015);
}

.forecast-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 0;
  font-size: 12px;
  color: var(--muted);
  border-bottom: 1px solid rgba(30, 42, 36, 0.6);
}

.forecast-row:last-child {
  border-bottom: none;
}

.forecast-row b {
  color: var(--text);
  font-weight: 600;
  text-align: right;
}

.advice-buy {
  color: var(--up) !important;
}
.advice-sell {
  color: var(--down) !important;
}
.advice-watch {
  color: var(--accent) !important;
}

.strategy {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid var(--line);
  background: rgba(255, 255, 255, 0.02);
  font-size: 12px;
  color: var(--muted);
  line-height: 1.7;
}

.strategy strong {
  font-size: 13px;
  color: var(--text);
}

.strategy.buy {
  border-color: rgba(79, 209, 139, 0.28);
  background: rgba(79, 209, 139, 0.06);
}

.strategy.buy strong {
  color: var(--up);
}

.strategy.sell {
  border-color: rgba(242, 85, 90, 0.28);
  background: rgba(242, 85, 90, 0.06);
}

.strategy.sell strong {
  color: var(--down);
}

.strategy.watch strong {
  color: var(--accent);
}

.trend-mini {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

@media (max-width: 980px) {
  .detail-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .price-now {
    font-size: 24px;
  }
}
</style>
