<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
  Building2,
  ChevronRight,
  ClipboardCheck,
  FilePlus2,
  Layers3,
  LayoutDashboard,
  LogOut,
  Map,
  MapPin,
  Menu,
  X,
} from 'lucide-vue-next'
import { api, currentUser, mayEdit, mayReview, messageOf, roles } from '../../services/api'
const route = useRoute()
const router = useRouter()
const menuOpen = ref(false)
const error = ref('')
const busy = ref(false)
const links = computed(() => [
  { name: 'home', label: '工作台', icon: LayoutDashboard },
  { name: 'enterprises', label: '企业管理', icon: Building2 },
  ...(mayEdit() ? [{ name: 'enterprise-new', label: '数据录入', icon: FilePlus2 }] : []),
  ...(mayReview() ? [{ name: 'reviews', label: '数据审核', icon: ClipboardCheck }] : []),
  { name: 'enterprise-map', label: '审核企业点位', icon: MapPin },
  { name: 'map', label: '返回产业地图', icon: Map },
])
function active(name: string) {
  return (
    route.name === name ||
    (name === 'enterprises' && ['enterprise-detail', 'enterprise-edit'].includes(String(route.name)))
  )
}
async function logout() {
  busy.value = true
  try {
    await api<void>('/auth/logout', { method: 'POST' })
    currentUser.value = null
    await router.replace({ name: 'map' })
  } catch (e) {
    error.value = messageOf(e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <div class="mg-shell">
    <button v-if="menuOpen" class="mg-mask" aria-label="关闭导航" @click="menuOpen = false"></button>
    <aside class="mg-side" :class="{ open: menuOpen }">
      <RouterLink to="/" class="mg-brand" @click="menuOpen = false"
        ><span class="mg-brandmark"><Layers3 :size="26" /></span
        ><span>科研生产<br /><b>大数据服务平台</b></span></RouterLink
      >
      <div class="mg-region"><MapPin :size="15" /> 南京市 · 栖霞区</div>
      <nav aria-label="业务导航">
        <RouterLink
          v-for="link in links"
          :key="link.name"
          :to="{ name: link.name }"
          :class="{ selected: active(link.name) }"
          @click="menuOpen = false"
        >
          <component :is="link.icon" :size="18" /><span>{{ link.label }}</span
          ><ChevronRight v-if="active(link.name)" :size="15" class="mg-nav-end" />
        </RouterLink>
      </nav>
      <div v-if="currentUser" class="mg-account">
        <div class="mg-avatar">{{ (currentUser.displayName || currentUser.username).slice(0, 1) }}</div>
        <div>
          <strong>{{ currentUser.displayName || currentUser.username }}</strong
          ><small>{{ roles[currentUser.role] }}</small>
        </div>
        <button title="退出登录" aria-label="退出登录" :disabled="busy" @click="logout">
          <LogOut :size="17" />
        </button>
      </div>
    </aside>
    <div class="mg-body">
      <header class="mg-topbar">
        <button class="mg-menu" aria-label="打开导航" @click="menuOpen = !menuOpen">
          <component :is="menuOpen ? X : Menu" :size="20" /></button
        ><Layers3 :size="16" /><span>资源管理</span><ChevronRight :size="13" /><strong>{{
          route.meta.title
        }}</strong
        ><span class="mg-top-region"><MapPin :size="14" /> 栖霞区</span>
      </header>
      <main class="mg-main">
        <p v-if="error" role="alert" class="mg-feedback error">{{ error }}</p>
        <RouterView :key="route.path" />
      </main>
    </div>
  </div>
</template>
