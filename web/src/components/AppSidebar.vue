<script setup lang="ts">
import { useRoute } from 'vue-router'
import Icon from './Icon.vue'
import { state } from '../store'

const route = useRoute()
const version = 'v0.0.4'
const logo = `${import.meta.env.BASE_URL}logo.svg`

const nav = [
  { to: '/', label: '总览', icon: 'dashboard' },
  { to: '/market', label: '市场行情', icon: 'market' },
  { to: '/maps', label: '地图与密码门', icon: 'map' },
  { to: '/codes', label: '每日密码', icon: 'key' },
  { to: '/watchlist', label: '关注列表', icon: 'star' }
]

const extra = [{ to: '/about', label: '数据说明', icon: 'info' }]

function isActive(path: string): boolean {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}
</script>

<template>
  <aside class="sidebar">
    <router-link to="/" class="brand">
      <img :src="logo" alt="Logo" />
      <div>
        <div class="brand-title">三角洲行情雷达</div>
        <div class="brand-sub">DELTA MARKET HUB</div>
      </div>
    </router-link>

    <nav class="nav-group">
      <span class="nav-label">WORKSPACE</span>
      <router-link
        v-for="item in nav"
        :key="item.to"
        :to="item.to"
        class="nav-item"
        :class="{ active: isActive(item.to) }"
      >
        <Icon :name="item.icon" :size="17" />
        <span>{{ item.label }}</span>
      </router-link>
    </nav>

    <nav class="nav-group">
      <span class="nav-label">SYSTEM</span>
      <router-link
        v-for="item in extra"
        :key="item.to"
        :to="item.to"
        class="nav-item"
        :class="{ active: isActive(item.to) }"
      >
        <Icon :name="item.icon" :size="17" />
        <span>{{ item.label }}</span>
      </router-link>
    </nav>

    <div class="sidebar-foot">
      <div><strong>版本</strong> {{ version }}</div>
      <div>
        <strong>数据</strong>
        {{ (state.snapshot?.source ?? '').includes('交易行') ? '真实行情' : '示例快照' }}
      </div>
      <div><strong>币种</strong> 哈夫币</div>
      <div class="text-dim" style="margin-top: 6px">示例数据，请以游戏内为准</div>
    </div>
  </aside>
</template>

<style scoped>
.nav-item.active {
  color: var(--accent-2);
  background: var(--accent-soft);
  border-color: rgba(242, 161, 59, 0.25);
}
</style>
