<script setup lang="ts">
import { Building2, ChevronDown, ClipboardList, Factory, FlaskConical, Handshake, Link2, MapPin, Package, X } from 'lucide-vue-next'
import { computed, nextTick, ref } from 'vue'
import type { Enterprise } from '../../types/enterprise'

const props = defineProps<{ enterprise: Enterprise }>()
const emit = defineEmits<{ close: [] }>()
const sections = computed(() => [
  { id: 'basic', label: '基本信息', available: true },
  { id: 'products', label: '产品与业务', available: props.enterprise.products?.length },
  { id: 'technology', label: '技术需求', available: props.enterprise.technicalNeeds?.length },
  { id: 'procurement', label: '采购需求', available: props.enterprise.procurementNeeds?.length },
  { id: 'cooperation', label: '科研合作', available: props.enterprise.cooperation },
  { id: 'related', label: '关联资源', available: props.enterprise.relatedResources?.length },
].filter(section => section.available))
const currentSection = ref('basic')
const scroller = ref<HTMLElement>()
const closeButton = ref<HTMLButtonElement>()
const dialog = ref<HTMLDialogElement>()
const submitted = ref(false)
const cooperationNote = ref('')
const basicFields = computed(() => [
  ['企业名称', props.enterprise.name], ['所属行业', props.enterprise.industry],
  ['注册地址', props.enterprise.address ?? '待补充'], ['主营产品', props.enterprise.products?.map(product => product.name).join('、') || '待补充'],
  ['经度 / 纬度', `${props.enterprise.longitude}°, ${props.enterprise.latitude}°（WGS84）`],
  ['数据来源', props.enterprise.dataSource], ['企业类型', props.enterprise.category],
  ['所在区域', props.enterprise.region], ['成立时间', props.enterprise.establishedAt],
  ['企业规模', props.enterprise.size], ['经营范围', props.enterprise.businessScope],
  ['主要业务', props.enterprise.mainBusiness],
  ['数据更新时间', props.enterprise.updatedAt],
].filter(([, value]) => Boolean(value)))

