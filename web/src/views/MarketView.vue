<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { isWatched, itemViews, toggleWatch } from '../store'
import { formatPrice, pctOrDash, volumeLabel } from '../lib/format'
import Sparkline from '../components/Sparkline.vue'
import TrendBadge from '../components/TrendBadge.vue'
import Icon from '../components/Icon.vue'

const route = useRoute()
const keyword = ref(typeof route.query.q === 'string' ? route.query.q : '')
const category = ref('全部')
const sort = ref<'change' | 'price' | 'volume' | 'name'>('change')

watch(
  () => route.query.q,
  (value) => {
    keyword.value = typeof value === 'string' ? value : ''
  }
)

const categories = computed(() => ['全部', ...Array.from(new Set(itemViews.value.map((item) => item.category)))])

const filtered = computed(() => {
  let list = itemViews.value
  if (category.value !== '全部') {
    list = list.filter((item) => item.category === category.value)
  }
  const query = keyword.value.trim().toLowerCase()
  if (query) {
    list = list.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        (item.tags ?? []).some((tag) => tag.toLowerCase().includes(query))
    )
  }
  const sorted = [...list]
  if (sort.value === 'price') sorted.sort((a, b) => b.price - a.price)
  else if (sort.value === 'volume') sorted.sort((a, b) => b.volume24h - a.volume24h)
  else if (sort.value === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
  else sorted.sort((a, b) => (b.change24h ?? -Infinity) - (a.change24h ?? -Infinity))
  return sorted
})
</script>

<template>
  <section class="page-head">
    <div>
      <h1 class="page-title">市场行情</h1>
      <p class="page-desc">
        按分类与涨跌幅筛选物品，点击任意物品查看价格曲线、均线结构与趋势预测区间。
      </p>
    </div>
  </section>

  <div class="toolbar card pad">
    <label class="search" style="margin-left: 0; max-width: 300px">
      <Icon name="search" :size="15" />
      <input v-model="keyword" type="search" placeholder="搜索物品名称 / 标签" />
    </label>

    <div class="chips">
      <button
        v-for="item in categories"
        :key="item"
        class="chip"
        :class="{ active: category === item }"
        @click="category = item"
      >
        {{ item }}
      </button>
    </div>

    <div class="spacer"></div>

    <label class="sort">
      <span class="text-dim">排序</span>
      <select v-model="sort" class="input" style="width: 118px; height: 32px">
        <option value="change">涨跌幅</option>
        <option value="price">价格</option>
        <option value="volume">成交量</option>
        <option value="name">名称</option>
      </select>
    </label>
  </div>

  <div class="card">
    <div class="card-head">
      <span class="title">行情列表</span>
      <span class="sub">{{ filtered.length }} 件物品 · 哈夫币</span>
      <div class="spacer"></div>
      <span class="badge flat">趋势分 -100 ~ 100</span>
    </div>

    <div v-if="!filtered.length" class="empty">
      <strong>没有匹配的物品</strong>
      <span>试试更换关键词或分类</span>
    </div>

    <div v-else style="overflow-x: auto">
      <table class="table">
        <thead>
          <tr>
            <th style="width: 30%">物品</th>
            <th>现价</th>
            <th>24H</th>
            <th class="hide-sm">7D</th>
            <th class="hide-sm">24H 成交量</th>
            <th class="hide-sm">近 14 日</th>
            <th>趋势</th>
            <th style="width: 44px"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in filtered" :key="item.id" @click="$router.push(`/market/${item.id}`)">
            <td>
              <div class="item-cell">
                <span class="tier" :data-tier="item.tier">{{ item.tier }}</span>
                <img v-if="item.icon" class="item-icon" :src="item.icon" :alt="item.name" loading="lazy" />
                <div style="min-width: 0">
                  <div class="item-name">{{ item.name }}</div>
                  <div class="item-cat">{{ item.category }}</div>
                </div>
              </div>
            </td>
            <td class="price">{{ formatPrice(item.price) }}</td>
            <td class="mono" :class="(item.change24h ?? 0) >= 0 ? 'text-up' : 'text-down'">
              {{ pctOrDash(item.change24h) }}
            </td>
            <td class="mono hide-sm" :class="item.change7d >= 0 ? 'text-up' : 'text-down'">
              {{ pctOrDash(item.change7d) }}
            </td>
            <td class="mono hide-sm text-muted">{{ volumeLabel(item.volume24h) }}</td>
            <td class="hide-sm"><Sparkline :values="item.spark" :width="92" :height="26" /></td>
            <td><TrendBadge :direction="item.prediction.direction" :score="item.prediction.score" /></td>
            <td>
              <button
                class="icon-btn"
                :class="{ active: isWatched(item.id) }"
                :title="isWatched(item.id) ? '取消关注' : '加入关注'"
                @click.stop="toggleWatch(item.id)"
              >
                <Icon name="star" :size="15" :fill="isWatched(item.id)" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}

.sort {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
}
</style>
