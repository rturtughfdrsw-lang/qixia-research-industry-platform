<script setup lang="ts">
import { ArrowRight, Building2, Crosshair, MapPin, X } from 'lucide-vue-next'
import type { Enterprise } from '../../types/enterprise'

defineProps<{ enterprise: Enterprise }>()
const emit = defineEmits<{ close: []; locate: []; details: [] }>()
</script>

<template>
  <article class="enterprise-card" aria-labelledby="floating-enterprise-name">
    <div class="card-header">
      <div class="card-enterprise-icon"><Building2 :size="22" /></div>
      <div>
        <div class="card-label">企业概览 <span>模拟数据</span></div>
        <h2 id="floating-enterprise-name">{{ enterprise.name }}</h2>
      </div>
      <button type="button" class="icon-button close-card" aria-label="关闭企业卡片" title="关闭卡片" @click="emit('close')"><X :size="17" /></button>
    </div>
    <div class="card-meta">
      <span>{{ enterprise.category }}</span><span>{{ enterprise.industry }}</span>
    </div>
    <p class="card-region"><MapPin :size="15" /> {{ enterprise.region }}</p>
    <dl v-if="enterprise.products" class="card-summary">
      <dt>主要产品</dt><dd>{{ enterprise.products.map(({ name }) => name).join('、') }}</dd>
      <dt>技术需求</dt><dd>{{ enterprise.technicalNeeds?.map(({ title }) => title).join('、') }}</dd>
      <dt>采购需求</dt><dd>{{ enterprise.procurementNeeds?.map(({ productName }) => productName).join('、') }}</dd>
    </dl>
    <p v-else class="card-intro">{{ enterprise.introduction }}</p>
    <div class="card-actions">
      <button type="button" class="primary-button" @click="emit('details')">查看完整档案 <ArrowRight :size="16" /></button>
      <button type="button" class="secondary-button" @click="emit('locate')"><Crosshair :size="15" /> 重新定位</button>
    </div>
  </article>
</template>
