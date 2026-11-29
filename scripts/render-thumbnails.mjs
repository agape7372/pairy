// 내장 틀 썸네일: node scripts/render-thumbnails.mjs [id...]  (개발 서버 PORT 기본 3210)
// 실제 에디터(/canvas-editor/<id>)를 열어 Konva 스테이지를 webp 로 뽑는다.
// 목록 = public/templates/*.json 파일 이름. 폭 THUMB_WIDTH(기본 600) · 저장 OUT(기본 public/templates/thumbnails).
import { chromium } from '@playwright/test'
import fs from 'node:fs'

const TPL_DIR = 'public/templates'
const outDir = process.env.OUT || `${TPL_DIR}/thumbnails`
const thumbWidth = Number(process.env.THUMB_WIDTH || 600)
const base = `http://localhost:${process.env.PORT || 3210}`
const args = process.argv.slice(2)
const ids = args.length
  ? args
  : fs.readdirSync(TPL_DIR).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort()

const isBold = (w) => w === 'bold' || Number(w) >= 600

fs.mkdirSync(outDir, { recursive: true })
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' })
await ctx.addInitScript(() => {
  try { localStorage.setItem('pairy-onboarding-completed', 'true') } catch {}
})
const page = await ctx.newPage()
let failed = 0

for (const id of ids) {
  const tpl = JSON.parse(fs.readFileSync(`${TPL_DIR}/${id}.json`, 'utf8'))
  // 캔버스는 글꼴이 늦게 와도 저절로 다시 그리지 않으니, 쓰는 글꼴을 굵기까지 미리 부른다.
  const fonts = [...new Set(tpl.layers.texts.map((t) =>
    `${t.style.fontStyle === 'italic' ? 'italic ' : ''}${isBold(t.style.fontWeight) ? 'bold ' : ''}32px "${t.style.fontFamily.split(',')[0].trim().replace(/["']/g, '')}"`
  ))]
  try {
    await page.goto(`${base}/canvas-editor/${id}`, { waitUntil: 'networkidle', timeout: 60000 })
    await page.locator('.konvajs-content canvas').first().waitFor({ timeout: 30000 })
    await page.keyboard.press('Escape')
    await page.waitForTimeout(500)
    const dataUrl = await page.evaluate(async ({ fonts, width, canvas }) => {
      await document.fonts.ready
      await Promise.all(fonts.map((f) => document.fonts.load(f, '가A')))
      const height = Math.round((width * canvas.height) / canvas.width)
      const K = window.Konva
      const stage = K?.stages?.find((s) => s.width() === canvas.width && s.height() === canvas.height)
      if (stage) {
        // 선택 테두리 · 변형 핸들이 찍히지 않게
        stage.find('Transformer').forEach((t) => t.nodes([]))
        // 글꼴이 늦게 온 글은 폭 · 줄바꿈을 다시 잰다
        stage.find('Text').forEach((t) => t._setTextData?.())
        stage.draw()
        return stage.toDataURL({ mimeType: 'image/webp', quality: 0.9, pixelRatio: width / canvas.width })
      }
      // Konva 가 전역에 없으면 레이어 캔버스를 차례대로 한 장에 겹친다
      const out = document.createElement('canvas')
      out.width = width
      out.height = height
      const c2d = out.getContext('2d')
      document.querySelectorAll('.konvajs-content canvas').forEach((layer) => c2d.drawImage(layer, 0, 0, width, height))
      return out.toDataURL('image/webp', 0.9)
    }, { fonts, width: thumbWidth, canvas: tpl.canvas })
    fs.writeFileSync(`${outDir}/${id}.webp`, Buffer.from(dataUrl.split(',')[1], 'base64'))
    console.log('ok', id)
  } catch (e) {
    failed++
    console.log('fail', id, String(e).slice(0, 160))
  }
}

await browser.close()
process.exit(failed ? 1 : 0)
