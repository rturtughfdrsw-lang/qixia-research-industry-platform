<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { LngLatBounds, Map as IndustryMap, Marker, NavigationControl, ScaleControl } from 'maplibre-gl'
import { ArrowUpRight, Building2, Crosshair, Layers3, MapPin, RefreshCw, X } from 'lucide-vue-next'
import { api, type Enterprise } from '../services/api'
import { center } from '../data/demoMap'
import { registryBasemap } from '../maps/providers'
import PageHeader from '../components/admin/PageHeader.vue'

type LocatedEnterprise = Enterprise & { longitude: number; latitude: number }
const points = ref<LocatedEnterprise[]>([])
const active = ref<LocatedEnterprise | null>(null)
const query = ref('')
const loading = ref(true)
const error = ref('')
const mapError = ref('')
const canvas = ref<HTMLDivElement>()
const showCard = ref(false)
const filtered = computed(() => points.value.filter(point =>
  [point.name, point.industry, point.district].some(value => value?.includes(query.value.trim()))))
const markers = new Map<Enterprise['id'], Marker>()
let map: IndustryMap | undefined
let observer: ResizeObserver | undefined
let disposed = false

function overview() {
  active.value = null
  showCard.value = false
  updateMarkerSelection()
  if (!map) return
  map.stop()
  const bounds = new LngLatBounds()
  for (const point of filtered.value) bounds.extend([point.longitude, point.latitude])
  if (bounds.isEmpty()) map.jumpTo({ center, zoom: 12, pitch: 0, bearing: 0 })
  else map.fitBounds(bounds, { padding: 62, maxZoom: 14, duration: 0, pitch: 0, bearing: 0 })
}

function updateMarkerSelection() {
  for (const [id, marker] of markers) {
    marker.getElement().setAttribute('aria-pressed', String(active.value?.id === id))
  }
}

watch(filtered, visible => {
  const ids = new Set(visible.map(point => point.id))
  for (const [id, marker] of markers) marker.getElement().hidden = !ids.has(id)
  if (active.value && !ids.has(active.value.id)) overview()
})

function select(point: LocatedEnterprise) {
  map?.stop()
  active.value = point
  showCard.value = !map
  updateMarkerSelection()
  if (!map) return
  map.once('moveend', () => {
    if (active.value?.id === point.id) showCard.value = true
  })
  map.flyTo({ center: [point.longitude, point.latitude], zoom: 15.5, pitch: 48, duration: 720 })
}

function syncMarkers() {
  for (const marker of markers.values()) marker.remove()
  markers.clear()
  if (!map) return
  for (const point of points.value) {
    const element = document.createElement('button')
    element.type = 'button'
    element.className = 'registry-map-pin'
    element.setAttribute('aria-label', '定位' + point.name)
    element.title = point.name
    element.addEventListener('click', () => select(point))
    const marker = new Marker({ element }).setLngLat([point.longitude, point.latitude]).addTo(map)
    markers.set(point.id, marker)
  }
  overview()
}

async function reload() {
  loading.value = true
  error.value = ''
  try {
    const result = await api<LocatedEnterprise[]>('/map/enterprises')
    if (disposed) return
    points.value = result
    syncMarkers()
  } catch (cause) {
    if (disposed) return
    error.value = cause instanceof Error ? cause.message : '点位读取失败'
    points.value = []
    syncMarkers()
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  if (!canvas.value) return
  try {
    // The registry uses a local illustrative style. Enterprise locations always come from the API.
    map = new IndustryMap({ container: canvas.value, center, zoom: 12, style: registryBasemap.style(),
      attributionControl: false, renderWorldCopies: false })
    map.addControl(new NavigationControl(), 'top-right')
    map.addControl(new ScaleControl(), 'bottom-right')
    observer = new ResizeObserver(() => map?.resize())
    observer.observe(canvas.value)
  } catch {
    mapError.value = '当前浏览器无法显示三维地图，可从点位列表查看企业档案。'
  }
  await reload()
})

onBeforeUnmount(() => {
  disposed = true
  observer?.disconnect()
  for (const marker of markers.values()) marker.remove()
  map?.remove()
})
</script>

