import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  C, A, B, BG, TX, F, r1, frame, rrPath, polyPath, circlePath, hardShadowPath, bubblePath, sparklePath, heartPath,
  tapePath, barcodePath, path, rect, circle, line, text, S, slot, imageField, textField, template, hard, rot,
} from './lib.mjs'

// 쓰는 법: node scripts/templates/gen.mjs [틀 id...]  (OUT=<폴더> 로 다른 곳에 뽑아 대조할 수 있다)
const OUT = process.env.OUT || fileURLToPath(new URL('../../public/templates', import.meta.url))
const only = process.argv.slice(2)
const all = {}

// ---------- 자리 표시(칸 비율별 · A 분홍 / B 민트) ----------
function silhouette(w, h, bg, fg) {
  const m = Math.min(w, h)
  const hr = m * 0.17, gap = m * 0.075, sry = m * 0.36, srx = m * 0.4
  const fig = hr * 2 + gap + sry
  const top = (h - fig) / 2 + m * 0.06
  const headY = top + hr
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${bg}"/><circle cx="${w / 2}" cy="${r1(headY)}" r="${r1(hr)}" fill="${fg}"/><ellipse cx="${w / 2}" cy="${r1(top + fig)}" rx="${r1(srx)}" ry="${r1(sry)}" fill="${fg}"/></svg>\n`
}
for (const [ratio, w, h] of [['1x1', 300, 300], ['3x4', 300, 400]]) {
  fs.writeFileSync(`${OUT}/placeholders/slot-a-${ratio}.svg`, silhouette(w, h, C.pink100, C.pink200))
  fs.writeFileSync(`${OUT}/placeholders/slot-b-${ratio}.svg`, silhouette(w, h, C.mint100, C.mint200))
}

// =====================================================================
// 1. 매거진 표지 (800×1000) — 기존 키 유지
// =====================================================================
all['couple-magazine'] = (() => {
  const sA = slot('A', 218, 473.5, 356, 475, { id: 'slot-char-a' })
  const sB = slot('B', 582, 473.5, 356, 475, { id: 'slot-char-b' })
  const shapes = [
    rect('rule-top', 40, 180, 720, 3, { fill: TX }),
    rect('rule-top-2', 40, 187, 720, 1, { fill: TX }),
    // 이름 스티커
    rect('tag-a', 56, 684, 214, 54, { r: 27, fill: A, stroke: TX, sw: 2.5, shadow: hard(4) }),
    rect('tag-b', 530, 684, 214, 54, { r: 27, fill: B, stroke: TX, sw: 2.5, shadow: hard(4) }),
    // 가운데 & 배지
    circle('amp-badge', 400, 452, 86, { fill: C.butter, stroke: TX, sw: 2.5, shadow: hard(4) }),
    // 표지 문구 막대
    rect('bar-a', 40, 772, 6, 58, { fill: A }),
    rect('bar-b', 754, 772, 6, 58, { fill: B }),
    rect('rule-bottom', 40, 930, 720, 1, { fill: TX, opacity: 0.5 }),
    path('barcode', barcodePath(640, 944, 120, 34, 11), { fill: TX }),
    path('burst', polyPath(Array.from({ length: 36 }, (_, i) => {
      const a = (i * Math.PI) / 18, r = i % 2 ? 47 : 57
      return [722 + Math.cos(a) * r, 292 + Math.sin(a) * r]
    })), { fill: C.butter, stroke: TX, sw: 2.5, shadow: hard(4) }),
  ]
  const texts = [
    text('issue', 'issueLabel', 160, 40, 240, 24, S(F.gothic, 13, TX, { fontWeight: 'bold', letterSpacing: 5, align: 'left' }), { value: 'PAIR ISSUE' }),
    text('date', 'date', 600, 40, 320, 24, S(F.gothic, 14, TX, { fontWeight: 'bold', letterSpacing: 2, align: 'right' }), { value: '2026 겨울호', max: 16, fit: 10 }),
    text('title', 'title', 400, 116, 720, 120, S(F.myeongjo, 112, TX, { fontWeight: 'bold', letterSpacing: 18 }), { value: '우리 둘', max: 12, fit: 40 }),
    text('subtitle', 'subtitle', 400, 212, 720, 30, S(F.gothic, 15, TX, { fontWeight: 'bold', letterSpacing: 5 }), { value: '두 사람의 모든 것', max: 30, fit: 11 }),
    text('amp', 'ampMark', 400, 455, 80, 80, S(F.myeongjo, 48, TX, { fontWeight: 'bold' }), { value: '&' }),
    text('name-a', 'nameA', 163, 711, 186, 44, S(F.jua, 30, TX), { value: '이름', max: 12, fit: 14 }),
    text('name-b', 'nameB', 637, 711, 186, 44, S(F.jua, 30, TX), { value: '이름', max: 12, fit: 14 }),
    text('desc-a', 'descA', 218, 801, 330, 62, S(F.gothic, 16, TX, { align: 'left', lineHeight: 1.5 }), { value: '한마디', max: 40, multiline: true, fit: 11 }),
    text('desc-b', 'descB', 582, 801, 330, 62, S(F.gothic, 16, TX, { align: 'right', lineHeight: 1.5 }), { value: '한마디', max: 40, multiline: true, fit: 11 }),
    text('relationship', 'relationship', 400, 880, 720, 60, S(F.myeongjo, 38, TX, { fontWeight: 'bold' }), { value: '둘은 어떤 사이?', max: 24, fit: 18 }),
    text('burst-label', 'burstLabel', 722, 292, 90, 36, S(F.jua, 24, TX), { rot: 12, value: '창간호' }),
    text('footer', 'footerText', 200, 961, 320, 24, S(F.gothic, 12, TX, { fontWeight: 'bold', letterSpacing: 4, align: 'left' }), { value: 'MADE WITH PAIRY' }),
  ]
  return template('couple-magazine', '매거진 표지', '잡지 표지처럼 둘을 나란히', [800, 1000],
    { slots: [sA, sB], dynamicShapes: shapes, texts },
    [
      textField('title', '잡지 이름', '우리 둘'),
      textField('subtitle', '부제', '두 사람의 모든 것'),
      textField('date', '호수', '2026 겨울호'),
      imageField('A', sA.id), textField('nameA', '이름', '이름', sA.id), textField('descA', '한마디', '한마디', sA.id, 'textarea'),
      imageField('B', sB.id), textField('nameB', '이름', '이름', sB.id), textField('descB', '한마디', '한마디', sB.id, 'textarea'),
      textField('relationship', '표지 제목', '둘은 어떤 사이?'),
    ], { tags: ['커플', '표지'] })
})()

