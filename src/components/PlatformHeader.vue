<script setup lang="ts">
import { Building2, Command, LayoutGrid, MapPin, Maximize, Minimize, Network, Search, X } from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Enterprise } from '../types/enterprise'

const props = defineProps<{ fullscreen: boolean; enterprises: readonly Enterprise[] }>()
const emit = defineEmits<{ select: [enterprise: Enterprise]; fullscreen: [] }>()
const search = ref('')
const searchOpen = ref(false)
const input = ref<HTMLInputElement>()
const activeIndex = ref(0)
const appleKeyboard = /Mac|iPad|iPhone/.test(navigator.platform)
const results = computed(() => {
  const query = search.value.trim().toLocaleLowerCase()
  if (!query) return props.enterprises.slice(0, 5)
  return props.enterprises.filter((entry) => {
    const fields = [entry.name, entry.industry, entry.region, ...(entry.products ?? []).map(product => product.name)]
    return fields.some(field => field.toLocaleLowerCase().includes(query))
  })
})
watch(search, () => { activeIndex.value = 0 })

function choose(enterprise?: Enterprise) {
  if (!enterprise) return
  search.value = enterprise.name
  searchOpen.value = false
  input.value?.blur()
  emit('select', enterprise)
}

function onSearchKey(event: KeyboardEvent) {
  if (event.isComposing) return
  if (event.key === 'Escape') searchOpen.value = false
  if (event.key === 'Enter' && searchOpen.value) {
    event.preventDefault()
    choose(results.value[activeIndex.value])
  }
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    searchOpen.value = true
    const size = results.value.length
    if (size) activeIndex.value = (activeIndex.value + (event.key === 'ArrowDown' ? 1 : size - 1)) % size
  }
}

function closeOnExit(event: FocusEvent, close: () => void) {
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) close()
}

function onShortcut(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    input.value?.focus()
  }
}
onMounted(() => window.addEventListener('keydown', onShortcut))
onBeforeUnmount(() => window.removeEventListener('keydown', onShortcut))
</script>

<template>
  <header class="platform-header">
    <div class="brand">
      <div class="brand-mark"><Network :size="23" :stroke-width="1.8" /></div>
      <div class="brand-name">科研生产大数据服务平台</div>
    </div>
    <nav class="header-nav" aria-label="当前模块"><span aria-current="page">区域产业地图</span></nav>
    <div class="header-actions">
      <div class="global-search" @focusout="closeOnExit($event, () => searchOpen = false)">
        <Search :size="17" />
        <input ref="input" v-model="search" role="combobox" aria-label="搜索企业、行业或产品" aria-autocomplete="list"
          :aria-expanded="searchOpen" aria-controls="enterprise-results"
          :aria-activedescendant="searchOpen && results.length ? `search-result-${activeIndex}` : undefined"
          placeholder="搜索企业、行业或产品" spellcheck="false" @focus="searchOpen = true" @input="searchOpen = true" @keydown="onSearchKey" />
        <button v-if="search" class="icon-button clear-search" type="button" aria-label="清除搜索"
          @click="search = ''; input?.focus()"><X :size="14" /></button>
        <kbd v-else><Command v-if="appleKeyboard" :size="11" /><span v-else>Ctrl</span> K</kbd>
        <div v-show="searchOpen" class="search-dropdown">
          <ul id="enterprise-results" role="listbox" aria-label="企业搜索结果">
            <li v-for="(entry, index) in results" :id="`search-result-${index}`" :key="entry.id"
              role="option" :aria-selected="index === activeIndex" @mouseenter="activeIndex = index"
              @mousedown.prevent @click="choose(entry)">
              <Building2 :size="16" /><span>{{ entry.name }}</span><small>{{ entry.industry }}</small>
            </li>
          </ul>
          <p v-if="!results.length" class="search-empty">没有匹配的演示企业</p>
        </div>
      </div>
      <span class="header-region"><MapPin :size="16" /> 南京市 · 栖霞区</span>
      <button class="icon-button header-fullscreen" type="button" :aria-label="fullscreen ? '退出全屏' : '全屏地图'"
        :title="fullscreen ? '退出全屏' : '全屏地图'" @click="emit('fullscreen')">
        <Minimize v-if="fullscreen" :size="18" /><Maximize v-else :size="18" />
      </button>
      <RouterLink :to="{ name: 'home' }" class="workspace-entry" aria-label="数据管理" title="数据管理">
        <LayoutGrid :size="15" /><span><span class="entry-prefix">数据</span>管理</span>
      </RouterLink>
    </div>
  </header>
</template>
