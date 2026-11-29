'use client'

/**
 * 작가 목록 — 공개 틀을 올린 프로필(username 있음). /creators 화면용.
 * 설정이 없거나 조회가 실패하면 빈 목록(오류 벽 없음, error 값만 세운다).
 */

import { useEffect, useState } from 'react'
import { createClient, IS_DEMO_MODE } from '@/lib/supabase/client'

export interface CreatorSummary {
  id: string
  username: string
  display_name: string | null
  avatar_url: string | null
  bio: string | null
  follower_count: number
  /** 공개 틀 수 */
  template_count: number
}

export function useCreators() {
  const [creators, setCreators] = useState<CreatorSummary[]>([])
  const [isLoading, setIsLoading] = useState(!IS_DEMO_MODE)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    if (IS_DEMO_MODE) return
    let cancelled = false

    ;(async () => {
      try {
        const supabase = createClient()
        // ponytail: 공개 틀의 creator_id 를 전부 읽어 센다. 틀이 수천 개를 넘으면 집계 뷰 · RPC 로 옮긴다.
        const { data: templates, error: templatesError } = await supabase
          .from('templates')
          .select('creator_id')
          .eq('is_public', true)
        if (templatesError) throw templatesError

        const counts = new Map<string, number>()
        for (const t of templates ?? []) {
          counts.set(t.creator_id, (counts.get(t.creator_id) ?? 0) + 1)
        }
        if (counts.size === 0) {
          if (!cancelled) setCreators([])
          return
        }

        const { data: profiles, error: profilesError } = await supabase
          .from('profiles')
          .select('id, username, display_name, avatar_url, bio, follower_count')
          .in('id', [...counts.keys()])
          .not('username', 'is', null)
        if (profilesError) throw profilesError

        const list = (profiles ?? [])
          .filter((p): p is typeof p & { username: string } => Boolean(p.username))
          .map((p) => ({
            ...p,
            follower_count: p.follower_count ?? 0,
            template_count: counts.get(p.id) ?? 0,
          }))
          .sort(
            (a, b) =>
              b.template_count - a.template_count || b.follower_count - a.follower_count
          )
        if (!cancelled) setCreators(list)
      } catch (err) {
        console.warn('[useCreators] 작가 목록을 불러오지 못했습니다:', err)
        if (!cancelled) {
          setCreators([])
          setError(err instanceof Error ? err : new Error('Failed to fetch creators'))
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [])

  return { creators, isLoading, error }
}
