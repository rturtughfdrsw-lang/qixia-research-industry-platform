<script setup lang="ts">
import { Box, Building2, Crosshair, Focus, House, Layers3, ListFilter, MapPin, Maximize, Minus, Navigation2, Plus, X } from 'lucide-vue-next'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import PlatformHeader from '../components/PlatformHeader.vue'
import ResourceFilters from '../components/ResourceFilters.vue'
import MapView from '../components/map/MapView.vue'
import EnterpriseFloatingCard from '../components/enterprise/EnterpriseFloatingCard.vue'
import EnterpriseDetailPanel from '../components/enterprise/EnterpriseDetailPanel.vue'
import { enterprises, flagshipId } from '../data/enterprises'
import { toEnterpriseNode } from '../maps/nodes'
import { industries, type Enterprise, type Industry } from '../types/enterprise'

const shell = useTemplateRef<HTMLDivElement>('shell')
const stage = useTemplateRef<HTMLDivElement>('stage')
const map = useTemplateRef<InstanceType<typeof MapView>>('map')
const panel = useTemplateRef<InstanceType<typeof EnterpriseDetailPanel>>('panel')
const legendId = 'map-legend-entries'
const nodes = enterprises.map(entry => toEnterpriseNode(entry, entry.id === flagshipId))
const enterprisesById = new Map(enterprises.map(entry => [entry.id, entry]))
const industry = ref<Industry | null>(null)
const enterpriseType = ref(true)
const enterpriseLayer = ref(true)
const industryLayer = ref(false)
const buildingLayer = ref(true)
const buildingsAvailable = ref(true)
const mapReady = ref(false)
const filtersOpen = ref(false)
const legendOpen = ref(true)
const selected = ref<Enterprise | null>(null)
const showCard = ref(false)
const detailOpen = ref(false)
const flying = ref(false)
const fullscreen = ref(false)
const expandedWindow = ref(false)
const anchor = ref<{ x: number; y: number } | null>(null)
const mapSize = ref({ width: 0, height: 0 })
const shellWidth = ref(window.innerWidth)
const camera = ref({ pitch: 0, bearing: 0, zoom: 12 })
const compact = computed(() => shellWidth.value <= 760)
const narrowWithDetail = computed(() => detailOpen.value && shellWidth.value <= 1100)
const leftInset = computed(() => compact.value || narrowWithDetail.value ? 0 : 280)
const visibleIds = computed(() => new Set(enterprises
  .filter(entry => enterpriseType.value && (!industry.value || entry.industry === industry.value))
  .map(({ id }) => id)))
const visibleCount = computed(() => enterpriseLayer.value ? visibleIds.value.size : 0)
const counts = Object.fromEntries(industries.map((name) =>
  [name, enterprises.filter((entry) => entry.industry === name).length])) as Record<Industry, number>
let turn = 0
let queuedSelection: Enterprise | null = null
let observer: ResizeObserver | undefined

function updateReady(ready: boolean) {
  mapReady.value = ready
  if (ready && queuedSelection) {
    const enterprise = queuedSelection
    queuedSelection = null
    void selectEnterprise(enterprise)
  }
}

async function selectEnterprise(enterprise: Enterprise) {
  if (!mapReady.value) {
    queuedSelection = enterprise
    return
  }
  if (industry.value && industry.value !== enterprise.industry) industry.value = null
  enterpriseType.value = true
  enterpriseLayer.value = true
  filtersOpen.value = false
  detailOpen.value = false
  showCard.value = false
  selected.value = enterprise
  flying.value = true
  const request = ++turn
  await nextTick()
  if (request !== turn) return
  const arrived = await map.value?.focus(enterprise.id)
  if (request === turn) {
    flying.value = false
    showCard.value = Boolean(arrived)
  }
}

function selectNode(id: string) {
  const entry = enterprisesById.get(id)
  if (entry) void selectEnterprise(entry)
}

function toggleEnterpriseType() {
  enterpriseType.value = !enterpriseType.value
  if (!enterpriseType.value && selected.value) overview()
}

function clearSelection() {
  turn++
  detailOpen.value = false
  showCard.value = false
  selected.value = null
  anchor.value = null
  flying.value = false
  queuedSelection = null
}

function overview() {
  clearSelection()
  map.value?.overview()
}

function changeIndustry(value: Industry | null) {
  industry.value = value
  if (value && selected.value && selected.value.industry !== value) overview()
}

function toggleLayer(layer: 'enterprise' | 'industry' | 'building') {
  if (layer === 'enterprise') {
    enterpriseLayer.value = !enterpriseLayer.value
    if (!enterpriseLayer.value && selected.value) overview()
  } else if (layer === 'industry') {
    industryLayer.value = !industryLayer.value
  } else buildingLayer.value = !buildingLayer.value
}

