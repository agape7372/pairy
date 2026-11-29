/**
 * 에디터 주소 정본. 채우기 시작 · 틀 상세 · 내 작품이 모두 여기서 주소를 만든다.
 * /canvas-editor/[templateId] 가 받는 쿼리 계약: work · draft · session · collab · title · id.
 */
export interface EditorHrefOptions {
  title?: string
  collab?: boolean
  work?: string
  draft?: string
}

export function editorHref(
  templateId: string,
  { title, collab, work, draft }: EditorHrefOptions = {}
): string {
  const params = new URLSearchParams()
  if (title) params.set('title', title)
  if (collab) params.set('collab', '1')
  if (work) params.set('work', work)
  if (draft) params.set('draft', draft)
  const query = params.toString()
  return `/canvas-editor/${encodeURIComponent(templateId)}${query ? `?${query}` : ''}`
}
