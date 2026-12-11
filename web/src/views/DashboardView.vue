<script setup lang="ts">
import { computed } from 'vue'
import { doors, itemViews, maps, marketStats, state } from '../store'
import { resolveCode } from '../lib/codes'
import { compact, formatPrice, pctOrDash } from '../lib/format'
import StatCard from '../components/StatCard.vue'
import Sparkline from '../components/Sparkline.vue'
import TrendBadge from '../components/TrendBadge.vue'
import MapCanvas from '../components/MapCanvas.vue'
import Icon from '../components/Icon.vue'

const gainers = computed(() =>
  [...itemViews.value].sort((a, b) => (b.change24h ?? -Infinity) - (a.change24h ?? -Infinity)).slice(0, 5)
)
const losers = computed(() =>
  [...itemViews.value].sort((a, b) => (a.change24h ?? Infinity) - (b.change24h ?? Infinity)).slice(0, 5)
)
const highValue = computed(() => [...itemViews.value].sort((a, b) => b.price - a.price).slice(0, 6))

const resetHour = computed(() => state.codeBook?.rotation.resetHour ?? 8)
const todayCodes = computed(() =>
  doors.value.slice(0, 4).map((door) => ({
    door,
    code: resolveCode(door, new Date(), resetHour.value)
  }))
)

const upRatio = computed(() => {
  const stats = marketStats.value
  return stats.total ? `${Math.round((stats.up / stats.total) * 100)}%` : '—'
})
</script>

