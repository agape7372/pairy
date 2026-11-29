'use client'

/**
 * Konva 이미지 관련 훅
 * 변경 이유: TemplateRenderer.tsx에서 분리하여 재사용성 향상
 */

import { useReducer, useEffect, useMemo } from 'react'
import { calculateImageFit, drawShapeMask } from '@/lib/utils/canvasUtils'
import type { MaskConfig, ImageFilters } from '@/types/template'

// ============================================
// useImage - 이미지 로딩 훅
// ============================================

type UseImageReturn = [
  image: HTMLImageElement | null,
  loading: boolean,
  error: Error | null
]

interface ImageState {
  image: HTMLImageElement | null
  loading: boolean
  error: Error | null
}

type ImageAction =
  | { type: 'RESET' }
  | { type: 'LOAD_START' }
  | { type: 'LOAD_SUCCESS'; image: HTMLImageElement }
  | { type: 'LOAD_ERROR'; error: Error }

function imageReducer(state: ImageState, action: ImageAction): ImageState {
  switch (action.type) {
    case 'RESET':
      return initialImageState
    case 'LOAD_START':
      return { image: null, loading: true, error: null }
    case 'LOAD_SUCCESS':
      return { image: action.image, loading: false, error: null }
    case 'LOAD_ERROR':
      return { image: null, loading: false, error: action.error }
    default:
      return state
  }
}

const initialImageState: ImageState = {
  image: null,
  loading: false,
  error: null,
}

/**
 * 이미지 로드 훅 (캐싱 + 에러 처리)
 * @param src - 이미지 URL 또는 Data URL
 */
export function useImage(src: string | null | undefined): UseImageReturn {
  const [state, dispatch] = useReducer(imageReducer, initialImageState)

  useEffect(() => {
    // src가 사라졌을 때 이전 decoded image 참조도 즉시 해제한다.
    if (!src) {
      dispatch({ type: 'RESET' })
      return
    }

    let isCancelled = false
    const img = new window.Image()
    img.crossOrigin = 'anonymous'

    dispatch({ type: 'LOAD_START' })

    img.onload = () => {
      if (!isCancelled) {
        dispatch({ type: 'LOAD_SUCCESS', image: img })
      }
    }

    img.onerror = () => {
      if (!isCancelled) {
        dispatch({ type: 'LOAD_ERROR', error: new Error(`Failed to load image: ${src}`) })
      }
    }

    img.src = src

    return () => {
      isCancelled = true
      img.onload = null
      img.onerror = null
    }
  }, [src])

  // 변경 이유: src가 없을 때는 null/false/null 반환
  return useMemo<UseImageReturn>(() => {
    if (!src) {
      return [null, false, null]
    }
    return [state.image, state.loading, state.error]
  }, [src, state.image, state.loading, state.error])
}

// ============================================
// 칸 안 그림 옮기기 범위
// ============================================

/** 저장값 x · y(-1 ~ 1)가 ±1 일 때 그림이 칸 가운데서 옮겨지는 거리(px, 칸 좌표). */
interface SlotPanRange {
  x: number
  y: number
}

/**
 * 키운 그림이 칸을 넘는 만큼의 반 = 옮길 수 있는 거리. 저장값 ±1 이 이 끝에 닿는다.
 * - 크기 1 에서는 예전 식(`calculateImageFit` 의 position 보정)과 같은 값이라 옛 저장본 자리가 그대로다.
 * - 그림이 칸보다 작은 축(contain · 크기 1 미만)은 음수 — 칸 안에서만 움직이고 끝은 칸 가장자리다.
 */
export function getSlotPanRange(
  imageWidth: number,
  imageHeight: number,
  slotWidth: number,
  slotHeight: number,
  imageFit: 'cover' | 'contain' | 'fill' = 'cover',
  imageScale: number = 1
): SlotPanRange {
  const dims = calculateImageFit(imageWidth, imageHeight, slotWidth, slotHeight, imageFit, 0, 0)
  return {
    x: (dims.width * imageScale - slotWidth) / 2,
    y: (dims.height * imageScale - slotHeight) / 2,
  }
}

/**
 * 화면에서 끈 거리(px, 칸 좌표)를 저장값으로 바꿔 더한다. 끈 만큼 1:1 로 따라오고 ±1 에서 멈춘다(빈 곳이 안 드러남).
 * 반전된 그림은 표시가 뒤집혀 있으니 방향도 뒤집는다. 옮길 거리가 없는 축은 그대로 둔다.
 */
export function nudgeSlotPosition(
  position: number,
  pixelDelta: number,
  range: number,
  flipped = false
): number {
  if (Math.abs(range) < 0.5) return position
  const next = position + ((flipped ? -1 : 1) * pixelDelta) / range
  return Math.max(-1, Math.min(1, next))
}

// ============================================
// useMaskedImage - 마스킹된 이미지 생성 훅
// ============================================

type UseMaskedImageReturn = [
  maskedCanvas: HTMLCanvasElement | null,
  isProcessing: boolean,
  /** 지금 그림 · 크기에서 옮길 수 있는 거리(그림이 아직 없으면 null) */
  panRange: SlotPanRange | null
]

