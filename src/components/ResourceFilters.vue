<script setup lang="ts">
import { Blocks, Building2, FlaskConical, GraduationCap, Layers3, ListFilter, RotateCcw } from 'lucide-vue-next'
import { industries, type Industry } from '../types/enterprise'
import { industryColors } from '../maps/nodes'

defineProps<{
  industry: Industry | null
  enterpriseType: boolean
  counts: Record<Industry, number>
  visibleCount: number
  total: number
  enterpriseLayer: boolean
  industryLayer: boolean
  buildingLayer: boolean
  buildingsAvailable: boolean
}>()

const emit = defineEmits<{
  reset: []
  type: []
  industry: [industry: Industry | null]
  toggle: [layer: 'enterprise' | 'industry' | 'building']
}>()

const types = [
  { name: '企业', icon: Building2, enabled: true },
  { name: '高校', icon: GraduationCap },
  { name: '科研院所', icon: FlaskConical },
  { name: '产业园区', icon: Blocks },
]
</script>

<template>
  <aside class="filters" aria-label="地图筛选">
    <div class="filters-title">
      <div><ListFilter :size="18" /><h2>资源筛选</h2></div>
      <button class="text-button" type="button" @click="emit('reset')"><RotateCcw :size="13" /> 重置</button>
    </div>
    <div class="filter-sections">
      <section class="filter-section" aria-labelledby="resource-types">
        <h3 id="resource-types">主体类型</h3>
        <div class="type-grid">
          <button v-for="type in types" :key="type.name" type="button" class="type-button"
            :class="{ active: type.enabled && enterpriseType }" :disabled="!type.enabled"
            :aria-pressed="type.enabled ? enterpriseType : undefined" @click="emit('type')">
            <component :is="type.icon" :size="17" :stroke-width="1.7" />
            <span>{{ type.name }}<small v-if="!type.enabled">待接入</small></span>
          </button>
        </div>
      </section>
      <section class="filter-section" aria-labelledby="industry-filter">
        <div class="section-title">
          <h3 id="industry-filter">产业分类</h3>
          <button class="all-industries" :class="{ active: !industry }" type="button" @click="emit('industry', null)">全部</button>
        </div>
        <div class="industry-list">
          <button v-for="item in industries" :key="item" type="button" :aria-pressed="industry === item"
            :class="{ active: industry === item }" @click="emit('industry', industry === item ? null : item)">
            <span class="industry-dot" :style="{ background: industryColors[item] }" />
            <span>{{ item }}</span><span class="industry-count">{{ counts[item] }}</span>
          </button>
        </div>
      </section>
      <section class="filter-section filter-layers" aria-labelledby="map-layers">
        <h3 id="map-layers"><Layers3 :size="15" /> 地图图层</h3>
        <label class="switch-row">企业分布
          <input type="checkbox" role="switch" :checked="enterpriseLayer" @change="emit('toggle', 'enterprise')" />
          <span class="switch-indicator" />
        </label>
        <label class="switch-row">产业分布
          <input type="checkbox" role="switch" :checked="industryLayer" @change="emit('toggle', 'industry')" />
          <span class="switch-indicator" />
        </label>
        <label class="switch-row">3D 建筑 <small v-if="!buildingsAvailable">底图未提供</small>
          <input type="checkbox" role="switch" :checked="buildingLayer && buildingsAvailable" :disabled="!buildingsAvailable"
            @change="emit('toggle', 'building')" />
          <span class="switch-indicator" />
        </label>
      </section>
    </div>
    <div class="filters-footer">
      <span><i /> 当前显示</span>
      <span><strong>{{ visibleCount }}</strong><small> / {{ total }} 家</small></span>
    </div>
  </aside>
</template>
