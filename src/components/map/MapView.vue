<script setup lang="ts">
import { Building2 } from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { AttributionControl, LngLat, Map as MapLibre, Marker, ScaleControl, type GeoJSONSource } from 'maplibre-gl'
import { center, placeLabels, toLngLat } from '../../data/demoMap'
import { getBasemaps } from '../../maps/providers'
import type { MapNode } from '../../maps/nodes'

const props = defineProps<{
  nodes: MapNode[]
  visibleIds: Set<string>
  markerEnabled: boolean
  selectedId: string | null
  cardVisible: boolean
  showBuildings: boolean
  showIndustry: boolean
  leftInset: number
}>()
const emit = defineEmits<{
  select: [id: string]
  projection: [point: { x: number; y: number } | null]
  camera: [state: { pitch: number; bearing: number; zoom: number }]
  ready: [boolean]
  buildings: [boolean]
}>()

const host = ref<HTMLDivElement>()
const options = getBasemaps()
const provider = shallowRef(options[0])
const fallback = ref(false)
const ready = ref(false)
const unavailable = ref(false)
const markerTargets = shallowRef<{ node: MapNode; host: HTMLElement }[]>([])
const pins: Marker[] = []
const labels: Marker[] = []
const layerId = 'demo-industry-distribution'
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
let map: MapLibre | undefined
let resizeObserver: ResizeObserver | undefined
let disposeProvider = () => {}
let finishFlight: ((completed: boolean) => void) | undefined
let extrusionLayers: string[] = []
let inOverview = true

const sourceText = computed(() => fallback.value && provider.value.id === 'demo'
  ? '真实底图不可用，已切换至本地模拟地图'
  : provider.value.label)

function padding() {
  return { left: props.leftInset + 16, right: 28, top: 87, bottom: 42 }
}

function overviewCamera() {
  const inset = padding()
  const width = (host.value?.clientWidth ?? 1200) - inset.left - inset.right
  const height = (host.value?.clientHeight ?? 700) - inset.top - inset.bottom
  const pixelsPerKm = Math.max(12, Math.min(width / 14.6, height / 9.9))
  return { center, padding: inset, zoom: Math.min(12.7, Math.log2(pixelsPerKm * 33962 / 512)), pitch: 0, bearing: 0 }
}

function updateProjection() {
  const selection = props.nodes.find(({ id }) => id === props.selectedId)
  emit('projection', map && selection ? map.project(selection.coordinates) : null)
}

function reportCamera() {
  if (!map) return
  updateProjection()
  emit('camera', { pitch: map.getPitch(), bearing: map.getBearing(), zoom: map.getZoom() })
}

function updateLayers() {
  if (!map) return
  for (const id of extrusionLayers) {
    if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', props.showBuildings ? 'visible' : 'none')
  }
  if (provider.value.id === 'demo' && map.getLayer('buildings-3d')) {
    map.setPaintProperty('buildings-3d', 'fill-extrusion-color', [
      'case', ['==', ['get', 'enterprise'], props.selectedId ?? ''], '#6fafff', ['get', 'color'],
    ])
  }
  if (map.getLayer(layerId)) map.setLayoutProperty(layerId, 'visibility', props.showIndustry ? 'visible' : 'none')
  map.getSource<GeoJSONSource>(layerId)?.setData({
    type: 'FeatureCollection',
    features: props.nodes.filter(({ id }) => props.visibleIds.has(id)).map((node) => ({
      type: 'Feature', properties: { color: node.color },
      geometry: { type: 'Point', coordinates: node.coordinates },
    })),
  })
  for (const { node, host: element } of markerTargets.value) {
    element.hidden = !props.markerEnabled || !props.visibleIds.has(node.id)
    element.style.zIndex = node.id === props.selectedId ? '5' : node.featured ? '4' : '3'
  }
}

function syncMarkers() {
  const instance = map
  if (!instance) return
  for (const marker of pins.splice(0)) marker.remove()
  markerTargets.value = props.nodes.map(node => {
    const element = document.createElement('div')
    element.className = 'enterprise-marker'
    pins.push(new Marker({ element }).setLngLat(node.coordinates).addTo(instance))
    return { node, host: element }
  })
  if (ready.value) {
    updateLayers()
    updateProjection()
  }
}

