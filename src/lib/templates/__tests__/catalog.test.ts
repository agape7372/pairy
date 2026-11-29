import fs from 'node:fs'
import path from 'node:path'
import type { TemplateConfig } from '@/types/template'
import { TEMPLATE_CATALOG } from '../catalog'

const DIR = path.join(process.cwd(), 'public', 'templates')
const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort()
const load = (id: string) => JSON.parse(fs.readFileSync(path.join(DIR, `${id}.json`), 'utf8')) as TemplateConfig
// 렌더러(resolveColor)가 실제로 풀어 주는 색 이름은 이 넷뿐이다
const COLOR_KEYS = ['primaryColor', 'secondaryColor', 'accentColor', 'textColor']
const isColor = (c: unknown) => typeof c === 'string' && (COLOR_KEYS.includes(c) || /^#[0-9A-F]{6}$/i.test(c))

describe('내장 틀 목록', () => {
  it('목록과 public/templates 파일이 하나씩 맞물린다', () => {
    expect(TEMPLATE_CATALOG.map((t) => t.id).sort()).toEqual(files)
    expect(new Set(TEMPLATE_CATALOG.map((t) => t.id)).size).toBe(TEMPLATE_CATALOG.length)
  })

  it.each(TEMPLATE_CATALOG.map((t) => [t.id, t] as const))('%s', (id, entry) => {
    const t = load(id)
    expect(t.id).toBe(id)
    expect(t.thumbnail).toBe(entry.thumbnail)
    expect(typeof t.name).toBe('string')
    expect(t.version).toBeTruthy()
    expect([t.canvas.width, t.canvas.height]).toEqual([entry.width, entry.height])
    expect(t.layers.background).toBeDefined()
    expect(Array.isArray(t.layers.texts)).toBe(true)
    expect(Array.isArray(t.inputFields)).toBe(true)

    // 두 칸형: 0번 = A, 1번 = B
    expect(t.layers.slots).toHaveLength(2)
    for (const s of t.layers.slots) {
      expect(fs.existsSync(path.join(process.cwd(), 'public', s.placeholder ?? ''))).toBe(true)
      expect(t.inputFields.some((f) => f.type === 'image' && f.slotId === s.id && f.key === s.dataKey)).toBe(true)
    }

    // 색: 정해진 네 이름 또는 #RRGGBB
    expect(t.colors.map((c) => c.key).every((k) => COLOR_KEYS.includes(k))).toBe(true)
    const used = [
      ...(t.layers.dynamicShapes ?? []).flatMap((s) => [s.fill, s.stroke?.color].filter(Boolean)),
      ...t.layers.texts.map((x) => x.style.color),
      ...t.layers.slots.map((s) => s.border?.color).filter(Boolean),
    ]
    expect(used.filter((c) => !isColor(c))).toEqual([])

    // 입력 칸 키마다 그리는 글이 있다(이미지 칸 제외)
    const keys = new Set(t.layers.texts.map((x) => x.dataKey))
    expect(t.inputFields.filter((f) => f.type !== 'image' && !keys.has(f.key))).toEqual([])
  })
})
