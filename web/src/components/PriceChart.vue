<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Point } from '../types'
import { formatPrice, timeLabel } from '../lib/format'

let seq = 0

const props = withDefaults(
  defineProps<{
    points: Point[]
    forecast?: Point[]
    color?: string
    unit?: string
  }>(),
  { forecast: () => [], color: '#f2a13b', unit: '哈夫币' }
)

const W = 760
const H = 260
const PAD = { l: 64, r: 18, t: 20, b: 32 }
const uid = `chart-${++seq}`

const allPoints = computed<Point[]>(() => [...props.points, ...props.forecast])

const bounds = computed(() => {
  const values = allPoints.value.map((p) => p.p)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || max * 0.02 || 1
  return { min: Math.max(0, min - span * 0.1), max: max + span * 0.1 }
})

function xAt(index: number): number {
  const count = Math.max(1, allPoints.value.length - 1)
  return PAD.l + (index / count) * (W - PAD.l - PAD.r)
}

function yAt(value: number): number {
  const span = bounds.value.max - bounds.value.min || 1
  return H - PAD.b - ((value - bounds.value.min) / span) * (H - PAD.t - PAD.b)
}

const linePath = computed(() =>
  props.points.map((point, index) => `${index === 0 ? 'M' : 'L'}${xAt(index).toFixed(2)},${yAt(point.p).toFixed(2)}`).join(' ')
)

/** 未来预测曲线：从最后一个真实点接出，虚线渲染 */
const forecastPath = computed(() => {
  if (!props.forecast.length || !props.points.length) return ''
  const startIndex = props.points.length - 1
  const start = props.points[props.points.length - 1]
  const segments = [`M${xAt(startIndex).toFixed(2)},${yAt(start.p).toFixed(2)}`]
  props.forecast.forEach((point, offset) => {
    segments.push(`L${xAt(startIndex + 1 + offset).toFixed(2)},${yAt(point.p).toFixed(2)}`)
  })
  return segments.join(' ')
})

const areaPath = computed(() => {
  if (!props.points.length) return ''
  const lastX = xAt(props.points.length - 1)
  return `${linePath.value} L${lastX.toFixed(2)},${H - PAD.b} L${PAD.l},${H - PAD.b} Z`
})

const yTicks = computed(() => {
  const count = 4
  return Array.from({ length: count + 1 }, (_, i) => {
    const value = bounds.value.min + ((bounds.value.max - bounds.value.min) * i) / count
    return { value, y: yAt(value) }
  })
})

const xTicks = computed(() => {
  const total = allPoints.value.length
  if (!total) return []
  const count = Math.min(5, total)
  const step = (total - 1) / Math.max(1, count - 1)
  return Array.from({ length: count }, (_, i) => {
    const index = Math.round(i * step)
    return { index, x: xAt(index), label: axisLabel(allPoints.value[index].t) }
  })
})

const isHourly = computed(() => {
  const list = allPoints.value
  return list.length > 1 && list[list.length - 1].t - list[0].t < 3 * 86_400_000
})

function axisLabel(t: number): string {
  if (!isHourly.value) return timeLabel(t)
  const date = new Date(t)
  return `${String(date.getHours()).padStart(2, '0')}:00`
}

const lastPoint = computed(() => props.points[props.points.length - 1])

const hoverIndex = ref<number | null>(null)

function onMove(event: MouseEvent) {
  const target = event.currentTarget as SVGSVGElement
  const rect = target.getBoundingClientRect()
  const relative = ((event.clientX - rect.left) / rect.width) * W
  const ratio = (relative - PAD.l) / (W - PAD.l - PAD.r)
  const index = Math.round(ratio * (allPoints.value.length - 1))
  hoverIndex.value = Math.max(0, Math.min(props.points.length - 1, index))
}

const hoverPoint = computed(() => {
  if (hoverIndex.value === null) return null
  const point = props.points[hoverIndex.value]
  return point ? { point, x: xAt(hoverIndex.value), y: yAt(point.p) } : null
})
</script>

