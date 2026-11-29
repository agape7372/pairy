// 에디터 구동 점검(실제 브라우저로 끝까지 눌러 본다): node scripts/editor-drive.mjs <outDir> [d|m|w ...] — 서버가 떠 있어야 한다(PORT 기본 3210)
import { chromium } from '@playwright/test'
import fs from 'node:fs'

const OUT = process.argv[2]
const only = process.argv.slice(3)
const want = (k) => !only.length || only.includes(k)
fs.mkdirSync(OUT, { recursive: true })
const base = `http://localhost:${process.env.PORT || 3210}`
const results = []
const note = (s) => { results.push(s); console.log(s) }
const step = async (name, fn) => {
  try { const r = await fn(); note(`OK   | ${name}${r ? ' | ' + r : ''}`) }
  catch (e) { note(`FAIL | ${name} | ${String(e.message).split('\n')[0].slice(0, 260)}`) }
}
const browser = await chromium.launch()

const open = async (mobile) => {
  const ctx = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 }, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', acceptDownloads: true })
  await ctx.addInitScript(() => {
    try { localStorage.setItem('pairy-onboarding-completed', 'true') } catch {}
    // 개발 도구 배지가 왼쪽 아래 단추를 가린다
    addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'nextjs-portal{display:none!important}'; document.head.appendChild(s) })
  })
  await ctx.route((u) => !u.hostname.includes('localhost'), (r) => r.abort())
  const p = await ctx.newPage()
  const errs = []
  p.on('pageerror', (e) => errs.push('pageerror: ' + e.message.slice(0, 200)))
  p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|net::ERR|frame-ancestors|FontService/.test(m.text()) && errs.push(m.text().slice(0, 600)))
  return { ctx, p, errs }
}
const ready = async (p) => { await p.getByRole('tab').first().waitFor({ timeout: 90000 }); await p.waitForTimeout(1200) }
const canvasShot = async (p, file) => {
  const box = await p.locator('.konvajs-content').first().boundingBox()
  const buf = await p.screenshot({ clip: box, path: file ? `${OUT}/${file}` : undefined })
  return { buf, box }
}
const changed = async (p, before, why) => { await p.waitForTimeout(600); const s = await canvasShot(p); if (s.buf.equals(before)) throw new Error(why || '캔버스가 안 바뀜'); return s.buf }
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[role="alert"]')].map((e) => e.textContent.trim().replace(/\s+/g, ' ')).filter(Boolean))
const controls = (p) => p.evaluate(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 1 && r.height > 1 && cs.visibility !== 'hidden' && cs.display !== 'none' }
  const name = (el) => (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || el.getAttribute('placeholder') || '').trim().replace(/\s+/g, ' ').slice(0, 36)
  return [...document.querySelectorAll('button, input, textarea, select, [role=tab], [role=slider], [role=menuitem], [role=option], [role=dialog] h2, [role=dialog] p')]
    .filter((el) => !el.closest('nextjs-portal') && vis(el)).map((el) => `${el.getAttribute('role') || el.tagName.toLowerCase()}:${name(el)}${el.disabled ? '(꺼짐)' : ''}`)
})
const added = (before, after) => after.filter((x) => !before.includes(x))
// 캔버스(Konva)에서 직접 본다: 변형 핸들이 붙은 것, 붙어 있는 스티커 수
const picked = (p) => p.evaluate(() => window.Konva.stages[0].find('Transformer').filter((t) => t.nodes().length).map((t) => String(t.nodes()[0].id() || t.nodes()[0].getParent()?.id())))
const stickerCount = (p) => p.evaluate(() => window.Konva.stages[0].find((n) => String(n.id()).startsWith('sticker:')).length)

