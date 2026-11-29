// 전 화면 훑기: node scripts/sweep.mjs [outDir]   (개발 서버 PORT 기본 3210 · 136화면에 10분쯤 · ONLY=canvas-editor 처럼 주면 그 경로만)
// 밝은 · 어두운 × 데스크톱 · 모바일로 모든 경로를 열어 네 가지를 본다. 걸린 화면만 찍는다.
//   글 대비 3:1 미만(단색 바탕 위 DOM 글만) · 딱딱한 턱 그림자 잔재 · 모바일 가로 넘침 · 콘솔/쪽 오류
// 화면마다 접힌 캡처와 sweep.json 을 outDir 에 남긴다. SELFTEST=1 = 검사기가 일부러 깨뜨린 화면을 잡는지 확인.
// 못 보는 것: 캔버스 안 글 · 그림/그라데이션 위 글 · hover/꺼짐 상태 · 반투명 요소.
import { chromium } from '@playwright/test'
import fs from 'node:fs'

const OUT = process.argv[2] || '.shots/sweep'
const base = `http://localhost:${process.env.PORT || 3210}`
const ROUTES = ['/', '/templates', '/templates?tab=resources', '/templates/pair-polaroid', '/templates/new', '/resources/new',
  '/premium', '/about', '/creators', '/creator/nobody', '/help', '/terms', '/privacy', '/login', '/reset-password', '/update-password',
  '/editor/new', '/canvas-editor/pair-polaroid', '/collab/ABC123', '/share/nothing', '/payments/success', '/payments/fail',
  '/my', '/my/characters', '/my/characters/new', '/my/library', '/my/works', '/my/settings', '/my/bookmarks', '/my/creator',
  '/my/whispers', '/my/subscription', '/my/notifications', '/my/purchases'].filter((r) => !process.env.ONLY || r.includes(process.env.ONLY))
