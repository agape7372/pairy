'use client'

/**
 * 템플릿 렌더러 메인 컴포넌트
 *
 * 리팩토링 이유:
 * - 기존 1,187줄의 모놀리식 컴포넌트를 분리하여 유지보수성 향상
 * - 서브 렌더러를 /renderers/ 디렉토리로 분리
 * - 유틸리티 함수를 /lib/utils/canvasUtils.ts로 분리
 * - 이미지 훅을 /hooks/useKonvaImage.ts로 분리
 * - 타입을 /types/template.ts로 통합
 */

import {
  useRef,
  useCallback,
  useEffect,
  useState,
  forwardRef,
  useImperativeHandle,
  memo,
} from 'react'
import { Stage, Layer } from 'react-konva'
import type Konva from 'konva'
import { clearMeasureCache } from '@/lib/utils/textMeasure'
import type {
  TemplateConfig,
  FormData,
  ImageData,
  ColorData,
  SlotImageTransform,
  SlotTransforms,
  TemplateRendererRef,
  StickerLayer,
} from '@/types/template'

// 분리된 렌더러 임포트
import {
  BackgroundRenderer,
  ImageSlotRenderer,
  TextFieldRenderer,
  DynamicShapeRenderer,
  OverlayImageRenderer,
  StickerRenderer,
} from './renderers'

// 분리된 유틸리티 (외부 사용을 위해 re-export)
export { resolveColor, calculateImageFit, drawShapeMask } from '@/lib/utils/canvasUtils'
export { useImage, useMaskedImage } from '@/hooks/useKonvaImage'

// ============================================
// Props 타입
// ============================================

interface TemplateRendererProps {
  config: TemplateConfig
  formData: FormData
  images: ImageData
  colors: ColorData
  slotTransforms?: SlotTransforms
  /** 그림 칸을 누르면 그 id, 빈 곳(배경)을 누르면 null(선택 풀기) */
  onSlotClick?: (slotId: string | null) => void
  onTextClick?: (textId: string) => void
  onTextDoubleClick?: (textId: string) => void // Sprint 30: 인라인 편집 트리거
  onSlotTransformChange?: (slotId: string, transform: Partial<SlotImageTransform>) => void
  selectedSlotId?: string | null
  selectedTextId?: string | null
  // Sprint 31: 스티커 관련 props
  selectedStickerId?: string | null
  onStickerClick?: (stickerId: string) => void
  onStickerTransformChange?: (stickerId: string, transform: Partial<StickerLayer['transform']>) => void
  editable?: boolean
  /** 변형 핸들 크기(캔버스 단위) — 확대 배율과 상관없이 화면에서 같은 크기로 보이게 */
  handleSize?: number
}

// ============================================
// 메인 컴포넌트
// ============================================

