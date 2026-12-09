<script setup lang="ts">
import { statuses, type Status } from '../../services/api'
defineProps<{ status: Status }>()
</script>
<template>
  <span class="mg-status" :class="status.toLowerCase()"><i />{{ statuses[status] }}</span>
</template>
