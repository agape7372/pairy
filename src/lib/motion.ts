/**
 * 공용 모션 프리셋 — 정본 docs/rebirth/DESIGN.md §3
 *
 * - 큰 면(페이지 · 모달 · 패널 · 탭 내용)은 제자리에서 불투명도만(`fadeIn`).
 * - 움직임은 손가락 근처 작은 것에만(`press` · `pop`).
 * - 스크롤 등장은 카드 단위 8px 오름, 한 번만, 40ms 간격 최대 6개(`riseIn` + `stagger`).
 * - framer-motion 은 Providers 의 `MotionConfig reducedMotion="user"` 아래에서 돈다.
 */
import type { Transition, Variants } from 'framer-motion'

/** 이징 둘. CSS 쪽은 `ease-out` · `ease-press` 유틸(globals.css)과 같은 값 */
const EASE_OUT = [0.22, 1, 0.36, 1] as const
const EASE_PRESS = [0.3, 0, 0.5, 1] as const

/** 큰 면 · 패널 · 탭 내용: 불투명도만 140ms */
export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.14, ease: EASE_OUT } },
}

/** 카드 하나: 불투명도 + 8px 오름 */
export const riseIn: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.22, ease: EASE_OUT } },
}

/** 카드 묶음: 40ms 간격. 7번째부터는 기다리지 않게 자식 쪽에서 `staggerDelay` 로 자른다 */
const STAGGER_STEP = 0.04
const STAGGER_MAX = 6
export const stagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: STAGGER_STEP } },
}

/** n번째 카드의 지연(초). 최대 6개까지만 늦춘다 */
export function staggerDelay(index: number): number {
  return Math.min(index, STAGGER_MAX - 1) * STAGGER_STEP
}

/** 스티커 단추 누름: 3px 내려앉음(80ms). motion 요소에 펼쳐 쓴다 */
export const press = {
  whileTap: { y: 3 },
  transition: { duration: 0.08, ease: EASE_PRESS } satisfies Transition,
}

/** 좋아요 · 북마크 아이콘 한 번 톡: 1 → 1.18 → 1, 220ms */
export const pop: Variants = {
  rest: { scale: 1 },
  pop: { scale: [1, 1.18, 1], transition: { duration: 0.22, ease: EASE_OUT } },
}
