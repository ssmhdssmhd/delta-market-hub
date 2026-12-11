<script setup lang="ts">
import { computed, reactive } from 'vue'
import { alertHits, alertState, itemViews, removeAlert, setAlert, toggleWatch, watchState } from '../store'
import { formatPrice, pctOrDash } from '../lib/format'
import Sparkline from '../components/Sparkline.vue'
import TrendBadge from '../components/TrendBadge.vue'
import Icon from '../components/Icon.vue'

const watched = computed(() => itemViews.value.filter((item) => watchState.ids.includes(item.id)))
const draft = reactive<Record<string, string>>({})

function alertOf(itemId: string) {
  return alertState.list.find((alert) => alert.itemId === itemId)
}

function saveAlert(itemId: string, price: number): void {
  const value = Number(draft[itemId])
  if (!value || value <= 0) return
  setAlert({
    itemId,
    price: Math.round(value),
    kind: value > price ? 'above' : 'below'
  })
  draft[itemId] = ''
}
</script>

<template>
  <section class="page-head">
    <div>
      <h1 class="page-title">关注列表</h1>
      <p class="page-desc">把常买卖的物品加入关注，设置价格提醒阈值，行情触发时会在此提示。</p>
    </div>
    <div class="spacer"></div>
    <router-link to="/market" class="btn">
      去行情页挑选
      <Icon name="chevron" :size="14" />
    </router-link>
  </section>

  <div v-if="alertHits.length" class="banner">
    <Icon name="alert" :size="15" />
    <span>
      已触发 {{ alertHits.length }} 条价格提醒：
      <template v-for="(hit, index) in alertHits" :key="hit.alert.itemId">
        <strong>{{ hit.item.name }}</strong>
        {{ hit.alert.kind === 'above' ? '高于' : '低于' }} {{ formatPrice(hit.alert.price) }}
        <span v-if="index < alertHits.length - 1">，</span>
      </template>
    </span>
  </div>

  <div v-if="!watched.length" class="card empty">
    <Icon name="star" :size="26" />
    <strong>还没有关注任何物品</strong>
    <span>在行情列表点击星标即可加入关注</span>
    <router-link to="/market" class="btn sm" style="margin-top: 8px">浏览行情</router-link>
  </div>

  <section v-else class="grid cols-2">
    <article v-for="item in watched" :key="item.id" class="card watch-card">
      <div class="watch-head">
        <span class="tier" :data-tier="item.tier">{{ item.tier }}</span>
        <div style="min-width: 0; flex: 1">
          <router-link :to="`/market/${item.id}`" class="item-name">{{ item.name }}</router-link>
          <div class="item-cat">{{ item.category }} · {{ item.tags?.[0] ?? '常驻交易' }}</div>
        </div>
        <TrendBadge :direction="item.prediction.direction" :score="item.prediction.score" />
        <button class="icon-btn active" title="取消关注" @click="toggleWatch(item.id)">
          <Icon name="star" :size="15" fill />
        </button>
      </div>

      <div class="watch-body">
        <div>
          <div class="price" style="font-size: 20px">{{ formatPrice(item.price) }}</div>
          <div class="mono" :class="(item.change24h ?? 0) >= 0 ? 'text-up' : 'text-down'" style="font-size: 11.5px">
            {{ pctOrDash(item.change24h) }} 24H
          </div>
        </div>
        <Sparkline :values="item.spark" :width="104" :height="30" />
      </div>

      <div class="watch-alert">
        <div class="alert-state">
          <Icon name="alert" :size="13" />
          <span v-if="alertOf(item.id)" class="mono">
            {{ alertOf(item.id)?.kind === 'above' ? '≥' : '≤' }}
            {{ formatPrice(alertOf(item.id)?.price ?? 0) }}
          </span>
          <span v-else class="text-dim">未设置提醒</span>
        </div>
        <div class="alert-form">
          <input
            v-model="draft[item.id]"
            class="input"
            inputmode="numeric"
            placeholder="目标价"
            style="width: 100px; height: 30px"
            @keyup.enter="saveAlert(item.id, item.price)"
          />
          <button class="btn sm" @click="saveAlert(item.id, item.price)">设置</button>
          <button v-if="alertOf(item.id)" class="btn ghost sm" @click="removeAlert(item.id)">清除</button>
        </div>
      </div>
    </article>
  </section>
</template>

<style scoped>
.watch-card {
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.watch-head {
  display: flex;
  align-items: center;
  gap: 9px;
}

.watch-body {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.015);
}

.watch-alert {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.alert-state {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--accent);
}

.alert-form {
  display: flex;
  align-items: center;
  gap: 6px;
}
</style>
