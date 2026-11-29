/**
 * 작품 저장 위치 규칙 (DESIGN §7).
 * - 서버 작품은 DB 틀(template_id) 또는 내장 틀(builtin_template) 중 하나를 가리킨다.
 * - 이 브라우저의 작품 = 에디터가 localStorage 에 쓰는 draft 저장본(`pairy-autosave-draft-<id>`).
 */
import { isCatalogTemplateId } from '@/lib/templates/catalog'
import {
  safeGetAutoSaveData,
  safeRemoveAutoSaveData,
  safeSetAutoSaveData,
  type AutoSaveData,
} from '@/lib/utils/editorUtils'

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** 서버 works 행에 쓸 틀 참조. 서버에 둘 수 없는 틀(커스텀 · 알 수 없음)이면 null. */
export function workTemplateRef(
  templateId: string
): { template_id: string | null; builtin_template: string | null } | null {
  if (UUID_RE.test(templateId)) return { template_id: templateId, builtin_template: null }
  if (isCatalogTemplateId(templateId)) return { template_id: null, builtin_template: templateId }
  return null
}

/** 서버 작품을 열 때 읽을 틀 id */
export function workSourceTemplateId(work: {
  template_id: string | null
  builtin_template?: string | null
}): string | null {
  return work.builtin_template ?? work.template_id
}

/** CanvasEditor 의 autoSaveKey 와 같은 규칙(`pairy-autosave-${documentKey}`, documentKey = draft-<id>) */
const LOCAL_DRAFT_PREFIX = 'pairy-autosave-draft-'

export function localDraftKey(draftId: string): string {
  return `${LOCAL_DRAFT_PREFIX}${draftId}`
}

export interface LocalWork {
  draftId: string
  data: AutoSaveData
}

// ponytail: 세션(session-) · 서버 작품 복구본(work-) 키는 목록에 넣지 않는다. 같이 채우기 결과를 서랍에 보여야 하면 더한다.
export function listLocalWorks(): LocalWork[] {
  if (typeof window === 'undefined') return []
  const works: LocalWork[] = []
  try {
    // 손상된 저장본은 읽는 중에 지워지므로 키를 먼저 모은다.
    const keys: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith(LOCAL_DRAFT_PREFIX)) keys.push(key)
    }
    for (const key of keys) {
      const result = safeGetAutoSaveData(key)
      if (result.success && result.data) {
        works.push({ draftId: key.slice(LOCAL_DRAFT_PREFIX.length), data: result.data })
      }
    }
  } catch {
    return works
  }
  return works.sort((a, b) => b.data.timestamp.localeCompare(a.data.timestamp))
}

export function removeLocalWork(draftId: string): boolean {
  return safeRemoveAutoSaveData(localDraftKey(draftId))
}

export function renameLocalWork(draftId: string, title: string): boolean {
  const result = safeGetAutoSaveData(localDraftKey(draftId))
  if (!result.success || !result.data) return false
  return safeSetAutoSaveData(localDraftKey(draftId), { ...result.data, title }).success
}
