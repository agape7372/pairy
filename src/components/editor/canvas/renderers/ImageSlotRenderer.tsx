'use client'

/**
 * 이미지 슬롯 렌더러 (GlobalCompositeOperation 마스킹 + 드래그/변환)
 * 변경 이유: TemplateRenderer.tsx에서 분리하여 단일 책임 원칙 준수
 */

import { useRef, useEffect, useCallback, useState, memo } from 'react'
import { Group, Image, Rect, Transformer } from 'react-konva'
import type Konva from 'konva'
import { CANVAS_THEME, transformerSizing } from './canvasTheme'
import { useImage, useMaskedImage, nudgeSlotPosition } from '@/hooks/useKonvaImage'
import { resolveColor, drawShapeMask } from '@/lib/utils/canvasUtils'
import type { ImageSlot, ColorData, SlotImageTransform } from '@/types/template'
import { DEFAULT_SLOT_TRANSFORM } from '@/types/template'

interface ImageSlotRendererProps {
  slot: ImageSlot
  imageSrc: string | null
  colors: ColorData
  isSelected: boolean
  onClick?: (slotId: string) => void
  slotTransform?: SlotImageTransform
  onTransformChange?: (slotId: string, transform: Partial<SlotImageTransform>) => void
  editable?: boolean
  /** 변형 핸들 크기(캔버스 단위) */
  handleSize?: number
}

