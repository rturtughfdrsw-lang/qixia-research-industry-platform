<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Plus, Search, ChevronLeft, ChevronRight } from 'lucide-vue-next'
import Feedback from '../../components/admin/Feedback.vue'
import PageHeader from '../../components/admin/PageHeader.vue'
import EnterpriseTable from '../../components/admin/EnterpriseTable.vue'
import { listEnterprises, mayEdit, messageOf, statuses, type Enterprise } from '../../services/api'
const route = useRoute()
const router = useRouter()
const entries = ref<Enterprise[]>([])
const search = ref('')
const loading = ref(true)
const error = ref('')
const page = ref(1)
const size = 15
const pageCount = computed(() => Math.max(1, Math.ceil(entries.value.length / size)))
const visible = computed(() => entries.value.slice((page.value - 1) * size, page.value * size))
let generation = 0
async function load() {
  const request = ++generation
  loading.value = true
  error.value = ''
  page.value = 1
  const q = String(route.query.q || '')
  search.value = q
  try {
    const data = await listEnterprises(q, String(route.query.status || ''))
    if (request === generation) entries.value = data
  } catch (e) {
    if (request === generation) error.value = messageOf(e)
  } finally {
    if (request === generation) loading.value = false
  }
}
function apply(status = String(route.query.status || '')) {
  void router.replace({
    name: 'enterprises',
    query: { ...(search.value.trim() && { q: search.value.trim() }), ...(status && { status }) },
  })
}
watch(() => route.query, load, { immediate: true })
</script>
<template>
  <PageHeader title="企业管理" subtitle="查询、维护区域企业基础档案"
    ><RouterLink v-if="mayEdit()" :to="{ name: 'enterprise-new' }" class="mg-btn primary"
      ><Plus :size="17" />录入企业</RouterLink
    ></PageHeader
  >
  <section class="mg-panel">
    <div class="mg-tools">
      <form class="mg-search" @submit.prevent="apply()">
        <Search :size="17" /><input
          v-model="search"
          type="search"
          placeholder="搜索企业名称或信用代码"
          aria-label="搜索企业"
        /><button type="submit">查询</button>
      </form>
      <select
        class="mg-select"
        aria-label="筛选审核状态"
        :value="route.query.status || ''"
        @change="apply(($event.target as HTMLSelectElement).value)"
      >
        <option value="">全部审核状态</option>
        <option v-for="(label, key) in statuses" :key="key" :value="key">{{ label }}</option>
      </select>
    </div>
    <Feedback :error="error" :loading="loading"><button class="mg-link" @click="load">重试</button></Feedback>
    <template v-if="!loading && !error"
      ><EnterpriseTable :entries="visible" empty="没有符合条件的企业记录" />
      <div class="mg-pagination">
        <span>共 {{ entries.length }} 家企业</span
        ><button aria-label="上一页" :disabled="page <= 1" @click="page--"><ChevronLeft :size="16" /></button
        >{{ page }} / {{ pageCount
        }}<button aria-label="下一页" :disabled="page >= pageCount" @click="page++">
          <ChevronRight :size="16" />
        </button></div
    ></template>
  </section>
</template>
