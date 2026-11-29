// 화면 캡처 묶음: node scripts/shots.mjs <outDir> [경로...]  (개발 서버 PORT 기본 3210)
import { chromium } from '@playwright/test'
import fs from 'node:fs'
const [outDir = '.shots/now', ...paths] = process.argv.slice(2)
const base = `http://localhost:${process.env.PORT || 3210}`
const routes = paths.length ? paths : ['/', '/templates', '/editor/new', '/login', '/premium', '/my']
const sizes = { m: { width: 390, height: 844 }, d: { width: 1280, height: 800 } }
const theme = process.env.THEME || 'light'
fs.mkdirSync(outDir, { recursive: true })
const browser = await chromium.launch()
for (const [tag, viewport] of Object.entries(sizes)) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: tag === 'm' ? 2 : 1, colorScheme: theme, reducedMotion: process.env.MOTION ? 'no-preference' : 'reduce' })
  await ctx.addInitScript((t) => { try { localStorage.setItem('pairy-theme', JSON.stringify({ state: { mode: t }, version: 0 })); localStorage.setItem('pairy-onboarding-completed', 'true') } catch {} }, theme)
  const page = await ctx.newPage()
  for (const r of routes) {
    const name = (r === '/' ? 'home' : r.replace(/^\//, '').replace(/[\/?=&]/g, '_')) + `-${tag}${theme === 'dark' ? '-dark' : ''}.png`
    try {
      await page.goto(base + r, { waitUntil: 'networkidle', timeout: 45000 })
      await page.waitForTimeout(Number(process.env.WAIT || 900))
      await page.screenshot({ path: `${outDir}/${name}`, fullPage: !process.env.FOLD })
      console.log('ok', name)
    } catch (e) { console.log('fail', name, String(e).slice(0, 120)) }
  }
  await ctx.close()
}
await browser.close()