<template>
  <div class="chart-wrap">
    <svg
      :viewBox="`0 0 ${W} ${H}`"
      class="chart"
      role="img"
      aria-label="价格走势图"
      @mousemove="onMove"
      @mouseleave="hoverIndex = null"
    >
      <defs>
        <linearGradient :id="`${uid}-fill`" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" :stop-color="color" stop-opacity="0.26" />
          <stop offset="1" :stop-color="color" stop-opacity="0" />
        </linearGradient>
      </defs>

      <g>
        <line
          v-for="tick in yTicks"
          :key="`y-${tick.value}`"
          :x1="PAD.l"
          :x2="W - PAD.r"
          :y1="tick.y"
          :y2="tick.y"
          stroke="rgba(255,255,255,0.06)"
          stroke-width="1"
        />
        <text
          v-for="tick in yTicks"
          :key="`yl-${tick.value}`"
          :x="PAD.l - 10"
          :y="tick.y + 3.5"
          text-anchor="end"
          fill="#617068"
          font-size="10"
          font-family="var(--mono)"
        >
          {{ formatPrice(tick.value) }}
        </text>
        <text
          v-for="tick in xTicks"
          :key="`x-${tick.index}`"
          :x="tick.x"
          :y="H - 10"
          text-anchor="middle"
          fill="#617068"
          font-size="10"
          font-family="var(--mono)"
        >
          {{ tick.label }}
        </text>
      </g>

      <path :d="areaPath" :fill="`url(#${uid}-fill)`" />
      <path :d="linePath" fill="none" :stroke="color" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />

      <path
        v-if="forecastPath"
        :d="forecastPath"
        fill="none"
        :stroke="color"
        stroke-width="1.8"
        stroke-dasharray="5 4"
        stroke-linecap="round"
        opacity="0.7"
      />
      <circle
        v-for="(point, index) in forecast"
        :key="`fc-${index}`"
        :cx="xAt(points.length + index)"
        :cy="yAt(point.p)"
        r="2.4"
        :fill="color"
        opacity="0.6"
      />

      <g v-if="lastPoint">
        <circle :cx="xAt(points.length - 1)" :cy="yAt(lastPoint.p)" r="3.5" :fill="color" />
        <circle :cx="xAt(points.length - 1)" :cy="yAt(lastPoint.p)" r="7" :fill="color" opacity="0.16" />
      </g>

      <g v-if="hoverPoint">
        <line
          :x1="hoverPoint.x"
          :x2="hoverPoint.x"
          :y1="PAD.t"
          :y2="H - PAD.b"
          stroke="rgba(255,255,255,0.24)"
          stroke-width="1"
          stroke-dasharray="3 3"
        />
        <circle :cx="hoverPoint.x" :cy="hoverPoint.y" r="3" fill="#e6ece7" />
      </g>
    </svg>

    <div
      v-if="hoverPoint"
      class="chart-tip mono"
      :style="{
        left: `${(hoverPoint.x / W) * 100}%`,
        top: `${(hoverPoint.y / H) * 100}%`
      }"
    >
      <span class="tip-price">{{ formatPrice(hoverPoint.point.p) }}</span>
      <span class="tip-date">{{ timeLabel(hoverPoint.point.t) }}</span>
    </div>
  </div>
</template>

<style scoped>
.chart-wrap {
  position: relative;
  width: 100%;
}

.chart {
  display: block;
  width: 100%;
  height: auto;
}

.chart-tip {
  position: absolute;
  transform: translate(-50%, -130%);
  padding: 5px 9px;
  border-radius: 8px;
  border: 1px solid var(--line-strong);
  background: rgba(9, 13, 11, 0.94);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  gap: 1px;
  pointer-events: none;
  white-space: nowrap;
}

.tip-price {
  font-size: 12px;
  font-weight: 600;
  color: var(--accent-2);
}

.tip-date {
  font-size: 10px;
  color: var(--dim);
}
</style>
