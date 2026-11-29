/**
 * Sprint 31: 스티커 시스템 타입 정의
 * 이미지 스티커만 지원 (이모지 배제)
 */

import type { Transform } from './template'

/** 스티커 카테고리 */
export type StickerCategory = 'decoration' | 'frame' | 'effect' | 'seasonal' | 'shape' | 'user'

/** 개별 스티커 */
export interface Sticker {
  id: string
  /** 이미지 URL */
  imageUrl: string
  /** 썸네일 URL (목록용) */
  thumbnailUrl?: string
  /** 검색용 태그 */
  tags: string[]
  /** 기본 크기 */
  defaultSize: { width: number; height: number }
}

/** 스티커 팩 */
export interface StickerPack {
  id: string
  name: string
  category: StickerCategory
  thumbnailUrl: string
  stickers: Sticker[]
  isPremium?: boolean
}

/** 캔버스에 배치된 스티커 레이어 */
export interface StickerLayer {
  id: string
  /** 참조하는 스티커 ID */
  stickerId: string
  /** 스티커 이미지 URL */
  imageUrl: string
  /** 위치 및 크기 */
  transform: Transform
  /** 투명도 (0-1) */
  opacity?: number
  /** 좌우 반전 */
  flipX?: boolean
  /** 상하 반전 */
  flipY?: boolean
}

/** 스티커 레이어 기본값 */
export const DEFAULT_STICKER_LAYER: Omit<StickerLayer, 'id' | 'stickerId' | 'imageUrl' | 'transform'> = {
  opacity: 1,
  flipX: false,
  flipY: false,
}

// 그림 = public/stickers/** (만드는 곳 scripts/stickers/gen.mjs — 다시 돌리면 아래 목록을 찍는다)
/** 기본 장식 스티커 팩 */
export const DECORATION_STICKER_PACK: StickerPack = {
  id: 'decoration-basic',
  name: '장식',
  category: 'decoration',
  thumbnailUrl: '/stickers/decoration/heart.svg',
  stickers: [
    { id: 'deco-heart', imageUrl: '/stickers/decoration/heart.svg', tags: ['하트', '사랑', '좋아'], defaultSize: { width: 110, height: 100 } },
    { id: 'deco-hearts', imageUrl: '/stickers/decoration/hearts.svg', tags: ['겹친 하트', '하트', '둘', '커플', '사랑'], defaultSize: { width: 140, height: 110 } },
    { id: 'deco-sparkle', imageUrl: '/stickers/decoration/sparkle.svg', tags: ['반짝이', '반짝', '빛', '별'], defaultSize: { width: 110, height: 110 } },
    { id: 'deco-stars', imageUrl: '/stickers/decoration/stars.svg', tags: ['별 무리', '별', '밤', '작은 별'], defaultSize: { width: 130, height: 116 } },
    { id: 'deco-flower', imageUrl: '/stickers/decoration/flower.svg', tags: ['꽃', '봄', '예쁨'], defaultSize: { width: 110, height: 110 } },
    { id: 'deco-clover', imageUrl: '/stickers/decoration/clover.svg', tags: ['클로버', '네잎클로버', '행운', '풀'], defaultSize: { width: 110, height: 124 } },
    { id: 'deco-note', imageUrl: '/stickers/decoration/note.svg', tags: ['음표', '노래', '음악', '흥얼'], defaultSize: { width: 104, height: 112 } },
    { id: 'deco-surprise', imageUrl: '/stickers/decoration/surprise.svg', tags: ['물음표', '느낌표', '놀람', '궁금', '헉'], defaultSize: { width: 112, height: 120 } },
    { id: 'deco-arrow', imageUrl: '/stickers/decoration/arrow.svg', tags: ['화살표', '가리키기', '여기', '방향'], defaultSize: { width: 150, height: 104 } },
    { id: 'deco-moon', imageUrl: '/stickers/decoration/moon.svg', tags: ['달', '초승달', '밤', '꿈'], defaultSize: { width: 100, height: 110 } },
    { id: 'deco-cloud', imageUrl: '/stickers/decoration/cloud.svg', tags: ['구름', '하늘', '몽글'], defaultSize: { width: 150, height: 96 } },
    { id: 'deco-bolt', imageUrl: '/stickers/decoration/bolt.svg', tags: ['번개', '찌릿', '충격', '전기'], defaultSize: { width: 84, height: 124 } },
    { id: 'deco-drop', imageUrl: '/stickers/decoration/drop.svg', tags: ['땀방울', '땀', '당황', '삐질', '물방울'], defaultSize: { width: 72, height: 96 } },
  ],
}

