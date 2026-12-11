<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import type { DoorCode } from '../types'
import { countdown, dateTimeLabel } from '../lib/format'
import { nextResetAt, resolveCode, rotationLabel } from '../lib/codes'
import { submitCode, submittedCode } from '../store'
import Icon from './Icon.vue'

const props = withDefaults(defineProps<{ door: DoorCode; resetHour?: number }>(), { resetHour: 8 })

const now = ref(new Date())
const timer = window.setInterval(() => {
  now.value = new Date()
}, 1000)
onUnmounted(() => window.clearInterval(timer))

const code = computed(() => resolveCode(props.door, now.value, props.resetHour))
const resetIn = computed(() =>
  countdown(nextResetAt(now.value, props.resetHour).getTime() - now.value.getTime())
)
const submitted = computed(() => submittedCode(props.door.doorId))
const draft = ref('')
const copied = ref(false)

async function copy(): Promise<void> {
  try {
    await navigator.clipboard.writeText(code.value)
  } catch {
    /* 非安全上下文下忽略 */
  }
  copied.value = true
  window.setTimeout(() => (copied.value = false), 1500)
}

function save(): void {
  const value = draft.value.replace(/\D/g, '')
  if (value.length < 4) return
  submitCode(props.door.doorId, value)
  draft.value = ''
}
</script>

<template>
  <article class="code-card">
    <header class="code-head">
      <div style="min-width: 0">
        <div class="code-rowey">
          <span class="badge flat">{{ door.mapName }}</span>
          <span class="badge" :class="door.rotation === 'fixed' ? 'flat' : 'up'">
            {{ rotationLabel(door) }}
          </span>
          <span v-if="!door.verified" class="badge flat">待核实</span>
        </div>
        <h3 class="code-name">{{ door.name }}</h3>
        <div class="text-dim" style="font-size: 11.5px">{{ door.area }}</div>
      </div>
      <button class="icon-btn" :title="copied ? '已复制' : '复制密码'" @click="copy">
        <Icon :name="copied ? 'check' : 'copy'" :size="16" />
      </button>
    </header>

    <div class="code-value" :class="{ muted: code === '——' }">{{ code }}</div>

    <div class="code-meta">
      <span>轮换倒计时 <b class="mono">{{ resetIn }}</b></span>
      <span class="text-dim">来源：{{ door.source }}</span>
    </div>

    <p class="code-note">{{ door.note }}</p>

    <div class="code-submit">
      <input
        v-model="draft"
        class="input"
        inputmode="numeric"
        maxlength="6"
        placeholder="上报今日实测密码"
        @keyup.enter="save"
      />
      <button class="btn sm" @click="save">上报</button>
    </div>
    <div v-if="submitted" class="text-dim" style="font-size: 11px">
      本地记录：{{ submitted.code }} · {{ dateTimeLabel(submitted.at) }}
    </div>
  </article>
</template>

<style scoped>
.code-head {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.code-name {
  font-size: 13.5px;
  font-weight: 600;
  margin: 7px 0 2px;
}

.code-meta {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 11.5px;
  color: var(--muted);
}

.code-note {
  font-size: 12px;
  color: var(--muted);
  line-height: 1.6;
}

.code-submit {
  display: flex;
  gap: 8px;
}
</style>