// =====================================================================
// 2. 폴라로이드 두 장 (1000×1000)
// =====================================================================
all['pair-polaroid'] = (() => {
  const W = 380, H = 460, IN = 22, PH = 336
  const cards = {
    A: { cx: 320, cy: 330, deg: -5 },
    B: { cx: 670, cy: 720, deg: 4 },
  }
  const out = { slots: [], shapes: [], texts: [] }
  const photoCenter = (c) => rot([c.cx, c.cy - H / 2 + IN + PH / 2], [c.cx, c.cy], c.deg)
  // 점 모눈(사진 칸 위에는 안 찍는다)
  const inPhoto = (x, y) => Object.values(cards).some((c) => {
    const [px, py] = photoCenter(c)
    const [lx, ly] = rot([x, y], [px, py], -c.deg)
    return Math.abs(lx - px) < PH / 2 + 6 && Math.abs(ly - py) < PH / 2 + 6
  })
  let dots = ''
  for (let y = 30; y < 1000; y += 40) for (let x = 30; x < 1000; x += 40) if (!inPhoto(x, y)) dots += circlePath(x, y, 2.4) + ' '
  out.shapes.push(path('dots', dots.trim(), { fill: C.line }))

  for (const k of ['B', 'A']) { // B 를 먼저 깔고 A 가 위에 겹친다
    const c = cards[k], T = frame(c.cx, c.cy, W, H, c.deg)
    const [pcx, pcy] = photoCenter(c)
    out.slots.push(slot(k, pcx, pcy, PH, PH, { rot: c.deg }))
    const col = k === 'A' ? A : B, lk = k.toLowerCase()
    out.shapes.push(
      path(`shadow-${lk}`, hardShadowPath(W, H, 8, 10, T), { fill: C.ink, opacity: 0.16 }),
      path(`card-${lk}`, `${rrPath(0, 0, W, H, 4, T)} ${rrPath(IN, IN, PH, PH, 0, T, true)}`, { fill: C.card }),
      path(`card-line-${lk}`, rrPath(0, 0, W, H, 4, T), { stroke: TX, sw: 2 }),
      path(`tape-${lk}`, tapePath(...T(W / 2, 4), 150, 40, c.deg + (k === 'A' ? -4 : 5)), { fill: col, opacity: 0.82 }),
    )
    const [nx, ny] = T(W / 2, IN + PH + 36)
    const [dx, dy] = T(W / 2, IN + PH + 78)
    out.texts.push(
      text(`name-${lk}`, `name${k}`, nx, ny, 320, 48, S(F.gaegu, 40, TX, { fontWeight: 'bold' }), { rot: c.deg, value: '이름', max: 12, fit: 18 }),
      text(`memo-${lk}`, `memo${k}`, dx, dy, 320, 34, S(F.gaegu, 26, TX), { rot: c.deg, value: '한마디', max: 20, fit: 14 }),
    )
  }
  out.slots.reverse() // 0번 = A
  // 낙서
  out.shapes.push(
    path('spark-1', sparklePath(905, 92, 26), { fill: C.butter, stroke: TX, sw: 2 }),
    path('spark-2', sparklePath(868, 150, 13), { fill: C.butter, stroke: TX, sw: 2 }),
    path('underline', 'M 610 268 C 700 258 790 262 890 254', { stroke: TX, sw: 3 }),
  )
  {
    const T = frame(225, 790, 260, 150, -5)
    out.shapes.push(
      path('note-shadow', hardShadowPath(260, 150, 6, 7, T), { fill: C.ink, opacity: 0.16 }),
      path('note', rrPath(0, 0, 260, 150, 4, T), { fill: C.butter, stroke: TX, sw: 2 }),
      path('note-tape', tapePath(...T(130, 2), 96, 30, -9, 3), { fill: B, opacity: 0.85 }),
      path('heart-doodle', heartPath(408, 676, 58, 12), { fill: A, stroke: TX, sw: 2.5 }),
      path('heart-doodle-2', heartPath(96, 928, 38, -10), { fill: B, stroke: TX, sw: 2 }),
    )
  }
  out.texts.push(
    text('title', 'title', 755, 205, 400, 90, S(F.gaegu, 66, TX, { fontWeight: 'bold' }), { rot: -3, value: '우리의 기록', max: 10, fit: 30 }),
    text('date', 'date', 760, 300, 300, 36, S(F.gaegu, 28, TX), { rot: -3, value: '2026. 11. 29.', max: 16, fit: 16 }),
    text('note', 'note', 225, 796, 224, 104, S(F.gaegu, 32, TX, { fontWeight: 'bold', lineHeight: 1.2 }), { rot: -5, value: '둘이 찍은 날', max: 24, multiline: true, fit: 16 }),
  )
  const [a, b] = out.slots
  return template('pair-polaroid', '폴라로이드 두 장', '테이프로 붙인 사진 두 장', [1000, 1000],
    { slots: out.slots, dynamicShapes: out.shapes, texts: out.texts },
    [
      textField('title', '제목', '우리의 기록'),
      textField('date', '날짜', '2026. 11. 29.'),
      imageField('A', a.id), textField('nameA', '이름', '이름', a.id), textField('memoA', '한마디', '한마디', a.id),
      imageField('B', b.id), textField('nameB', '이름', '이름', b.id), textField('memoB', '한마디', '한마디', b.id),
      textField('note', '메모', '둘이 찍은 날'),
    ], { tags: ['커플', '친구', '사진'] })
})()