/** 테이프 · 말풍선 · 메모 스티커 팩 */
export const FRAME_STICKER_PACK: StickerPack = {
  id: 'frame-basic',
  name: '메모',
  category: 'frame',
  thumbnailUrl: '/stickers/frame/tape.svg',
  stickers: [
    { id: 'frame-tape', imageUrl: '/stickers/frame/tape.svg', tags: ['테이프', '붙이기', '마스킹테이프'], defaultSize: { width: 220, height: 56 } },
    { id: 'frame-washi', imageUrl: '/stickers/frame/washi.svg', tags: ['찢은 테이프', '테이프', '마스킹테이프', '줄무늬'], defaultSize: { width: 220, height: 60 } },
    { id: 'frame-speech', imageUrl: '/stickers/frame/speech.svg', tags: ['말풍선', '대사', '말', '대화'], defaultSize: { width: 240, height: 180 } },
    { id: 'frame-thought', imageUrl: '/stickers/frame/thought.svg', tags: ['생각 풍선', '말풍선', '생각', '상상', '속마음'], defaultSize: { width: 240, height: 190 } },
    { id: 'frame-tag', imageUrl: '/stickers/frame/tag.svg', tags: ['이름표', '꼬리표', '이름', '라벨'], defaultSize: { width: 230, height: 104 } },
    { id: 'frame-memo', imageUrl: '/stickers/frame/memo.svg', tags: ['메모지', '메모', '쪽지', '포스트잇'], defaultSize: { width: 200, height: 200 } },
    { id: 'frame-corners', imageUrl: '/stickers/frame/corners.svg', tags: ['사진 모서리', '모서리', '사진', '액자'], defaultSize: { width: 300, height: 240 } },
    { id: 'frame-brush', imageUrl: '/stickers/frame/brush.svg', tags: ['붓 밑줄', '밑줄', '강조', '붓'], defaultSize: { width: 280, height: 54 } },
    { id: 'frame-circle', imageUrl: '/stickers/frame/circle.svg', tags: ['동그라미 표시', '동그라미', '표시', '강조', '체크'], defaultSize: { width: 240, height: 160 } },
    { id: 'frame-brackets', imageUrl: '/stickers/frame/brackets.svg', tags: ['꺾쇠 틀', '꺾쇠', '괄호', '강조', '틀'], defaultSize: { width: 260, height: 180 } },
  ],
}

/** 모든 스티커 팩 */
export const ALL_STICKER_PACKS: StickerPack[] = [
  DECORATION_STICKER_PACK,
  FRAME_STICKER_PACK,
]

/** 스티커 검색 함수 */
export function searchStickers(query: string, packs: StickerPack[] = ALL_STICKER_PACKS): Sticker[] {
  if (!query.trim()) return []

  const normalizedQuery = query.toLowerCase().trim()
  const results: Sticker[] = []

  for (const pack of packs) {
    for (const sticker of pack.stickers) {
      const matchesTag = sticker.tags.some(tag =>
        tag.toLowerCase().includes(normalizedQuery)
      )

      if (matchesTag) {
        results.push(sticker)
      }
    }
  }

  return results
}

// ============================================
// Sprint 34: 유저 스티커 시스템
// 오타쿠들의 수집욕을 충족시키기 위한 넉넉한 용량 제공
// ============================================

/** 유저 스티커 저장소 타입 */
export type UserStickerStorageType = 'localStorage' | 'supabase'

/** 유저 스티커 인터페이스 */
export interface UserSticker {
  /** 고유 ID (UUID v4 형식) */
  readonly id: string
  /** 스티커 이름 */
  name: string
  /** 원본 이미지 URL (Blob URL 또는 Supabase URL) */
  imageUrl: string
  /** 썸네일 URL (리스트 표시용, 선택사항) */
  thumbnailUrl?: string
  /** 이미지 기본 크기 (px) */
  defaultSize: Readonly<{ width: number; height: number }>
  /** 검색용 태그 */
  tags: readonly string[]
  /** 원본 파일 크기 (bytes) */
  originalFileSize: number
  /** 압축 후 파일 크기 (bytes) */
  compressedFileSize: number
  /** MIME 타입 */
  mimeType: string
  /** 생성 일시 (ISO 8601) */
  createdAt: string
  /** 마지막 사용 일시 (ISO 8601) */
  lastUsedAt?: string
  /** 사용 횟수 */
  useCount: number
}

