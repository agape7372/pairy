'use client'

/**
 * 작업 관리 훅 — 이 브라우저의 작품(로컬 draft) + 서버 작품 (DESIGN §7)
 * [FIXED: useRef로 race condition 방지 - 빠른 더블클릭 시 중복 요청 방지]
 */

import { useEffect, useState, useCallback, useRef } from 'react'
import { createClient, IS_DEMO_MODE } from '@/lib/supabase/client'
import type { Work, Json } from '@/types/database.types'
import { getCatalogTemplate } from '@/lib/templates/catalog'
import { editorHref } from '@/lib/routes'
import {
  listLocalWorks,
  removeLocalWork,
  renameLocalWork,
  workSourceTemplateId,
  workTemplateRef,
  type LocalWork,
} from '@/lib/works'

export interface WorkWithTemplate extends Work {
  template: {
    id: string
    title: string
    preview_url: string
  } | null
  /** 이 브라우저에만 저장된 작품(서버에 없음). 「이 브라우저」 꼬리표용 */
  isLocal?: boolean
  /** 에디터로 다시 여는 주소 */
  href: string
}

interface UseWorksOptions {
  status?: 'all' | 'completed' | 'draft'
}

interface UseWorksReturn {
  works: WorkWithTemplate[]
  isLoading: boolean
  error: Error | null
  refetch: () => void
  createWork: (templateId: string, title: string) => Promise<string | null>
  updateWork: (id: string, data: Partial<Work>) => Promise<boolean>
  deleteWork: (id: string) => Promise<boolean>
}

const LOCAL_ID_PREFIX = 'local-'
const DEFAULT_TEMPLATE_ID = 'couple-magazine'

function catalogTemplateInfo(templateId: string | null): WorkWithTemplate['template'] {
  const entry = templateId ? getCatalogTemplate(templateId) : undefined
  return entry ? { id: entry.id, title: entry.title, preview_url: entry.thumbnail } : null
}

function localWorkToWork({ draftId, data }: LocalWork): WorkWithTemplate {
  const ref = workTemplateRef(data.templateId)
  return {
    id: `${LOCAL_ID_PREFIX}${draftId}`,
    user_id: '',
    template_id: ref?.template_id ?? null,
    builtin_template: ref?.builtin_template ?? null,
    title: data.title,
    editor_data: {},
    thumbnail_url: null,
    is_complete: false,
    share_status: 'private',
    share_id: null,
    og_image_url: null,
    view_count: 0,
    character_ids: [],
    created_at: data.timestamp,
    updated_at: data.timestamp,
    published_at: null,
    template: catalogTemplateInfo(data.templateId),
    isLocal: true,
    href: editorHref(data.templateId, { draft: draftId }),
  }
}

function serverWorkToWork(work: Work): WorkWithTemplate {
  return {
    ...work,
    template: catalogTemplateInfo(work.builtin_template), // TODO: DB 틀 정보 별도 로드
    href: editorHref(workSourceTemplateId(work) ?? DEFAULT_TEMPLATE_ID, { work: work.id }),
  }
}

function localDraftId(id: string): string | null {
  return id.startsWith(LOCAL_ID_PREFIX) ? id.slice(LOCAL_ID_PREFIX.length) : null
}

const byUpdatedDesc = (a: WorkWithTemplate, b: WorkWithTemplate) =>
  Date.parse(b.updated_at) - Date.parse(a.updated_at)