const mk = await browser.newPage({ viewport: { width: 300, height: 300 } })
await mk.setContent('<body style="margin:0"><div style="width:300px;height:300px;background:conic-gradient(red,yellow,lime,aqua,blue,magenta,red)"></div></body>')
const PNG = await mk.screenshot()
// 정사각 칸에서 가로로 넘치는 그림(넘친 쪽으로만 끌린다)
await mk.setViewportSize({ width: 420, height: 240 })
await mk.setContent('<body style="margin:0"><div style="width:420px;height:240px;background:conic-gradient(red,yellow,lime,aqua,blue,magenta,red)"></div></body>')
const WIDE = await mk.screenshot()
await mk.close()

// ───────── 데스크톱
if (want('d')) {
  const { ctx, p, errs } = await open(false)
  await p.goto(base + '/canvas-editor/pair-polaroid', { waitUntil: 'networkidle', timeout: 90000 })
  await ready(p)
  const s0 = await canvasShot(p)

  await step('이름 · 한마디 넣기', async () => {
    await p.getByRole('textbox', { name: '이름' }).first().fill('하루')
    await p.getByRole('textbox', { name: '한마디' }).first().fill('잘 부탁해')
    await changed(p, s0.buf)
  })
  await step('A 그림 올리기', async () => {
    const before = (await canvasShot(p)).buf
    await p.locator('input[type=file]').first().setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: WIDE })
    await p.waitForTimeout(2500)
    await changed(p, before)
  })
  await step('너무 큰 그림(11MB) → 안내', async () => {
    await p.locator('input[type=file]').nth(1).setInputFiles({ name: 'big.png', mimeType: 'image/png', buffer: Buffer.alloc(11 * 1024 * 1024, 1) })
    await p.waitForTimeout(1500)
    const t = await toasts(p)
    if (!t.length) throw new Error('아무 안내도 없음')
    return JSON.stringify(t)
  })
  await step('그림 아닌 파일(txt) → 안내', async () => {
    await p.waitForTimeout(4500)
    await p.locator('input[type=file]').nth(1).setInputFiles({ name: 'memo.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') })
    await p.waitForTimeout(1200)
    const t = await toasts(p)
    if (!t.length) throw new Error('아무 안내도 없음')
    return JSON.stringify(t)
  })
  await step('캔버스의 그림 누르고 끌기', async () => {
    const { box } = await canvasShot(p)
    const x = box.x + box.width * 0.27, y = box.y + box.height * 0.33
    // 그림을 올리면 그 칸이 바로 선택된다 → 빈 곳을 눌러 풀고 다시 눌러 본다
    await p.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.97)
    await p.waitForTimeout(400)
    if ((await picked(p)).length) throw new Error('빈 곳을 눌러도 선택이 안 풀림 ' + JSON.stringify(await picked(p)))
    await p.mouse.click(x, y)
    await p.waitForTimeout(400)
    const sel = await picked(p)
    if (!sel.some((id) => id.startsWith('slot:'))) throw new Error('눌러도 선택 표시가 안 뜸 ' + JSON.stringify(sel))
    const before = (await canvasShot(p)).buf
    await p.screenshot({ path: `${OUT}/d2-slot-selected.png`, clip: { x: box.x, y: box.y, width: box.width * 0.6, height: box.height * 0.62 } })
    await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 30, y + 20, { steps: 8 }); await p.mouse.up()
    await changed(p, before, '끌어도 그림이 안 움직임')
    await p.screenshot({ path: `${OUT}/d2b-slot-dragged.png`, clip: { x: box.x, y: box.y, width: box.width * 0.6, height: box.height * 0.62 } })
    await p.keyboard.press('Control+z')
    await p.waitForTimeout(400)
    if (!(await canvasShot(p)).buf.equals(before)) throw new Error('Ctrl+Z 뒤 화면이 끌기 전과 다름')
    return '빈 곳 누르면 풀림 · 누르면 선택 · 끌림 · Ctrl+Z 로 제자리'
  })
  await step('글 탭: 글 바꾸기', async () => {
    await p.getByRole('tab', { name: '글', exact: true }).click()
    await p.waitForTimeout(400)
    const before = (await canvasShot(p)).buf
    await p.getByRole('textbox', { name: '제목', exact: true }).fill('우리 둘')
    await changed(p, before)
  })
  await step('캔버스의 글 누르기 → 글 꾸미기', async () => {
    const before = await controls(p)
    const { box } = await canvasShot(p)
    await p.mouse.click(box.x + box.width * 0.75, box.y + box.height * 0.21)
    await p.waitForTimeout(700)
    const plus = added(before, await controls(p))
    if (!plus.length) throw new Error('아무것도 안 뜸')
    const code = await p.getByRole('textbox', { name: '글 색 코드' }).inputValue()
    const sizes = await p.evaluate(() => ['크기', '행간', '자간'].map((n) => { const e = document.querySelector(`input[aria-label="${n}"]`); return e ? `${n} ${e.value} 칸 ${e.clientWidth}px 글 ${e.scrollWidth}px` : `${n} 없음` }))
    await p.screenshot({ path: `${OUT}/d3-text-panel.png`, clip: { x: 940, y: 56, width: 340, height: 744 } })
    if (!/^#[0-9a-f]{3,8}$/i.test(code)) throw new Error(`글 색 칸에 색 값이 아닌 글 「${code}」 · ${sizes.join(' / ')}`)
    return `글 색 ${code} · ${sizes.join(' / ')}`
  })
  for (const [label, name] of [['크기 키우기', /^크기 (증가|키우기)$/], ['그림자', /^그림자$/], ['외곽선', /^외곽선$/], ['빛 번짐', /^(글로우|빛 번짐)$/], ['밑줄', /^밑줄$/], ['오른쪽 정렬', /^오른쪽 정렬$/]]) {
    await step(`글 꾸미기: ${label}`, async () => {
      const before = (await canvasShot(p)).buf
      const cb = await controls(p)
      await p.getByRole('button', { name }).first().click({ timeout: 8000 })
      await p.waitForTimeout(500)
      const plus = added(cb, await controls(p))
      const s = await canvasShot(p)
      if (s.buf.equals(before)) {
        // 켜면 세부 조절이 펼쳐지는 꼴일 수 있다
        if (!plus.length) throw new Error('캔버스도 패널도 안 바뀜')
        return '캔버스 그대로 · 펼쳐진 것 ' + JSON.stringify(plus.slice(0, 8))
      }
    })
  }
  await step('글 꾸미기: 글꼴 바꾸기', async () => {
    // 바깥 글꼴을 막아 둬서 화면으로는 못 가른다. 고른 이름이 단추에 찍히는지로 본다
    const fontBtn = p.getByRole('button', { name: /손글씨|고딕|명조|꾸밈|글꼴/ }).first()
    const was = (await fontBtn.innerText()).replace(/\s+/g, ' ')
    const cb = await controls(p)
    await fontBtn.click()
    await p.waitForTimeout(600)
    const plus = added(cb, await controls(p))
    await p.screenshot({ path: `${OUT}/d3b-font-list.png` })
    const opt = p.locator('[role=option]').filter({ hasNotText: was.split(' ')[0] }).first()
    if (!(await opt.count())) { await p.keyboard.press('Escape'); throw new Error('글꼴 목록이 안 뜸 · 새로 뜬 것 ' + JSON.stringify(plus.slice(0, 10))) }
    await opt.click()
    await p.waitForTimeout(800)
    // 목록이 열려 있을 때의 Esc 는 목록만 닫아야 한다(글 꾸미기 패널은 남는다)
    if (await p.locator('[role=option]').count()) await p.keyboard.press('Escape')
    await p.waitForTimeout(300)
    if (!(await p.getByRole('textbox', { name: '글 색 코드' }).count())) throw new Error('글꼴을 고르자 글 꾸미기 패널이 닫힘')
    const now = (await fontBtn.innerText().catch(() => '')).replace(/\s+/g, ' ')
    if (now === was) throw new Error(`골라도 단추 글이 그대로 「${was}」`)
    return `「${was}」 → 「${now}」`
  })
  await step('글 꾸미기: 그라데이션', async () => {
    const before = (await canvasShot(p)).buf
    const cb = await controls(p)
    await p.getByRole('button', { name: /^(그라디언트|그라데이션)$/ }).click({ timeout: 8000 })
    await p.waitForTimeout(600)
    const plus = added(cb, await controls(p))
    await p.screenshot({ path: `${OUT}/d3c-gradient.png`, clip: { x: 940, y: 56, width: 340, height: 744 } })
    if (!plus.length && (await canvasShot(p)).buf.equals(before)) throw new Error('아무 변화 없음')
    return '펼쳐진 것 ' + JSON.stringify(plus.slice(0, 10))
  })
  await p.screenshot({ path: `${OUT}/d3d-text-styled.png` })
  await step('오른쪽 누름 메뉴: 빈 여백', async () => {
    const cb = await controls(p)
    const { box } = await canvasShot(p)
    await p.mouse.click(box.x - 50, box.y + 200, { button: 'right' })
    await p.waitForTimeout(500)
    const plus = added(cb, await controls(p))
    await p.keyboard.press('Escape')
    if (!plus.some((x) => x.startsWith('menuitem'))) throw new Error('메뉴가 안 뜸')
    return JSON.stringify(plus)
  })
  await step('오른쪽 누름 메뉴: 글 위', async () => {
    const cb = await controls(p)
    const { box } = await canvasShot(p)
    await p.mouse.click(box.x + box.width * 0.75, box.y + box.height * 0.21, { button: 'right' })
    await p.waitForTimeout(500)
    const plus = added(cb, await controls(p))
    await p.keyboard.press('Escape')
    if (!plus.some((x) => x.startsWith('menuitem'))) throw new Error('메뉴가 안 뜸')
    return JSON.stringify(plus)
  })
  await step('오른쪽 누름 메뉴: 그림 위', async () => {
    const cb = await controls(p)
    const { box } = await canvasShot(p)
    await p.mouse.click(box.x + box.width * 0.27, box.y + box.height * 0.33, { button: 'right' })
    await p.waitForTimeout(500)
    const plus = added(cb, await controls(p))
    await p.screenshot({ path: `${OUT}/d4-context.png` })
    await p.keyboard.press('Escape')
    if (!plus.some((x) => x.startsWith('menuitem'))) throw new Error('메뉴가 안 뜸')
    return JSON.stringify(plus)
  })
  await step('스티커 팩에 든 스티커', async () => {
    await p.mouse.click(700, 780)
    await p.getByRole('tab', { name: '스티커', exact: true }).click()
    await p.waitForTimeout(400)
    await p.getByRole('tab', { name: '스티커 팩' }).click()
    await p.waitForTimeout(600)
    const n = await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => { const r = b.getBoundingClientRect(); return r.x > 950 && r.y > 300 && r.width > 30 && b.querySelector('img') }).length)
    await p.screenshot({ path: `${OUT}/d5-sticker-pack.png`, clip: { x: 940, y: 56, width: 340, height: 744 } })
    if (!n) throw new Error('팩이 비어 있음 · 본문 「' + (await p.locator('[role=tabpanel]').last().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 60) + '」')
    const before = (await canvasShot(p)).buf
    await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => { const r = b.getBoundingClientRect(); return r.x > 950 && r.y > 300 && r.width > 30 && b.querySelector('img') })[0].click())
    await changed(p, before, '팩 스티커를 눌러도 캔버스가 안 바뀜')
    return `스티커 ${n}개`
  })
  await step('내 스티커 올려서 붙이고 지우기', async () => {
    await p.getByRole('tab', { name: '내 스티커' }).click()
    await p.waitForTimeout(400)
    await p.locator('input[type=file]').last().setInputFiles({ name: 's.png', mimeType: 'image/png', buffer: PNG })
    await p.waitForTimeout(3000)
    const add = p.getByRole('button', { name: /스티커를 캔버스에 추가/ })
    const n0 = await stickerCount(p)
    await add.first().click()
    await p.waitForTimeout(700)
    if ((await stickerCount(p)) !== n0 + 1) throw new Error('붙여도 캔버스에 안 생김')
    await p.screenshot({ path: `${OUT}/d6-sticker-added.png` })
    // 붙인 직후(포커스는 패널 단추) Delete = 캔버스의 스티커만 지운다. 보관함은 그대로여야 한다
    await p.keyboard.press('Delete')
    await p.waitForTimeout(600)
    if ((await stickerCount(p)) !== n0) throw new Error('붙인 직후 Delete 로 안 지워짐')
    if (!(await add.count())) throw new Error('Delete 가 보관함의 스티커를 지움')
    await p.keyboard.press('Control+z')
    await p.waitForTimeout(600)
    if ((await stickerCount(p)) !== n0 + 1) throw new Error('Ctrl+Z 로 안 되살아남')
    // 붙여 둔 채 보관함에서 지워도 캔버스의 그림은 살아야 한다(뒤의 저장 · 새로 고침 단계가 이어서 본다)
    await p.getByRole('button', { name: 's 스티커 지우기' }).click()
    await p.waitForTimeout(700)
    const alive = await p.evaluate(async () => {
      const n = window.Konva.stages[0].find((x) => String(x.id()).startsWith('sticker:')).pop()
      try { await fetch(n.findOne('Image').image().src); return true } catch { return false }
    })
    if (!alive) throw new Error('보관함에서 지우자 캔버스에 붙인 그림이 죽음')
    return 'Delete = 캔버스 것만 지움 · Ctrl+Z 되살아남 · 보관함에서 지워도 붙인 그림 유지'
  })
  await step('색 탭: A 색 바꾸기', async () => {
    await p.getByRole('tab', { name: '색', exact: true }).click()
    await p.waitForTimeout(400)
    const before = (await canvasShot(p)).buf
    const names = await p.evaluate(() => [...document.querySelectorAll('input[type=color]')].map((e) => e.getAttribute('aria-label') ?? e.labels?.[0]?.textContent?.trim() ?? '(이름 없음)'))
    const label = await p.evaluate(() => [...document.querySelectorAll('input[type=text]')].map((e) => e.getAttribute('aria-label') ?? '').filter((n) => /값/.test(n)))
    if (label.some((n) => /색 색/.test(n))) throw new Error('이름표가 겹침 ' + JSON.stringify(label))
    const box = p.locator('input[type=text][aria-label^="A 색"]').first()
    await box.fill('#3366ff')
    await box.press('Enter')
    await changed(p, before)
    return '색 값 칸 ' + JSON.stringify(label) + ' · 색 고르개 ' + JSON.stringify(names)
  })
  await step('자캐 고르기', async () => {
    const cb = await controls(p)
    await p.getByRole('button', { name: /자캐 고르기/ }).first().click()
    await p.waitForTimeout(700)
    const plus = added(cb, await controls(p))
    await p.screenshot({ path: `${OUT}/d8-character.png`, clip: { x: 940, y: 56, width: 340, height: 744 } })
    const text = (await p.locator('aside, [role=tabpanel]').last().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200)
    await p.keyboard.press('Escape')
    await p.mouse.click(700, 780)
    return `새로 뜬 것 ${JSON.stringify(plus.slice(0, 8))} · 글 「${text}」`
  })
  await step('되돌리기 → 다시 하기', async () => {
    const a = (await canvasShot(p)).buf
    await p.getByRole('button', { name: /되돌리기/ }).first().click()
    await p.waitForTimeout(500)
    const b = (await canvasShot(p)).buf
    if (a.equals(b)) throw new Error('되돌리기에 캔버스가 안 바뀜')
    await p.getByRole('button', { name: /다시 하기/ }).first().click()
    await p.waitForTimeout(500)
    if (!(await canvasShot(p)).buf.equals(a)) throw new Error('다시 하기 뒤 화면이 되돌리기 전과 다름')
  })
  await step('제목 고치고 저장', async () => {
    await p.getByRole('textbox', { name: '작업 제목' }).fill('둘의 첫 장')
    await p.getByRole('button', { name: '작업 저장' }).click()
    await p.waitForTimeout(2000)
    const t = await toasts(p)
    if (!t.some((x) => /저장했어요/.test(x))) throw new Error('저장 안내 없음 ' + JSON.stringify(t))
    return JSON.stringify(t) + ' · 주소 ' + p.url().replace(base, '')
  })
  await step('새로 고침 뒤 그대로인가', async () => {
    await p.reload({ waitUntil: 'networkidle' })
    await ready(p)
    const t = await toasts(p)
    const name = await p.getByRole('textbox', { name: '이름' }).first().inputValue()
    const title = await p.getByRole('textbox', { name: '작업 제목' }).inputValue()
    await canvasShot(p, 'd9-reloaded.png')
    if (name !== '하루') throw new Error(`이름 「${name}」 제목 「${title}」 · 토스트 ${JSON.stringify(t)}`)
    await p.waitForTimeout(1500)
    const n = await stickerCount(p)
    if (n < 2) throw new Error(`붙여 둔 스티커 둘(팩 · 내 스티커)이 안 남음 · 지금 ${n}개`)
    return `제목 「${title}」 · 스티커 ${n}개 · 토스트 ${JSON.stringify(t)}`
  })
  await step('내보내기(PNG)', async () => {
    await p.getByRole('button', { name: '내보내기' }).first().click()
    await p.waitForTimeout(600)
    const dl = p.waitForEvent('download', { timeout: 20000 })
    await p.locator('[role=dialog] button').filter({ hasText: '내보내기' }).last().click()
    const d = await dl
    const file = `${OUT}/export.png`
    await d.saveAs(file)
    const b = fs.readFileSync(file)
    await p.waitForTimeout(800)
    await p.keyboard.press('Escape')
    return `${d.suggestedFilename()} · ${b.readUInt32BE(16)}×${b.readUInt32BE(20)} · ${Math.round(b.length / 1024)}KB`
  })
  await step('같이 채우기 시작', async () => {
    const cb = await controls(p)
    await p.getByRole('button', { name: '같이 채우기 시작' }).click()
    await p.waitForTimeout(2500)
    const r = `토스트 ${JSON.stringify(await toasts(p))} · 새로 뜬 것 ${JSON.stringify(added(cb, await controls(p)).slice(0, 10))}`
    await p.keyboard.press('Escape')
    return r
  })
  await step('서랍 → 작품 다시 열기', async () => {
    await p.goto(base + '/my/works', { waitUntil: 'networkidle', timeout: 90000 })
    await p.waitForTimeout(1500)
    await p.screenshot({ path: `${OUT}/d12-works.png` })
    const card = p.getByText('둘의 첫 장').first()
    if (!(await card.count())) throw new Error('저장한 작품이 목록에 없음 · 본문 ' + (await p.locator('main').innerText()).replace(/\s+/g, ' ').slice(-120))
    await card.click()
    await p.waitForTimeout(800)
    if (!/canvas-editor|\/editor\//.test(p.url())) {
      const go = p.locator('a[href*="editor"]').first()
      if (await go.count()) await go.click()
    }
    await ready(p)
    const name = await p.getByRole('textbox', { name: '이름' }).first().inputValue()
    const title = await p.getByRole('textbox', { name: '작업 제목' }).inputValue()
    await canvasShot(p, 'd13-reopened.png')
    if (name !== '하루' || title !== '둘의 첫 장') throw new Error(`복원 안 됨 · 이름 「${name}」 제목 「${title}」 · 주소 ${p.url().replace(base, '')}`)
    return `주소 ${p.url().replace(base, '')}`
  })
  note('데스크톱 오류: ' + JSON.stringify([...new Set(errs)]).slice(0, 1500))
  await ctx.close()
}

