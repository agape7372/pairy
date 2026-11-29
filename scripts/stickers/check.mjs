// 기본 스티커 팩 점검: node scripts/stickers/check.mjs [outDir]  (개발 서버 3210 · 바깥 주소 막음)
// 팩마다 그림이 보이는지 · 눌러서 붙는지 · 찾기 · 내보낸 PNG 를 데스크톱 · 모바일에서 본다.
import { chromium } from '@playwright/test'
import fs from 'node:fs'

const OUT = process.argv[2] || '.shots/mix/stickers'
fs.mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch()
const log = (...a) => console.log(...a)

for (const [tag, mobile] of [['d', false], ['m', true]]) {
  const ctx = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1, reducedMotion: 'reduce', acceptDownloads: true })
  await ctx.addInitScript(() => {
    try { localStorage.setItem('pairy-onboarding-completed', 'true') } catch {}
    addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'nextjs-portal{display:none!important}'; document.head.appendChild(s) })
  })
  await ctx.route((u) => !u.hostname.includes('localhost'), (r) => r.abort())
  const p = await ctx.newPage()
  const errs = []
  p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
  p.on('response', (r) => r.url().includes('/stickers/') && r.status() >= 400 && errs.push(`${r.status()} ${r.url()}`))
  const press = (l) => (mobile ? l.tap() : l.click())
  const canvas = async () => { const c = p.locator('.konvajs-content').first(); await c.waitFor({ timeout: 30000 }); return p.screenshot({ clip: await c.boundingBox() }) }

  await p.goto('http://localhost:3210/canvas-editor/pair-polaroid', { waitUntil: 'networkidle', timeout: 90000 })
  await p.getByRole('tab').first().waitFor({ timeout: 90000 })
  await p.waitForTimeout(1200)
  // 스티커를 붙이면 옆 패널이 다른 탭으로 넘어간다(11-29 실측) → 쓸 때마다 다시 연다
  const openPacks = async () => {
    if (await p.getByRole('textbox', { name: '스티커 검색' }).isVisible()) return
    await press(p.getByRole('tab', { name: '스티커', exact: true }))
    await p.waitForTimeout(400)
    await press(p.getByRole('tab', { name: '스티커 팩' }))
    await p.waitForTimeout(600)
  }
  await openPacks()

  const tiles = p.getByRole('button', { name: / 스티커 추가$/ })
  const loaded = () => tiles.locator('img').evaluateAll((ims) => ims.filter((i) => i.complete && i.naturalWidth > 0).length)
  for (const [pack, pick] of [['장식', '하트'], ['메모', '말풍선']]) {
    await openPacks()
    await press(p.getByRole('tab', { name: pack, exact: true }))
    await p.waitForTimeout(700)
    await tiles.last().scrollIntoViewIfNeeded()
    await p.waitForTimeout(400)
    const n = await tiles.count(), ok = await loaded()
    await tiles.first().scrollIntoViewIfNeeded()
    await p.screenshot({ path: `${OUT}/${tag}-pack-${pack}.png` })
    const before = await canvas()
    await press(p.getByRole('button', { name: `${pick} 스티커 추가`, exact: true }))
    await p.waitForTimeout(900)
    log(`${tag} | ${pack}: 칸 ${n} · 그림 뜸 ${ok} · 「${pick}」 붙기 ${(await canvas()).equals(before) ? 'FAIL' : 'OK'}`)
  }
  log(`${tag} | 붙인 뒤 패널: ${(await p.getByRole('textbox', { name: '스티커 검색' }).isVisible()) ? '스티커 팩 그대로' : '다른 탭으로 넘어감'}`)
  await openPacks()
  for (const q of ['하트', '테이프', '강조', '밤']) {
    await p.getByRole('textbox', { name: '스티커 검색' }).fill(q)
    await p.waitForTimeout(300)
    log(`${tag} | 찾기 「${q}」 ${await tiles.count()}개`)
  }
  await p.getByRole('textbox', { name: '스티커 검색' }).fill('')
  await p.getByRole('button', { name: /패널 닫기/ }).first().click({ timeout: 2000 }).catch(() => {})
  await p.mouse.click(5, 300) // 선택 풀기
  await p.waitForTimeout(500)
  await p.screenshot({ path: `${OUT}/${tag}-editor.png` })

  await press(p.getByRole('button', { name: '내보내기' }).first())
  await p.waitForTimeout(600)
  const dl = p.waitForEvent('download', { timeout: 20000 })
  await press(p.locator('[role=dialog] button').filter({ hasText: '내보내기' }).last())
  const d = await dl
  const file = `${OUT}/${tag}-export.png`
  await d.saveAs(file)
  const b = fs.readFileSync(file)
  log(`${tag} | 내보내기 ${b.readUInt32BE(16)}×${b.readUInt32BE(20)} · 오류 ${JSON.stringify(errs)}`)
  await ctx.close()
}
await browser.close()