// =====================================================================
// 3. 페어 프로필 (800×1000) — 좌우 대칭
// =====================================================================
all['pair-profile'] = (() => {
  const slots = [], shapes = [], texts = [], fields = []
  shapes.push(line('divider', 400, 178, 400, 892, { stroke: TX, sw: 3, dash: [0.5, 11], opacity: 0.35 }))
  const rows = [['age', '나이', '○○살'], ['height', '키', '○○○cm'], ['like', '좋아하는 것', '○○○']]
  for (const [k, cx, left, right] of [['A', 205, 40, 370], ['B', 595, 430, 760]]) {
    const lk = k.toLowerCase(), col = k === 'A' ? A : B
    const s = slot(k, cx, 300, 250, 250, { mask: { type: 'shape', shape: 'circle' } })
    slots.push(s)
    shapes.push(
      circle(`ring-${lk}`, cx, 300, 262, { stroke: col, sw: 12 }),
      circle(`ring-out-${lk}`, cx, 300, 275, { stroke: TX, sw: 2.5 }),
      circle(`ring-in-${lk}`, cx, 300, 250, { stroke: TX, sw: 2 }),
      k === 'A'
        ? path('deco-a', sparklePath(cx + 106, 196, 24), { fill: C.butter, stroke: TX, sw: 2 })
        : path('deco-b', heartPath(cx + 104, 198, 46, 12), { fill: C.butter, stroke: TX, sw: 2 }),
      rect(`name-line-${lk}`, cx - 48, 510, 96, 6, { r: 3, fill: col }),
    )
    texts.push(text(`name-${lk}`, `name${k}`, cx, 476, 320, 56, S(F.jua, 40, TX), { value: '이름', max: 12, fit: 18 }))
    fields.push(imageField(k, s.id), textField(`name${k}`, '이름', '이름', s.id))
    rows.forEach(([key, label, def], i) => {
      const y = 564 + i * 62, vx = left + 124
      shapes.push(
        rect(`pill-${key}-${lk}`, left, y - 19, 112, 38, { r: 19, fill: col, stroke: TX, sw: 2 }),
        line(`dots-${key}-${lk}`, vx, y + 21, right, y + 21, { stroke: TX, sw: 2.5, dash: [0.5, 8], opacity: 0.35 }),
      )
      texts.push(
        text(`label-${key}-${lk}`, `label_${key}${k}`, left + 56, y + 1, 108, 30, S(F.gothic, 15, TX, { fontWeight: 'bold' }), { value: label }),
        text(`${key}-${lk}`, `${key}${k}`, vx + (right - vx) / 2 + 4, y + 1, right - vx - 8, 34, S(F.gothic, 19, TX, { fontWeight: 'bold', align: 'left' }), { value: def, max: 16, fit: 11 }),
      )
      fields.push(textField(`${key}${k}`, label, def, s.id))
    })
    shapes.push(path(`bubble-${lk}`, bubblePath(left, 764, 330, 118, 22, { side: 'top', at: 44, w: 30, len: 22, lean: -6 }), { fill: C.card, stroke: TX, sw: 2.5, shadow: hard(5) }))
    texts.push(text(`quote-${lk}`, `quote${k}`, cx, 823, 290, 96, S(F.gaegu, 30, TX, { fontWeight: 'bold', lineHeight: 1.25 }), { value: '한마디', max: 40, multiline: true, fit: 16 }))
    fields.push(textField(`quote${k}`, '한마디', '한마디', s.id, 'textarea'))
  }
  shapes.push(
    path('spark-l', sparklePath(258, 104, 14), { fill: A, stroke: TX, sw: 2 }),
    path('spark-r', sparklePath(542, 104, 14), { fill: B, stroke: TX, sw: 2 }),
    rect('relation-pill', 285, 914, 230, 52, { r: 26, fill: C.butter, stroke: TX, sw: 2.5, shadow: hard(4) }),
  )
  texts.push(
    text('kicker', 'kicker', 400, 52, 400, 24, S(F.gothic, 14, TX, { fontWeight: 'bold', letterSpacing: 8 }), { value: 'PAIR PROFILE' }),
    text('title', 'title', 400, 104, 240, 60, S(F.jua, 48, TX), { value: '둘의 프로필', max: 10, fit: 24 }),
    text('relation', 'relation', 400, 941, 210, 40, S(F.jua, 25, TX), { value: '둘의 관계', max: 12, fit: 14 }),
  )
  return template('pair-profile', '페어 프로필', '나이부터 한마디까지 나란히', [800, 1000],
    { slots, dynamicShapes: shapes, texts },
    [textField('title', '제목', '둘의 프로필'), ...fields, textField('relation', '관계', '둘의 관계')],
    { tags: ['프로필', '커플', '친구'] })
})()

