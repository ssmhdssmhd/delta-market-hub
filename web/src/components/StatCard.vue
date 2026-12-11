<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string
    value: string
    hint?: string
    accent?: string
  }>(),
  { accent: 'var(--text)' }
)
</script>

<template>
  <div class="stat">
    <span class="label">{{ label }}</span>
    <span class="value" :style="{ color: accent }">{{ value }}</span>
    <span v-if="hint" class="hint">{{ hint }}</span>
  </div>
</template>
