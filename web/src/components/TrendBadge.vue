<script setup lang="ts">
import { computed } from 'vue'
import type { Direction } from '../types'

const props = withDefaults(
  defineProps<{
    direction: Direction
    score?: number
    compact?: boolean
  }>(),
  { compact: false }
)

const label = computed(() => (props.direction === 'up' ? '看涨' : props.direction === 'down' ? '看跌' : '震荡'))
const glyph = computed(() => (props.direction === 'up' ? '▲' : props.direction === 'down' ? '▼' : '◆'))
const scoreText = computed(() => {
  if (props.score === undefined) return ''
  return `${props.score > 0 ? '+' : ''}${props.score}`
})
</script>

<template>
  <span class="badge" :class="direction">
    <span aria-hidden="true">{{ glyph }}</span>
    <span v-if="!compact">{{ label }}</span>
    <span v-if="scoreText" class="mono">{{ scoreText }}</span>
  </span>
</template>