// =====================================================================
// 4. 관계 화살표 (1000×1000)
// =====================================================================
function arrow(id, col, p0, c1, c2, tip, head = 34, half = 19) {
  const ux = tip[0] - c2[0], uy = tip[1] - c2[1], L = Math.hypot(ux, uy)
  const u = [ux / L, uy / L], n = [-u[1], u[0]]
  const base = [tip[0] - u[0] * head, tip[1] - u[1] * head]
  const d = `M ${r1(p0[0])} ${r1(p0[1])} C ${r1(c1[0])} ${r1(c1[1])} ${r1(c2[0])} ${r1(c2[1])} ${r1(base[0] + u[0] * 4)} ${r1(base[1] + u[1] * 4)}`
  const tri = polyPath([tip, [base[0] + n[0] * half, base[1] + n[1] * half], [base[0] - n[0] * half, base[1] - n[1] * half]])
  return [
    path(`${id}-outline`, d, { stroke: TX, sw: 16 }),
    path(`${id}-line`, d, { stroke: col, sw: 9 }),
    path(`${id}-head`, tri, { fill: col, stroke: TX, sw: 3.5 }),
  ]
}
all['relation-arrows'] = (() => {
  const Y = (y) => y + 38 // 위아래 여백을 고르게
  const sA = slot('A', 250, Y(500), 300, 300, { mask: { type: 'shape', shape: 'circle' } })
  const sB = slot('B', 750, Y(500), 300, 300, { mask: { type: 'shape', shape: 'circle' } })
  const shapes = []
  for (const [lk, cx, col] of [['a', 250, A], ['b', 750, B]]) {
    shapes.push(
      circle(`ring-${lk}`, cx, Y(500), 312, { stroke: col, sw: 12 }),
      circle(`ring-out-${lk}`, cx, Y(500), 325, { stroke: TX, sw: 2.5 }),
      circle(`ring-in-${lk}`, cx, Y(500), 300, { stroke: TX, sw: 2 }),
    )
  }
  shapes.push(
    ...arrow('arrow-ab', A, [356, Y(364)], [430, Y(236)], [570, Y(236)], [646, Y(366)]),
    ...arrow('arrow-ba', B, [644, Y(636)], [570, Y(764)], [430, Y(764)], [354, Y(634)]),
    path('bubble-ab', bubblePath(290, Y(140), 420, 80, 24, { side: 'bottom', at: 195, w: 30, len: 24 }), { fill: A, stroke: TX, sw: 2.5, shadow: hard(4) }),
    path('bubble-ba', bubblePath(290, Y(790), 420, 80, 24, { side: 'top', at: 195, w: 30, len: 24 }), { fill: B, stroke: TX, sw: 2.5, shadow: hard(4) }),
    rect('relation-pill', 426, Y(476), 148, 48, { r: 24, fill: C.butter, stroke: TX, sw: 2.5, shadow: hard(4) }),
    rect('tag-a', 128, Y(694), 204, 52, { r: 26, fill: C.card, stroke: TX, sw: 2.5, shadow: hard(4) }),
    rect('tag-b', 668, Y(694), 204, 52, { r: 26, fill: C.card, stroke: TX, sw: 2.5, shadow: hard(4) }),
    path('spark-1', sparklePath(770, Y(150), 22), { fill: C.butter, stroke: TX, sw: 2 }),
    path('spark-2', sparklePath(810, Y(196), 11), { fill: C.butter, stroke: TX, sw: 2 }),
    path('heart-1', heartPath(226, Y(846), 44, -12), { fill: A, stroke: TX, sw: 2 }),
    path('heart-2', heartPath(782, Y(870), 30, 14), { fill: B, stroke: TX, sw: 2 }),
  )
  const texts = [
    text('kicker', 'kicker', 500, Y(28), 400, 24, S(F.gothic, 13, TX, { fontWeight: 'bold', letterSpacing: 8 }), { value: 'RELATIONSHIP' }),
    text('title', 'title', 500, Y(74), 400, 60, S(F.jua, 50, TX), { value: '우리 관계', max: 10, fit: 24 }),
    text('a-to-b', 'aToB', 500, Y(180), 390, 60, S(F.jua, 30, TX), { value: '이렇게 생각해', max: 20, fit: 15 }),
    text('b-to-a', 'bToA', 500, Y(830), 390, 60, S(F.jua, 30, TX), { value: '이렇게 생각해', max: 20, fit: 15 }),
    text('relation', 'relation', 500, Y(501), 134, 36, S(F.jua, 22, TX), { value: '둘의 관계', max: 10, fit: 12 }),
    text('name-a', 'nameA', 230, Y(720), 184, 42, S(F.jua, 28, TX), { value: '이름', max: 12, fit: 14 }),
    text('name-b', 'nameB', 770, Y(720), 184, 42, S(F.jua, 28, TX), { value: '이름', max: 12, fit: 14 }),
  ]
  return template('relation-arrows', '관계 화살표', '서로를 어떻게 생각하는지', [1000, 1000],
    { slots: [sA, sB], dynamicShapes: shapes, texts },
    [
      textField('title', '제목', '우리 관계'),
      imageField('A', sA.id), textField('nameA', '이름', '이름', sA.id), textField('aToB', 'A → B', '이렇게 생각해', sA.id),
      imageField('B', sB.id), textField('nameB', '이름', '이름', sB.id), textField('bToA', 'B → A', '이렇게 생각해', sB.id),
      textField('relation', '관계', '둘의 관계'),
    ], { tags: ['관계', '커플', '라이벌'] })
})()

