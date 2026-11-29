/**
 * 브라우저 모드(서버 설정 없음) 손님 신원 — 탭마다 하나(sessionStorage).
 * 새로 고침해도 같은 탭은 같은 손님이라 같이 채우던 자리로 돌아온다.
 * ponytail: 「탭 복제」는 sessionStorage 를 복사해 두 탭이 같은 손님이 된다(서로 메시지를 무시).
 * 브라우저 모드는 개발 · 미리 보기용이라 그냥 둔다. 문제가 되면 BroadcastChannel 로 중복 id 를 물어 새로 뽑는다.
 */

import { useSyncExternalStore } from 'react'
import { nanoid } from 'nanoid'
import type { CollabUser } from '@/lib/collab/types'

const KEY = 'pairy-guest'
const COLORS = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#DDA0DD', '#F8B500']

let cached: CollabUser | null = null

/** 이 탭의 손님. 서버(SSR)에서는 null. */
export function getGuestIdentity(): CollabUser | null {
  if (typeof window === 'undefined') return null
  if (cached) return cached
  try {
    const stored = JSON.parse(sessionStorage.getItem(KEY) || 'null') as CollabUser | null
    if (stored?.id) return (cached = stored)
  } catch {
    // 저장소가 막혀도 이 페이지 동안 쓸 손님은 만든다.
  }
  cached = {
    id: `guest-${nanoid(10)}`,
    name: '손님',
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
  }
  try {
    sessionStorage.setItem(KEY, JSON.stringify(cached))
  } catch {
    // 위와 같음
  }
  return cached
}

const noopSubscribe = () => () => {}

/** 하이드레이션 동안은 null(서버와 같게), 그 뒤엔 이 탭의 손님. */
export function useGuestIdentity(): CollabUser | null {
  return useSyncExternalStore(noopSubscribe, getGuestIdentity, () => null)
}
