import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const url = process.env.PLATFORM_URL || 'http://127.0.0.1:5173/'
const flagship = '南京某智能制造有限公司'
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})

async function checkMap(viewport, failImagery = false) {
  const page = await browser.newPage({ viewport })
  const errors = []
  const apiRequests = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('request', request => {
    if (new URL(request.url()).pathname.startsWith('/api/')) apiRequests.push(request.url())
  })
  if (failImagery) {
    await page.route('**/qixia-sentinel2-*.webp', route => route.abort())
  }
  try {
    await page.goto(url)
    const pin = page.getByRole('button', { name: '定位' + flagship, exact: true })
    await pin.waitFor()
    const source = await page.locator('.map-source').innerText()
    assert.match(source, failImagery ? /本地模拟地图/ : /Sentinel-2/)
    assert.equal(await page.locator('.detail-panel').count(), 0)

    const initialScale = await page.locator('.maplibregl-ctrl-scale').innerText()
    await pin.click()
    const open = page.getByRole('button', { name: '查看完整档案' })
    await open.waitFor()
    assert.equal(await pin.getAttribute('aria-pressed'), 'true')
    assert.equal(await page.getByRole('button', { name: '三维', exact: true }).getAttribute('aria-pressed'), 'true')
    assert.notEqual(await page.locator('.maplibregl-ctrl-scale').innerText(), initialScale)
    const card = await page.locator('.enterprise-card').boundingBox()
    const marker = await pin.boundingBox()
    assert.ok(marker && card)
    const x = marker.x + marker.width / 2
    const y = marker.y + marker.height / 2
    assert.ok(x < card.x || x > card.x + card.width || y < card.y || y > card.y + card.height)

    await open.click()
    const panel = page.locator('.detail-panel')
    await panel.waitFor()
    const profile = await panel.innerText()
    for (const field of [flagship, '注册地址', '所属行业', '主营产品', 'WGS84', '数据来源', '模拟数据']) {
      assert.ok(profile.includes(field), field)
    }
    await panel.getByRole('button', { name: /关闭/ }).click()
    await open.waitFor()
    assert.equal(await pin.getAttribute('aria-pressed'), 'true')
    await page.locator('.map-home').click()
    await page.waitForFunction(() =>
      document.querySelector('.map-mode button')?.getAttribute('aria-pressed') === 'true'
        && !document.querySelector('.enterprise-pin.is-selected'))
    assert.deepEqual(errors, [])
    assert.deepEqual(apiRequests, [])
  } finally {
    await page.close()
  }
}

try {
  await checkMap({ width: 1440, height: 900 })
  await checkMap({ width: 390, height: 844 })
  await checkMap({ width: 1366, height: 768 }, true)
  console.log('通过：桌面和移动端免登录访问、卫星/模拟底图、镜头飞行、卡片避让、企业档案与返回总览')
} finally {
  await browser.close()
}