function populate() {
  if (!map) return
  extrusionLayers = map.getStyle().layers.filter(({ type }) => type === 'fill-extrusion').map(({ id }) => id)
  emit('buildings', extrusionLayers.length > 0)

  map.addSource(layerId, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
  map.addLayer({
    id: layerId, type: 'circle', source: layerId,
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 17, 12, 30, 16, 48],
      'circle-color': ['get', 'color'], 'circle-opacity': .26, 'circle-blur': .25,
      'circle-stroke-width': 1.3, 'circle-stroke-color': ['get', 'color'], 'circle-stroke-opacity': .65,
    },
  }, extrusionLayers[0])

  if (provider.value.id === 'demo') {
    for (const label of placeLabels) {
      const element = document.createElement('span')
      element.className = `place-label place-label--${label.kind}`
      element.textContent = label.name
      labels.push(new Marker({ element }).setLngLat(toLngLat([...label.position])).addTo(map))
    }
  }
  updateLayers()
}

function setReady(value: boolean) {
  ready.value = value
  emit('ready', value)
}

function loadProvider(index: number) {
  if (!map) return
  const instance = map
  disposeProvider()
  while (labels.length) labels.pop()?.remove()
  setReady(false)
  provider.value = options[index]
  let failed = false
  let populated = false
  const timeout = provider.value.id === 'sentinel' ? 20000 : 6500
  const timer = provider.value.id === 'demo' ? undefined : window.setTimeout(fail, timeout)

  function fail() {
    if (failed || !options[index + 1]) return
    failed = true
    fallback.value = true
    // Let the current style finish dispatching its event before replacing it.
    queueMicrotask(() => {
      if (map === instance) loadProvider(index + 1)
    })
  }
  const onError = ({ error }: { error: Error }) => {
    if (error?.name === 'AbortError') return
    if (options[index + 1]) fail()
    else if (!ready.value) unavailable.value = true
  }
  const onStyle = () => {
    if (failed) return
    try {
      populate()
      populated = true
    } catch {
      if (options[index + 1]) fail()
      else unavailable.value = true
    }
  }
  const onIdle = () => {
    if (failed || !populated || ready.value) return
    window.clearTimeout(timer)
    setReady(true)
    reportCamera()
  }
  disposeProvider = () => {
    window.clearTimeout(timer)
    instance.off('error', onError)
    instance.off('style.load', onStyle)
    instance.off('idle', onIdle)
  }

  instance.on('style.load', onStyle)
  instance.on('idle', onIdle)
  instance.on('error', onError)
  instance.setMaxBounds(provider.value.bounds ?? null)
  instance.setStyle(provider.value.style(), { diff: false })
}

function resize() {
  if (!map) return
  // resize() dispatches a moveend even without a camera transition.
  map.resize({ layoutResize: true })
  if (map.isMoving()) return
  if (inOverview) map.jumpTo(overviewCamera())
  else map.setPadding(padding())
  updateProjection()
}

function cancelFlight() {
  finishFlight?.(false)
  map?.stop()
}

function focus(id: string): Promise<boolean> {
  const node = props.nodes.find(item => item.id === id)
  if (!map || unavailable.value || !node) return Promise.resolve(false)
  cancelFlight()
  const instance = map
  const point = node.coordinates
  const localImagery = provider.value.id === 'sentinel'
  const zoom = localImagery ? 15.2 : 16.15
  const pitch = localImagery ? 52 : 56
  inOverview = false
  return new Promise((resolve) => {
    const done = (completed: boolean) => {
      instance.off('moveend', onArrival)
      finishFlight = undefined
      resolve(completed)
    }
    const onArrival = (event: { layoutResize?: boolean }) => {
      if (event.layoutResize) return
      const arrived = Math.abs(instance.getPitch() - pitch) < .2
        && Math.abs(instance.getZoom() - zoom) < .025 && instance.getCenter().distanceTo(LngLat.convert(point)) < 5
      done(arrived)
    }
    finishFlight = done
    instance.on('moveend', onArrival)
    instance.flyTo({ center: point, zoom, pitch, bearing: -19, padding: padding(), duration: reduceMotion.matches ? 0 : 1680 })
  })
}

