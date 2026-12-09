import { createRouter, createWebHashHistory } from 'vue-router'
import { api, currentUser, mayEdit, mayReview, type User } from './services/api'
import WorkspaceLayout from './components/admin/WorkspaceLayout.vue'

const router = createRouter({
  history: createWebHashHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('./views/admin/LoginPage.vue'),
      meta: { title: '登录' },
    },
    {
      path: '/',
      alias: ['/map', '/demo-map', '/map/demo'],
      name: 'map',
      component: () => import('./views/IndustryMapView.vue'),
      meta: { title: '产业地图' },
    },
    {
      path: '/workspace',
      component: WorkspaceLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'home',
          component: () => import('./views/admin/HomePage.vue'),
          meta: { title: '工作台' },
        },
        {
          path: '/enterprises',
          name: 'enterprises',
          component: () => import('./views/admin/EnterpriseList.vue'),
          meta: { title: '企业管理' },
        },
        {
          path: '/enterprises/new',
          name: 'enterprise-new',
          component: () => import('./views/admin/EnterpriseForm.vue'),
          meta: { title: '数据录入', edit: true },
        },
        {
          path: '/enterprises/:id/edit',
          name: 'enterprise-edit',
          component: () => import('./views/admin/EnterpriseForm.vue'),
          meta: { title: '修改企业资料', edit: true },
        },
        {
          path: '/enterprises/:id',
          name: 'enterprise-detail',
          component: () => import('./views/admin/EnterpriseProfile.vue'),
          meta: { title: '企业详情' },
        },
        {
          path: '/reviews',
          name: 'reviews',
          component: () => import('./views/admin/ReviewPage.vue'),
          meta: { title: '数据审核', review: true },
        },
        {
          path: 'map',
          name: 'enterprise-map',
          component: () => import('./views/EnterpriseMapPage.vue'),
          meta: { title: '审核企业点位' },
        },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
router.beforeEach(async (to) => {
  if (to.name === 'login') return currentUser.value ? { name: 'home' } : true
  if (!to.meta.requiresAuth) return true
  if (!currentUser.value) {
    try {
      currentUser.value = await api<User>('/auth/me')
    } catch {
      return { name: 'login', query: { next: to.fullPath } }
    }
  }
  if ((to.meta.edit && !mayEdit()) || (to.meta.review && !mayReview())) return { name: 'home' }
})
router.afterEach((to) => {
  document.title = String(to.meta.title) + ' · 栖霞区科研生产大数据服务平台'
})
window.addEventListener('session-expired', () => {
  if (router.currentRoute.value.meta.requiresAuth)
    void router.replace({ name: 'login', query: { next: router.currentRoute.value.fullPath } })
})
export default router
