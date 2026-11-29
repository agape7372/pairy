// 틀 생성 도우미 (생성물 = public/templates/*.json). 저장소에는 결과 JSON 만 들어간다.
export const C = {
  pink: '#FF9FB1', mint: '#84E2D0', butter: '#FFE08A', cream: '#FFF8F1', ink: '#2E2226',
  inkSoft: '#6B5A5F', inkFaint: '#9C8B90', line: '#EADBD3', card: '#FFFDFA', sunk: '#FAEEE3',
  pink100: '#FFE1E6', pink200: '#FFC7D1', mint100: '#D8F7F0', mint200: '#B2EFE2', butter100: '#FFF4CC',
}
export const A = 'primaryColor', B = 'secondaryColor', BG = 'accentColor', TX = 'textColor'
export const F = { jua: 'Jua', gaegu: 'Gaegu', gothic: 'Nanum Gothic', myeongjo: 'Nanum Myeongjo' }

export const r1 = (n) => Math.round(n * 10) / 10
const rad = (d) => (d * Math.PI) / 180
export function rot([x, y], [cx, cy], deg) {
  const a = rad(deg), c = Math.cos(a), s = Math.sin(a)
  const dx = x - cx, dy = y - cy
  return [cx + dx * c - dy * s, cy + dx * s + dy * c]
}
/** 카드 좌표계: 가운데 (cx,cy) · 크기 w×h · 회전 deg. 반환 = (lx,ly 카드 왼위 기준) → 화면 좌표 */
export function frame(cx, cy, w, h, deg = 0) {
  return (lx, ly) => rot([cx - w / 2 + lx, cy - h / 2 + ly], [cx, cy], deg)
}
const ID = (x, y) => [x, y]
const pt = ([x, y]) => `${r1(x)} ${r1(y)}`

/** 둥근 사각형 부분 경로(T = 좌표 변환). ccw = 반대 감기(구멍) */
export function rrPath(x, y, w, h, r = 0, T = ID, ccw = false) {
  if (!r) {
    const p = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([a, b]) => T(a, b))
    const q = ccw ? [p[0], p[3], p[2], p[1]] : p
    return `M ${pt(q[0])} L ${pt(q[1])} L ${pt(q[2])} L ${pt(q[3])} Z`
  }
  const s = ccw ? 0 : 1
  const P = (a, b) => pt(T(a, b))
  if (!ccw) {
    return `M ${P(x + r, y)} L ${P(x + w - r, y)} A ${r} ${r} 0 0 ${s} ${P(x + w, y + r)} L ${P(x + w, y + h - r)} A ${r} ${r} 0 0 ${s} ${P(x + w - r, y + h)} L ${P(x + r, y + h)} A ${r} ${r} 0 0 ${s} ${P(x, y + h - r)} L ${P(x, y + r)} A ${r} ${r} 0 0 ${s} ${P(x + r, y)} Z`
  }
  return `M ${P(x + r, y)} A ${r} ${r} 0 0 ${s} ${P(x, y + r)} L ${P(x, y + h - r)} A ${r} ${r} 0 0 ${s} ${P(x + r, y + h)} L ${P(x + w - r, y + h)} A ${r} ${r} 0 0 ${s} ${P(x + w, y + h - r)} L ${P(x + w, y + r)} A ${r} ${r} 0 0 ${s} ${P(x + w - r, y)} Z`
}
export const polyPath = (pts) => `M ${pts.map(pt).join(' L ')} Z`
export const circlePath = (cx, cy, r) => `M ${r1(cx - r)} ${r1(cy)} A ${r} ${r} 0 1 0 ${r1(cx + r)} ${r1(cy)} A ${r} ${r} 0 1 0 ${r1(cx - r)} ${r1(cy)} Z`

/** 오른쪽 · 아래로 떨어지는 딱딱한 그림자(L자). 카드 위 그림을 가리지 않는다 */
export function hardShadowPath(w, h, dx, dy, T = ID) {
  return polyPath([[w, dy], [w + dx, dy], [w + dx, h + dy], [dx, h + dy], [dx, h], [w, h]].map(([a, b]) => T(a, b)))
}