/** 유저 스티커 저장 제한 설정 */
export const USER_STICKER_LIMITS = {
  /** 무료 유저 최대 스티커 수 */
  FREE_MAX_COUNT: 50,
  /** 프리미엄 유저 최대 스티커 수 (수집욕 충족!) */
  PREMIUM_MAX_COUNT: 500,
  /** 최대 파일 크기 (5MB) */
  MAX_FILE_SIZE: 5 * 1024 * 1024,
  /** 압축 후 목표 크기 (500KB) - localStorage 용량 관리 */
  TARGET_COMPRESSED_SIZE: 500 * 1024,
  /** 썸네일 최대 크기 (px) */
  THUMBNAIL_MAX_SIZE: 150,
  /** 스티커 최대 크기 (px) */
  STICKER_MAX_SIZE: 512,
  /** 지원 MIME 타입 */
  ALLOWED_MIME_TYPES: [
    'image/png',
    'image/jpeg',
    'image/gif',
    'image/webp',
  ] as const,
  /** localStorage 키 */
  STORAGE_KEY: 'pairy_user_stickers_v1',
  /** 메타데이터 localStorage 키 */
  METADATA_KEY: 'pairy_user_stickers_meta_v1',
} as const

/** 지원되는 MIME 타입 */
export type AllowedMimeType = typeof USER_STICKER_LIMITS.ALLOWED_MIME_TYPES[number]

/** 파일 유효성 검사 결과 */
export interface FileValidationResult {
  /** 유효 여부 */
  valid: boolean
  /** 에러 코드 (유효하지 않을 때) */
  errorCode?: FileValidationErrorCode
  /** 사용자 친화적 에러 메시지 */
  errorMessage?: string
}

/** 파일 유효성 에러 코드 */
export type FileValidationErrorCode =
  | 'INVALID_TYPE'
  | 'FILE_TOO_LARGE'
  | 'STORAGE_FULL'
  | 'QUOTA_EXCEEDED'
  | 'COMPRESSION_FAILED'

/** 스티커 업로드 옵션 */
export interface StickerUploadOptions {
  /** 스티커 이름 (기본값: 파일명) */
  name?: string
  /** 검색용 태그 */
  tags?: string[]
  /** 업로드 진행 콜백 */
  onProgress?: (progress: number) => void
}

/** 스티커 업로드 결과 */
export interface StickerUploadResult {
  /** 성공 여부 */
  success: boolean
  /** 업로드된 스티커 (성공 시) */
  sticker?: UserSticker
  /** 에러 코드 (실패 시) */
  errorCode?: FileValidationErrorCode | 'UNKNOWN_ERROR'
  /** 사용자 친화적 에러 메시지 */
  errorMessage?: string
}

/** 유저 스티커 목록 상태 */
export interface UserStickerListState {
  /** 스티커 목록 */
  stickers: UserSticker[]
  /** 총 사용 용량 (bytes) */
  totalSize: number
  /** 최대 개수 */
  maxCount: number
  /** 남은 슬롯 수 */
  remainingSlots: number
}

/**
 * UserSticker를 Sticker 형식으로 변환
 * 에디터에서 기존 스티커 시스템과 호환되도록 변환
 */
export function userStickerToSticker(userSticker: UserSticker): Sticker {
  return {
    id: userSticker.id,
    imageUrl: userSticker.imageUrl,
    thumbnailUrl: userSticker.thumbnailUrl,
    tags: [...userSticker.tags],
    defaultSize: { ...userSticker.defaultSize },
  }
}

/**
 * 유저 스티커 목록을 스티커 팩으로 변환
 */
export function createUserStickerPack(stickers: UserSticker[]): StickerPack {
  return {
    id: 'user-stickers',
    name: '내 스티커',
    category: 'user',
    thumbnailUrl: stickers[0]?.thumbnailUrl || stickers[0]?.imageUrl || '',
    stickers: stickers.map(userStickerToSticker),
    isPremium: false,
  }
}
