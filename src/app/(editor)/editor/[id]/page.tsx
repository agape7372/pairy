import { redirect } from 'next/navigation'

// 옛 주소 /editor/<id> 리다이렉터. 새 작품은 editorHref(@/lib/routes)로 바로 /canvas-editor 에 간다.
// /editor/new 는 정적 라우트(채우기 시작 마법사)라 여기로 오지 않는다.
// 옛 템플릿 번호 → 내장 틀. 모르는 id 는 couple-magazine.
const templateMapping: Record<string, string> = {
  '1': 'couple-magazine',
  '2': 'couple-magazine',
  '3': 'couple-magazine',
}

interface PageProps {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function firstQueryValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

export default async function EditorPage({ params, searchParams }: PageProps) {
  const { id } = await params
  const query = await searchParams
  const isSavedWork = UUID_RE.test(id)
  // 저장된 작품은 에디터가 works 행의 틀을 다시 읽으므로 경로의 틀 id 는 자리 값이다.
  const templateId = templateMapping[id] || 'couple-magazine'
  const nextParams = new URLSearchParams()
  const session = firstQueryValue(query.session)
  const title = firstQueryValue(query.title)
  const requestedDraft = firstQueryValue(query.draft)
  const startCollab = firstQueryValue(query.collab)
  if (session) nextParams.set('session', session)
  if (title) nextParams.set('title', title)
  if (startCollab === '1') nextParams.set('collab', '1')
  if (isSavedWork) nextParams.set('work', id)
  if (!isSavedWork && !session) {
    nextParams.set(
      'draft',
      requestedDraft && UUID_RE.test(requestedDraft)
        ? requestedDraft
        : crypto.randomUUID()
    )
  }
  const suffix = nextParams.size > 0 ? `?${nextParams.toString()}` : ''

  redirect(`/canvas-editor/${encodeURIComponent(templateId)}${suffix}`)
}