const TemplateRenderer = forwardRef<TemplateRendererRef, TemplateRendererProps>(
  function TemplateRenderer(
    {
      config,
      formData,
      images,
      colors,
      slotTransforms,
      onSlotClick,
      onTextClick,
      onTextDoubleClick,
      onSlotTransformChange,
      selectedSlotId,
      selectedTextId,
      // Sprint 31: 스티커 관련 props
      selectedStickerId,
      onStickerClick,
      onStickerTransformChange,
      editable = true,
      handleSize,
    },
    ref
  ) {
    const stageRef = useRef<Konva.Stage>(null)
    const { canvas, layers } = config

    // 글꼴 경쟁 보정: 웹폰트보다 캔버스가 먼저 그려지면 Konva 가 대체 글꼴로 잰 채 남는다.
    // 틀이 쓰는 글꼴(config.fonts)이 다 들어오면 글이 있는 층을 다시 붙여 새로 재게 한다.
    const [fontsVersion, setFontsVersion] = useState(0)
    const fontsKey = JSON.stringify(config.fonts ?? [])
    useEffect(() => {
      if (typeof document === 'undefined' || !document.fonts) return
      let cancelled = false
      const fonts: NonNullable<TemplateConfig['fonts']> = JSON.parse(fontsKey)
      const loads = fonts.flatMap(({ family, weights }) =>
        (weights?.length ? weights : ['400']).map((weight) =>
          document.fonts.load(`${weight} 16px "${family}"`).catch(() => [])
        )
      )
      void Promise.all(loads)
        .then(() => document.fonts.ready)
        .then(() => {
          if (cancelled) return
          clearMeasureCache() // 대체 글꼴로 잰 값 버리기
          setFontsVersion((v) => v + 1)
        })
      return () => {
        cancelled = true
      }
    }, [fontsKey])

    // 내보내기 함수 (PNG DataURL)
    const exportToImage = useCallback(
      async (scale: number = 2): Promise<string | null> => {
        const stage = stageRef.current
        if (!stage) return null

        return stage.toDataURL({
          pixelRatio: scale,
          mimeType: 'image/png',
        })
      },
      []
    )

    // 내보내기 함수 (Blob)
    const exportToBlob = useCallback(
      async (
        scale: number = 2,
        format: 'png' | 'jpg' | 'webp' = 'png'
      ): Promise<Blob | null> => {
        const stage = stageRef.current
        if (!stage) return null

        return new Promise((resolve) => {
          stage.toBlob({
            pixelRatio: scale,
            mimeType: `image/${format === 'jpg' ? 'jpeg' : format}`,
            callback: (blob) => resolve(blob),
          })
        })
      },
      []
    )

    // 뷰 리셋
    const resetView = useCallback(() => {
      const stage = stageRef.current
      if (!stage) return
      stage.position({ x: 0, y: 0 })
      stage.scale({ x: 1, y: 1 })
      stage.batchDraw()
    }, [])

    // DataURL 직접 반환
    const getDataURL = useCallback((): string | null => {
      const stage = stageRef.current
      if (!stage) return null
      return stage.toDataURL()
    }, [])

    // ref를 통해 메서드 노출
    useImperativeHandle(
      ref,
      () => ({
        exportToImage,
        exportToBlob,
        getStage: () => stageRef.current,
        resetView,
        getDataURL,
      }),
      [exportToImage, exportToBlob, resetView, getDataURL]
    )

    // 빈 곳(배경)을 누르면 선택을 푼다 — 모바일에는 Esc 가 없어 이 길뿐이다. 오른쪽 누름은 메뉴 몫이라 뺀다.
    const handleStagePick = useCallback(
      (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
        if (e.evt instanceof MouseEvent && e.evt.button !== 0) return
        if (e.target === e.target.getStage() || e.target.getLayer()?.name() === 'background') {
          onSlotClick?.(null)
        }
      },
      [onSlotClick]
    )

    return (
      <Stage
        ref={stageRef}
        width={canvas.width}
        height={canvas.height}
        style={{ backgroundColor: canvas.backgroundColor }}
        onClick={editable ? handleStagePick : undefined}
        onTap={editable ? handleStagePick : undefined}
      >
        {/* Layer 1: Background */}
        <Layer name="background">
          <BackgroundRenderer
            config={layers.background}
            canvasWidth={canvas.width}
            canvasHeight={canvas.height}
            colors={colors}
          />
        </Layer>

        {/* Layer 2: Image Slots */}
        <Layer name="slots">
          {layers.slots.map((slot) => (
            <ImageSlotRenderer
              key={slot.id}
              slot={slot}
              imageSrc={images[slot.dataKey] || null}
              colors={colors}
              isSelected={selectedSlotId === slot.id}
              onClick={editable && slot.clickable !== false ? onSlotClick : undefined}
              slotTransform={slotTransforms?.[slot.id]}
              onTransformChange={onSlotTransformChange}
              editable={editable}
              handleSize={handleSize}
            />
          ))}
        </Layer>

        {/* Layer 4: Dynamic Shapes */}
        {layers.dynamicShapes && layers.dynamicShapes.length > 0 && (
          // 틀 장식(점 무늬 · 사진틀 · 테이프)은 눌림을 받지 않는다 — 아래 그림 칸 · 글이 누름 · 끌기 · 오른쪽 누름을 받게
          <Layer name="shapes" key={`shapes-${fontsVersion}`} listening={false}>
            {layers.dynamicShapes.map((shape) => (
              <DynamicShapeRenderer key={shape.id} shape={shape} colors={colors} />
            ))}
          </Layer>
        )}

        {/* Layer 4: Text Fields */}
        <Layer name="texts" key={`texts-${fontsVersion}`}>
          {layers.texts.map((textField) => (
            <TextFieldRenderer
              key={textField.id}
              field={textField}
              value={formData[textField.dataKey] || ''}
              colors={colors}
              isSelected={selectedTextId === textField.id}
              onClick={editable ? onTextClick : undefined}
              onDoubleClick={editable ? onTextDoubleClick : undefined}
            />
          ))}
        </Layer>

        {/* Layer 5: Overlays */}
        {layers.overlays && layers.overlays.length > 0 && (
          <Layer name="overlays" listening={false}>
            {layers.overlays.map((overlay) => (
              <OverlayImageRenderer key={overlay.id} overlay={overlay} />
            ))}
          </Layer>
        )}

        {/* 맨 위: 사용자가 붙인 스티커 — 틀의 도형 · 글 · 덧그림 위에 온다(화면 · 내보내기 같은 순서) */}
        {layers.stickers && layers.stickers.length > 0 && (
          <Layer name="stickers">
            {layers.stickers.map((sticker) => (
              <StickerRenderer
                key={sticker.id}
                sticker={sticker}
                isSelected={selectedStickerId === sticker.id}
                onClick={editable ? onStickerClick : undefined}
                onTransformEnd={onStickerTransformChange}
                editable={editable}
                handleSize={handleSize}
              />
            ))}
          </Layer>
        )}
      </Stage>
    )
  }
)

// Export
export default memo(TemplateRenderer)
export type { TemplateRendererProps }