// ───────── 모바일
if (want('m')) {
  const { ctx, p, errs } = await open(true)
  await p.goto(base + '/canvas-editor/pair-polaroid', { waitUntil: 'networkidle', timeout: 90000 })
  await ready(p)
  await step('모바일: 자캐 패널 열고 이름 넣기', async () => {
    const s0 = (await canvasShot(p)).buf
    await p.getByRole('tab', { name: '자캐', exact: true }).tap()
    await p.waitForTimeout(600)
    await p.getByRole('textbox', { name: '이름' }).first().fill('하루')
    await p.waitForTimeout(600)
    await p.screenshot({ path: `${OUT}/m1-panel.png` })
    const c = await p.locator('.konvajs-content').first().boundingBox()
    const panelTop = await p.evaluate(() => { const t = [...document.querySelectorAll('[role=tabpanel]')].find((e) => e.getBoundingClientRect().height > 10); return t ? Math.round(t.getBoundingClientRect().top) : -1 })
    const same = (await canvasShot(p)).buf.equals(s0)
    return `캔버스 ${Math.round(c.y)}~${Math.round(c.y + c.height)} · 패널 위 ${panelTop} · 캔버스 ${same ? '그대로' : '바뀜'}`
  })
  await step('모바일: 그림 올리기', async () => {
    const before = (await canvasShot(p)).buf
    await p.locator('input[type=file]').first().setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG })
    await p.waitForTimeout(2500)
    await changed(p, before)
  })
  await step('모바일: 패널 닫기', async () => {
    const close = p.getByRole('button', { name: /패널 닫기/ }).first()
    if (!(await close.isVisible())) throw new Error('닫기 단추가 안 보임')
    const r = await close.boundingBox()
    await close.tap()
    await p.waitForTimeout(500)
    await p.screenshot({ path: `${OUT}/m2-closed.png` })
    return `닫기 단추 ${Math.round(r.width)}×${Math.round(r.height)}`
  })
  await step('모바일: 캔버스의 글 누르기', async () => {
    const cb = await controls(p)
    const { box } = await canvasShot(p)
    await p.touchscreen.tap(box.x + box.width * 0.75, box.y + box.height * 0.21)
    await p.waitForTimeout(800)
    await p.screenshot({ path: `${OUT}/m3-text-tap.png` })
    return '새로 뜬 것 ' + JSON.stringify(added(cb, await controls(p)).slice(0, 10))
  })
  await step('모바일: 도구 넷 열기', async () => {
    const out = []
    for (const t of ['글', '스티커', '색', '자캐']) {
      await p.getByRole('tab', { name: t, exact: true }).tap()
      await p.waitForTimeout(500)
      await p.screenshot({ path: `${OUT}/m4-${t}.png` })
      out.push(`${t} ${await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)}`)
    }
    return '가로 넘침 ' + out.join(' · ')
  })
  await step('모바일: 스티커 붙이고 끌기', async () => {
    // 폰에선 변형 핸들이 스티커만큼 커진다 — 스티커 몸통(한가운데 말고 모서리 쪽)을 끌어도 크기가 아니라 자리가 바뀌어야 한다.
    await p.getByRole('tab', { name: '스티커', exact: true }).tap()
    await p.getByRole('tab', { name: '스티커 팩' }).tap()
    for (const name of ['하트', '반짝이']) {
      await p.getByRole('button', { name: new RegExp(name) }).first().tap()
      await p.waitForTimeout(600)
    }
    const geo = () => p.evaluate(() => {
      const st = window.Konva.stages[0]
      const all = st.find((x) => String(x.id()).startsWith('sticker:'))
      const n = all.at(-1)
      const r = n.getClientRect({ relativeTo: st })
      const c = st.container().getBoundingClientRect()
      const k = c.width / st.width()
      return { n: all.length, spots: new Set(all.map((s) => `${Math.round(s.x() + s.width() / 2)},${Math.round(s.y() + s.height() / 2)}`)).size, x: Math.round(n.x()), y: Math.round(n.y()), w: Math.round(r.width), h: Math.round(r.height), sx: c.left + (r.x + r.width * 0.3) * k, sy: c.top + (r.y + r.height * 0.3) * k }
    })
    const a = await geo()
    if (a.spots < a.n) throw new Error(`스티커 ${a.n}장이 ${a.spots}자리에 겹침`)
    await p.screenshot({ path: `${OUT}/m4b-sticker.png` })
    const cdp = await ctx.newCDPSession(p)
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
    await touch('touchStart', a.sx, a.sy)
    for (let i = 1; i <= 6; i++) { await touch('touchMove', a.sx + i * 5, a.sy + i * 4); await p.waitForTimeout(30) }
    await touch('touchEnd')
    await p.waitForTimeout(500)
    const b = await geo()
    if (b.w !== a.w || b.h !== a.h) throw new Error(`끌었더니 크기가 바뀜 ${a.w}×${a.h} → ${b.w}×${b.h}`)
    if (Math.abs(b.x - a.x) < 20 || Math.abs(b.y - a.y) < 20) throw new Error(`끌어도 안 옮겨짐 (${a.x},${a.y}) → (${b.x},${b.y})`)
    return `${a.n}장 서로 다른 자리 · (${a.x},${a.y}) → (${b.x},${b.y}) · 크기 ${b.w}×${b.h} 그대로`
  })
  await step('모바일: 저장 · 내보내기', async () => {
    await p.getByRole('button', { name: /패널 닫기/ }).first().tap().catch(() => {})
    await p.getByRole('button', { name: '작업 저장' }).tap()
    await p.waitForTimeout(2000)
    const t = await toasts(p)
    await p.getByRole('button', { name: '내보내기' }).first().tap()
    await p.waitForTimeout(600)
    await p.screenshot({ path: `${OUT}/m5-export.png` })
    const dl = p.waitForEvent('download', { timeout: 20000 })
    await p.locator('[role=dialog] button').filter({ hasText: '내보내기' }).last().tap()
    const d = await dl
    if (!t.some((x) => /저장했어요/.test(x))) throw new Error('저장 안내 없음 ' + JSON.stringify(t))
    return `${d.suggestedFilename()} · ${JSON.stringify(t)}`
  })
  note('모바일 오류: ' + JSON.stringify([...new Set(errs)]).slice(0, 500))
  await ctx.close()
}

