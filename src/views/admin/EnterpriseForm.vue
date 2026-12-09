<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ArrowLeft, Save } from 'lucide-vue-next'
import Feedback from '../../components/admin/Feedback.vue'
import PageHeader from '../../components/admin/PageHeader.vue'
import { api, ApiError, messageOf, type Enterprise, type EnterpriseInput } from '../../services/api'
const route = useRoute()
const router = useRouter()
const id = route.params.id
const version = ref(0)
const draft = reactive({
  name: '',
  creditCode: '',
  district: '',
  industry: '',
  address: '',
  description: '',
  longitude: '',
  latitude: '',
  sourceName: '',
  isTestData: false,
})
const loading = ref(Boolean(id))
const error = ref('')
const loadError = ref('')
const busy = ref(false)
const conflict = ref(false)
async function load() {
  if (!id) return
  loading.value = true
  loadError.value = ''
  try {
    const entry = await api<Enterprise>('/enterprises/' + id)
    for (const key of [
      'name',
      'creditCode',
      'district',
      'industry',
      'address',
      'description',
      'sourceName',
      'longitude',
      'latitude',
    ] as const)
      draft[key] = String(entry[key] ?? '')
    draft.isTestData = entry.isTestData
    version.value = entry.version
    conflict.value = false
    error.value = ''
  } catch (e) {
    loadError.value = messageOf(e)
  } finally {
    loading.value = false
  }
}
async function save() {
  if (busy.value) return
  error.value = ''
  if (!draft.name.trim() || !draft.sourceName.trim()) {
    error.value = '请填写企业名称和数据来源。'
    return
  }
  if ((draft.longitude === '') !== (draft.latitude === '')) {
    error.value = '经度和纬度需要同时填写。'
    return
  }
  const fields: EnterpriseInput = {
    name: draft.name.trim(),
    creditCode: draft.creditCode.trim().toUpperCase() || null,
    industry: draft.industry.trim() || null,
    district: draft.district.trim() || null,
    address: draft.address.trim() || null,
    description: draft.description.trim() || null,
    sourceName: draft.sourceName.trim(),
    isTestData: draft.isTestData,
    longitude: draft.longitude === '' ? null : Number(draft.longitude),
    latitude: draft.latitude === '' ? null : Number(draft.latitude),
  }
  busy.value = true
  try {
    const result = await api<Enterprise>(id ? '/enterprises/' + id : '/enterprises', {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(id ? { ...fields, version: version.value } : fields),
    })
    await router.replace({ name: 'enterprise-detail', params: { id: result.id } })
  } catch (e) {
    error.value = messageOf(e)
    conflict.value = Boolean(id) && e instanceof ApiError && e.status === 409
  } finally {
    busy.value = false
  }
}
onMounted(load)
</script>
<template>
  <PageHeader :title="id ? '修改企业资料' : '数据录入'" subtitle="保存后提交审核，带 * 的字段为必填项"
    ><RouterLink :to="{ name: 'enterprises' }" class="mg-btn"
      ><ArrowLeft :size="15" />返回企业管理</RouterLink
    ></PageHeader
  >
  <Feedback :error="loadError" :loading="loading"
    ><button class="mg-link" @click="load">重试</button></Feedback
  >
  <form v-if="!loading && !loadError" class="mg-panel" @submit.prevent="save">
    <fieldset class="mg-fieldset" :disabled="busy">
      <h2>企业基础信息</h2>
      <div class="mg-fields">
        <label
          >企业名称 <b>*</b
          ><input v-model="draft.name" required maxlength="200" placeholder="填写企业登记名称"
        /></label>
        <label
          >统一社会信用代码<input
            v-model="draft.creditCode"
            maxlength="18"
            minlength="18"
            pattern="[A-Za-z0-9]{18}"
            title="请输入18位英文字母或数字"
            placeholder="18 位统一社会信用代码"
        /></label>
        <label>所属行业<input v-model="draft.industry" maxlength="100" placeholder="例如：智能制造" /></label>
        <label>所在区域<input v-model="draft.district" maxlength="100" placeholder="区、街道或园区" /></label>
        <label class="wide">企业地址<input v-model="draft.address" maxlength="500" /></label>
        <label class="wide">企业简介<textarea v-model="draft.description" maxlength="4000" rows="3" /></label>
      </div>
    </fieldset>
    <fieldset class="mg-fieldset" :disabled="busy">
      <h2>地图位置</h2>
      <p>请填写 WGS84 坐标，经纬度使用十进制度。资料通过审核后，可在产业地图中查看。</p>
      <div class="mg-fields">
        <label
          >经度<input
            :value="draft.longitude"
            @input="draft.longitude = ($event.target as HTMLInputElement).value"
            type="number"
            step="any"
            min="-180"
            max="180"
            placeholder="−180 至 180"
        /></label>
        <label
          >纬度<input
            :value="draft.latitude"
            @input="draft.latitude = ($event.target as HTMLInputElement).value"
            type="number"
            step="any"
            min="-90"
            max="90"
            placeholder="−90 至 90"
        /></label>
      </div>
    </fieldset>
    <fieldset class="mg-fieldset" :disabled="busy">
      <h2>数据来源</h2>
      <div class="mg-fields">
        <label class="wide"
          >来源名称 <b>*</b
          ><input
            v-model="draft.sourceName"
            required
            maxlength="200"
            placeholder="填写走访记录、授权资料或其他具体来源"
        /></label>
        <label class="wide mg-check"
          ><input v-model="draft.isTestData" type="checkbox" />此记录为测试数据</label
        >
      </div>
    </fieldset>
    <Feedback :error="error"
      ><button v-if="conflict" type="button" class="mg-link" @click="load">重新载入企业资料</button></Feedback
    >
    <footer class="mg-form-footer">
      <RouterLink
        :to="id ? { name: 'enterprise-detail', params: { id } } : { name: 'enterprises' }"
        class="mg-btn"
        >取消</RouterLink
      ><button class="mg-btn primary" :disabled="busy">
        <Save :size="16" />{{ busy ? '保存中…' : '保存并提交审核' }}
      </button>
    </footer>
  </form>
</template>
