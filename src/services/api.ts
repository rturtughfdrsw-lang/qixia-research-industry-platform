import { ref } from 'vue'

export type Status = 'PENDING' | 'APPROVED' | 'REJECTED'
export type Role = 'ADMIN' | 'EDITOR' | 'REVIEWER'
export interface User {
  id: number
  username: string
  displayName: string
  role: Role
}
export interface EnterpriseInput {
  name: string
  creditCode: string | null
  industry: string | null
  district: string | null
  address: string | null
  longitude: number | null
  latitude: number | null
  description: string | null
  sourceName: string
  isTestData: boolean
}
export interface Enterprise extends EnterpriseInput {
  id: number
  status: Status
  version: number
  updatedAt: string
  reviewComment: string | null
}
export const statuses: Record<Status, string> = { PENDING: '待审核', APPROVED: '已通过', REJECTED: '已退回' }
export const roles: Record<Role, string> = { ADMIN: '管理员', EDITOR: '录入员', REVIEWER: '审核员' }
export const currentUser = ref<User | null>(null)
export const mayEdit = () => currentUser.value?.role === 'ADMIN' || currentUser.value?.role === 'EDITOR'
export const mayReview = () => currentUser.value?.role === 'ADMIN' || currentUser.value?.role === 'REVIEWER'

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.body) headers.set('Content-Type', 'application/json')
  const response = await fetch('/api' + path, { ...init, headers, credentials: 'same-origin' })
  if (!response.ok) {
    const payload = await response.json().catch(() => null)
    if (response.status === 401) {
      currentUser.value = null
      if (path !== '/auth/login' && path !== '/auth/me') window.dispatchEvent(new Event('session-expired'))
    }
    throw new ApiError(response.status, payload?.message || '请求失败（' + response.status + '）')
  }
  if (response.status === 204) return undefined as T
  const body = await response.text()
  if (!body) return undefined as T
  try {
    return JSON.parse(body) as T
  } catch {
    throw new ApiError(response.status, '接口响应异常，请检查后端连接。')
  }
}
export function listEnterprises(q = '', status = '') {
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (status) params.set('status', status)
  return api<Enterprise[]>('/enterprises?' + params)
}
export function messageOf(error: unknown) {
  return error instanceof TypeError
    ? '无法连接服务，请检查网络后重试。'
    : error instanceof Error
      ? error.message
      : '操作失败，请重试。'
}
const formatter = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})
export function formatTime(value: string) {
  const date = new Date(value)
  return Number.isFinite(date.getTime()) ? formatter.format(date) : '—'
}