export const ImageSlotRenderer = memo(function ImageSlotRenderer({
  slot,
  imageSrc,
  colors,
  isSelected,
  onClick,
  slotTransform,
  onTransformChange,
  editable = true,
  handleSize,
}: ImageSlotRendererProps) {
  const [placeholderImage] = useImage(slot.placeholder)
  const { transform, mask, border, shadow, imageFit = 'cover', imagePosition } = slot
  const imageRef = useRef<Konva.Image>(null)
  const transformerRef = useRef<Konva.Transformer>(null)

  // 슬롯 변환값 적용 (드래그로 조정된 위치)
  const currentTransform = slotTransform || DEFAULT_SLOT_TRANSFORM
  // 끄는 동안의 자리(저장 전) — 칸 안 그림을 손가락 따라 다시 그린다
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null)
  const dragPosRef = useRef<{ x: number; y: number } | null>(null)
  const effectivePositionX = (imagePosition?.x ?? 0) + (dragPos?.x ?? currentTransform.x)
  const effectivePositionY = (imagePosition?.y ?? 0) + (dragPos?.y ?? currentTransform.y)

  // GlobalCompositeOperation을 사용한 마스킹 (Sprint 29: 필터 추가)
  const [maskedCanvas, isProcessing, panRange] = useMaskedImage(
    imageSrc,
    mask,
    transform.width,
    transform.height,
    imageFit,
    effectivePositionX,
    effectivePositionY,
    currentTransform.scale,
    currentTransform.rotation,
    currentTransform.filters
  )

  // 선택 시 Transformer 연결
  useEffect(() => {
    if (isSelected && editable && transformerRef.current && imageRef.current) {
      transformerRef.current.nodes([imageRef.current])
      transformerRef.current.getLayer()?.batchDraw()
    }
  }, [isSelected, editable, maskedCanvas])

  // 끈 거리(칸 좌표 px) → 저장값. 노드는 매번 제자리로 돌리고 그림은 칸 안에서 다시 그린다(빈 곳 없이 1:1).
  const dragTarget = useCallback(
    (node: Konva.Node) => ({
      x: nudgeSlotPosition(currentTransform.x, node.x(), panRange?.x ?? 0, currentTransform.flipX),
      y: nudgeSlotPosition(currentTransform.y, node.y(), panRange?.y ?? 0, currentTransform.flipY),
    }),
    [currentTransform.x, currentTransform.y, currentTransform.flipX, currentTransform.flipY, panRange]
  )

  const handleDragMove = useCallback(
    (e: Konva.KonvaEventObject<DragEvent>) => {
      dragPosRef.current = dragTarget(e.target)
      setDragPos(dragPosRef.current)
      // Konva 는 끌기 시작점 기준 누적 거리로 위치를 다시 매기므로, 0 으로 돌려도 다음 움직임에 누적값이 온다
      e.target.position({ x: 0, y: 0 })
    },
    [dragTarget]
  )

  const handleDragEnd = useCallback(
    (e: Konva.KonvaEventObject<DragEvent>) => {
      // 끌기 중엔 노드를 0 으로 돌려 두므로 마지막으로 잰 자리를 쓴다
      const next = dragPosRef.current ?? dragTarget(e.target)
      dragPosRef.current = null
      e.target.position({ x: 0, y: 0 })
      setDragPos(null)
      if (!onTransformChange || !editable) return
      onTransformChange(slot.id, next)
    },
    [dragTarget, onTransformChange, editable, slot.id]
  )

  // Transform 종료 핸들러 (스케일/회전)
  const handleTransformEnd = useCallback(
    (e: Konva.KonvaEventObject<Event>) => {
      if (!onTransformChange || !editable) return
      const node = e.target
      // flipX는 Konva 노드의 scaleX를 음수로 만들므로 크기 배율에는 절댓값만 쓴다.
      const newScale = Math.abs(node.scaleX())
      const newRotation = node.rotation()

      onTransformChange(slot.id, {
        scale: currentTransform.scale * newScale,
        rotation: currentTransform.rotation + newRotation,
      })

      // 노드 스케일/회전 리셋 (실제 변환은 useMaskedImage에서 처리)
      node.scaleX(currentTransform.flipX ? -1 : 1)
      node.scaleY(currentTransform.flipY ? -1 : 1)
      node.rotation(0)
    },
    [
      onTransformChange,
      editable,
      slot.id,
      currentTransform.scale,
      currentTransform.rotation,
      currentTransform.flipX,
      currentTransform.flipY,
    ]
  )

  const handleClick = useCallback(() => {
    onClick?.(slot.id)
  }, [onClick, slot.id])

  // Konva clipFunc for shape masks (fallback and for selection indicator)
  const clipFunc = useCallback(
    (ctx: Konva.Context) => {
      if (!mask || mask.type === 'image') {
        ctx.rect(0, 0, transform.width, transform.height)
        return
      }
      // Shape mask - Konva Context는 Canvas 2D Context와 호환
      const nativeCtx = ctx as unknown as CanvasRenderingContext2D
      drawShapeMask(nativeCtx, transform.width, transform.height, mask)
    },
    [transform.width, transform.height, mask]
  )

  // 그림자 props
  const shadowProps = shadow
    ? {
        shadowColor: shadow.color,
        shadowBlur: shadow.blur,
        shadowOffsetX: shadow.offsetX,
        shadowOffsetY: shadow.offsetY,
        shadowEnabled: true,
      }
    : {}

  return (
    <>
      <Group
        id={`slot:${slot.id}`}
        x={transform.x}
        y={transform.y}
        width={transform.width}
        height={transform.height}
        rotation={transform.rotation || 0}
        scaleX={transform.scaleX ?? 1}
        scaleY={transform.scaleY ?? 1}
        offsetX={(transform.originX ?? 0) * transform.width}
        offsetY={(transform.originY ?? 0) * transform.height}
        onClick={onClick ? handleClick : undefined}
        onTap={onClick ? handleClick : undefined}
        clipFunc={clipFunc}
        {...shadowProps}
      >
        {/* 마스킹된 이미지 (GlobalCompositeOperation 적용됨) - 드래그 가능 */}
        {maskedCanvas && (
          <Image
            ref={imageRef}
            image={maskedCanvas}
            width={transform.width}
            height={transform.height}
            draggable={editable && isSelected && !!imageSrc}
            onDragMove={handleDragMove}
            onDragEnd={handleDragEnd}
            onTransformEnd={handleTransformEnd}
            // Sprint 29: 반전 및 투명도
            scaleX={currentTransform.flipX ? -1 : 1}
            scaleY={currentTransform.flipY ? -1 : 1}
            offsetX={currentTransform.flipX ? transform.width : 0}
            offsetY={currentTransform.flipY ? transform.height : 0}
            opacity={currentTransform.opacity ?? 1}
          />
        )}

        {/* 이미지 없을 때 플레이스홀더 */}
        {!imageSrc && !isProcessing && (
          <>
            {placeholderImage ? (
              <Image
                image={placeholderImage}
                width={transform.width}
                height={transform.height}
              />
            ) : (
              <Rect
                width={transform.width}
                height={transform.height}
                fill={CANVAS_THEME.emptySlot}
              />
            )}
          </>
        )}

        {/* 로딩 중 표시 */}
        {isProcessing && (
          <Rect
            width={transform.width}
            height={transform.height}
            fill={CANVAS_THEME.loadingSlot}
          />
        )}

        {/* 테두리 */}
        {border && (
          <Rect
            width={transform.width}
            height={transform.height}
            stroke={resolveColor(border.color, colors)}
            strokeWidth={border.width}
            dash={border.dashArray || (border.style === 'dashed' ? [8, 4] : border.style === 'dotted' ? [2, 2] : undefined)}
            listening={false}
          />
        )}

        {/* 선택 표시 */}
        {isSelected && (
          <Rect
            x={-2}
            y={-2}
            width={transform.width + 4}
            height={transform.height + 4}
            stroke={CANVAS_THEME.selectStroke}
            strokeWidth={3}
            dash={[8, 4]}
            cornerRadius={mask?.type === 'shape' && mask.shape === 'roundedRect' ? (mask.cornerRadius || 0) + 2 : 4}
            listening={false}
          />
        )}
      </Group>

      {/* Transformer (선택된 이미지에 리사이즈/회전 핸들 표시) */}
      {isSelected && editable && imageSrc && (
        <Transformer
          ref={transformerRef}
          boundBoxFunc={(oldBox, newBox) => {
            // 최소 크기 제한
            if (newBox.width < 20 || newBox.height < 20) {
              return oldBox
            }
            return newBox
          }}
          rotateEnabled={true}
          enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
          {...transformerSizing(handleSize)}
          borderStroke={CANVAS_THEME.selectStroke}
          anchorFill={CANVAS_THEME.handleFill}
          anchorStroke={CANVAS_THEME.handleStroke}
        />
      )}
    </>
  )
})