function goTo(id: string) {
  const container = scroller.value
  const target = container?.querySelector<HTMLElement>(`#enterprise-${id}`)
  if (!container || !target) return
  const top = target.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop
  container.scrollTo({ top: top - 16, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  currentSection.value = id
}

function onScroll() {
  const container = scroller.value
  if (!container) return
  if (container.scrollTop + container.clientHeight >= container.scrollHeight - 2) {
    currentSection.value = sections.value[sections.value.length - 1].id
    return
  }
  const top = container.getBoundingClientRect().top
  currentSection.value = [...sections.value].reverse().find(({ id }) =>
    (container.querySelector(`#enterprise-${id}`)?.getBoundingClientRect().top ?? Infinity) <= top + 38,
  )?.id ?? 'basic'
}

function openCooperation() {
  submitted.value = false
  cooperationNote.value = ''
  dialog.value?.showModal()
}

function closeOnEscape(event: KeyboardEvent) {
  if (event.defaultPrevented || dialog.value?.open) return
  emit('close')
}

function focusClose() {
  void nextTick(() => closeButton.value?.focus({ preventScroll: true }))
}

defineExpose({ focusClose })
</script>

<template>
  <aside class="detail-panel" aria-labelledby="detail-title" @keydown.esc="closeOnEscape">
    <header class="detail-header">
      <div class="detail-header-top">
        <span><ClipboardList :size="16" /> 企业完整档案</span><span class="demo-tag">模拟数据</span>
        <button ref="closeButton" type="button" class="icon-button" aria-label="关闭企业详情" title="关闭企业详情" @click="emit('close')"><X :size="20" /></button>
      </div>
      <div class="detail-identity">
        <div class="detail-logo"><Building2 :size="26" :stroke-width="1.7" /></div>
        <div><h2 id="detail-title">{{ enterprise.name }}</h2><p><MapPin :size="13" /> {{ enterprise.region }} <span>·</span> {{ enterprise.industry }}</p></div>
      </div>
    </header>
    <nav v-if="sections.length > 1" class="detail-nav" aria-label="企业档案模块">
      <button v-for="section in sections" :key="section.id" type="button"
        :aria-current="currentSection === section.id ? 'location' : undefined" @click="goTo(section.id)">{{ section.label }}</button>
    </nav>
    <div ref="scroller" class="detail-scroller" @scroll.passive="onScroll">
      <section id="enterprise-basic" class="detail-section">
        <h3><ClipboardList :size="18" /> 基本信息</h3>
        <p class="detail-intro" aria-label="企业简介">{{ enterprise.introduction }}</p>
        <dl class="detail-fields">
          <template v-for="[name, value] in basicFields" :key="name">
            <dt>{{ name }}</dt><dd>{{ value }}</dd>
          </template>
        </dl>
      </section>
      <section v-if="enterprise.products?.length" id="enterprise-products" class="detail-section">
        <h3><Factory :size="18" /> 产品与业务</h3>
        <details v-for="product in enterprise.products" :key="product.id" class="expandable product">
          <summary>
            <img :src="`./${product.image}`" :alt="`${product.name}示意图`" loading="lazy" width="90" height="62" />
            <span><strong>{{ product.name }}</strong><small>{{ product.category }} · 示意图</small></span>
            <ChevronDown :size="17" class="expand-chevron" />
          </summary>
          <div class="expanded-content">
            <p>{{ product.description }}</p>
            <h4>技术参数</h4>
            <dl class="detail-fields">
              <template v-for="(value, label) in product.specifications" :key="label"><dt>{{ label }}</dt><dd>{{ value }}</dd></template>
              <dt>产品用途</dt><dd>{{ product.usage }}</dd>
            </dl>
          </div>
        </details>
      </section>
      <section v-if="enterprise.technicalNeeds?.length" id="enterprise-technology" class="detail-section">
        <h3><FlaskConical :size="18" /> 技术需求</h3>
        <details v-for="need in enterprise.technicalNeeds" :key="need.id" class="expandable">
          <summary><span><strong>{{ need.title }}</strong><small>{{ need.field }}</small></span>
            <span class="status-chip">{{ need.status }}</span><ChevronDown :size="17" class="expand-chevron" /></summary>
          <div class="expanded-content">
            <p>{{ need.description }}</p>
            <dl class="detail-fields">
              <dt>当前技术难点</dt><dd>{{ need.technicalDifficulty }}</dd>
              <dt>预期目标</dt><dd>{{ need.expectedGoal }}</dd>
              <dt>合作方式</dt><dd>{{ need.cooperationModes.join('、') }}</dd>
            </dl>
          </div>
        </details>
      </section>
      <section v-if="enterprise.procurementNeeds?.length" id="enterprise-procurement" class="detail-section">
        <h3><Package :size="18" /> 采购需求</h3>
        <article v-for="need in enterprise.procurementNeeds" :key="need.id" class="procurement-card">
          <header><div><h4>{{ need.productName }}</h4><p>{{ need.category }}</p></div><span class="status-chip">{{ need.status }}</span></header>
          <dl class="detail-fields">
            <dt>技术规格</dt><dd>{{ need.specifications || '待补充' }}</dd>
            <dt>预计采购数量</dt><dd>{{ need.quantity ?? '待补充' }}</dd>
            <dt>计量单位</dt><dd>{{ need.unit || '待补充' }}</dd>
            <dt>采购周期</dt><dd>{{ need.cycle || '待补充' }}</dd>
            <dt>采购用途</dt><dd>{{ need.description || '待补充' }}</dd>
          </dl>
        </article>
      </section>
      <section v-if="enterprise.cooperation" id="enterprise-cooperation" class="detail-section">
        <h3><Handshake :size="18" /> 科研合作</h3>
        <dl class="detail-fields">
          <dt>合作意向</dt><dd>{{ enterprise.cooperation.willingToCooperate ? '有产学研合作意向' : '暂无合作意向' }}</dd>
          <dt>技术领域</dt><dd>{{ enterprise.cooperation.directions.join('、') }}</dd>
          <dt>合作方式</dt><dd>{{ enterprise.cooperation.modes.join('、') }}</dd>
          <dt>已有合作案例</dt><dd>{{ enterprise.cooperation.previousProjects.join('、') || '待补充' }}</dd>
          <dt>希望寻找的资源</dt><dd>{{ enterprise.cooperation.desiredResources.join('、') }}</dd>
        </dl>
        <button type="button" class="primary-button cooperation-button" @click="openCooperation"><Handshake :size="16" /> 申请合作对接</button>
      </section>
      <section v-if="enterprise.relatedResources?.length" id="enterprise-related" class="detail-section">
        <h3><Link2 :size="18" /> 关联资源 <span class="demo-tag">演示数据</span></h3>
        <dl class="detail-fields">
          <template v-for="resource in enterprise.relatedResources" :key="resource.type">
            <dt>{{ resource.type }}</dt><dd>{{ resource.items.join('、') }}</dd>
          </template>
        </dl>
      </section>
    </div>
    <dialog ref="dialog" class="cooperation-dialog" aria-labelledby="cooperation-title">
      <form v-if="!submitted" @submit.prevent="submitted = true">
        <span class="demo-tag">演示对接</span>
        <h3 id="cooperation-title">申请合作对接</h3>
        <p>{{ enterprise.name }}</p>
        <label for="cooperation-note">合作方向（选填）</label>
        <textarea id="cooperation-note" v-model="cooperationNote" rows="3" maxlength="300" placeholder="例如：联合开展工业视觉检测验证" />
        <small>填写内容仅用于本次演示。</small>
        <div class="dialog-actions">
          <button type="button" class="secondary-button" @click="dialog?.close()">取消</button>
          <button type="submit" class="primary-button">模拟申请</button>
        </div>
      </form>
      <div v-else>
        <h3 id="cooperation-title">演示申请已完成</h3>
        <p>本次操作为模拟对接。</p>
        <div class="dialog-actions"><button type="button" class="primary-button" @click="dialog?.close()">完成</button></div>
      </div>
    </dialog>
  </aside>
</template>
