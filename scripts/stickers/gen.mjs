// 기본 스티커 팩 그림 (생성물 = public/stickers/<팩>/<id>.svg). 다시 돌리면 같은 결과.
// 쓰는 법: node scripts/stickers/gen.mjs  → 그림을 쓰고, src/types/sticker.ts 에 붙일 목록을 찍는다.
// 좌표 단위 = 1000px 캔버스의 px(viewBox = defaultSize). 그림 크기(width·height)는 2배로 적어 확대에도 선명하게.
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { C, r1, heartPath, sparklePath, circlePath } from '../templates/lib.mjs'

const OUT = process.env.OUT || fileURLToPath(new URL('../../public/stickers', import.meta.url))
const INK = C.ink, CARD = C.card, SW = 3

// ---------- 붓 ----------
const p = (d, fill, sw = SW, more = '') =>
  `<path d="${d}" fill="${fill}"${sw ? ` stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"` : ''}${more}/>`
/** 선 하나를 「먹 테두리 + 색 속」으로 긋는다(굵은 손그림 획) */
const inked = (d, color, w, edge = SW) =>
  `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + edge * 2}" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const ln = (d, w = SW) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const poly = (pts) => `M ${pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join(' L ')} Z`

/** 다섯 갈래 별(가운데 비움) */
function star(cx, cy, R, deg = 0, k = 0.48) {
  return poly(Array.from({ length: 10 }, (_, i) => {
    const a = ((i * 36 - 90 + deg) * Math.PI) / 180, r = i % 2 ? R * k : R
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
  }))
}
/** 둘레 점들 사이를 바깥으로 부푼 호로 잇는다(꽃잎 · 생각 구름) */
function scallop(pts, bulge) {
  let d = `M ${r1(pts[0][0])} ${r1(pts[0][1])}`
  for (let i = 1; i <= pts.length; i++) {
    const [x, y] = pts[i % pts.length]
    d += ` A ${bulge} ${bulge} 0 1 1 ${r1(x)} ${r1(y)}`
  }
  return d + ' Z'
}
const ring = (n, cx, cy, rx, ry, off = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i * 360) / n + off - 90) * (Math.PI / 180)
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]
  })

// ---------- 그림 ----------
const DECO = [
  { id: 'heart', name: '하트', w: 110, h: 100, tags: ['하트', '사랑', '좋아'],
    body: () => p(heartPath(55, 54, 96), C.pink) },
  { id: 'hearts', name: '겹친 하트', w: 140, h: 110, tags: ['겹친 하트', '하트', '둘', '커플', '사랑'],
    body: () => p(heartPath(50, 60, 82, -14), C.mint) + p(heartPath(90, 52, 82, 12), C.pink) },
  { id: 'sparkle', name: '반짝이', w: 110, h: 110, tags: ['반짝이', '반짝', '빛', '별'],
    body: () => p(sparklePath(55, 55, 50), C.butter) },
  { id: 'stars', name: '별 무리', w: 130, h: 116, tags: ['별 무리', '별', '밤', '작은 별'],
    body: () => p(star(48, 66, 42, -8), C.butter) + p(star(104, 30, 22, 12), C.pink) + p(star(106, 92, 16, -4), C.mint) },
  { id: 'flower', name: '꽃', w: 110, h: 110, tags: ['꽃', '봄', '예쁨'],
    body: () => {
      const v = ring(5, 55, 55, 21, 21, 36)
      return p(scallop(v, 17), C.pink) + p(circlePath(55, 55, 11), C.butter)
    } },
  { id: 'clover', name: '클로버', w: 110, h: 124, tags: ['클로버', '네잎클로버', '행운', '풀'],
    body: () => ln('M 55 58 C 58 84 66 104 84 118', 4) +
      [[0, 0, -21], [90, 21, 0], [180, 0, 21], [270, -21, 0]].map(([deg, dx, dy]) => p(heartPath(55 + dx, 55 + dy, 44, deg), C.mint)).join('') },
  { id: 'note', name: '음표', w: 104, h: 112, tags: ['음표', '노래', '음악', '흥얼'],
    body: () => {
      const head = (cx, cy) => `<ellipse cx="${cx}" cy="${cy}" rx="15" ry="11" transform="rotate(-22 ${cx} ${cy})" fill="${C.mint}" stroke="${INK}" stroke-width="${SW}"/>`
      return p(poly([[38, 20], [88, 8], [88, 22], [38, 34]]), INK, 2) + ln('M 38 28 V 86', 5) + ln('M 88 16 V 76', 5) + head(26, 88) + head(76, 78)
    } },
  { id: 'surprise', name: '물음표 느낌표', w: 112, h: 120, tags: ['물음표', '느낌표', '놀람', '궁금', '헉'],
    body: () => inked('M 18 36 C 18 10 62 8 62 34 C 62 52 42 54 42 74', C.butter, 12) + p(circlePath(42, 100, 9), C.butter) +
      inked('M 88 16 L 86 72', C.pink, 12) + p(circlePath(86, 100, 9), C.pink) },
  { id: 'arrow', name: '굽은 화살표', w: 150, h: 104, tags: ['화살표', '가리키기', '여기', '방향'],
    body: () => {
      const tip = [134, 72], dir = [0.56, 0.83], n = [-dir[1], dir[0]]
      const head = [[tip[0] + dir[0] * 4, tip[1] + dir[1] * 4], [tip[0] - dir[0] * 22 + n[0] * 17, tip[1] - dir[1] * 22 + n[1] * 17], [tip[0] - dir[0] * 22 - n[0] * 17, tip[1] - dir[1] * 22 - n[1] * 17]]
      return inked('M 14 86 C 30 24 96 6 124 58', C.pink, 8) + p(poly(head), C.pink)
    } },
  { id: 'moon', name: '달', w: 100, h: 110, tags: ['달', '초승달', '밤', '꿈'],
    body: () => {
      // 바깥 원(55,55,44)에서 안쪽 원(76,42,38)을 판다
      const [ax, ay, R, bx, by, r] = [52, 56, 44, 76, 40, 38]
      const d = Math.hypot(bx - ax, by - ay), a = (R * R - r * r + d * d) / (2 * d), hh = Math.sqrt(R * R - a * a)
      const mx = ax + (a * (bx - ax)) / d, my = ay + (a * (by - ay)) / d
      const P1 = [mx + (hh * (by - ay)) / d, my - (hh * (bx - ax)) / d], P2 = [mx - (hh * (by - ay)) / d, my + (hh * (bx - ax)) / d]
      return p(`M ${r1(P1[0])} ${r1(P1[1])} A ${R} ${R} 0 1 0 ${r1(P2[0])} ${r1(P2[1])} A ${r} ${r} 0 0 1 ${r1(P1[0])} ${r1(P1[1])} Z`, C.butter)
    } },
  { id: 'cloud', name: '구름', w: 150, h: 96, tags: ['구름', '하늘', '몽글'],
    body: () => p('M 30 84 A 20 20 0 0 1 26 46 A 26 26 0 0 1 66 26 A 30 30 0 0 1 116 36 A 22 22 0 0 1 124 84 Z', CARD) },
  { id: 'bolt', name: '번개', w: 84, h: 124, tags: ['번개', '찌릿', '충격', '전기'],
    body: () => p(poly([[50, 6], [12, 70], [40, 68], [28, 118], [72, 46], [44, 48], [60, 6]]), C.butter) },
  { id: 'drop', name: '땀방울', w: 72, h: 96, tags: ['땀방울', '땀', '당황', '삐질', '물방울'],
    body: () => p('M 36 8 C 44 24 62 46 62 62 A 26 26 0 0 1 10 62 C 10 46 28 24 36 8 Z', C.mint) },
]

const FRAME = [
  { id: 'tape', name: '테이프', w: 220, h: 56, tags: ['테이프', '붙이기', '마스킹테이프'],
    body: () => p(poly([[6, 10], [214, 4], [214, 46], [6, 52]]), C.pink, 0, ' fill-opacity="0.85"') },
  { id: 'washi', name: '찢은 테이프', w: 220, h: 60, tags: ['찢은 테이프', '테이프', '마스킹테이프', '줄무늬'],
    body: () => {
      const L = [[14, 8], [8, 16], [16, 24], [6, 33], [14, 41], [9, 52]], Rr = [[212, 50], [204, 42], [213, 33], [205, 25], [214, 16], [207, 8]]
      const d = poly([...L.reverse(), ...Rr.reverse()])
      let stripes = ''
      for (let x = -30; x < 230; x += 18) stripes += `M ${x} 60 L ${x + 30} 0 `
      return `<defs><clipPath id="w"><path d="${d}"/></clipPath></defs>` + p(d, C.mint, 0, ' fill-opacity="0.88"') +
        `<path d="${stripes}" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="6" clip-path="url(#w)"/>`
    } },
  { id: 'speech', name: '말풍선', w: 240, h: 180, tags: ['말풍선', '대사', '말', '대화'],
    body: () => {
      const cx = 124, cy = 76, rx = 110, ry = 66, at = (t) => [cx + rx * Math.cos((t * Math.PI) / 180), cy + ry * Math.sin((t * Math.PI) / 180)]
      const [A1, A2] = [at(112), at(132)]
      return p(`M ${r1(A1[0])} ${r1(A1[1])} A ${rx} ${ry} 0 1 0 ${r1(A2[0])} ${r1(A2[1])} L 30 172 Z`, CARD)
    } },
  { id: 'thought', name: '생각 풍선', w: 240, h: 190, tags: ['생각 풍선', '말풍선', '생각', '상상', '속마음'],
    body: () => p(scallop(ring(11, 126, 78, 78, 44, 8), 18), CARD) + p(circlePath(48, 154, 11), CARD) + p(circlePath(24, 178, 7), CARD) },
  { id: 'tag', name: '이름표', w: 230, h: 104, tags: ['이름표', '꼬리표', '이름', '라벨'],
    body: () => {
      const body = 'M 56 12 H 214 A 8 8 0 0 1 222 20 V 84 A 8 8 0 0 1 214 92 H 56 L 26 66 V 38 Z'
      return p(`${body} ${circlePath(44, 52, 7)}`, C.butter, SW, ' fill-rule="evenodd"') + ln('M 40 52 C 26 40 20 30 14 24', 2.5)
    } },
  { id: 'memo', name: '메모지', w: 200, h: 200, tags: ['메모지', '메모', '쪽지', '포스트잇'],
    body: () => p(poly([[8, 8], [192, 8], [192, 156], [156, 192], [8, 192]]), CARD) +
      [52, 84, 116, 148].map((y) => `<path d="M 28 ${y} H ${y > 140 ? 146 : 172}" stroke="${C.pink}" stroke-width="2.5" stroke-linecap="round"/>`).join('') +
      p(poly([[192, 156], [160, 160], [156, 192]]), C.butter) },
  { id: 'corners', name: '사진 모서리', w: 300, h: 240, tags: ['사진 모서리', '모서리', '사진', '액자'],
    body: () => [[6, 6, 1, 1], [294, 6, -1, 1], [294, 234, -1, -1], [6, 234, 1, -1]]
      .map(([x, y, sx, sy]) => p(poly([[x, y], [x + 52 * sx, y], [x, y + 52 * sy]]), C.pink)).join('') },
  { id: 'brush', name: '붓 밑줄', w: 280, h: 54, tags: ['붓 밑줄', '밑줄', '강조', '붓'],
    body: () => p('M 12 30 C 40 18 120 14 200 14 C 236 14 258 12 272 18 L 262 24 L 270 30 C 230 32 170 34 110 38 C 70 41 36 44 16 42 C 8 40 6 34 12 30 Z', C.pink) },
  { id: 'circle', name: '동그라미 표시', w: 240, h: 160, tags: ['동그라미 표시', '동그라미', '표시', '강조', '체크'],
    body: () => inked('M 44 38 C 96 6 210 14 226 70 C 238 120 150 150 82 142 C 22 136 4 90 30 60 C 50 38 96 26 140 26', C.pink, 5) },
  { id: 'brackets', name: '꺾쇠 틀', w: 260, h: 180, tags: ['꺾쇠 틀', '꺾쇠', '괄호', '강조', '틀'],
    body: () => inked('M 72 16 H 18 V 72', C.mint, 8) + inked('M 242 108 V 164 H 188', C.mint, 8) },
]

const PACKS = [['decoration', 'deco', DECO, '장식'], ['frame', 'frame', FRAME, '메모']] // 넷째 = 화면의 팩 이름
const ts = []
for (const [dir, prefix, list] of PACKS) {
  fs.mkdirSync(`${OUT}/${dir}`, { recursive: true })
  for (const s of list) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${s.w * 2}" height="${s.h * 2}" viewBox="0 0 ${s.w} ${s.h}">${s.body()}</svg>\n`
    fs.writeFileSync(`${OUT}/${dir}/${s.id}.svg`, svg)
    ts.push(`    { id: '${prefix}-${s.id}', imageUrl: '/stickers/${dir}/${s.id}.svg', tags: [${s.tags.map((t) => `'${t}'`).join(', ')}], defaultSize: { width: ${s.w}, height: ${s.h} } },`)
  }
  ts.push('')
}
console.log(ts.join('\n'))

