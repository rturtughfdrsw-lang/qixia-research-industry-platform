<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ArrowRight, Building2, CheckCheck, ClipboardClock, FilePlus2, RotateCcw } from 'lucide-vue-next'
import Feedback from '../../components/admin/Feedback.vue'
import PageHeader from '../../components/admin/PageHeader.vue'
import EnterpriseTable from '../../components/admin/EnterpriseTable.vue'
import { listEnterprises, mayEdit, messageOf, type Enterprise } from '../../services/api'
const entries = ref<Enterprise[]>([])
const error = ref('')
const loading = ref(true)
const metrics = computed(() => [
  { label: '企业档案总数', value: entries.value.length, icon: Building2, color: 'blue', status: '' },
  {
    label: '待审核',
    value: entries.value.filter((x) => x.status === 'PENDING').length,
    icon: ClipboardClock,
    color: 'gold',
    status: 'PENDING',
  },
  {
    label: '已通过',
    value: entries.value.filter((x) => x.status === 'APPROVED').length,
    icon: CheckCheck,
    color: 'teal',
    status: 'APPROVED',
  },
  {
    label: '已退回',
    value: entries.value.filter((x) => x.status === 'REJECTED').length,
    icon: RotateCcw,
    color: 'red',
    status: 'REJECTED',
  },
])
const latest = computed(() =>
  [...entries.value].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)).slice(0, 6),
)
async function load() {
  loading.value = true
  error.value = ''
  try {
    entries.value = await listEnterprises()
  } catch (e) {
    error.value = messageOf(e)
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>
<template>
  <PageHeader title="工作台" subtitle="查看区域企业资源与资料审核进度"
    ><RouterLink v-if="mayEdit()" :to="{ name: 'enterprise-new' }" class="mg-btn primary"
      ><FilePlus2 :size="16" />录入企业</RouterLink
    ></PageHeader
  >
  <Feedback :loading="loading" :error="error"><button class="mg-link" @click="load">重试</button></Feedback>
  <template v-if="!loading && !error">
    <div class="mg-metrics">
      <RouterLink
        v-for="metric in metrics"
        :key="metric.label"
        :to="{ name: 'enterprises', query: metric.status ? { status: metric.status } : {} }"
        class="mg-metric"
      >
        <div>
          <span>{{ metric.label }}</span
          ><strong>{{ metric.value }}</strong>
        </div>
        <span :class="['mg-metric-icon', metric.color]"><component :is="metric.icon" :size="21" /></span>
      </RouterLink>
    </div>
    <section class="mg-panel">
      <header class="mg-panel-head">
        <h2>最近更新的企业</h2>
        <RouterLink :to="{ name: 'enterprises' }" class="mg-link"
          >全部企业 <ArrowRight :size="15"
        /></RouterLink>
      </header>
      <EnterpriseTable :entries="latest" empty="尚未录入企业资料"
        ><RouterLink v-if="mayEdit()" :to="{ name: 'enterprise-new' }" class="mg-link"
          >录入第一家企业</RouterLink
        ></EnterpriseTable
      >
    </section>
  </template>
</template>
