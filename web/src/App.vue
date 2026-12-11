<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppSidebar from './components/AppSidebar.vue'
import MobileNav from './components/MobileNav.vue'
import Icon from './components/Icon.vue'
import { loadAll, state } from './store'
import { clockLabel, dateTimeLabel } from './lib/format'

const route = useRoute()
const router = useRouter()
const keyword = ref('')
const now = ref(new Date())
const refreshing = ref(false)
let timer = 0

onMounted(() => {
  loadAll()
  timer = window.setInterval(() => (now.value = new Date()), 1000)
})

onUnmounted(() => window.clearInterval(timer))

const title = computed(() => (route.meta.title as string) || '总览')
const updatedLabel = computed(() =>
  state.snapshot ? dateTimeLabel(state.snapshot.updatedAt) : '未同步'
)
const liveData = computed(() => (state.snapshot?.source ?? '').includes('交易行'))

async function refresh(): Promise<void> {
  refreshing.value = true
  await loadAll(true)
  window.setTimeout(() => (refreshing.value = false), 400)
}

function search(): void {
  const value = keyword.value.trim()
  router.push({ name: 'market', query: value ? { q: value } : {} })
}
</script>

<template>
  <div class="app-shell">
    <AppSidebar />

    <div class="app-main">
      <header class="topbar">
        <div style="min-width: 0">
          <div class="topbar-title">{{ title }}</div>
          <div class="topbar-sub">
            {{ liveData ? 'LIVE MARKET' : 'DEMO SNAPSHOT' }} · {{ updatedLabel }}
          </div>
        </div>

        <label class="search">
          <Icon name="search" :size="15" />
          <input
            v-model="keyword"
            type="search"
            placeholder="搜索物品 / 分类，回车查看行情"
            @keyup.enter="search"
          />
        </label>

        <span class="status-pill">
          <i class="dot" :class="{ warn: !liveData }"></i>
          <span class="status-text">{{ liveData ? '真实行情' : '示例数据' }}</span>
        </span>

        <span class="clock">{{ clockLabel(now) }}</span>

        <button
          class="icon-btn"
          title="刷新数据"
          :style="{ transform: refreshing ? 'rotate(360deg)' : 'none', transition: 'transform .5s' }"
          @click="refresh"
        >
          <Icon name="refresh" :size="16" />
        </button>
      </header>

      <main class="content">
        <div v-if="state.error" class="banner">
          <Icon name="alert" :size="15" />
          <span>{{ state.error }}，当前展示可用的本地数据。</span>
        </div>

        <div v-if="state.loading" class="empty">
          <strong>正在加载行情与地图数据…</strong>
          <span>首次加载会生成价格序列与趋势评分</span>
        </div>

        <div v-else class="fade-in">
          <router-view />
        </div>
      </main>
    </div>

    <MobileNav />
  </div>
</template>