<template>
  <section class="registry-map-page">
    <PageHeader title="审核企业点位" subtitle="查看已通过审核并填写坐标的企业">
      <RouterLink :to="{ name: 'map' }">返回产业地图 <ArrowUpRight :size="15" /></RouterLink>
    </PageHeader>
    <div class="registry-map-layout">
      <aside class="registry-points">
        <div class="registry-point-title"><h2>企业点位 <span>{{ points.length }}</span></h2>
          <button type="button" aria-label="刷新点位" :disabled="loading" @click="reload"><RefreshCw :size="16" /></button>
        </div>
        <input v-model="query" type="search" aria-label="筛选企业点位" placeholder="搜索企业、行业或区域" />
        <p v-if="error" class="registry-map-message" role="alert">{{ error }}</p>
        <p v-else-if="loading" class="registry-map-message" role="status">正在读取企业点位…</p>
        <p v-else-if="!points.length" class="registry-map-message">暂无企业点位。含经纬度的档案通过审核后将显示在这里。</p>
        <p v-else-if="!filtered.length" class="registry-map-message">没有符合条件的企业。</p>
        <div class="registry-point-list">
          <button v-for="point in filtered" :key="point.id" type="button" :aria-pressed="active?.id === point.id"
            @click="select(point)"><MapPin :size="16" /><span><strong>{{ point.name }}</strong>
            <small>{{ [point.district, point.industry, point.isTestData ? '测试数据' : ''].filter(Boolean).join(' · ') }}</small></span></button>
        </div>
      </aside>
      <div class="registry-map-stage">
        <div ref="canvas" class="registry-map-canvas" aria-label="企业地理分布" />
        <div class="registry-map-source"><Layers3 :size="14" /> {{ registryBasemap.label }}</div>
        <button class="registry-overview" type="button" @click="overview"><Crosshair :size="15" /> 区域总览</button>
        <p v-if="mapError" class="registry-map-failure" role="alert">{{ mapError }}</p>
        <article v-if="active && showCard" class="registry-map-card">
          <button class="registry-close" type="button" aria-label="关闭点位卡片" @click="showCard = false"><X :size="16" /></button>
          <small><Building2 :size="14" /> 企业档案 <template v-if="active.isTestData"> · 测试数据</template></small>
          <h3>{{ active.name }}</h3><p>{{ [active.district, active.industry].filter(Boolean).join(' · ') }}</p>
          <RouterLink :to="{ name: 'enterprise-detail', params: { id: active.id } }">查看企业详情 <ArrowUpRight :size="14" /></RouterLink>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.registry-map-page { color: #20364a; }
.registry-point-title { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.registry-map-page a { display: inline-flex; align-items: center; gap: 5px; color: #176961; text-decoration: none; font-weight: 600; font-size: 14px; }
.registry-map-layout { display: grid; grid-template-columns: clamp(200px,24%,300px) 1fr; border: 1px solid #d5dfe1; border-radius: 12px; overflow: hidden; background: white; }
.registry-points { padding: 18px 14px; min-width: 0; }
.registry-point-title h2 { font-size: 16px; }.registry-point-title h2 span { margin-left: 4px; color: #28746a; }
.registry-points input { color: #20364a; border: 1px solid #bccbd1; border-radius: 6px; padding: 9px; width: 100%; margin: 16px 0; background: white; }
.registry-map-page button { color: inherit; }.registry-point-title button,.registry-close { border: 0; background: transparent; padding: 5px; }
.registry-map-message { font-size: 13px; line-height: 1.7; color: #617485; }
.registry-point-list { max-height: 52vh; overflow-y: auto; }.registry-point-list button { width: 100%; display: flex; gap: 8px; align-items: flex-start; padding: 12px 7px; border: 0; border-bottom: 1px solid #e4ebeb; text-align: left; background: white; }
.registry-point-list button[aria-pressed=true] { background: #e4f4ee; }.registry-point-list strong { overflow-wrap: anywhere; }.registry-point-list small { display: block; margin-top: 4px; color: #607481; }
.registry-map-stage { position: relative; height: clamp(420px,65vh,780px); background: #293634; }
.registry-map-canvas { position: absolute; inset: 0; }
.registry-map-source,.registry-overview { display: inline-flex; align-items: center; gap: 6px; position: absolute; left: 12px; border: 0; border-radius: 6px; padding: 7px 10px; color: #edf4f1; background: #192d30ed; font-size: 12px; }
.registry-map-source { top: 12px; }.registry-map-stage .registry-overview { bottom: 12px; color: #edf4f1; }
.registry-map-card,.registry-map-failure { position: absolute; left: 12px; bottom: 55px; border-radius: 8px; padding: 16px; background: white; max-width: calc(100% - 24px); box-shadow: 0 6px 24px #18332a40; }
.registry-map-failure { bottom: auto; top: 60px; font-size: 13px; }.registry-map-card { width: 255px; }
.registry-map-card small { color: #537064; }.registry-map-card h3 { margin: 6px 0; overflow-wrap: anywhere; }.registry-map-card p { color: #617485; font-size: 13px; }.registry-map-card a { margin-top: 10px; }.registry-close { position: absolute; top: 6px; right: 6px; }
:deep(.registry-map-pin) { width: 22px; height: 22px; border: 3px solid white; border-radius: 50%; background: #1aa48f; box-shadow: 0 0 0 6px #47c5ab4f; }
:deep(.registry-map-pin[aria-pressed=true]) { background: #f4b652; box-shadow: 0 0 0 7px #f4b65266; z-index: 1; }
@media (max-width: 740px) { .registry-map-layout { grid-template-columns: 1fr; }.registry-map-stage { height: 56vh; min-height: 320px; }.registry-point-list { max-height: 130px; } }
</style>
