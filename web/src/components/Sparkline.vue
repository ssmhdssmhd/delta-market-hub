<script setup lang="ts">
import { computed } from 'vue'

let sparkSeq = 0

const props = withDefaults(
  defineProps<{
    values: number[]
    width?: number
    height?: number
    color?: string
  }>(),
  { width: 112, height: 32 }
)

const bounds = computed(() => {
  const min = Math.min(...props.values)
  const max = Math.max(...props.values)
  const span = max - min || max * 0.02 || 1
  return { min: min - span * 0.15, max: max + span * 0.15 }
})

const stroke = computed(() => {
  if (props.color) return props.color
  const first = props.values[0] ?? 0
  const last = props.values[props.values.length - 1] ?? 0
  if (last > first * 1.004) return 'var(--up)'
  if (last < first * 0.996) return 'var(--down)'
  return 'var(--flat)'
})

const path = computed(() => {
  const { values, width, height } = props
  if (values.length < 2) return ''
  const stepX = width / (values.length - 1)
  const span = bounds.value.max - bounds.value.min
  return values
    .map((value, index) => {
      const x = index * stepX
      const y = height - ((value - bounds.value.min) / span) * height
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`
    })
    .join(' ')
})

const areaPath = computed(() => `${path.value} L${props.width},${props.height} L0,${props.height} Z`)
const gradientId = `spark-${++sparkSeq}`
</script>

<template>
  <svg :width="width" :height="height" :viewBox="`0 0 ${width} ${height}`" aria-hidden="true">
    <defs>
      <linearGradient :id="gradientId" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" :stop-color="stroke" stop-opacity="0.28" />
        <stop offset="1" :stop-color="stroke" stop-opacity="0" />
      </linearGradient>
    </defs>
    <path :d="areaPath" :fill="`url(#${gradientId})`" />
    <path :d="path" fill="none" :stroke="stroke" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
</template>
