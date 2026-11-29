/**
 * 에디터 진입 흐름 관련 타입 정의
 *
 * 혼자/같이 고르기 → 틀 고르기 → 제목 → 에디터
 */

// ============================================
// 에디터 모드
// ============================================

/** 에디터 작업 모드 */
export type EditorMode = 'solo' | 'duo'

// ============================================
// 템플릿 소스
// ============================================

/** 템플릿을 가져온 출처 */
export type TemplateSource = 'built-in' | 'my-library' | 'hub'

// ============================================
// 선택된 템플릿
// ============================================

/** 진입 흐름에서 선택된 템플릿 정보 */
export interface SelectedTemplate {
  /** 템플릿 고유 ID */
  id: string
  /** 템플릿 제목 */
  title: string
  /** 이모지 아이콘 */
  emoji: string
  /** 설명 */
  description: string
  /** 출처 */
  source: TemplateSource
  /** 썸네일 URL (선택적) */
  thumbnailUrl?: string
  /** 카테고리 */
  category?: 'pair' | 'profile' | 'group' | 'custom'
  /** 태그 목록 */
  tags?: string[]
  /** 새 템플릿 여부 */
  isNew?: boolean
  /** 작성자 (허브 템플릿) */
  author?: string
}

// ============================================
// 진입 단계
// ============================================

/** 에디터 진입 흐름 단계 */
export type EntryStep = 'mode-select' | 'template-select' | 'title-input'

/** 단계 순서 */
export const ENTRY_STEPS: readonly EntryStep[] = [
  'mode-select',
  'template-select',
  'title-input',
] as const

// ============================================
// 진입 상태
// ============================================

/** 에디터 진입 흐름 전체 상태 */
export interface EditorEntryState {
  /** 현재 단계 */
  step: EntryStep
  /** 선택된 모드 */
  mode: EditorMode | null
  /** 선택된 템플릿 */
  selectedTemplate: SelectedTemplate | null
  /** 작업 제목 */
  title: string
  /** 로딩 상태 */
  isLoading: boolean
  /** 에러 메시지 */
  error: string | null
}

/** 초기 상태 */
export const INITIAL_ENTRY_STATE: EditorEntryState = {
  step: 'mode-select',
  mode: null,
  selectedTemplate: null,
  title: '',
  isLoading: false,
  error: null,
}