// =====================================================================
// 5. 두 컷 사진 띠 (800×1000)
// =====================================================================
all['photo-strip'] = (() => {
  const SX = 235, SW = 330, SY = 41, SH = 918
  const sA = slot('A', 400, 77 + 193.5, 290, 387)
  const sB = slot('B', 400, 480 + 193.5, 290, 387)
  // 깅엄: 왼쪽 = A색, 오른쪽 = B색(띠 자리는 비운다). 같은 색 세로 · 가로 줄이 겹쳐 체크가 된다
  const ging = (x0, x1) => {
    let v = '', h = ''
    for (let x = x0; x < x1; x += 70) v += rrPath(x, 0, Math.min(35, x1 - x), 1000) + ' '
    for (let y = 0; y < 1000; y += 70) h += rrPath(x0, y, x1 - x0, 35) + ' '
    return [v.trim(), h.trim()]
  }
  const [gav, gah] = ging(0, SX), [gbv, gbh] = ging(SX + SW, 800)
  const tag = (lk, cx, cy, w, ht, deg, fill) => [
    path(lk, rrPath(0, 0, w, ht, ht / 2, frame(cx, cy, w, ht, deg)), { fill, stroke: TX, sw: 2.5, shadow: hard(5) }),
  ]
  const note = (lk, cx, cy, w, ht, deg) => {
    const T = frame(cx, cy, w, ht, deg)
    return [
      path(`${lk}`, rrPath(0, 0, w, ht, 6, T), { fill: C.card, stroke: TX, sw: 2 }),
      path(`${lk}-tape`, tapePath(...T(w / 2, 2), 70, 24, deg - 6, 3), { fill: C.butter, opacity: 0.9 }),
    ]
  }
  const shapes = [
    path('gingham-a-v', gav, { fill: A, opacity: 0.26 }),
    path('gingham-a-h', gah, { fill: A, opacity: 0.26 }),
    path('gingham-b-v', gbv, { fill: B, opacity: 0.3 }),
    path('gingham-b-h', gbh, { fill: B, opacity: 0.3 }),
    path('strip-shadow', hardShadowPath(SW, SH, 10, 10, (x, y) => [SX + x, SY + y]), { fill: C.ink, opacity: 0.22 }),
    path('strip', `${rrPath(SX, SY, SW, SH, 10)} ${rrPath(255, 77, 290, 387, 0, undefined, true)} ${rrPath(255, 480, 290, 387, 0, undefined, true)}`, { fill: C.ink }),
    path('strip-spark-l', sparklePath(282, 902, 11), { fill: C.butter }),
    path('strip-spark-r', sparklePath(518, 902, 11), { fill: C.butter }),
    ...note('note-a', 122, 352, 176, 128, 4),
    ...tag('tag-a', 118, 218, 184, 62, -6, A),
    ...note('note-b', 680, 640, 176, 128, -4),
    ...tag('tag-b', 682, 800, 184, 62, 6, B),
    path('spark-1', sparklePath(690, 110, 26), { fill: C.butter, stroke: TX, sw: 2 }),
    path('spark-2', sparklePath(738, 168, 13), { fill: C.butter, stroke: TX, sw: 2 }),
    path('heart-1', heartPath(112, 850, 64, -14), { fill: A, stroke: TX, sw: 2.5 }),
    path('heart-2', heartPath(176, 918, 34, 10), { fill: B, stroke: TX, sw: 2 }),
  ]
  const texts = [
    text('title', 'title', 400, 897, 186, 44, S(F.jua, 32, C.card), { value: '우리 둘', max: 10, fit: 16 }),
    text('date', 'date', 400, 935, 240, 22, S(F.gothic, 13, C.butter, { fontWeight: 'bold', letterSpacing: 3 }), { value: '2026.11.29', max: 16, fit: 9 }),
    text('name-a', 'nameA', 118, 218, 160, 42, S(F.jua, 30, TX), { rot: -6, value: '이름', max: 10, fit: 14 }),
    text('name-b', 'nameB', 682, 800, 160, 42, S(F.jua, 30, TX), { rot: 6, value: '이름', max: 10, fit: 14 }),
    text('memo-a', 'memoA', 122, 356, 150, 100, S(F.gaegu, 28, TX, { fontWeight: 'bold', lineHeight: 1.2 }), { rot: 4, value: '한마디', max: 24, multiline: true, fit: 14 }),
    text('memo-b', 'memoB', 680, 644, 150, 100, S(F.gaegu, 28, TX, { fontWeight: 'bold', lineHeight: 1.2 }), { rot: -4, value: '한마디', max: 24, multiline: true, fit: 14 }),
  ]
  return template('photo-strip', '두 컷 사진', '사진관 띠에 한 컷씩', [800, 1000],
    { slots: [sA, sB], dynamicShapes: shapes, texts },
    [
      textField('title', '띠 글씨', '우리 둘'), textField('date', '날짜', '2026.11.29'),
      imageField('A', sA.id), textField('nameA', '이름', '이름', sA.id), textField('memoA', '한마디', '한마디', sA.id, 'textarea'),
      imageField('B', sB.id), textField('nameB', '이름', '이름', sB.id), textField('memoB', '한마디', '한마디', sB.id, 'textarea'),
    ], { tags: ['친구', '커플', '사진'] })
})()