// ───────── 마법사에서 같이 채우기로 들어가기
if (want('w')) {
  const { ctx, p, errs } = await open(false)
  await step('마법사: 같이 → 틀 → 제목 → 에디터', async () => {
    await p.goto(base + '/editor/new', { waitUntil: 'networkidle', timeout: 90000 })
    await p.getByText('같이 채우기').first().click()
    await p.waitForTimeout(700)
    await p.locator('main').getByText('폴라로이드').first().click()
    await p.waitForTimeout(700)
    await p.locator('main input[type=text]').first().fill('같이 만드는 장')
    await p.screenshot({ path: `${OUT}/w1-duo-title.png` })
    await p.locator('main button').filter({ hasText: /시작|만들기|채우기/ }).last().click()
    await p.waitForTimeout(4000)
    await p.screenshot({ path: `${OUT}/w2-duo-editor.png` })
    return `주소 ${p.url().replace(base, '').slice(0, 90)} · 토스트 ${JSON.stringify(await toasts(p))} · 창 ${JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].map((d) => d.textContent.trim().replace(/\s+/g, ' ').slice(0, 120))))}`
  })
  note('마법사 오류: ' + JSON.stringify([...new Set(errs)]).slice(0, 500))
  await ctx.close()
}

await browser.close()
fs.writeFileSync(`${OUT}/drive-${only.join('') || 'all'}.txt`, results.join('\n'))
console.log(`\n실패 ${results.filter((r) => r.startsWith('FAIL')).length} / 단계 ${results.filter((r) => /^(OK|FAIL)/.test(r)).length}`)
