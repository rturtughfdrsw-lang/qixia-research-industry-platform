import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'

// Run against the frontend origin to exercise the same /api proxy used by the UI.
const origin = process.env.PLATFORM_URL || 'http://127.0.0.1:5173'
const username = process.env.ADMIN_USERNAME || 'admin'
const password = process.env.ADMIN_PASSWORD
if (!password) throw new Error('请通过 ADMIN_PASSWORD 提供用于验收的管理员密码。')

let session = ''
async function request(path, { method = 'GET', body, expected } = {}) {
  const headers = { Accept: 'application/json' }
  if (method !== 'GET') headers.Origin = new URL(origin).origin
  if (session) headers.Cookie = session
  if (body) headers['Content-Type'] = 'application/json'
  const response = await fetch(new URL('/api' + path, origin), {
    method, headers, body: body && JSON.stringify(body), redirect: 'error',
  })
  if (expected !== undefined) assert.equal(response.status, expected, method + ' ' + path)
  else assert.ok(response.ok, method + ' ' + path + ' HTTP ' + response.status)
  const cookie = response.headers.getSetCookie().find(value => value.startsWith('QIXIA_SESSION='))
  if (cookie) session = cookie.split(';', 1)[0]
  const text = await response.text()
  return text ? JSON.parse(text) : undefined
}

async function login() {
  const user = await request('/auth/login', { method: 'POST', body: { username, password } })
  assert.equal(user.role, 'ADMIN')
}

const reference = randomUUID().slice(0, 8)
const input = { name: '联调测试企业-' + reference, district: '栖霞区', industry: '测试行业',
  sourceName: '自动验收生成的虚构企业', isTestData: true, longitude: 118.91, latitude: 32.14 }
let id
const path = () => '/enterprises/' + id
const onMap = async () => (await request('/map/enterprises')).some(point => point.id === id)
try {
  await request('/auth/me', { expected: 401 })
  await login()
  const created = await request('/enterprises', { method: 'POST', body: input })
  id = created.id
  assert.ok(id)
  assert.equal(created.status, 'PENDING')
  assert.equal(await onMap(), false)

  const returned = await request(path() + '/review', { method: 'POST',
    body: { decision: 'REJECTED', comment: '测试退回，请补充地址', version: created.version } })
  assert.equal(returned.status, 'REJECTED')
  const revised = await request(path(), { method: 'PUT',
    body: { ...input, address: '测试地址', version: returned.version } })
  assert.equal(revised.status, 'PENDING')
  await request(path(), { method: 'PUT', expected: 409, body: { ...input, version: returned.version } })
  const approved = await request(path() + '/review', { method: 'POST',
    body: { decision: 'APPROVED', comment: '测试审核通过', version: revised.version } })
  assert.equal(approved.status, 'APPROVED')
  assert.equal(await onMap(), true)

  await request('/auth/logout', { method: 'POST' })
  session = ''
  await login()
  const result = await request('/enterprises?q=' + encodeURIComponent(reference) + '&status=APPROVED')
  assert.ok(result.some(row => row.id === id && row.isTestData))
  const reloaded = await request(path())
  assert.equal(reloaded.address, '测试地址')
  assert.equal(reloaded.sourceName, input.sourceName)
  console.log('通过：录入、退回、修改、旧版本冲突、审核通过、地图筛选、重新登录查询与详情读取')
} finally {
  if (id) {
    const current = await request(path())
    assert.equal(current.isTestData, true)
    assert.equal(current.name, input.name)
    await request(path() + '?version=' + current.version, { method: 'DELETE' })
    await request(path(), { expected: 404 })
    assert.equal(await onMap(), false)
    console.log('通过：测试企业删除后，详情和地图移除该记录')
  }
  if (session) await request('/auth/logout', { method: 'POST' })
}
