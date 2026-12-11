<script setup lang="ts">
import { computed } from 'vue'
import type { GameMap, MapMarker } from '../types'

const props = withDefaults(
  defineProps<{
    map: GameMap
    compact?: boolean
    labels?: boolean
    activeId?: string | null
    layers?: Record<string, boolean>
  }>(),
  { compact: false, labels: true, activeId: null }
)

const emit = defineEmits<{ (e: 'select', marker: MapMarker): void }>()

const LAYER_META = [
  { key: 'keypads', label: '密码门', color: '#f2a13b' },
  { key: 'extracts', label: '撤离点', color: '#4fd18b' },
  { key: 'loot', label: '物资点', color: '#b18cff' },
  { key: 'bosses', label: '首领', color: '#f2555a' }
] as const

const zoneShapes = computed(() =>
  props.map.zones.map((zone) => {
    const points = zone.points
      .trim()
      .split(/\s+/)
      .map((pair) => pair.split(',').map(Number))
    const cx = points.reduce((sum, p) => sum + p[0], 0) / points.length
    const cy = points.reduce((sum, p) => sum + p[1], 0) / points.length
    return { ...zone, cx, cy }
  })
)

const markers = computed(() => {
  const layers = props.layers ?? {}
  const list: (MapMarker & { kind: string; color: string })[] = []
  for (const meta of LAYER_META) {
    if (layers[meta.key] === false) continue
    const source = (props.map as unknown as Record<string, MapMarker[]>)[meta.key] ?? []
    for (const marker of source) {
      list.push({ ...marker, kind: meta.key, color: meta.color })
    }
  }
  return list
})

const gridLines = [10, 20, 30, 40, 50, 60, 70, 80, 90]
const colLabels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
const rowLabels = ['1', '2', '3', '4', '5', '6', '7', '8']
</script>

<template>
  <div class="map-canvas" :class="{ compact }">
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
      <g v-if="!compact">
        <line
          v-for="n in gridLines"
          :key="`v-${n}`"
          :x1="n"
          :x2="n"
          y1="0"
          y2="100"
          class="map-grid-line"
        />
        <line
          v-for="n in gridLines"
          :key="`h-${n}`"
          x1="0"
          x2="100"
          :y1="n"
          :y2="n"
          class="map-grid-line"
        />
        <text
          v-for="(label, i) in colLabels"
          :key="`c-${label}`"
          :x="5 + i * 12"
          y="4"
          class="map-label"
          text-anchor="middle"
        >
          {{ label }}
        </text>
        <text
          v-for="(label, i) in rowLabels"
          :key="`r-${label}`"
          x="2.4"
          :y="9 + i * 12"
          class="map-label"
          text-anchor="middle"
        >
          {{ label }}
        </text>
      </g>

      <polygon
        v-for="zone in zoneShapes"
        :key="zone.name"
        :points="zone.points"
        class="map-zone"
        :class="zone.tone"
      />

      <template v-if="!compact && labels">
        <text
          v-for="zone in zoneShapes"
          :key="`zl-${zone.name}`"
          :x="zone.cx"
          :y="zone.cy"
          class="map-label"
          text-anchor="middle"
        >
          {{ zone.name }}
        </text>
      </template>

      <g
        v-for="marker in markers"
        :key="marker.id"
        class="marker"
        @click.stop="emit('select', marker)"
      >
        <circle :cx="marker.x" :cy="marker.y" r="4" :fill="marker.color" opacity="0.14" />
        <circle
          v-if="activeId === marker.id"
          :cx="marker.x"
          :cy="marker.y"
          r="4.4"
          fill="none"
          :stroke="marker.color"
          stroke-width="0.7"
        />
        <rect
          v-if="marker.kind === 'keypads'"
          :x="marker.x - 1.6"
          :y="marker.y - 1.6"
          width="3.2"
          height="3.2"
          rx="0.7"
          :fill="marker.color"
          stroke="#0b0e0d"
          stroke-width="0.35"
        />
        <circle
          v-else-if="marker.kind === 'extracts'"
          :cx="marker.x"
          :cy="marker.y"
          r="1.9"
          :fill="marker.color"
          stroke="#0b0e0d"
          stroke-width="0.35"
        />
        <polygon
          v-else-if="marker.kind === 'loot'"
          :points="`${marker.x},${marker.y - 2.1} ${marker.x + 2.1},${marker.y} ${marker.x},${marker.y + 2.1} ${marker.x - 2.1},${marker.y}`"
          :fill="marker.color"
          stroke="#0b0e0d"
          stroke-width="0.3"
        />
        <polygon
          v-else
          :points="`${marker.x},${marker.y - 2.2} ${marker.x + 2.3},${marker.y + 1.7} ${marker.x - 2.3},${marker.y + 1.7}`"
          :fill="marker.color"
          stroke="#0b0e0d"
          stroke-width="0.3"
        />
        <text
          v-if="!compact && labels"
          :x="marker.x + 2.8"
          :y="marker.y + 0.9"
          class="marker-label"
        >
          {{ marker.name }}
        </text>
      </g>
    </svg>
  </div>
</template>