function resetFilters() {
  industry.value = null
  enterpriseType.value = true
  enterpriseLayer.value = true
  industryLayer.value = false
  buildingLayer.value = true
}

function showDetails() {
  detailOpen.value = true
  void nextTick(() => panel.value?.focusClose())
}

function closeDetails() {
  detailOpen.value = false
  void nextTick(() => stage.value?.querySelector<HTMLButtonElement>('.card-actions .primary-button')?.focus({ preventScroll: true }))
}

function syncFullscreen() {
  fullscreen.value = Boolean(document.fullscreenElement || expandedWindow.value)
}

async function toggleFullscreen() {
  if (document.fullscreenElement) {
    await document.exitFullscreen()
  } else if (expandedWindow.value) {
    expandedWindow.value = false
    syncFullscreen()
  } else {
    try {
      if (!shell.value?.requestFullscreen) throw new Error('Fullscreen unavailable')
      await shell.value.requestFullscreen()
    } catch {
      expandedWindow.value = true
      syncFullscreen()
    }
  }
}

function onEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.defaultPrevented || (event.target as HTMLElement)?.closest('.global-search, .detail-panel, dialog')) return
  if (expandedWindow.value) {
    expandedWindow.value = false
    syncFullscreen()
  } else if (filtersOpen.value) filtersOpen.value = false
  else if (showCard.value && !detailOpen.value) showCard.value = false
}

const cardPlacement = computed(() => {
  const point = anchor.value
  if (!point || !showCard.value || !mapReady.value || detailOpen.value || filtersOpen.value || !enterpriseLayer.value) return null
  const { width, height } = mapSize.value
  const safe = {
    left: leftInset.value + (compact.value ? 12 : 19), right: width - (compact.value ? 12 : 70),
    top: compact.value ? 91 : 96, bottom: height - 48,
  }
  if (point.x < leftInset.value + 5 || point.x > width - 5 || point.y < 11 || point.y > height - 18) return null
  const cardWidth = Math.min(325, safe.right - safe.left)
  if (cardWidth < 215) return null
  const gap = 32
  const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))
  const targetHeight = selected.value?.products ? 280 : 195
  const vertical = point.y - targetHeight / 2
  const top = clamp(vertical, safe.top, safe.bottom - targetHeight)
  const middle = clamp(point.x - cardWidth / 2, safe.left, safe.right - cardWidth)
  const side = [
    { space: safe.right - point.x - gap, left: point.x + gap },
    { space: point.x - gap - safe.left, left: point.x - gap - cardWidth },
  ].find(({ space }) => space >= cardWidth)
  if (side) return { left: `${side.left}px`, top: `${top}px`, width: `${cardWidth}px`, maxHeight: `${safe.bottom - top}px` }
  const above = point.y - gap - safe.top
  const below = safe.bottom - point.y - gap
  if (Math.max(above, below) < 90) return null
  const useAbove = above >= below
  return {
    left: `${middle}px`, width: `${cardWidth}px`,
    ...(useAbove ? { bottom: `${height - point.y + gap}px`, maxHeight: `${above}px` }
      : { top: `${point.y + gap}px`, maxHeight: `${below}px` }),
  }
})

onMounted(() => {
  observer = new ResizeObserver(() => {
    if (shell.value) shellWidth.value = shell.value.clientWidth
    if (stage.value) mapSize.value = { width: stage.value.clientWidth, height: stage.value.clientHeight }
  })
  if (shell.value) observer.observe(shell.value)
  if (stage.value) observer.observe(stage.value)
  document.addEventListener('fullscreenchange', syncFullscreen)
  window.addEventListener('keydown', onEscape)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  document.removeEventListener('fullscreenchange', syncFullscreen)
  window.removeEventListener('keydown', onEscape)
})
</script>

