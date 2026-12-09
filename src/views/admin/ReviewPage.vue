<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ArrowRight, ClipboardCheck, RefreshCw } from 'lucide-vue-next'
import Feedback from '../../components/admin/Feedback.vue'
import PageHeader from '../../components/admin/PageHeader.vue'
import { formatTime, listEnterprises, messageOf, type Enterprise } from '../../services/api'
const entries = ref<Enterprise[]>([])
const loading = ref(true)
const error = ref('')
async function load() {
  loading.value = true
  error.value = ''
  try {
    entries.value = await listEnterprises('', 'PENDING')
  } catch (e) {
    error.value = messageOf(e)
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>
<template>
  <PageHeader title="数据审核" subtitle="核对企业档案及来源，记录审核结果"
    ><button class="mg-btn" :disabled="loading" @click="load">
      <RefreshCw :size="15" />刷新
    </button></PageHeader
  >
  <section class="mg-panel">
    <header class="mg-panel-head">
      <h2>待审核企业</h2>
      <span v-if="!loading && !error" class="mg-count">{{ entries.length }} 条</span>
    </header>
    <Feedback :error="error" :loading="loading"><button class="mg-link" @click="load">重试</button></Feedback>
    <template v-if="!error && !loading">
      <div v-if="entries.length" class="mg-table-scroll">
        <table class="mg-table">
          <thead>
            <tr>
              <th>企业名称</th>
              <th>数据来源</th>
              <th>更新时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in entries" :key="item.id">
              <td>
                <strong>{{ item.name }}</strong
                ><span v-if="item.isTestData" class="mg-test">测试数据</span>
              </td>
              <td>{{ item.sourceName }}</td>
              <td class="mg-time">{{ formatTime(item.updatedAt) }}</td>
              <td>
                <RouterLink
                  class="mg-link"
                  :to="{ name: 'enterprise-detail', params: { id: item.id }, query: { from: 'review' } }"
                  >去审核<ArrowRight :size="14"
                /></RouterLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="mg-empty">
        <ClipboardCheck :size="30" />
        <p>当前没有待审核企业</p>
      </div>
    </template>
  </section>
</template>