// =====================================================================
// 6. 라이벌 대결 카드 (1200×675)
// =====================================================================
all['versus-card'] = (() => {
  const sA = slot('A', 253, 337.5, 506, 675)
  const sB = slot('B', 947, 337.5, 506, 675)
  const shapes = [
    path('band', polyPath([[506, 0], [790, 0], [694, 675], [410, 675]]), { fill: C.ink }),
    path('band-lines', 'M 590 0 L 494 675 M 648 0 L 552 675 M 706 0 L 610 675', { stroke: C.card, sw: 2, opacity: 0.12 }),
    path('stripe-a', polyPath([[506, 0], [538, 0], [442, 675], [410, 675]]), { fill: A }),
    path('stripe-b', polyPath([[758, 0], [790, 0], [694, 675], [662, 675]]), { fill: B }),
    path('plate-a', polyPath([[38, 566], [398, 566], [386, 648], [26, 648]]), { fill: A, stroke: TX, sw: 3, shadow: hard(6) }),
    path('plate-b', polyPath([[814, 566], [1174, 566], [1162, 648], [802, 648]]), { fill: B, stroke: TX, sw: 3, shadow: hard(6) }),
    path('bubble-a', bubblePath(28, 28, 320, 104, 20, { side: 'bottom', at: 214, w: 30, len: 26, lean: 16 }), { fill: C.card, stroke: TX, sw: 2.5, shadow: hard(5) }),
    path('bubble-b', bubblePath(852, 28, 320, 104, 20, { side: 'bottom', at: 76, w: 30, len: 26, lean: -16 }), { fill: C.card, stroke: TX, sw: 2.5, shadow: hard(5) }),
    rect('topic-pill', 450, 26, 300, 58, { r: 29, fill: C.butter, stroke: TX, sw: 2.5, shadow: hard(5) }),
    path('spark-1', sparklePath(640, 210, 18), { fill: C.butter }),
    path('spark-2', sparklePath(560, 470, 12), { fill: C.butter }),
  ]
  const texts = [
    text('topic', 'topic', 600, 55, 270, 44, S(F.jua, 28, TX), { value: '오늘의 승부', max: 12, fit: 14 }),
    text('vs', 'vsMark', 600, 340, 280, 190, S(F.jua, 156, C.butter), { rot: -8, value: 'VS', effects: { shadow: { color: C.pink, blur: 0, offsetX: 7, offsetY: 7 } } }),
    text('round', 'round', 556, 634, 220, 28, S(F.gothic, 18, C.card, { fontWeight: 'bold', letterSpacing: 6 }), { value: 'ROUND 1' }),
    text('name-a', 'nameA', 212, 607, 330, 60, S(F.jua, 42, TX), { value: '이름', max: 12, fit: 18 }),
    text('name-b', 'nameB', 988, 607, 330, 60, S(F.jua, 42, TX), { value: '이름', max: 12, fit: 18 }),
    text('line-a', 'lineA', 188, 80, 290, 88, S(F.gaegu, 32, TX, { fontWeight: 'bold', lineHeight: 1.15 }), { value: '한마디', max: 24, multiline: true, fit: 16 }),
    text('line-b', 'lineB', 1012, 80, 290, 88, S(F.gaegu, 32, TX, { fontWeight: 'bold', lineHeight: 1.15 }), { value: '한마디', max: 24, multiline: true, fit: 16 }),
  ]
  return template('versus-card', '라이벌 대결', '사선으로 갈라 맞붙는 둘', [1200, 675],
    { slots: [sA, sB], dynamicShapes: shapes, texts },
    [
      textField('topic', '대결 주제', '오늘의 승부'),
      imageField('A', sA.id), textField('nameA', '이름', '이름', sA.id), textField('lineA', '한마디', '한마디', sA.id, 'textarea'),
      imageField('B', sB.id), textField('nameB', '이름', '이름', sB.id), textField('lineB', '한마디', '한마디', sB.id, 'textarea'),
      textField('round', '라운드', 'ROUND 1'),
    ], { tags: ['라이벌', '친구'] })
})()