<template>
  <div ref="shell" class="platform" :class="{ 'expanded-window': expandedWindow }">
    <PlatformHeader :enterprises="enterprises" :fullscreen="fullscreen" @select="selectEnterprise" @fullscreen="toggleFullscreen" />
    <main class="workspace" :class="{ 'with-detail': detailOpen }">
      <section ref="stage" class="map-stage" :class="{ 'compact-map': compact, 'tilted-map': camera.pitch > 25,
        'map-wide-content': narrowWithDetail && !compact }" aria-label="区域企业分布地图">
        <MapView ref="map" :nodes="nodes" :visible-ids="visibleIds" :marker-enabled="enterpriseLayer" :selected-id="selected?.id ?? null"
          :card-visible="Boolean(cardPlacement)" :show-industry="industryLayer" :show-buildings="buildingLayer" :left-inset="leftInset"
          @select="selectNode" @projection="anchor = $event" @camera="camera = $event"
          @ready="updateReady" @buildings="buildingsAvailable = $event" />
        <div class="map-top-shade" aria-hidden="true" />
        <div class="map-heading">
          <div class="map-heading-row">
            <h1>区域产业资源地图</h1><span class="demo-tag"><i /> 演示点位</span>
          </div>
          <p><MapPin :size="14" /> 江苏省南京市 <span class="crumb-separator">/</span> 栖霞区</p>
        </div>
        <div class="map-mode">
          <button type="button" :aria-pressed="camera.pitch <= 25" :disabled="!mapReady" @click="map?.setPerspective(false)"><Layers3 :size="14" /> 平面</button>
          <button type="button" :aria-pressed="camera.pitch > 25" :disabled="!mapReady" @click="map?.setPerspective(true)"><Box :size="14" /> 三维</button>
        </div>
        <button v-if="compact" class="mobile-filters secondary-button" type="button" :aria-expanded="filtersOpen" @click="filtersOpen = !filtersOpen">
          <X v-if="filtersOpen" :size="15" /><ListFilter v-else :size="15" /> 筛选
        </button>
        <ResourceFilters v-if="(!compact && !narrowWithDetail) || filtersOpen" :class="{ 'mobile-filter-open': compact }"
          :industry="industry" :enterprise-type="enterpriseType" :counts="counts" :total="enterprises.length" :visible-count="visibleCount"
          :enterprise-layer="enterpriseLayer" :industry-layer="industryLayer" :building-layer="buildingLayer" :buildings-available="buildingsAvailable"
          @reset="resetFilters" @type="toggleEnterpriseType" @industry="changeIndustry" @toggle="toggleLayer" />
        <div v-if="mapReady" class="map-controls" aria-label="地图控件">
          <button class="compass icon-button" type="button" aria-label="指北" title="指北" @click="map?.north()">
            <span>N</span><Navigation2 :size="19" :style="{ transform: `rotate(${-camera.bearing}deg)` }" />
          </button>
          <div class="map-control-group">
            <button class="icon-button" type="button" aria-label="放大地图" title="放大" @click="map?.zoom(1)"><Plus :size="19" /></button>
            <button class="icon-button" type="button" aria-label="缩小地图" title="缩小" @click="map?.zoom(-1)"><Minus :size="19" /></button>
          </div>
          <div class="map-control-group">
            <button class="icon-button" type="button" aria-label="定位地图" title="定位地图" @click="selected ? selectEnterprise(selected) : overview()"><Crosshair :size="18" /></button>
            <button class="icon-button" type="button" :aria-label="fullscreen ? '退出地图全屏' : '展开地图全屏'" title="全屏"
              @click="toggleFullscreen"><Maximize v-if="!fullscreen" :size="17" /><Focus v-else :size="18" /></button>
          </div>
          <button class="icon-button map-home" type="button" aria-label="返回总览" title="返回总览" @click="overview"><House :size="18" /></button>
        </div>
        <div v-if="mapReady" class="map-legend">
          <button type="button" :aria-expanded="legendOpen" :aria-controls="legendId" @click="legendOpen = !legendOpen">
            <Layers3 :size="14" /> 地图图例 <span>{{ legendOpen ? '−' : '+' }}</span>
          </button>
          <div v-show="legendOpen" :id="legendId" class="legend-entries">
            <span><i class="legend-enterprise"><Building2 :size="11" /></i> 企业节点</span>
            <span><i class="legend-selected" /> 已选节点</span>
          </div>
        </div>
        <button v-if="selected" type="button" class="return-overview secondary-button" @click="overview"><House :size="15" /> 返回总览</button>
        <span class="sr-only" role="status">{{ flying ? '正在飞向' + selected?.name : showCard ? '已定位' + selected?.name : '' }}</span>
        <Transition name="map-card">
          <div v-if="selected && cardPlacement" class="card-location" :style="cardPlacement">
            <EnterpriseFloatingCard :enterprise="selected" @close="showCard = false"
              @locate="selectEnterprise(selected)" @details="showDetails" />
          </div>
        </Transition>
      </section>
      <div v-if="detailOpen && compact" class="mobile-panel-backdrop" @click="closeDetails" />
      <div class="detail-frame" :class="{ open: detailOpen }" :inert="!detailOpen">
        <Transition name="detail-content">
          <EnterpriseDetailPanel v-if="detailOpen && selected" ref="panel" :key="selected.id" :enterprise="selected" @close="closeDetails" />
        </Transition>
      </div>
    </main>
  </div>
</template>