/** 말풍선(둥근 사각형 + 꼬리 하나). tail = { side: 'top'|'bottom', at: 꼬리 밑변 왼쪽 x(상자 기준), w, len, lean } */
export function bubblePath(x, y, w, h, r, tail) {
  const { side, at, w: tw, len, lean = 0 } = tail
  const a = x + at, b = x + at + tw, tip = x + at + tw / 2 + lean
  if (side === 'bottom') {
    return `M ${x + r} ${y} H ${x + w - r} A ${r} ${r} 0 0 1 ${x + w} ${y + r} V ${y + h - r} A ${r} ${r} 0 0 1 ${x + w - r} ${y + h} H ${b} L ${tip} ${y + h + len} L ${a} ${y + h} H ${x + r} A ${r} ${r} 0 0 1 ${x} ${y + h - r} V ${y + r} A ${r} ${r} 0 0 1 ${x + r} ${y} Z`
  }
  return `M ${x + r} ${y} H ${a} L ${tip} ${y - len} L ${b} ${y} H ${x + w - r} A ${r} ${r} 0 0 1 ${x + w} ${y + r} V ${y + h - r} A ${r} ${r} 0 0 1 ${x + w - r} ${y + h} H ${x + r} A ${r} ${r} 0 0 1 ${x} ${y + h - r} V ${y + r} A ${r} ${r} 0 0 1 ${x + r} ${y} Z`
}

/** 네 갈래 별 ✦ (가운데 cx,cy · 반지름 r) */
export function sparklePath(cx, cy, r, k = 0.22) {
  const i = r * k
  return `M ${cx} ${cy - r} Q ${cx + i} ${cy - i} ${cx + r} ${cy} Q ${cx + i} ${cy + i} ${cx} ${cy + r} Q ${cx - i} ${cy + i} ${cx - r} ${cy} Q ${cx - i} ${cy - i} ${cx} ${cy - r} Z`
}
/** 하트 (가운데 cx,cy · 폭 s) */
export function heartPath(cx, cy, s, deg = 0) {
  const u = s / 100
  const P = (x, y) => pt(rot([cx + (x - 50) * u, cy + (y - 50) * u], [cx, cy], deg))
  return `M ${P(50, 92)} C ${P(18, 70)} ${P(0, 50)} ${P(0, 30)} C ${P(0, 12)} ${P(14, 2)} ${P(28, 2)} C ${P(40, 2)} ${P(47, 10)} ${P(50, 18)} C ${P(53, 10)} ${P(60, 2)} ${P(72, 2)} C ${P(86, 2)} ${P(100, 12)} ${P(100, 30)} C ${P(100, 50)} ${P(82, 70)} ${P(50, 92)} Z`
}
/** 마스킹 테이프(양 끝 톱니). 가운데 cx,cy · 길이 w · 폭 h · 회전 */
export function tapePath(cx, cy, w, h, deg, teeth = 5) {
  const T = frame(cx, cy, w, h, deg)
  const z = 5, pts = []
  pts.push([0, 0], [w, 0])
  for (let i = 1; i <= teeth * 2; i++) pts.push([w - (i % 2 ? z : 0), (h * i) / (teeth * 2)])
  pts.push([0, h])
  for (let i = teeth * 2 - 1; i >= 1; i--) pts.push([i % 2 ? z : 0, (h * i) / (teeth * 2)])
  return polyPath(pts.map(([a, b]) => T(a, b)))
}
/** 바코드 막대 묶음 */
export function barcodePath(x, y, w, h, seed = 7) {
  let s = seed, cx = x, out = ''
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280)
  while (cx < x + w - 2) {
    const bw = [2, 2, 3, 4, 6][Math.floor(rnd() * 5)]
    if (cx + bw > x + w) break
    out += `M ${r1(cx)} ${y} H ${r1(cx + bw)} V ${y + h} H ${r1(cx)} Z `
    cx += bw + [2, 3, 3, 5][Math.floor(rnd() * 4)]
  }
  return out.trim()
}

// ---------- 도형 · 글 · 칸 ----------
const strokeOf = (o) => (o.stroke ? { stroke: { color: o.stroke, width: o.sw ?? 2, ...(o.dash ? { dashArray: o.dash } : {}), lineCap: o.cap ?? 'round', lineJoin: o.join ?? 'round' } } : {})
const extra = (o) => ({
  ...(o.fill ? { fill: o.fill } : {}),
  ...strokeOf(o),
  ...(o.opacity != null ? { opacity: o.opacity } : {}),
  ...(o.shadow ? { shadow: o.shadow } : {}),
})
export const hard = (dy = 5, dx = 0, color = C.ink) => ({ color, blur: 0, offsetX: dx, offsetY: dy })