// 모음 그림: node scripts/stickers/gen.mjs --sheet <out.png>  (크림 바탕에 전부 + 이름 · 크기)
const at = process.argv.indexOf('--sheet')
if (at > 0) {
  const { chromium } = await import('@playwright/test')
  const cell = (dir, s) => `<figure><div><img src="data:image/svg+xml;base64,${fs.readFileSync(`${OUT}/${dir}/${s.id}.svg`).toString('base64')}" style="width:${s.w}px;height:${s.h}px"></div><figcaption>${s.name}<small>${s.w}×${s.h}</small></figcaption></figure>`
  const html = `<style>body{margin:0;padding:28px;background:${C.cream};font:15px sans-serif;color:${INK};width:1244px}h2{margin:8px 0 12px}section{display:flex;flex-wrap:wrap;gap:14px;margin-bottom:22px}figure{margin:0;width:300px;text-align:center}figure div{height:250px;display:grid;place-items:center;border:1px dashed ${C.line};border-radius:12px}figcaption{margin-top:6px;font-weight:bold}small{display:block;font-weight:normal;color:${C.inkSoft}}</style>` +
    PACKS.map(([dir, , list, label]) => `<h2>${label} ${list.length}</h2><section>${list.map((s) => cell(dir, s)).join('')}</section>`).join('')
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1296, height: 800 } })
  await page.setContent(html)
  await page.screenshot({ path: process.argv[at + 1], fullPage: true })
  await browser.close()
}
