<script setup lang="ts">
import { useRoute } from 'vue-router'
import Icon from './Icon.vue'

const route = useRoute()

const items = [
  { to: '/', label: '总览', icon: 'dashboard' },
  { to: '/market', label: '行情', icon: 'market' },
  { to: '/maps', label: '地图', icon: 'map' },
  { to: '/codes', label: '密码', icon: 'key' },
  { to: '/watchlist', label: '关注', icon: 'star' }
]

function isActive(path: string): boolean {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}
</script>

<template>
  <nav class="mobile-nav">
    <router-link
      v-for="item in items"
      :key="item.to"
      :to="item.to"
      :class="{ active: isActive(item.to) }"
    >
      <Icon :name="item.icon" :size="18" />
      <span>{{ item.label }}</span>
    </router-link>
  </nav>
</template>

<style scoped>
a.active {
  color: var(--accent-2);
}
</style>