const slug = (r) => (r === '/' ? 'home' : r.replace(/^\//, '').replace(/[/?=]/g, '_'))

// 쪽 안에서 도는 검사
const probe = () => {
  const parse = (s) => {
    let m = s.match(/^rgba?\(([^)]+)\)$/)
    if (m) { const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p[3] ?? 1] }
    m = s.match(/^color\(srgb ([^)]+)\)$/)
    if (m) { const p = m[1].split(/[\s/]+/).filter(Boolean).map(Number); return [p[0] * 255, p[1] * 255, p[2] * 255, p[3] ?? 1] }
    return null
  }
  const over = (f, b) => [0, 1, 2].map((i) => f[i] * f[3] + b[i] * (1 - f[3])).concat(1)
  const lum = (c) => { const v = c.slice(0, 3).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] }
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
  const bgOf = (el) => {
    const stack = []
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n)
      if (cs.backgroundImage !== 'none' && !/radial-gradient/.test(cs.backgroundImage)) return null // 그림 · 그라데이션 바탕은 판정 안 함(점 모눈은 통과)
      const c = parse(cs.backgroundColor)
      if (!c) return null
      if (c[3] > 0) { stack.push(c); if (c[3] === 1) break }
    }
    let floor = stack.length && stack[stack.length - 1][3] === 1 ? stack.pop() : parse(getComputedStyle(document.documentElement).backgroundColor) ?? [255, 255, 255, 1]
    if (floor[3] !== 1) floor = [255, 255, 255, 1]
    while (stack.length) floor = over(stack.pop(), floor)
    return floor
  }
  const faded = (el) => { for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const cs = getComputedStyle(n); if (+cs.opacity < 1 || cs.visibility === 'hidden' || cs.display === 'none') return true } return false }
  const low = new Map()
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    const text = t.nodeValue.trim()
    const el = t.parentElement
    if (!text || !el || el.closest('svg, script, style, noscript, nextjs-portal, [aria-hidden="true"]')) continue
    const r = el.getBoundingClientRect()
    if (r.width < 2 || r.height < 2 || faded(el)) continue
    const fg = parse(getComputedStyle(el).color)
    const bg = bgOf(el)
    if (!fg || !bg) continue
    const k = ratio(over(fg, bg), bg)
    if (k < 3) {
      const key = `${getComputedStyle(el).color} on ${bg.slice(0, 3).map(Math.round).join(',')}`
      if (!low.has(key)) low.set(key, `${k.toFixed(2)} | ${key} | 「${text.slice(0, 18)}」 | ${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)}`)
    }
  }
  // 딱딱한 턱 그림자(번짐 0 · 세로 2px 이상) 잔재
  const hard = new Set()
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('nextjs-portal')) continue
    const s = getComputedStyle(el).boxShadow
    if (s === 'none') continue
    for (const part of s.split(/,(?![^(]*\))/)) {
      const m = part.replace(/rgba?\([^)]*\)|color\([^)]*\)/g, '').trim().split(/\s+/).map(parseFloat)
      if (!/inset/.test(part) && m.length >= 3 && m[2] === 0 && Math.abs(m[1]) >= 2 && !/, 0\)$/.test(part.trim())) hard.add(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 70)} → ${part.trim()}`)
    }
  }
  return { low: [...low.values()], hard: [...hard].slice(0, 5), overflow: document.documentElement.scrollWidth - innerWidth }
}

const init = (t) => {
  try { localStorage.setItem('pairy-theme', JSON.stringify({ state: { mode: t }, version: 0 })); localStorage.setItem('pairy-onboarding-completed', 'true') } catch {}
  // 개발 도구 배지는 가린다
  addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'nextjs-portal{display:none!important}'; document.head.appendChild(s) })
}

const browser = await chromium.launch()

if (process.env.SELFTEST) {
  // 일부러 깨뜨린 요소 셋(안 보이는 글 · 턱 그림자 · 가로 넘침)을 넣고 셋 다 잡히는지 본다
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark', reducedMotion: 'reduce' })
  await ctx.addInitScript(init, 'dark')
  const p = await ctx.newPage()
  await p.goto(base + '/', { waitUntil: 'networkidle', timeout: 90000 })
  await p.evaluate(() => {
    const add = (tag, css, text = '') => { const el = document.createElement(tag); el.style.cssText = css; el.textContent = text; (document.querySelector('main') ?? document.body).prepend(el) }
    add('p', 'color:#2a2024', '안 보이는 글')
    add('button', 'box-shadow:0 3px 0 #000;background:#fff;color:#000', '턱')
    add('div', 'width:600px;height:4px')
  })
  const got = await p.evaluate(probe)
  await browser.close()
  const ok = got.low.length >= 1 && got.hard.length >= 1 && got.overflow > 1
  console.log(ok ? '자가 시험 통과: 셋 다 잡음' : '자가 시험 실패', JSON.stringify(got))
  process.exit(ok ? 0 : 1)
}

fs.mkdirSync(OUT, { recursive: true })
const rows = []
for (const theme of ['light', 'dark']) {
  for (const [tag, viewport] of [['d', { width: 1280, height: 800 }], ['m', { width: 390, height: 844 }]]) {
    const ctx = await browser.newContext({ viewport, colorScheme: theme, reducedMotion: 'reduce', isMobile: tag === 'm', hasTouch: tag === 'm' })
    await ctx.addInitScript(init, theme)
    // 바깥 주소로는 나가지 않는다
    await ctx.route((u) => !u.hostname.includes('localhost'), (r) => r.abort())
    const p = await ctx.newPage()
    let errs = []
    p.on('pageerror', (e) => errs.push('pageerror: ' + e.message.slice(0, 160)))
    p.on('console', (m) => m.type() === 'error' && !/frame-ancestors|ERR_FAILED|Failed to load resource|net::ERR/.test(m.text()) && errs.push(m.text().slice(0, 160)))
    for (const r of ROUTES) {
      errs = []
      let status = 0
      try {
        const res = await p.goto(base + r, { waitUntil: 'networkidle', timeout: 90000 })
        status = res?.status() ?? 0
        await p.waitForTimeout(500)
        const out = await p.evaluate(probe)
        await p.screenshot({ path: `${OUT}/${slug(r)}-${tag}-${theme}.png` })
        rows.push({ theme, tag, r, status, ...out, errs: [...new Set(errs)] })
      } catch (e) {
        rows.push({ theme, tag, r, status, low: [], hard: [], overflow: 0, errs: ['검사 실패: ' + String(e.message).slice(0, 160)] })
      }
    }
    await ctx.close()
  }
}
await browser.close()
fs.writeFileSync(`${OUT}/sweep.json`, JSON.stringify(rows, null, 1))

let bad = 0
for (const x of rows) {
  const notes = [
    ...x.low.map((l) => '  글 대비 ' + l),
    ...x.hard.map((l) => '  턱 그림자 ' + l),
    ...(x.tag === 'm' && x.overflow > 1 ? [`  가로 넘침 ${x.overflow}px`] : []),
    ...x.errs.map((l) => '  오류 ' + l),
  ]
  if (notes.length) { bad++; console.log(`[${x.theme} ${x.tag}] ${x.r} (${x.status})\n${notes.join('\n')}`) }
}
console.log(`\n훑은 화면 ${rows.length} · 걸린 화면 ${bad} · 상태 코드 ${[...new Set(rows.map((x) => x.status))].join(',')}`)
process.exit(bad ? 1 : 0)