export function useWorks(options: UseWorksOptions = {}): UseWorksReturn {
  const { status = 'all' } = options
  const [works, setWorks] = useState<WorkWithTemplate[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  // [FIXED: useRef로 동기적 체크 - 상태는 비동기라 race condition 발생 가능]
  const isProcessingRef = useRef(false)

  const fetchWorks = useCallback(async () => {
    // 로컬 작품은 늘 미완성(draft)이다.
    const localWorks =
      status === 'completed' ? [] : listLocalWorks().map(localWorkToWork)

    try {
      setIsLoading(true)
      setError(null)

      if (IS_DEMO_MODE) {
        setWorks(localWorks)
        return
      }

      const supabase = createClient()

      // 현재 사용자 확인
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setWorks(localWorks)
        return
      }

      let query = supabase
        .from('works')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false })

      // 상태 필터
      if (status === 'completed') {
        query = query.eq('is_complete', true)
      } else if (status === 'draft') {
        query = query.eq('is_complete', false)
      }

      const { data, error: fetchError } = await query

      if (fetchError) throw fetchError

      setWorks([...localWorks, ...(data || []).map(serverWorkToWork)].sort(byUpdatedDesc))
    } catch (err) {
      // 서버가 죽어도 이 브라우저의 작품은 보인다.
      setWorks(localWorks)
      setError(err instanceof Error ? err : new Error('Failed to fetch works'))
    } finally {
      setIsLoading(false)
    }
  }, [status])

  useEffect(() => {
    fetchWorks()
  }, [fetchWorks])

  // 새 작업 생성 (서버). 서버에 둘 수 없는 틀이면 null.
  const createWork = async (templateId: string, title: string): Promise<string | null> => {
    const ref = workTemplateRef(templateId)
    if (IS_DEMO_MODE || !ref) return null
    // [FIXED: ref 기반 동기적 체크로 race condition 완전 방지]
    if (isProcessingRef.current) return null
    isProcessingRef.current = true

    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        isProcessingRef.current = false
        throw new Error('Not authenticated')
      }

      const { data, error } = await supabase
        .from('works')
        .insert({
          user_id: user.id,
          ...ref,
          title,
          editor_data: {},
          is_complete: false,
        })
        .select('id')
        .single()

      if (error) throw error

      await fetchWorks()
      return data.id
    } catch (err) {
      console.error('Failed to create work:', err)
      return null
    } finally {
      isProcessingRef.current = false  // [FIXED: 반드시 해제]
    }
  }

  // 작업 업데이트 (로컬 작품은 이름만 바꿀 수 있다)
  const updateWork = async (id: string, updateData: Partial<Work>): Promise<boolean> => {
    const draftId = localDraftId(id)
    if (draftId) {
      const ok = typeof updateData.title === 'string' && renameLocalWork(draftId, updateData.title)
      if (ok) await fetchWorks()
      return ok
    }
    if (IS_DEMO_MODE) return false

    // [FIXED: ref 기반 동기적 체크로 race condition 완전 방지]
    if (isProcessingRef.current) return false
    isProcessingRef.current = true

    try {
      const supabase = createClient()
      const { error } = await supabase
        .from('works')
        .update({
          ...updateData,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)

      if (error) throw error

      await fetchWorks()
      return true
    } catch (err) {
      console.error('Failed to update work:', err)
      return false
    } finally {
      isProcessingRef.current = false  // [FIXED: 반드시 해제]
    }
  }

  // 작업 삭제
  const deleteWork = async (id: string): Promise<boolean> => {
    const draftId = localDraftId(id)
    if (draftId) {
      const ok = removeLocalWork(draftId)
      if (ok) setWorks(prev => prev.filter(w => w.id !== id))
      return ok
    }
    if (IS_DEMO_MODE) return false

    // [FIXED: ref 기반 동기적 체크로 race condition 완전 방지]
    if (isProcessingRef.current) return false
    isProcessingRef.current = true

    try {
      const supabase = createClient()
      const { error } = await supabase
        .from('works')
        .delete()
        .eq('id', id)

      if (error) throw error

      setWorks(prev => prev.filter(w => w.id !== id))
      return true
    } catch (err) {
      console.error('Failed to delete work:', err)
      return false
    } finally {
      isProcessingRef.current = false  // [FIXED: 반드시 해제]
    }
  }

  return {
    works,
    isLoading,
    error,
    refetch: fetchWorks,
    createWork,
    updateWork,
    deleteWork,
  }
}

// 단일 서버 작업 가져오기
export function useWork(id: string) {
  const [work, setWork] = useState<WorkWithTemplate | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  // [FIXED: useRef로 동기적 체크 - 상태는 비동기라 race condition 발생 가능]
  const isProcessingRef = useRef(false)

  const fetchWork = useCallback(async () => {
    if (!id) return

    try {
      setIsLoading(true)
      setError(null)

      if (IS_DEMO_MODE) {
        setWork(null)
        return
      }

      const supabase = createClient()
      const { data, error: fetchError } = await supabase
        .from('works')
        .select('*')
        .eq('id', id)
        .single()

      if (fetchError) throw fetchError

      setWork(serverWorkToWork(data))
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch work'))
    } finally {
      setIsLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchWork()
  }, [fetchWork])

  // 작업 저장
  const saveWork = async (editorData: Json, options?: { isComplete?: boolean }) => {
    if (!id || IS_DEMO_MODE) return false

    // [FIXED: ref 기반 동기적 체크로 race condition 완전 방지]
    if (isProcessingRef.current) return false
    isProcessingRef.current = true

    try {
      const supabase = createClient()
      const { error } = await supabase
        .from('works')
        .update({
          editor_data: editorData,
          is_complete: options?.isComplete ?? work?.is_complete,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)

      if (error) throw error

      await fetchWork()
      return true
    } catch (err) {
      console.error('Failed to save work:', err)
      return false
    } finally {
      isProcessingRef.current = false  // [FIXED: 반드시 해제]
    }
  }

  return { work, isLoading, error, refetch: fetchWork, saveWork }
}
