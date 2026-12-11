<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { doors, maps, state } from '../store'
import { nextResetAt, rotationDayIndex } from '../lib/codes'
import { countdown, dateTimeLabel } from '../lib/format'
import DoorCodeCard from '../components/DoorCodeCard.vue'
import Icon from '../components/Icon.vue'

const now = ref(new Date())
const timer = window.setInterval(() => {
  now.value = new Date()
}, 1000)
onUnmounted(() => window.clearInterval(timer))

const resetHour = computed(() => state.codeBook?.rotation.resetHour ?? 8)
const activeMap = ref('全部')

const mapOptions = computed(() => ['全部', ...maps.value.filter((map) => doors.value.some((door) => door.mapId === map.id)).map((map) => map.name)])

const grouped = computed(() =>
  maps.value
    .filter((map) => activeMap.value === '全部' || map.name === activeMap.value)
    .map((map) => ({ map, list: doors.value.filter((door) => door.mapId === map.id) }))
    .filter((group) => group.list.length)
)

const resetIn = computed(() =>
  countdown(nextResetAt(now.value, resetHour.value).getTime() - now.value.getTime())
)
const rotationIndex = computed(() => rotationDayIndex(now.value, resetHour.value))
</script>

<template>
  <section class="page-head">
    <div>
      <h1 class="page-title">每日密码</h1>
      <p class="page-desc">
        按北京时间 08:00 轮换的密码门取码表，支持一键复制与本地实测上报，方便跑图前快速核对。
      </p>
    </div>
    <div class="spacer"></div>
    <div class="reset-box">
      <span class="text-dim" style="font-size: 11px">距离下次轮换</span>
      <span class="mono reset-time">{{ resetIn }}</span>
    </div>
  </section>

  <div class="banner">
    <Icon name="alert" :size="15" />
    <span>
      当前密码为 <strong>示例轮换数据</strong>，仅演示「日期 → 密码」的映射与倒计时逻辑；
      正式使用时请把实测密码写入 <code>data/codes.json</code> 的 <code>codes</code> 数组，
      日期序号为 <strong>{{ rotationIndex }}</strong>。
    </span>
  </div>

  <div class="chips">
    <button
      v-for="name in mapOptions"
      :key="name"
      class="chip"
      :class="{ active: activeMap === name }"
      @click="activeMap = name"
    >
      {{ name }}
    </button>
  </div>

  <section v-for="group in grouped" :key="group.map.id" class="map-group">
    <div class="group-head">
      <h2 class="group-title" :style="{ color: group.map.accent }">{{ group.map.name }}</h2>
      <span class="text-dim mono">{{ group.map.nameEn }} · {{ group.list.length }} 个密码门</span>
      <div class="spacer"></div>
      <router-link :to="`/maps/${group.map.id}`" class="btn ghost sm">
        地图点位
        <Icon name="chevron" :size="13" />
      </router-link>
    </div>
    <div class="code-grid">
      <DoorCodeCard
        v-for="door in group.list"
        :key="door.doorId"
        :door="door"
        :reset-hour="resetHour"
      />
    </div>
  </section>

  <div v-if="!grouped.length" class="card empty">
    <strong>暂无密码数据</strong>
    <span>检查 data/codes.json 是否包含该地图的密码门</span>
  </div>

  <div class="card pad">
    <div class="text-dim" style="font-size: 11px; letter-spacing: 1px; margin-bottom: 6px">取码规则</div>
    <p class="text-muted" style="font-size: 12px; line-height: 1.8">
      每日 00:00（北京时间）切换日期序号，08:00 视为游戏内轮换节点；密码取
      <code>codes[日期序号 % 密码数量]</code>。标记为「固定密码」的门不会随日期变化。
      上报的密码只保存在本机浏览器（localStorage），不会上传到任何服务器。
      数据快照更新时间：{{ dateTimeLabel(state.codeBook?.doors?.[0]?.updatedAt ?? Date.now()) }}。
    </p>
  </div>
</template>

<style scoped>
.reset-box {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  padding: 8px 14px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.02);
}

.reset-time {
  font-size: 20px;
  font-weight: 700;
  color: var(--accent-2);
  letter-spacing: 1px;
}

.map-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.group-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
}

.group-title {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.code-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(275px, 1fr));
  gap: 12px;
}
</style>