/**
 * GlobalCompositeOperation을 사용한 이미지 마스킹 훅
 * Canva, Figma 스타일의 마스킹 구현
 *
 * 작동 원리:
 * 1. 오프스크린 캔버스 생성
 * 2. 사용자 이미지를 먼저 그림 (스케일/회전 적용)
 * 3. globalCompositeOperation = 'destination-in' 설정
 * 4. 마스크(shape 또는 image)를 그림
 * 5. 결과: 마스크 영역만 사용자 이미지가 보임
 *
 * @param userImageSrc - 사용자 이미지 URL
 * @param maskConfig - 마스크 설정
 * @param slotWidth - 슬롯 너비
 * @param slotHeight - 슬롯 높이
 * @param imageFit - 이미지 피팅 모드
 * @param imagePositionX - X 위치 조정 (-1 ~ 1)
 * @param imagePositionY - Y 위치 조정 (-1 ~ 1)
 * @param imageScale - 이미지 스케일
 * @param imageRotation - 이미지 회전 각도
 */
export function useMaskedImage(
  userImageSrc: string | null,
  maskConfig: MaskConfig | undefined,
  slotWidth: number,
  slotHeight: number,
  imageFit: 'cover' | 'contain' | 'fill' = 'cover',
  imagePositionX: number = 0,
  imagePositionY: number = 0,
  imageScale: number = 1,
  imageRotation: number = 0,
  filters?: ImageFilters
): UseMaskedImageReturn {
  const [userImage, userImageLoading] = useImage(userImageSrc)
  const [maskImage, maskImageLoading] = useImage(
    maskConfig?.type === 'image' ? maskConfig.imageUrl : null
  )
  const requiresImageMask = maskConfig?.type === 'image'

  // 마스킹된 캔버스 계산
  const maskedCanvas = useMemo(() => {
    if (!userImage) {
      return null
    }
    // 마스크가 준비되지 않은 동안 원본 이미지를 슬롯 밖에 노출하지 않는다.
    if (requiresImageMask && !maskImage) {
      return null
    }

    // 오프스크린 캔버스 생성
    const canvas = document.createElement('canvas')
    canvas.width = slotWidth
    canvas.height = slotHeight
    const ctx = canvas.getContext('2d')

    if (!ctx) {
      return null
    }

    // 이미지 피팅 계산(가운데 기준) — 옮기기는 아래에서 칸 좌표로 따로 더한다
    const dims = calculateImageFit(
      userImage.width,
      userImage.height,
      slotWidth,
      slotHeight,
      imageFit,
      0,
      0
    )
    const range = getSlotPanRange(
      userImage.width,
      userImage.height,
      slotWidth,
      slotHeight,
      imageFit,
      imageScale
    )

    // Step 1: 사용자 이미지 그리기 (스케일/회전/필터 적용)
    ctx.save()

    // Sprint 29: 필터 적용
    if (filters) {
      const filterParts: string[] = []
      if (filters.brightness !== undefined && filters.brightness !== 0) {
        filterParts.push(`brightness(${100 + filters.brightness}%)`)
      }
      if (filters.contrast !== undefined && filters.contrast !== 0) {
        filterParts.push(`contrast(${100 + filters.contrast}%)`)
      }
      if (filters.saturation !== undefined && filters.saturation !== 100) {
        filterParts.push(`saturate(${filters.saturation}%)`)
      }
      if (filters.grayscale) {
        filterParts.push('grayscale(100%)')
      }
      if (filters.sepia) {
        filterParts.push('sepia(100%)')
      }
      if (filters.blur !== undefined && filters.blur > 0) {
        filterParts.push(`blur(${filters.blur}px)`)
      }
      if (filterParts.length > 0) {
        ctx.filter = filterParts.join(' ')
      }
    }

    // 중앙 기준 변환
    // 옮기기는 키운 크기 기준 칸 좌표(px)로 — 끈 만큼 따라오고, ±1 이 빈 곳 없는 끝이다
    ctx.translate(
      slotWidth / 2 + imagePositionX * range.x,
      slotHeight / 2 + imagePositionY * range.y
    )
    ctx.rotate((imageRotation * Math.PI) / 180)
    ctx.scale(imageScale, imageScale)
    ctx.translate(-slotWidth / 2, -slotHeight / 2)
    ctx.drawImage(userImage, dims.x, dims.y, dims.width, dims.height)
    ctx.restore()

    // Step 2: 마스킹 적용 (destination-in 사용)
    if (maskConfig) {
      if (maskConfig.type === 'image' && maskImage) {
        // 반전은 기존 이미지를 같은 마스크 알파로 제거하고,
        // 일반 마스크는 해당 알파와 교차시킨다.
        ctx.globalCompositeOperation = maskConfig.invert
          ? 'destination-out'
          : 'destination-in'
        ctx.drawImage(maskImage, 0, 0, slotWidth, slotHeight)
      } else if (maskConfig.type === 'shape') {
        // Shape 기반 마스킹
        ctx.globalCompositeOperation = 'destination-in'
        drawShapeMask(ctx, slotWidth, slotHeight, maskConfig)
        ctx.fill()
      }
    }

    // 컴포지션 리셋
    ctx.globalCompositeOperation = 'source-over'

    return canvas
  }, [
    userImage,
    maskImage,
    requiresImageMask,
    maskConfig,
    slotWidth,
    slotHeight,
    imageFit,
    imagePositionX,
    imagePositionY,
    imageScale,
    imageRotation,
    filters,
  ])

  // isProcessing은 이미지 로딩 상태로 판단
  const isProcessing =
    (userImageSrc !== null && userImageLoading) ||
    (requiresImageMask && maskImageLoading)

  const panRange = useMemo(
    () =>
      userImage
        ? getSlotPanRange(userImage.width, userImage.height, slotWidth, slotHeight, imageFit, imageScale)
        : null,
    [userImage, slotWidth, slotHeight, imageFit, imageScale]
  )

  return [maskedCanvas, isProcessing, panRange]
}