// =====================================================================
// 7. 교환일기 (800×1000)
// =====================================================================
all['exchange-diary'] = (() => {
  const PW = 240, PH = 320, BD = 12
  const photos = { A: { cx: 620, cy: 334, deg: 3 }, B: { cx: 262, cy: 716, deg: -3 } }
  const slots = [], shapes = [], texts = []
  // 줄(사진 자리는 비운다)
  const boxes = Object.values(photos).map((p) => ({ x0: p.cx - PW / 2 - 14, x1: p.cx + PW / 2 + 14, y0: p.cy - PH / 2 - 14, y1: p.cy + PH / 2 + 14 }))
  let rules = ''
  for (let k = 0; k <= 18; k++) {
    const y = 150 + 44 * k
    let segs = [[60, 800]]
    for (const b of boxes) if (y > b.y0 && y < b.y1) segs = segs.flatMap(([s, e]) => [[s, Math.min(e, b.x0)], [Math.max(s, b.x1), e]]).filter(([s, e]) => e - s > 2)
    for (const [s, e] of segs) rules += `M ${s} ${y} H ${e} `
  }
  shapes.push(
    rect('binding', 0, 0, 60, 1000, { fill: C.sunk }),
    path('rules', rules.trim(), { stroke: B, sw: 1.5, opacity: 0.6, cap: 'butt' }),
    line('margin', 112, 0, 112, 1000, { stroke: A, sw: 2.5, cap: 'butt' }),
    path('holes', Array.from({ length: 12 }, (_, i) => circlePath(30, 62 + i * 80, 10)).join(' '), { fill: C.line, stroke: TX, sw: 1.5 }),
    line('head-line', 136, 128, 764, 128, { stroke: TX, sw: 2 }),
    circle('sun', 742, 86, 24, { fill: C.butter, stroke: TX, sw: 2 }),
    path('sun-rays', Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return `M ${r1(742 + Math.cos(a) * 18)} ${r1(86 + Math.sin(a) * 18)} L ${r1(742 + Math.cos(a) * 25)} ${r1(86 + Math.sin(a) * 25)}` }).join(' '), { stroke: TX, sw: 2 }),
    rect('mark-a', 132, 158, 150, 26, { r: 4, fill: A, opacity: 0.6 }),
    rect('mark-b', 416, 554, 150, 26, { r: 4, fill: B, opacity: 0.7 }),
  )
  for (const k of ['A', 'B']) {
    const p = photos[k], lk = k.toLowerCase(), W = PW + BD * 2, H = PH + BD * 2
    const T = frame(p.cx, p.cy, W, H, p.deg)
    slots.push(slot(k, p.cx, p.cy, PW, PH, { rot: p.deg }))
    shapes.push(
      path(`photo-shadow-${lk}`, hardShadowPath(W, H, 6, 7, T), { fill: C.ink, opacity: 0.15 }),
      path(`photo-frame-${lk}`, `${rrPath(0, 0, W, H, 2, T)} ${rrPath(BD, BD, PW, PH, 0, T, true)}`, { fill: C.card }),
      path(`photo-line-${lk}`, rrPath(0, 0, W, H, 2, T), { stroke: TX, sw: 1.5 }),
      path(`photo-tape-${lk}`, tapePath(...T(W / 2, 0), 110, 32, p.deg + (k === 'A' ? 5 : -6)), { fill: k === 'A' ? A : B, opacity: 0.8 }),
    )
  }
  shapes.push(
    path('heart', heartPath(318, 172, 30, 10), { fill: A, stroke: TX, sw: 2 }),
    path('spark', sparklePath(606, 568, 14), { fill: C.butter, stroke: TX, sw: 2 }),
    circle('stamp-ring', 688, 852, 116, { stroke: A, sw: 4 }),
    circle('stamp-ring-in', 688, 852, 100, { stroke: A, sw: 1.5 }),
  )
  const entry = S(F.gaegu, 30, TX, { align: 'left', verticalAlign: 'top', lineHeight: 44 / 30 })
  texts.push(
    text('title', 'title', 248, 84, 230, 60, S(F.jua, 44, TX, { align: 'left' }), { value: '교환일기', max: 8, fit: 24 }),
    text('date', 'date', 560, 88, 300, 40, S(F.gaegu, 28, TX, { fontWeight: 'bold', align: 'right' }), { value: '2026년 11월 29일', max: 16, fit: 16 }),
    text('name-a', 'nameA', 211, 170, 150, 40, S(F.jua, 30, TX, { align: 'left' }), { value: '이름', max: 8, fit: 16 }),
    text('entry-a', 'entryA', 298, 314, 324, 220, entry, { value: '오늘 있었던 일', max: 80, multiline: true }),
    text('name-b', 'nameB', 495, 566, 150, 40, S(F.jua, 30, TX, { align: 'left' }), { value: '이름', max: 8, fit: 16 }),
    text('entry-b', 'entryB', 590, 710, 340, 220, entry, { value: '답장', max: 80, multiline: true }),
    text('stamp', 'stamp', 688, 852, 90, 64, S(F.jua, 23, A, { lineHeight: 1.1 }), { rot: -14, value: '참 잘\n했어요', multiline: true }),
    text('ps-label', 'psLabel', 166, 924, 60, 40, S(F.jua, 26, TX, { align: 'left' }), { value: 'P.S.' }),
    text('ps', 'ps', 476, 924, 560, 40, S(F.gaegu, 30, TX, { fontWeight: 'bold', align: 'left' }), { value: '한 줄 더', max: 30, fit: 16 }),
  )
  const [a, b] = slots
  return template('exchange-diary', '교환일기', '줄 노트에 주고받는 일기', [800, 1000],
    { slots, dynamicShapes: shapes, texts },
    [
      textField('title', '제목', '교환일기'), textField('date', '날짜', '2026년 11월 29일'),
      imageField('A', a.id), textField('nameA', '이름', '이름', a.id), textField('entryA', '일기', '오늘 있었던 일', a.id, 'textarea'),
      imageField('B', b.id), textField('nameB', '이름', '이름', b.id), textField('entryB', '답장', '답장', b.id, 'textarea'),
      textField('ps', 'P.S.', '한 줄 더'),
    ], { tags: ['일기', '친구', '커플'], bg: C.cream })
})()

