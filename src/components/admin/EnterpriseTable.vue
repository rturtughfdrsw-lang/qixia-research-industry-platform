<script setup lang="ts">
import { Building2, ChevronRight, Inbox } from 'lucide-vue-next'
import { formatTime, type Enterprise } from '../../services/api'
import StatusTag from './StatusTag.vue'
defineProps<{ entries: Enterprise[]; empty?: string }>()
</script>
<template>
  <div v-if="entries.length" class="mg-table-scroll">
    <table class="mg-table">
      <thead>
        <tr>
          <th scope="col">企业名称</th>
          <th scope="col">所属行业</th>
          <th scope="col">审核状态</th>
          <th scope="col">更新时间</th>
          <th scope="col"><span class="sr-only">操作</span></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in entries" :key="item.id">
          <td>
            <div class="mg-entity">
              <span class="mg-entity-icon"><Building2 :size="17" /></span>
              <div>
                <RouterLink :to="{ name: 'enterprise-detail', params: { id: item.id } }">{{
                  item.name
                }}</RouterLink
                ><span v-if="item.isTestData" class="mg-test">测试数据</span
                ><small>{{ item.district || '地区未填写' }}</small>
              </div>
            </div>
          </td>
          <td>{{ item.industry || '—' }}</td>
          <td><StatusTag :status="item.status" /></td>
          <td class="mg-time">{{ formatTime(item.updatedAt) }}</td>
          <td>
            <RouterLink
              class="mg-table-more"
              :aria-label="'查看' + item.name + '详情'"
              :to="{ name: 'enterprise-detail', params: { id: item.id } }"
              ><ChevronRight :size="18"
            /></RouterLink>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
  <div v-else class="mg-empty">
    <Inbox :size="29" />
    <p>{{ empty || '暂无企业记录' }}</p>
    <slot />
  </div>
</template>
