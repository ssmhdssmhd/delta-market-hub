<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { doors, maps, state } from '../store'
import { resolveCode } from '../lib/codes'
import MapCanvas from '../components/MapCanvas.vue'
import Icon from '../components/Icon.vue'

type LayerKey = 'keypads' | 'extracts' | 'loot' | 'bosses'

const route = useRoute()
const map = computed(() => maps.value.find((item) => item.id === String(route.params.id)))

const layers = reactive<Record<LayerKey, boolean>>({
  keypads: true,
  extracts: true,
  loot: true,
  bosses: true
})

const TABS: { key: LayerKey; label: string; color: string; glyph: string }[] = [
  { key: 'keypads', label: '密码门', color: '#f2a13b', glyph: '码' },
  { key: 'extracts', label: '撤离点', color: '#4fd18b', glyph: '撤' },
  { key: 'loot', label: '物资点', color: '#b18cff', glyph: '物' },
  { key: 'bosses', label: '首领', color: '#f2555a', glyph: '首' }
]

const tab = ref<LayerKey>('keypads')
const active = ref<string | null>(null)
const resetHour = computed(() => state.codeBook?.rotation.resetHour ?? 8)

const list = computed(() => (map.value ? map.value[tab.value] : []))

const activeTab = computed(() => TABS.find((item) => item.key === tab.value) ?? TABS[0])

function doorOf(markerId: string) {
  return doors.value.find((door) => door.doorId === markerId)
}

function codeOf(markerId: string): string {
  const door = doorOf(markerId)
  return door ? resolveCode(door, new Date(), resetHour.value) : ''
}

function focus(markerId: string): void {
  active.value = active.value === markerId ? null : markerId
}
</script>

<template>
  <div v-if="!map" class="empty">
    <strong>未找到该地图</strong>
    <router-link to="/maps" class="btn sm" style="margin-top: 8px">返回地图列表</router-link>
  </div>

  <template v-else>
    <section class="page-head">
      <div>
        <div class="crumb">
          <router-link to="/maps">地图与密码门</router-link>
          <Icon name="chevron" :size="12" />
          <span>{{ map.name }}</span>
        </div>
        <h1 class="page-title" :style="{ color: map.accent }">{{ map.name }}</h1>
        <p class="page-desc">{{ map.desc }}</p>
        <div class="chips" style="margin-top: 9px">
          <span class="badge flat">{{ map.mode }}</span>
          <span class="badge flat">难度 {{ map.difficulty }}</span>
          <span class="badge flat">{{ map.size }}型</span>
          <span class="badge flat">{{ map.nameEn }}</span>
        </div>
      </div>
      <div class="spacer"></div>
      <router-link to="/codes" class="btn">
        <Icon name="key" :size="15" />
        每日密码
      </router-link>
    </section>

    <div class="map-layout">
      <div class="card">
        <div class="card-head">
          <span class="title">点位示意</span>
          <span class="sub">点击标记查看详情</span>
          <div class="spacer"></div>
          <div class="legend">
            <button
              v-for="item in TABS"
              :key="item.key"
              class="legend-item"
              :class="{ off: !layers[item.key] }"
              @click="layers[item.key] = !layers[item.key]"
            >
              <span class="legend-swatch" :style="{ background: item.color }"></span>
              {{ item.label }}
            </button>
          </div>
        </div>
        <div class="card-body">
          <MapCanvas :map="map" :layers="layers" :active-id="active" @select="active = $event.id" />
          <p class="text-dim" style="font-size: 11px; margin-top: 10px">
            坐标网格：横向 A-H，纵向 1-8。点位坐标为归一化示意值，需按实际地图校准。
          </p>
        </div>
      </div>

      <div class="card side">
        <div class="card-head">
          <div class="chips">
            <button
              v-for="item in TABS"
              :key="item.key"
              class="chip"
              :class="{ active: tab === item.key }"
              @click="tab = item.key"
            >
              {{ item.label }}
              <span class="mono" style="opacity: 0.6">{{ map[item.key].length }}</span>
            </button>
          </div>
        </div>

        <div class="side-list">
          <div
            v-for="marker in list"
            :key="marker.id"
            class="marker-row"
            :class="{ active: active === marker.id }"
            @click="focus(marker.id)"
          >
            <span
              class="marker-icon"
              :style="{
                background: `color-mix(in srgb, ${activeTab.color} 18%, transparent)`,
                color: activeTab.color
              }"
            >
              {{ activeTab.glyph }}
            </span>
            <div style="min-width: 0; flex: 1">
              <div class="marker-name">{{ marker.name }}</div>
              <div class="marker-meta">
                <span v-if="marker.area">{{ marker.area }}</span>
                <span v-if="marker.grid" class="mono">网格 {{ marker.grid }}</span>
                <span v-if="marker.type">{{ marker.type }}</span>
              </div>
              <div v-if="marker.note" class="marker-note">{{ marker.note }}</div>
              <div v-if="marker.hint" class="marker-note text-dim">{{ marker.hint }}</div>
              <div v-if="tab === 'keypads'" class="marker-code">
                <span class="text-dim">今日密码</span>
                <b class="mono">{{ codeOf(marker.id) || '——' }}</b>
                <router-link to="/codes" class="text-accent" style="font-size: 11px">详情</router-link>
              </div>
            </div>
            <Icon v-if="active === marker.id" name="check" :size="14" />
          </div>

          <div v-if="!list.length" class="empty" style="padding: 32px 12px">
            <strong>该图层暂无点位</strong>
            <span>可在 data/maps.json 中补充</span>
          </div>
        </div>
      </div>
    </div>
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

.map-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

.side {
  display: flex;
  flex-direction: column;
  max-height: 720px;
}

.side-list {
  padding: 8px;
  overflow-y: auto;
}

.marker-name {
  font-size: 13px;
  font-weight: 600;
}

.marker-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 10.5px;
  color: var(--dim);
  margin-top: 1px;
}

.marker-note {
  font-size: 11.5px;
  color: var(--muted);
  margin-top: 4px;
  line-height: 1.55;
}

.marker-code {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
  font-size: 11px;
}

.marker-code b {
  color: var(--accent-2);
  font-size: 14px;
  letter-spacing: 2px;
}

@media (max-width: 980px) {
  .map-layout {
    grid-template-columns: minmax(0, 1fr);
  }
  .side {
    max-height: none;
  }
}
</style>