// =====================================================================
// 8. 둘이 보는 영화표 (1200×675)
// =====================================================================
all['ticket-for-two'] = (() => {
  const X0 = 70, Y0 = 88, X1 = 1130, Y1 = 588, R = 18, P = 870, N = 18
  const body = `M ${X0 + R} ${Y0} H ${P - N} A ${N} ${N} 0 0 0 ${P + N} ${Y0} H ${X1 - R} A ${R} ${R} 0 0 1 ${X1} ${Y0 + R} V ${Y1 - R} A ${R} ${R} 0 0 1 ${X1 - R} ${Y1} H ${P + N} A ${N} ${N} 0 0 0 ${P - N} ${Y1} H ${X0 + R} A ${R} ${R} 0 0 1 ${X0} ${Y1 - R} V ${Y0 + R} A ${R} ${R} 0 0 1 ${X0 + R} ${Y0} Z`
  const stub = `M ${P + N} ${Y0} H ${X1 - R} A ${R} ${R} 0 0 1 ${X1} ${Y0 + R} V ${Y1 - R} A ${R} ${R} 0 0 1 ${X1 - R} ${Y1} H ${P + N} A ${N} ${N} 0 0 0 ${P} ${Y1 - N} V ${Y0 + N} A ${N} ${N} 0 0 0 ${P + N} ${Y0} Z`
  const PA = [100, 182], PB = [356, 182], PW = 240, PH = 320
  const sA = slot('A', PA[0] + PW / 2, PA[1] + PH / 2, PW, PH)
  const sB = slot('B', PB[0] + PW / 2, PB[1] + PH / 2, PW, PH)
  // 물방울 무늬(표 바깥에만)
  let dots = ''
  for (let y = 22, row = 0; y < 675; y += 40, row++) {
    for (let x = row % 2 ? 42 : 22; x < 1200; x += 40) {
      if (x > X0 - 14 && x < X1 + 24 && y > Y0 - 14 && y < Y1 + 24) continue
      dots += circlePath(x, y, 5) + ' '
    }
  }
  const shapes = [
    path('dots', dots.trim(), { fill: C.card }),
    path('ticket-shadow', hardShadowPath(X1 - X0, Y1 - Y0, 10, 10, (x, y) => [X0 + x, Y0 + y]), { fill: C.ink }),
    path('ticket', `${body} ${rrPath(PA[0], PA[1], PW, PH, 0, undefined, true)} ${rrPath(PB[0], PB[1], PW, PH, 0, undefined, true)}`, { fill: C.card }),
    path('stub', stub, { fill: B }),
    path('ticket-line', body, { stroke: TX, sw: 3 }),
    line('perforation', P, Y0 + N + 10, P, Y1 - N - 10, { stroke: TX, sw: 3, dash: [0.5, 10] }),
    rect('header', 96, 112, 750, 46, { r: 10, fill: A, stroke: TX, sw: 2 }),
    rect('photo-line-a', PA[0], PA[1], PW, PH, { stroke: TX, sw: 2.5 }),
    rect('photo-line-b', PB[0], PB[1], PW, PH, { stroke: TX, sw: 2.5 }),
    ...[300, 372, 444].map((y, i) => line(`info-line-${i}`, 626, y + 50, 846, y + 50, { stroke: TX, sw: 2.5, dash: [0.5, 7], opacity: 0.4 })),
    path('barcode', barcodePath(925, 420, 150, 64, 3), { fill: TX }),
    path('spark', sparklePath(1078, 140, 14), { fill: C.butter, stroke: TX, sw: 2 }),
  ]
  const info = [['date', '날짜', '2026.12.24'], ['time', '시간', '19:30'], ['seat', '좌석', 'H열 7 · 8번']]
  const texts = [
    text('brand', 'brand', 276, 135, 330, 30, S(F.gothic, 18, TX, { fontWeight: 'bold', letterSpacing: 5, align: 'left' }), { value: 'PAIRY CINEMA' }),
    text('admit', 'admit', 670, 135, 330, 30, S(F.gothic, 18, TX, { fontWeight: 'bold', letterSpacing: 5, align: 'right' }), { value: 'ADMIT TWO' }),
    text('title', 'title', 736, 228, 220, 96, S(F.jua, 36, TX, { align: 'left', lineHeight: 1.15 }), { value: '둘이 보는 영화', max: 16, multiline: true, fit: 18 }),
    ...info.flatMap(([key, label, def], i) => {
      const y = 300 + i * 72
      return [
        text(`label-${key}`, `label_${key}`, 736, y, 220, 24, S(F.gothic, 17, C.inkSoft, { fontWeight: 'bold', letterSpacing: 2, align: 'left' }), { value: label }),
        text(key, key, 736, y + 28, 220, 36, S(F.jua, 28, TX, { align: 'left' }), { value: def, max: 16, fit: 13 }),
      ]
    }),
    text('name-a', 'nameA', 220, 544, 196, 48, S(F.jua, 34, TX), { value: '이름', max: 10, fit: 14 }),
    text('amp', 'ampMark', 348, 544, 34, 44, S(F.myeongjo, 30, TX, { fontWeight: 'bold' }), { value: '&' }),
    text('name-b', 'nameB', 476, 544, 196, 48, S(F.jua, 34, TX), { value: '이름', max: 10, fit: 14 }),
    text('stub-title', 'stubTitle', 1000, 168, 220, 50, S(F.jua, 40, TX), { value: '입장권' }),
    text('stub-name-a', 'nameA', 1000, 246, 210, 38, S(F.jua, 30, TX), { value: '이름', fit: 12 }),
    text('stub-and', 'stubAnd', 1000, 284, 40, 30, S(F.myeongjo, 24, TX, { fontWeight: 'bold' }), { value: '&' }),
    text('stub-name-b', 'nameB', 1000, 322, 210, 38, S(F.jua, 30, TX), { value: '이름', fit: 12 }),
    text('serial', 'serial', 1000, 524, 220, 28, S(F.gothic, 18, TX, { fontWeight: 'bold', letterSpacing: 3 }), { value: 'No. 0001', max: 12 }),
  ]
  return template('ticket-for-two', '둘이 보는 영화표', '두 이름이 찍힌 입장권', [1200, 675],
    { slots: [sA, sB], dynamicShapes: shapes, texts },
    [
      textField('title', '영화 제목', '둘이 보는 영화'),
      imageField('A', sA.id), textField('nameA', '이름', '이름', sA.id),
      imageField('B', sB.id), textField('nameB', '이름', '이름', sB.id),
      ...info.map(([key, label, def]) => textField(key, label, def)),
      textField('serial', '번호', 'No. 0001'),
    ], { tags: ['커플', '친구', '초대장'], bg: C.butter100 })
})()

fs.mkdirSync(`${OUT}/placeholders`, { recursive: true })
for (const [id, tpl] of Object.entries(all)) {
  if (only.length && !only.includes(id)) continue
  fs.writeFileSync(`${OUT}/${id}.json`, JSON.stringify(tpl, null, 2) + '\n')
  console.log('wrote', id, JSON.stringify(tpl).length)
}
