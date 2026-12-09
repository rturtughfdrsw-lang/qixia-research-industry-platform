<script setup lang="ts">
import { CircleAlert, LoaderCircle } from 'lucide-vue-next'
defineProps<{ error?: string; loading?: boolean }>()
</script>
<template>
  <div v-if="error" class="mg-feedback error" role="alert">
    <CircleAlert :size="17" /><span>{{ error }}</span
    ><slot />
  </div>
  <div v-else-if="loading" class="mg-feedback" role="status">
    <LoaderCircle :size="17" class="mg-spin" />正在加载…
  </div>
</template>
