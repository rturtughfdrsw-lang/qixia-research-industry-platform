<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Check, Pencil, Trash2, Undo2 } from 'lucide-vue-next'
import PageHeader from '../../components/admin/PageHeader.vue'
import Feedback from '../../components/admin/Feedback.vue'
import StatusTag from '../../components/admin/StatusTag.vue'
import { api, ApiError, mayEdit, mayReview, messageOf, formatTime, type Enterprise } from '../../services/api'
const route = useRoute()
const router = useRouter()
const entry = ref<Enterprise | null>(null)
const loading = ref(true)
const loadError = ref('')
const error = ref('')
const busy = ref(false)
const stale = ref(false)
const confirmDelete = ref(false)
const comment = ref('')
const endpoint = '/enterprises/' + route.params.id
async function load() {
  loading.value = true
  loadError.value = ''
  try {
    entry.value = await api<Enterprise>(endpoint)
    stale.value = false
    error.value = ''
    confirmDelete.value = false
  } catch (e) {
    loadError.value = messageOf(e)
  } finally {
    loading.value = false
  }
}
function operationError(e: unknown) {
  error.value = messageOf(e)
  stale.value = e instanceof ApiError && (e.status === 409 || e.status === 404)
}
async function review(decision: 'APPROVED' | 'REJECTED') {
  if (!entry.value || busy.value) return
  error.value = ''
  if (decision === 'REJECTED' && !comment.value.trim()) {
    error.value = '请填写退回原因，方便录入人员修改。'
    return
  }
  busy.value = true
  try {
    entry.value = await api<Enterprise>(endpoint + '/review', {
      method: 'POST',
      body: JSON.stringify({ decision, comment: comment.value.trim(), version: entry.value.version }),
    })
    comment.value = ''
  } catch (e) {
    operationError(e)
  } finally {
    busy.value = false
  }
}
async function remove() {
  if (!entry.value || busy.value) return
  busy.value = true
  error.value = ''
  try {
    await api<void>(endpoint + '?version=' + entry.value.version, { method: 'DELETE' })
    await router.replace({ name: 'enterprises' })
  } catch (e) {
    operationError(e)
  } finally {
    busy.value = false
  }
}
onMounted(load)
</script>
<template>
  <PageHeader title="企业详情"
    ><RouterLink
      :to="{ name: route.query.from === 'review' && mayReview() ? 'reviews' : 'enterprises' }"
      class="mg-btn"
      ><ArrowLeft :size="15" />返回{{
        route.query.from === 'review' && mayReview() ? '审核列表' : '企业管理'
      }}</RouterLink
    ></PageHeader
  >
  <Feedback :error="loadError" :loading="loading"
    ><button class="mg-link" @click="load">重试</button></Feedback
  >
  <template v-if="entry && !loadError && !loading">
    <section class="mg-panel">
      <div class="mg-profile-head">
        <div>
          <div class="mg-profile-tags">
            <StatusTag :status="entry.status" /><span v-if="entry.isTestData" class="mg-test">测试数据</span>
          </div>
          <h2>{{ entry.name }}</h2>
          <small>更新于 {{ formatTime(entry.updatedAt) }}</small>
        </div>
        <div v-if="mayEdit()" class="mg-actions">
          <RouterLink :to="{ name: 'enterprise-edit', params: { id: entry.id } }" class="mg-btn"
            ><Pencil :size="15" />修改资料</RouterLink
          ><button class="mg-btn danger" @click="confirmDelete = !confirmDelete">
            <Trash2 :size="15" />删除
          </button>
        </div>
      </div>
      <div v-if="confirmDelete" class="mg-danger-box">
        <p>确认删除「{{ entry.name }}」？删除后企业将从管理列表和地图中移除。</p>
        <div class="mg-actions">
          <button class="mg-btn" :disabled="busy" @click="confirmDelete = false">取消</button
          ><button class="mg-btn danger" :disabled="busy || stale" @click="remove">确认删除</button>
        </div>
      </div>
      <div class="mg-profile-section">
        <h3>企业基础信息</h3>
        <dl class="mg-facts">
          <div>
            <dt>统一社会信用代码</dt>
            <dd>{{ entry.creditCode || '—' }}</dd>
          </div>
          <div>
            <dt>所属行业</dt>
            <dd>{{ entry.industry || '—' }}</dd>
          </div>
          <div>
            <dt>所在区域</dt>
            <dd>{{ entry.district || '—' }}</dd>
          </div>
          <div>
            <dt>经度 / 纬度</dt>
            <dd>
              {{
                entry.longitude != null && entry.latitude != null
                  ? entry.longitude + ' / ' + entry.latitude
                  : '—'
              }}
            </dd>
          </div>
          <div class="wide">
            <dt>企业地址</dt>
            <dd>{{ entry.address || '—' }}</dd>
          </div>
          <div class="wide">
            <dt>企业简介</dt>
            <dd>{{ entry.description || '—' }}</dd>
          </div>
        </dl>
      </div>
      <div class="mg-profile-section">
        <h3>来源与审核</h3>
        <dl class="mg-facts">
          <div>
            <dt>数据来源</dt>
            <dd>{{ entry.sourceName }}</dd>
          </div>
          <div>
            <dt>数据性质</dt>
            <dd>{{ entry.isTestData ? '测试数据' : '业务数据' }}</dd>
          </div>
          <div v-if="entry.reviewComment" class="wide">
            <dt>审核意见</dt>
            <dd>{{ entry.reviewComment }}</dd>
          </div>
        </dl>
      </div>
    </section>
    <section v-if="mayReview() && entry.status === 'PENDING'" class="mg-panel mg-review-form">
      <h2>审核企业资料</h2>
      <label for="review-opinion">审核意见（退回时必填）</label
      ><textarea id="review-opinion" v-model="comment" rows="3" maxlength="1000" placeholder="填写审核意见" />
      <div class="mg-actions">
        <button class="mg-btn" :disabled="busy || stale" @click="review('REJECTED')">
          <Undo2 :size="16" />退回修改</button
        ><button class="mg-btn primary" :disabled="busy || stale" @click="review('APPROVED')">
          <Check :size="16" />审核通过
        </button>
      </div>
    </section>
    <Feedback :error="error"><button v-if="stale" class="mg-link" @click="load">重新载入</button></Feedback>
  </template>
</template>