export const path = (id, d, o = {}) => ({ id, type: 'path', transform: { x: 0, y: 0, width: 100, height: 100 }, pathData: d, ...extra(o) })
export const rect = (id, x, y, w, h, o = {}) => ({ id, type: 'rect', transform: { x, y, width: w, height: h, ...(o.rot ? { rotation: o.rot } : {}) }, ...(o.r ? { cornerRadius: o.r } : {}), ...extra(o) })
export const circle = (id, cx, cy, d, o = {}) => ({ id, type: 'circle', transform: { x: cx, y: cy, width: d, height: d }, ...extra(o) })
export const line = (id, x1, y1, x2, y2, o = {}) => ({ id, type: 'line', transform: { x: x1, y: y1, width: x2 - x1, height: y2 - y1 }, ...extra(o) })

/** 글 상자: 가운데 (cx,cy) · 크기 w×h. rot 이면 화면에서 가운데가 (cx,cy)에 오도록 렌더러 기준(왼위 회전)을 되짚는다 */
export function text(id, dataKey, cx, cy, w, h, style, o = {}) {
  let x = cx, y = cy
  if (o.rot) {
    const [tlx, tly] = rot([cx - w / 2, cy - h / 2], [cx, cy], o.rot)
    x = tlx + w / 2
    y = tly + h / 2
  }
  return {
    id, dataKey,
    transform: { x: r1(x), y: r1(y), width: w, height: h, ...(o.rot ? { rotation: o.rot } : {}) },
    ...(o.value != null ? { defaultValue: o.value } : {}),
    style: { align: 'center', verticalAlign: 'middle', ...style },
    ...(o.effects ? { effects: o.effects } : {}),
    ...(o.max ? { maxLength: o.max } : {}),
    ...(o.multiline ? { multiline: true } : {}),
    ...(o.fit ? { autoFit: { mode: 'shrink', minFontSize: o.fit, wordBreak: 'keep-all' } } : {}),
  }
}
export const S = (fontFamily, fontSize, color, more = {}) => ({ fontFamily, fontSize, color, ...more })

/** 칸: 가운데 (cx,cy) · w×h · rot. 렌더러는 왼위를 축으로 돌리므로 왼위를 되짚는다 */
export function slot(which, cx, cy, w, h, o = {}) {
  const isA = which === 'A'
  const deg = o.rot || 0
  const [x, y] = deg ? rot([cx - w / 2, cy - h / 2], [cx, cy], deg) : [cx - w / 2, cy - h / 2]
  return {
    id: o.id || (isA ? 'slot-a' : 'slot-b'),
    name: isA ? 'A 캐릭터' : 'B 캐릭터',
    dataKey: o.dataKey || (isA ? 'characterA' : 'characterB'),
    transform: { x: r1(x), y: r1(y), width: w, height: h, ...(deg ? { rotation: deg } : {}) },
    mask: o.mask || { type: 'shape', shape: 'rect' },
    imageFit: 'cover',
    placeholder: `/templates/placeholders/slot-${isA ? 'a' : 'b'}-${o.ratio || (w === h ? '1x1' : '3x4')}.svg`,
    clickable: true,
  }
}

export const colors = (bg = C.cream) => [
  { key: A, label: 'A 색', defaultValue: C.pink },
  { key: B, label: 'B 색', defaultValue: C.mint },
  { key: BG, label: '바탕', defaultValue: bg },
  { key: TX, label: '글자', defaultValue: C.ink },
]
export const imageField = (which, slotId) => ({ key: which === 'A' ? 'characterA' : 'characterB', type: 'image', label: `${which} 그림`, slotId, required: true })
export const textField = (key, label, placeholder, slotId, type = 'text') => ({ key, type, label, placeholder, ...(slotId ? { slotId } : {}) })

export function template(id, name, description, canvas, layers, inputFields, o = {}) {
  return {
    id, name, description,
    category: 'pair',
    thumbnail: `/templates/thumbnails/${id}.webp`,
    author: '페어리',
    version: '3.0.0',
    tags: o.tags || [],
    canvas: { width: canvas[0], height: canvas[1], backgroundColor: C.cream, pixelRatio: 2 },
    colors: colors(o.bg),
    layers: { background: { type: 'solid', color: BG }, overlays: [], ...layers },
    inputFields,
    // 쓰는 글꼴(layout.tsx 의 Google Fonts 링크로 들어온다). 에디터가 그리기 전에 불러올 때 쓰라고 적어 둔다
    fonts: [...new Set(layers.texts.map((t) => t.style.fontFamily))].map((family) => ({
      family,
      weights: [...new Set(layers.texts.filter((t) => t.style.fontFamily === family).map((t) => (t.style.fontWeight === 'bold' ? '700' : '400')))],
    })),
    exportSettings: { defaultScale: 2, formats: ['png', 'jpg'], quality: 0.92 },
  }
}