function overview() {
  if (!map) return
  cancelFlight()
  inOverview = true
  map.flyTo({ ...overviewCamera(), duration: reduceMotion.matches ? 0 : 1250 })
}

function setPerspective(isTilted: boolean) {
  if (!map) return
  cancelFlight()
  inOverview = false
  map.easeTo({ pitch: isTilted ? 53 : 0, bearing: isTilted ? -16 : 0, duration: reduceMotion.matches ? 0 : 640 })
}

function zoom(delta: number) {
  if (!map) return
  cancelFlight()
  inOverview = false
  map.easeTo({ zoom: map.getZoom() + delta, duration: reduceMotion.matches ? 0 : 270 })
}

function north() {
  if (!map) return
  cancelFlight()
  map.easeTo({ bearing: 0, duration: reduceMotion.matches ? 0 : 420 })
}

watch(() => [props.visibleIds, props.markerEnabled, props.selectedId, props.showBuildings, props.showIndustry], () => {
  updateLayers()
  updateProjection()
})
watch(() => props.leftInset, resize)
watch(() => props.nodes, syncMarkers)
onMounted(() => {
  if (!host.value) return
  try {
    map = new MapLibre({
      container: host.value, ...overviewCamera(), maxPitch: 70, minZoom: 9.4, maxZoom: 19,
      attributionControl: false, renderWorldCopies: false,
      locale: { 'Map.Title': '区域产业资源地图', 'ScaleControl.Kilometers': '公里', 'ScaleControl.Meters': '米' },
    })
  } catch {
    unavailable.value = true
    return
  }
  map.addControl(new AttributionControl({ compact: false }), 'bottom-right')
  map.addControl(new ScaleControl({ maxWidth: 104 }), 'bottom-left')
  map.on('move', reportCamera)
  map.on('movestart', (event) => {
    if (event.originalEvent) inOverview = false
  })
  syncMarkers()
  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(host.value)
  map.setPadding(padding())
  loadProvider(0)
})
onBeforeUnmount(() => {
  cancelFlight()
  disposeProvider()
  resizeObserver?.disconnect()
  for (const marker of [...pins, ...labels]) marker.remove()
  map?.remove()
  map = undefined
})

defineExpose({ focus, overview, zoom, north, setPerspective })
</script>

<template>
  <div ref="host" class="map-canvas" />
  <div v-if="!ready && !unavailable" class="map-loading" role="status">正在加载区域地图…</div>
  <div v-if="unavailable" class="map-loading" role="alert">地图无法加载。请使用支持 WebGL 2 的浏览器并开启图形加速。</div>
  <div v-if="ready" class="map-source" :title="sourceText">
    <a v-if="provider.maptiler" href="https://www.maptiler.com/" target="_blank" rel="noopener" aria-label="MapTiler 地图署名">
      <img src="https://api.maptiler.com/resources/logo.svg" alt="MapTiler" width="64" height="17" />
    </a>
    <span>{{ sourceText }}</span>
    <span>企业及点位均为模拟数据</span>
    <span v-if="provider.id === 'sentinel'">局部建筑 · 高度示意</span>
    <span v-if="provider.attribution" class="source-credit">{{ provider.attribution }}</span>
  </div>
  <Teleport v-for="{ node, host: target } in markerTargets" :key="node.id" :to="target">
    <button v-if="ready" type="button" class="enterprise-pin"
      :class="{ 'is-selected': selectedId === node.id, 'is-muted': selectedId && selectedId !== node.id,
        'is-flagship': node.featured, 'has-card': selectedId === node.id && cardVisible }"
      :aria-label="`定位${node.name}`" :aria-pressed="selectedId === node.id"
      @click.stop="emit('select', node.id)">
      <span class="pin-halo" />
      <span class="pin-symbol"><Building2 :size="18" :stroke-width="1.8" /></span>
      <span class="pin-label">{{ node.name }}</span>
    </button>
  </Teleport>
</template>
