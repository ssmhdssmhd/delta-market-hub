<script setup lang="ts">
import { maps } from '../store'
import MapCanvas from '../components/MapCanvas.vue'
import Icon from '../components/Icon.vue'
</script>

<template>
  <section class="page-head">
    <div>
      <h1 class="page-title">地图与密码门</h1>
      <p class="page-desc">
        五张烽火地带地图的密码门、撤离点、物资点与首领位置示意，标记可点击查看备注与当日密码。
      </p>
    </div>
  </section>

  <div class="banner">
    <Icon name="alert" :size="15" />
    <span>
      地图轮廓与点位为 <strong>社区整理模板（示意坐标）</strong>，用于演示点位标注与取码流程；
      接入真实点位时，只需替换 <code>data/maps.json</code> 中的坐标与名称。
    </span>
  </div>

  <section class="grid cols-2">
    <router-link
      v-for="map in maps"
      :key="map.id"
      :to="`/maps/${map.id}`"
      class="card map-card"
      :style="{ '--map-accent': map.accent }"
    >
      <div class="map-thumb">
        <MapCanvas :map="map" compact :labels="false" />
      </div>
      <div class="map-info">
        <div class="map-top">
          <h3>{{ map.name }}</h3>
          <span class="map-en">{{ map.nameEn }}</span>
        </div>
        <p class="map-desc">{{ map.desc }}</p>
        <div class="map-stats mono">
          <span>密码门 <b>{{ map.keypads.length }}</b></span>
          <span>撤离点 <b>{{ map.extracts.length }}</b></span>
          <span>物资点 <b>{{ map.loot.length }}</b></span>
        </div>
        <div class="map-foot">
          <span class="badge flat">{{ map.difficulty }}</span>
          <span class="text-dim" style="font-size: 11px">{{ map.size }}型地图 · {{ map.mode }}</span>
          <span class="spacer"></span>
          <span class="map-link">查看点位 <Icon name="chevron" :size="13" /></span>
        </div>
      </div>
    </router-link>
  </section>
</template>

<style scoped>
.map-card {
  display: grid;
  grid-template-columns: 186px minmax(0, 1fr);
  align-items: stretch;
  transition: border-color 0.18s, transform 0.18s;
}

.map-card:hover {
  border-color: color-mix(in srgb, var(--map-accent) 45%, var(--line));
  transform: translateY(-2px);
}

.map-thumb {
  padding: 10px;
  border-right: 1px solid var(--line);
  background: rgba(0, 0, 0, 0.18);
}

.map-info {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 14px 16px;
  min-width: 0;
}

.map-top {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.map-top h3 {
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 0.5px;
  color: var(--map-accent);
}

.map-en {
  font-size: 10px;
  color: var(--dim);
  font-family: var(--mono);
  letter-spacing: 1px;
  text-transform: uppercase;
}

.map-desc {
  font-size: 12px;
  color: var(--muted);
  line-height: 1.65;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.map-stats {
  display: flex;
  gap: 12px;
  font-size: 11.5px;
  color: var(--dim);
}

.map-stats b {
  color: var(--text);
  font-weight: 600;
}

.map-foot {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: auto;
  padding-top: 4px;
}

.map-link {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 11.5px;
  color: var(--accent-2);
}

@media (max-width: 760px) {
  .map-card {
    grid-template-columns: minmax(0, 1fr);
  }
  .map-thumb {
    border-right: none;
    border-bottom: 1px solid var(--line);
  }
}
</style>
