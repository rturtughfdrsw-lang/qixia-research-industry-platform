<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, Eye, EyeOff, Layers3, LockKeyhole, MapPin, UserRound } from 'lucide-vue-next'
import Feedback from '../../components/admin/Feedback.vue'
import { api, currentUser, messageOf, type User } from '../../services/api'
const route = useRoute()
const router = useRouter()
const username = ref('')
const password = ref('')
const visible = ref(false)
const busy = ref(false)
const error = ref('')
async function login() {
  if (busy.value) return
  error.value = ''
  busy.value = true
  try {
    currentUser.value = await api<User>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: username.value.trim(), password: password.value }),
    })
    const next = route.query.next
    await router.replace(typeof next === 'string' && /^\/(?!\/)/.test(next) && next !== '/login' ? next : { name: 'home' })
  } catch (e) {
    error.value = messageOf(e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <main class="mg-login">
    <section class="mg-cover" aria-label="栖霞区科研生产大数据服务平台">
      <div class="mg-cover-brand">
        <span class="mg-brandmark"><Layers3 :size="26" /></span>栖霞区 · 产业资源管理
      </div>
      <div class="mg-cover-heading">
        <span class="mg-cover-line"></span>
        <h1>科研生产<br />大数据服务平台</h1>
        <p>区域产业资源台账与科研协同管理</p>
      </div>
      <div class="mg-city" aria-hidden="true">
        <div
          v-for="(height, i) in [28, 52, 38, 90, 64, 102, 47, 33, 64, 115, 78, 145, 52, 90, 60, 82, 38, 54]"
          :key="i"
          :style="{
            '--h': height + 'px',
            '--x': (i % 6) * 57 + 15 + 'px',
            '--y': Math.floor(i / 6) * 62 + 20 + 'px',
          }"
        ></div>
      </div>
      <span class="mg-cover-region"><MapPin :size="15" /> 江苏 · 南京 · 栖霞</span>
    </section>
    <section class="mg-login-right">
      <form class="mg-login-form" @submit.prevent="login">
        <div class="mg-login-icon"><LockKeyhole :size="23" /></div>
        <h2>账号登录</h2>
        <p>使用平台账号进入管理工作台</p>
        <label for="mg-username">用户名</label>
        <div class="mg-login-input">
          <UserRound :size="17" /><input
            id="mg-username"
            v-model="username"
            name="username"
            required
            autocomplete="username"
            placeholder="请输入用户名"
          />
        </div>
        <label for="mg-password">密码</label>
        <div class="mg-login-input">
          <LockKeyhole :size="17" /><input
            id="mg-password"
            v-model="password"
            name="password"
            required
            autocomplete="current-password"
            :type="visible ? 'text' : 'password'"
            placeholder="请输入密码"
          /><button type="button" :aria-label="visible ? '隐藏密码' : '显示密码'" @click="visible = !visible">
            <component :is="visible ? EyeOff : Eye" :size="17" />
          </button>
        </div>
        <Feedback :error="error" />
        <button type="submit" class="mg-btn primary mg-login-submit" :disabled="busy">
          {{ busy ? '正在登录…' : '登录工作台' }}<ArrowRight :size="17" />
        </button>
        <RouterLink :to="{ name: 'map' }" class="mg-demo-link"
          ><Layers3 :size="15" />返回产业地图<ArrowRight :size="14"
        /></RouterLink>
      </form>
    </section>
  </main>
</template>