<template>
  <section class="page-head">
    <div>
      <h1 class="page-title">作战总览</h1>
      <p class="page-desc">
        行情快照、趋势评分与今日密码门取码，一屏掌握买卖节奏与补给路线。
      </p>
    </div>
    <div class="spacer"></div>
    <router-link to="/market" class="btn">
      全部行情
      <Icon name="chevron" :size="14" />
    </router-link>
  </section>

  <div class="banner">
    <Icon name="alert" :size="15" />
    <span>
      当前为 <strong>示例数据快照</strong>，价格与密码用于演示取数与趋势算法，请以游戏内实际为准。
      在 <router-link to="/about" style="text-decoration: underline">数据说明</router-link> 中可查看接入真实接口的方式。
    </span>
  </div>

  <section class="grid cols-4">
    <StatCard
      label="监测物品"
      :value="String(marketStats.total)"
      :hint="`覆盖 ${new Set(itemViews.map((i) => i.category)).size} 个分类`"
    />
    <StatCard
      label="看涨 / 看跌"
      :value="`${marketStats.up} / ${marketStats.down}`"
      :hint="`看涨占比 ${upRatio}`"
      :accent="marketStats.up >= marketStats.down ? 'var(--up)' : 'var(--down)'"
    />
    <StatCard
      label="24H 市场成交额"
      :value="marketStats.turnover ? compact(marketStats.turnover) : '—'"
      :hint="marketStats.turnover ? '按当前价 × 24H 成交量估算' : '数据源未提供成交量'"
    />
    <StatCard
      label="最高涨幅"
      :value="marketStats.gainer ? pctOrDash(marketStats.gainer.change24h) : '—'"
      :hint="marketStats.gainer?.name ?? '暂无数据'"
      :accent="(marketStats.gainer?.change24h ?? 0) >= 0 ? 'var(--up)' : 'var(--down)'"
    />
  </section>

  <section class="grid cols-2">
    <div class="card">
      <div class="card-head">
        <span class="title">涨幅榜</span>
        <span class="sub">24H</span>
        <div class="spacer"></div>
        <router-link to="/market" class="btn ghost sm">查看全部</router-link>
      </div>
      <div class="card-body" style="padding: 6px 18px 10px">
        <router-link
          v-for="item in gainers"
          :key="item.id"
          :to="`/market/${item.id}`"
          class="list-row"
        >
          <span class="tier" :data-tier="item.tier">{{ item.tier }}</span>
          <div style="min-width: 0; flex: 1">
            <div class="item-name">{{ item.name }}</div>
            <div class="item-cat">{{ item.category }}</div>
          </div>
          <Sparkline :values="item.spark" :width="62" :height="22" />
          <div style="text-align: right; min-width: 96px">
            <div class="price">{{ formatPrice(item.price) }}</div>
            <div class="mono" :class="(item.change24h ?? 0) >= 0 ? 'text-up' : 'text-down'" style="font-size: 11.5px">
              {{ pctOrDash(item.change24h) }}
            </div>
          </div>
        </router-link>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <span class="title">跌幅榜</span>
        <span class="sub">24H</span>
        <div class="spacer"></div>
        <router-link to="/market" class="btn ghost sm">查看全部</router-link>
      </div>
      <div class="card-body" style="padding: 6px 18px 10px">
        <router-link
          v-for="item in losers"
          :key="item.id"
          :to="`/market/${item.id}`"
          class="list-row"
        >
          <span class="tier" :data-tier="item.tier">{{ item.tier }}</span>
          <div style="min-width: 0; flex: 1">
            <div class="item-name">{{ item.name }}</div>
            <div class="item-cat">{{ item.category }}</div>
          </div>
          <Sparkline :values="item.spark" :width="62" :height="22" />
          <div style="text-align: right; min-width: 96px">
            <div class="price">{{ formatPrice(item.price) }}</div>
            <div class="mono" :class="(item.change24h ?? 0) >= 0 ? 'text-up' : 'text-down'" style="font-size: 11.5px">
              {{ pctOrDash(item.change24h) }}
            </div>
          </div>
        </router-link>
      </div>
    </div>
  </section>

  <section class="grid cols-2">
    <div class="card">
      <div class="card-head">
        <span class="title">今日密码门</span>
        <span class="sub">08:00 轮换</span>
        <div class="spacer"></div>
        <router-link to="/codes" class="btn ghost sm">全部密码</router-link>
      </div>
      <div class="card-body" style="padding: 6px 18px 12px">
        <router-link
          v-for="entry in todayCodes"
          :key="entry.door.doorId"
          :to="`/maps/${entry.door.mapId}`"
          class="list-row"
        >
          <div style="min-width: 0; flex: 1">
            <div class="item-name">{{ entry.door.name }}</div>
            <div class="item-cat">{{ entry.door.mapName }} · {{ entry.door.area }}</div>
          </div>
          <span class="mono code-inline">{{ entry.code }}</span>
          <Icon name="chevron" :size="14" />
        </router-link>
        <div v-if="!todayCodes.length" class="empty">暂无密码数据</div>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <span class="title">地图速览</span>
        <span class="sub">{{ maps.length }} 张地图</span>
        <div class="spacer"></div>
        <router-link to="/maps" class="btn ghost sm">全部地图</router-link>
      </div>
      <div class="card-body">
        <div class="mini-maps">
          <router-link
            v-for="map in maps.slice(0, 4)"
            :key="map.id"
            :to="`/maps/${map.id}`"
            class="mini-map"
          >
            <MapCanvas :map="map" compact :labels="false" />
            <div class="mini-meta">
              <strong>{{ map.name }}</strong>
              <span>{{ map.difficulty }} · {{ map.keypads.length }} 个密码门</span>
            </div>
          </router-link>
        </div>
      </div>
    </div>
  </section>

  <div class="card">
    <div class="card-head">
      <span class="title">高价值物品</span>
      <span class="sub">按单价排序</span>
      <div class="spacer"></div>
      <router-link to="/watchlist" class="btn ghost sm">管理关注</router-link>
    </div>
    <div style="overflow-x: auto">
      <table class="table">
        <thead>
          <tr>
            <th>物品</th>
            <th>分类</th>
            <th>现价</th>
            <th class="hide-sm">24H</th>
            <th class="hide-sm">走势</th>
            <th>趋势</th>
            <th class="hide-sm">建议</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in highValue" :key="item.id" @click="$router.push(`/market/${item.id}`)">
            <td>
              <div class="item-cell">
                <span class="tier" :data-tier="item.tier">{{ item.tier }}</span>
                <span class="item-name">{{ item.name }}</span>
              </div>
            </td>
            <td class="text-muted">{{ item.category }}</td>
            <td class="price">{{ formatPrice(item.price) }}</td>
            <td class="mono hide-sm" :class="(item.change24h ?? 0) >= 0 ? 'text-up' : 'text-down'">
              {{ pctOrDash(item.change24h) }}
            </td>
            <td class="hide-sm"><Sparkline :values="item.spark" :width="76" :height="24" /></td>
            <td><TrendBadge :direction="item.prediction.direction" :score="item.prediction.score" /></td>
            <td class="hide-sm text-muted" style="font-size: 12px">{{ item.prediction.actionText }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.code-inline {
  color: var(--accent-2);
  font-size: 16px;
  letter-spacing: 2px;
  font-weight: 600;
}

.mini-maps {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.mini-map {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 8px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.015);
  transition: border-color 0.16s, transform 0.16s;
}

.mini-map:hover {
  border-color: rgba(242, 161, 59, 0.35);
  transform: translateY(-1px);
}

.mini-meta {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 0 2px 2px;
}

.mini-meta strong {
  font-size: 12px;
  font-weight: 600;
}

.mini-meta span {
  font-size: 10.5px;
  color: var(--dim);
}

@media (max-width: 520px) {
  .mini-maps {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
