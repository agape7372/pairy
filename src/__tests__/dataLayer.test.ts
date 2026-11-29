import { act, renderHook, waitFor } from '@testing-library/react'

let mockDemo = true
type MockResult = { data: unknown[] | null; error: unknown }
let mockResult: MockResult = { data: [], error: null }
let mockByTable: Record<string, MockResult> = {}

function chain(table: string) {
  const query: Record<string, unknown> = {}
  for (const method of ['select', 'eq', 'range', 'order', 'ilike', 'in', 'not']) {
    query[method] = () => query
  }
  query.then = (resolve: (v: unknown) => unknown, reject: (r: unknown) => unknown) =>
    Promise.resolve(mockByTable[table] ?? mockResult).then(resolve, reject)
  return query
}

jest.mock('@/lib/supabase/client', () => ({
  get IS_DEMO_MODE() {
    return mockDemo
  },
  createClient: () => ({ from: (table: string) => chain(table) }),
}))

import { useTemplates } from '@/hooks/useTemplates'
import { useWorks } from '@/hooks/useWorks'
import { useCreators } from '@/hooks/useCreators'
import { workTemplateRef } from '@/lib/works'
import { TEMPLATE_CATALOG } from '@/lib/templates/catalog'

describe('data layer', () => {
  beforeEach(() => {
    mockDemo = true
    mockResult = { data: [], error: null }
    mockByTable = {}
    localStorage.clear()
  })

  it('lays built-in templates first, then DB rows, and survives a dead DB', async () => {
    mockDemo = false
    mockResult = { data: [{ id: 'db-1', title: 'DB 틀' }], error: null }
    const ok = renderHook(() => useTemplates())
    await waitFor(() => expect(ok.result.current.isLoading).toBe(false))
    expect(ok.result.current.templates.map((t) => t.id)).toEqual([
      ...TEMPLATE_CATALOG.map((t) => t.id),
      'db-1',
    ])
    expect(ok.result.current.templates[0]).toMatchObject({
      isBuiltin: true,
      creator: { display_name: '페어리' },
      pricing_type: 'free',
    })

    mockResult = { data: null, error: new Error('down') }
    const dead = renderHook(() => useTemplates())
    await waitFor(() => expect(dead.result.current.isLoading).toBe(false))
    expect(dead.result.current.error).toBeNull()
    expect(dead.result.current.templates).toHaveLength(TEMPLATE_CATALOG.length)
  })

  it('lists this browser’s drafts as local works that open and delete', async () => {
    const draftId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
    const draft = {
      version: 2,
      templateId: 'couple-magazine',
      title: '우리 둘',
      formData: {},
      colors: { primaryColor: '#000', secondaryColor: '#fff' },
      slotTransforms: {},
      timestamp: '2026-11-29T00:00:00.000Z',
    }
    localStorage.setItem(`pairy-autosave-draft-${draftId}`, JSON.stringify(draft))
    localStorage.setItem('pairy-autosave-work-x', JSON.stringify(draft))
    localStorage.setItem('other', '1')

    const { result } = renderHook(() => useWorks())
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.error).toBeNull()
    expect(result.current.works).toHaveLength(1)
    expect(result.current.works[0]).toMatchObject({
      isLocal: true,
      title: '우리 둘',
      builtin_template: 'couple-magazine',
      href: `/canvas-editor/couple-magazine?draft=${draftId}`,
    })

    await act(async () => {
      expect(await result.current.deleteWork(result.current.works[0].id)).toBe(true)
    })
    expect(localStorage.getItem(`pairy-autosave-draft-${draftId}`)).toBeNull()
    expect(result.current.works).toHaveLength(0)
  })

  it('lists creators of public templates with counts, anonymous profiles dropped', async () => {
    mockDemo = false
    mockByTable = {
      templates: { data: [{ creator_id: 'a' }, { creator_id: 'b' }, { creator_id: 'b' }], error: null },
      profiles: {
        data: [
          { id: 'a', username: 'aa', display_name: 'A', avatar_url: null, bio: null, follower_count: 9 },
          { id: 'b', username: 'bb', display_name: 'B', avatar_url: null, bio: null, follower_count: 1 },
          { id: 'c', username: null, display_name: null, avatar_url: null, bio: null, follower_count: 0 },
        ],
        error: null,
      },
    }
    const { result } = renderHook(() => useCreators())
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.creators.map((c) => [c.id, c.template_count])).toEqual([
      ['b', 2],
      ['a', 1],
    ])
  })

  it('saves DB templates by template_id, built-ins by builtin_template, custom ones locally', () => {
    const uuid = '11111111-1111-4111-8111-111111111111'
    expect(workTemplateRef(uuid)).toEqual({ template_id: uuid, builtin_template: null })
    expect(workTemplateRef('couple-magazine')).toEqual({
      template_id: null,
      builtin_template: 'couple-magazine',
    })
    expect(workTemplateRef('custom-123')).toBeNull()
  })
})
