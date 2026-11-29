'use client'

import React, { useCallback, useRef, useState, useEffect, useId } from 'react'
import { useShallow } from 'zustand/react/shallow'
import {
  Type,
  Image as ImageIcon,
  Palette,
  Upload,
  X,
  ChevronDown,
  RotateCcw,
  FlipHorizontal,
  FlipVertical,
  Eraser,
  Sticker,
  Search,
  Trash2,
} from 'lucide-react'
import { PairDots } from '@/components/ui'
import { cn } from '@/lib/utils/cn'
import { useCanvasEditorStore } from '@/stores/canvasEditorStore'
import type { InputFieldConfig, ImageSlot, ColorConfig, SlotImageTransform, ImageFilters, TextEffects, TextField, StickerLayer } from '@/types/template'
import { ALL_STICKER_PACKS, searchStickers, type Sticker as StickerType } from '@/types/sticker'
import type { Character } from '@/types/database.types'
import {
  IMAGE_COMPRESSION_CONFIG,
  processImageFile,
  formatFileSize,
  isSupportedImageType,
} from '@/lib/utils/imageCompressor'
import {
  deleteEditorImage,
  uploadEditorImage,
} from '@/lib/supabase/storage'
// Sprint 33: 캐릭터 선택
import { CharacterSection } from './CharacterSelector'
// Sprint 34: 유저 스티커
import { UserStickerPanel } from '../stickers/UserStickerPanel'
// Sprint 36: 텍스트 스타일
import { TextStylePanel } from '../text/TextStylePanel'

// ============================================
// 겉 문법(패널 안 공용)
// ============================================

const fieldLabel = 'block text-[13px] font-bold text-ink-soft'
const fieldInput = cn(
  'w-full rounded-[14px] border-[1.5px] border-line bg-card px-3.5 text-base text-ink md:text-[15px]',
  'placeholder:text-ink-faint transition-colors hover:border-ink-faint focus:border-outline focus:outline-none'
)
/** 고르기 단추(눌림 상태 = 버터 스티커) */
const toggleOption = (on: boolean) =>
  cn(
    'flex h-11 items-center justify-center gap-1.5 rounded-full border-[1.5px] px-3.5 text-[13px] font-bold',
    'transition-[background-color,border-color,transform] duration-[80ms] ease-press active:translate-y-px',
    on
      ? 'border-outline bg-sticker-butter text-on-sticker'
      : 'border-line bg-card text-ink-soft hover:border-outline hover:text-ink'
  )
const rangeInput = 'h-6 w-full cursor-pointer accent-ink'

/** 영어(한글 없음) 라벨은 한국어 기본값으로 받친다 */
const HANGUL = /[가-힣]/
function koLabel(label: string | undefined, fallback: string): string {
  return label && HANGUL.test(label) ? label : fallback
}
function koPlaceholder(placeholder: string | undefined): string | undefined {
  return placeholder && HANGUL.test(placeholder) ? placeholder : undefined
}
const FIELD_FALLBACK: Record<string, string> = {
  image: '그림',
  textarea: '한마디',
  date: '날짜',
  select: '고르기',
  text: '글',
}

/** 칸의 이름 칸(`nameA` 꼴, 없으면 첫 글 칸) — 자캐를 고르면 여기에 이름이 들어간다 */
const nameFieldOf = (fields: InputFieldConfig[]) =>
  fields.find((f) => f.type === 'text' && /^name/i.test(f.key)) ?? fields.find((f) => f.type === 'text')

// ============================================
// 서브 컴포넌트
// ============================================

/**
 * 텍스트 입력 필드
 */
const TextInputField = React.forwardRef<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, {
  field: InputFieldConfig
  value: string
  onChange: (value: string) => void
}>(function TextInputField({ field, value, onChange }, ref) {
  const id = useId()
  const label = koLabel(field.label, FIELD_FALLBACK[field.type] ?? '글')
  const placeholder = koPlaceholder(field.placeholder)

  let control: React.ReactNode
  if (field.type === 'textarea') {
    control = (
      <textarea
        id={id}
        ref={ref as React.Ref<HTMLTextAreaElement>}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={3}
        className={cn(fieldInput, 'resize-none py-2.5 leading-relaxed')}
      />
    )
  } else if (field.type === 'date') {
    control = (
      <input
        id={id}
        ref={ref as React.Ref<HTMLInputElement>}
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(fieldInput, 'h-11')}
      />
    )
  } else if (field.type === 'select' && field.options) {
    control = (
      <select
        id={id}
        ref={ref as React.Ref<HTMLSelectElement>}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(fieldInput, 'h-11')}
      >
        <option value="">고르기</option>
        {field.options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    )
  } else {
    control = (
      <input
        id={id}
        ref={ref as React.Ref<HTMLInputElement>}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(fieldInput, 'h-11')}
      />
    )
  }

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={fieldLabel}>
        {label}
      </label>
      {control}
    </div>
  )
})

/**
 * 이미지 업로드 필드
 */
function ImageUploadField({
  field,
  imageUrl,
  onUpload,
  onRemove,
}: {
  field: InputFieldConfig
  imageUrl: string | null
  onUpload: (file: File) => void
  onRemove: () => void
}) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const label = koLabel(field.label, '그림')

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) {
        onUpload(file)
      }
      // 같은 파일 다시 선택 가능하도록
      e.target.value = ''
    },
    [onUpload]
  )

  // 드래그 앤 드롭 핸들러
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }, [])

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    // 형식 · 크기 검사와 안내는 onUpload 한 곳에서(여기서 조용히 거르지 않는다)
    const file = e.dataTransfer.files[0]
    if (file) onUpload(file)
  }, [onUpload])

  const openFileDialog = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const dropProps = {
    onDragOver: handleDragOver,
    onDragEnter: handleDragEnter,
    onDragLeave: handleDragLeave,
    onDrop: handleDrop,
  }

  return (
    <div className="space-y-1.5">
      <p className={fieldLabel}>{label}</p>

      {imageUrl ? (
        <div
          className={cn(
            'relative overflow-hidden rounded-[14px] border-[1.5px] bg-paper-sunk',
            isDragging ? 'border-outline' : 'border-line'
          )}
          {...dropProps}
        >
          <button
            type="button"
            onClick={openFileDialog}
            className="block w-full"
            aria-label={`${label} 바꾸기`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- blob/data URL 미리 보기 */}
            <img src={imageUrl} alt="" className="h-32 w-full object-contain" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            className="absolute right-1 top-1 flex size-11 items-center justify-center"
            aria-label={`${label} 그림 지우기`}
          >
            <span className="flex size-8 items-center justify-center rounded-full border-[1.5px] border-outline bg-card text-ink shadow-sticker-sm">
              <X className="size-4" aria-hidden="true" />
            </span>
          </button>
        </div>
      ) : (
        <div
          onClick={openFileDialog}
          {...dropProps}
          className={cn(
            'flex h-28 w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[14px] border-[1.5px] border-dashed',
            'text-[13px] font-bold transition-colors',
            isDragging
              ? 'border-outline bg-sticker-butter/40 text-ink'
              : 'border-ink-faint/60 bg-paper-sunk text-ink-soft hover:border-outline hover:text-ink'
          )}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              openFileDialog()
            }
          }}
          aria-label={`${label} 그림 올리기`}
        >
          <Upload className="size-5" aria-hidden="true" />
          <span>그림 올리기</span>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  )
}

/**
 * 색상 선택 필드
 */
function ColorPickerField({
  config,
  value,
  onChange,
}: {
  config: ColorConfig
  value: string
  onChange: (value: string) => void
}) {
  const id = useId()
  const label = koLabel(config.label, '색')
  // 버그 수정: 입력 중 타이핑 허용을 위한 로컬 상태 추가
  const [inputValue, setInputValue] = React.useState(value.toUpperCase())

  // 외부 value 변경 시 동기화
  React.useEffect(() => {
    setInputValue(value.toUpperCase())
  }, [value])

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const hex = e.target.value.toUpperCase()
    setInputValue(hex)

    // 유효한 Hex일 때만 상위에 전달
    if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
      onChange(hex)
    }
  }

  const handleBlur = () => {
    // 포커스 해제 시 유효하지 않으면 원래 값으로 복원
    if (!/^#[0-9A-Fa-f]{6}$/.test(inputValue)) {
      setInputValue(value.toUpperCase())
    }
  }

  return (
    <div className="grid grid-cols-[5.5rem_2.75rem_1fr] items-center gap-2">
      <label htmlFor={id} className={cn(fieldLabel, 'truncate')}>
        {label}
      </label>
      <input
        id={id}
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'size-11 cursor-pointer appearance-none overflow-hidden rounded-full border-[1.5px] border-outline bg-transparent p-0',
          '[&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:border-none [&::-moz-color-swatch]:border-none'
        )}
      />
      <input
        type="text"
        value={inputValue}
        onChange={handleTextChange}
        onBlur={handleBlur}
        maxLength={7}
        aria-label={`${label} 값`}
        className={cn(fieldInput, 'h-11 font-mono uppercase tabular-nums')}
      />
    </div>
  )
}

/**
 * Sprint 30: 텍스트 효과 패널
 */
function TextEffectsPanel({
  textField,
  onUpdateEffects,
  onClearEffects,
}: {
  textField: TextField
  onUpdateEffects: (effects: Partial<TextEffects>) => void
  onClearEffects: () => void
}) {
  const effects = textField.effects || {}

  // 그림자 토글
  const handleShadowToggle = () => {
    if (effects.shadow) {
      onUpdateEffects({ shadow: undefined })
    } else {
      onUpdateEffects({
        shadow: {
          color: '#000000',
          blur: 4,
          offsetX: 2,
          offsetY: 2,
        },
      })
    }
  }

  // 외곽선 토글
  const handleStrokeToggle = () => {
    if (effects.stroke) {
      onUpdateEffects({ stroke: undefined })
    } else {
      onUpdateEffects({
        stroke: {
          color: '#000000',
          width: 2,
        },
      })
    }
  }

  // 빛 번짐 토글
  const handleGlowToggle = () => {
    if (effects.glow) {
      onUpdateEffects({ glow: undefined })
    } else {
      onUpdateEffects({
        glow: {
          color: '#FFFFFF',
          blur: 8,
        },
      })
    }
  }

  const swatch = 'h-11 w-full cursor-pointer rounded-[14px] border-[1.5px] border-line bg-card p-1'
  const sub = 'space-y-2 border-t border-line pt-3'
  const subTitle = 'text-[12px] font-bold text-ink-faint'
  const small = 'text-[12px] text-ink-soft'

  return (
    <section className="space-y-3 rounded-[20px] border-[1.5px] border-line bg-card p-4" aria-label="글 효과">
      <div className="flex items-center justify-between">
        <h4 className="text-[14px] font-bold text-ink">글 효과</h4>
        {(effects.shadow || effects.stroke || effects.glow) && (
          <button
            type="button"
            onClick={onClearEffects}
            className="flex h-11 items-center gap-1 rounded-full px-2 text-[12px] font-bold text-ink-soft hover:bg-paper-sunk hover:text-ink md:h-9"
          >
            <Eraser className="size-3.5" aria-hidden="true" />
            초기화
          </button>
        )}
      </div>

      {/* 효과 토글 버튼들 */}
      <div className="grid grid-cols-3 gap-2">
        <button type="button" onClick={handleShadowToggle} aria-pressed={!!effects.shadow} className={toggleOption(!!effects.shadow)}>
          그림자
        </button>
        <button type="button" onClick={handleStrokeToggle} aria-pressed={!!effects.stroke} className={toggleOption(!!effects.stroke)}>
          외곽선
        </button>
        <button type="button" onClick={handleGlowToggle} aria-pressed={!!effects.glow} className={toggleOption(!!effects.glow)}>
          빛 번짐
        </button>
      </div>

      {/* 그림자 세부 설정 */}
      {effects.shadow && (
        <div className={sub}>
          <p className={subTitle}>그림자</p>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className={small}>색</span>
              <input
                type="color"
                value={effects.shadow.color}
                onChange={(e) =>
                  onUpdateEffects({
                    shadow: { ...effects.shadow!, color: e.target.value },
                  })
                }
                className={swatch}
              />
            </label>
            <label className="space-y-1">
              <span className={small}>흐림 {effects.shadow.blur}px</span>
              <input
                type="range"
                min="0"
                max="20"
                value={effects.shadow.blur}
                onChange={(e) =>
                  onUpdateEffects({
                    shadow: { ...effects.shadow!, blur: Number(e.target.value) },
                  })
                }
                className={rangeInput}
              />
            </label>
            <label className="space-y-1">
              <span className={small}>가로 {effects.shadow.offsetX}px</span>
              <input
                type="range"
                min="-20"
                max="20"
                value={effects.shadow.offsetX}
                onChange={(e) =>
                  onUpdateEffects({
                    shadow: { ...effects.shadow!, offsetX: Number(e.target.value) },
                  })
                }
                className={rangeInput}
              />
            </label>
            <label className="space-y-1">
              <span className={small}>세로 {effects.shadow.offsetY}px</span>
              <input
                type="range"
                min="-20"
                max="20"
                value={effects.shadow.offsetY}
                onChange={(e) =>
                  onUpdateEffects({
                    shadow: { ...effects.shadow!, offsetY: Number(e.target.value) },
                  })
                }
                className={rangeInput}
              />
            </label>
          </div>
        </div>
      )}

      {/* 외곽선 세부 설정 */}
      {effects.stroke && (
        <div className={sub}>
          <p className={subTitle}>외곽선</p>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className={small}>색</span>
              <input
                type="color"
                value={typeof effects.stroke.color === 'string' ? effects.stroke.color : '#000000'}
                onChange={(e) =>
                  onUpdateEffects({
                    stroke: { ...effects.stroke!, color: e.target.value },
                  })
                }
                className={swatch}
              />
            </label>
            <label className="space-y-1">
              <span className={small}>두께 {effects.stroke.width}px</span>
              <input
                type="range"
                min="1"
                max="10"
                value={effects.stroke.width}
                onChange={(e) =>
                  onUpdateEffects({
                    stroke: { ...effects.stroke!, width: Number(e.target.value) },
                  })
                }
                className={rangeInput}
              />
            </label>
          </div>
        </div>
      )}

      {/* 빛 번짐 세부 설정 */}
      {effects.glow && (
        <div className={sub}>
          <p className={subTitle}>빛 번짐</p>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className={small}>색</span>
              <input
                type="color"
                value={typeof effects.glow.color === 'string' ? effects.glow.color : '#FFFFFF'}
                onChange={(e) =>
                  onUpdateEffects({
                    glow: { ...effects.glow!, color: e.target.value },
                  })
                }
                className={swatch}
              />
            </label>
            <label className="space-y-1">
              <span className={small}>흐림 {effects.glow.blur}px</span>
              <input
                type="range"
                min="1"
                max="30"
                value={effects.glow.blur}
                onChange={(e) =>
                  onUpdateEffects({
                    glow: { ...effects.glow!, blur: Number(e.target.value) },
                  })
                }
                className={rangeInput}
              />
            </label>
          </div>
        </div>
      )}
    </section>
  )
}

/**
 * 슬롯별 입력 그룹
 */
const SlotInputGroup = React.forwardRef<HTMLDivElement, {
  slot: ImageSlot
  /** 0번 칸 = A(분홍) · 나머지 = B(민트) */
  zone: 'A' | 'B'
  fields: InputFieldConfig[]
  formData: Record<string, string | undefined>
  imageUrl: string | null
  onFieldChange: (key: string, value: string) => void
  onImageUpload: (file: File) => void
  onImageRemove: () => void
  onResetTransform?: () => void
  hasTransform?: boolean
  isExpanded: boolean
  onToggle: () => void
  isSelected?: boolean
  // Sprint 29: 이미지 편집 강화
  slotTransform?: SlotImageTransform
  onFlipX?: () => void
  onFlipY?: () => void
  onOpacityChange?: (opacity: number) => void
  onFiltersChange?: (filters: Partial<ImageFilters>) => void
}>(function SlotInputGroup({
  slot,
  zone,
  fields,
  formData,
  imageUrl,
  onFieldChange,
  onImageUpload,
  onImageRemove,
  onResetTransform,
  hasTransform,
  isExpanded,
  onToggle,
  isSelected,
  slotTransform,
  onFlipX,
  onFlipY,
  onOpacityChange,
  onFiltersChange,
}, ref) {
  const imageField = fields.find((f) => f.type === 'image')
  const textFields = fields.filter((f) => f.type !== 'image')
  const name = koLabel(slot.name, `${zone}칸 자캐`)
  const small = 'flex items-center justify-between text-[12px] font-bold text-ink-soft'

  return (
    <div
      ref={ref}
      className={cn(
        'overflow-hidden rounded-[20px] border-[1.5px] bg-card transition-colors',
        isSelected ? 'border-outline' : 'border-line'
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex h-12 w-full items-center gap-2.5 px-4 text-left"
        aria-expanded={isExpanded}
        aria-controls={`slot-content-${slot.id}`}
      >
        <span
          className={cn(
            'flex size-6 shrink-0 items-center justify-center rounded-full border-[1.5px] border-outline text-[11px] font-extrabold text-on-sticker',
            zone === 'A' ? 'bg-sticker-pink' : 'bg-sticker-mint'
          )}
          aria-hidden="true"
        >
          {zone}
        </span>
        <span className="min-w-0 flex-1 truncate text-[15px] font-bold text-ink">{name}</span>
        <ChevronDown
          className={cn('size-4 text-ink-faint transition-transform duration-150', !isExpanded && '-rotate-90')}
          aria-hidden="true"
        />
      </button>

      {isExpanded && (
        <div id={`slot-content-${slot.id}`} className="space-y-4 px-4 pb-4">
          {imageField && (
            <ImageUploadField
              field={imageField}
              imageUrl={imageUrl}
              onUpload={onImageUpload}
              onRemove={onImageRemove}
            />
          )}

          {/* Sprint 29: 이미지 편집 강화 */}
          {imageUrl && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onFlipX}
                  aria-pressed={!!slotTransform?.flipX}
                  className={toggleOption(!!slotTransform?.flipX)}
                  title="좌우 반전"
                >
                  <FlipHorizontal className="size-4" aria-hidden="true" />
                  좌우
                </button>
                <button
                  type="button"
                  onClick={onFlipY}
                  aria-pressed={!!slotTransform?.flipY}
                  className={toggleOption(!!slotTransform?.flipY)}
                  title="상하 반전"
                >
                  <FlipVertical className="size-4" aria-hidden="true" />
                  상하
                </button>
                <button
                  type="button"
                  onClick={() => onFiltersChange?.({ grayscale: !slotTransform?.filters?.grayscale })}
                  aria-pressed={!!slotTransform?.filters?.grayscale}
                  className={toggleOption(!!slotTransform?.filters?.grayscale)}
                >
                  흑백
                </button>
                <button
                  type="button"
                  onClick={() => onFiltersChange?.({ sepia: !slotTransform?.filters?.sepia })}
                  aria-pressed={!!slotTransform?.filters?.sepia}
                  className={toggleOption(!!slotTransform?.filters?.sepia)}
                >
                  세피아
                </button>
              </div>

              <label className="block space-y-1">
                <span className={small}>
                  투명도
                  <span className="tabular-nums">{Math.round((slotTransform?.opacity ?? 1) * 100)}%</span>
                </span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={Math.round((slotTransform?.opacity ?? 1) * 100)}
                  onChange={(e) => onOpacityChange?.(Number(e.target.value) / 100)}
                  className={rangeInput}
                />
              </label>
              <label className="block space-y-1">
                <span className={small}>
                  밝기
                  <span className="tabular-nums">{slotTransform?.filters?.brightness ?? 0}</span>
                </span>
                <input
                  type="range"
                  min="-100"
                  max="100"
                  value={slotTransform?.filters?.brightness ?? 0}
                  onChange={(e) => onFiltersChange?.({ brightness: Number(e.target.value) })}
                  className={rangeInput}
                />
              </label>
              <label className="block space-y-1">
                <span className={small}>
                  대비
                  <span className="tabular-nums">{slotTransform?.filters?.contrast ?? 0}</span>
                </span>
                <input
                  type="range"
                  min="-100"
                  max="100"
                  value={slotTransform?.filters?.contrast ?? 0}
                  onChange={(e) => onFiltersChange?.({ contrast: Number(e.target.value) })}
                  className={rangeInput}
                />
              </label>

              {/* 그림 되돌리기 — 자리뿐 아니라 크기 · 돌림 · 뒤집기 · 보정까지 처음으로 */}
              {hasTransform && onResetTransform && (
                <button type="button" onClick={onResetTransform} className={cn(toggleOption(false), 'w-full')}>
                  <RotateCcw className="size-4" aria-hidden="true" />
                  처음대로
                </button>
              )}
            </div>
          )}

          {textFields.map((field) => (
            <TextInputField
              key={field.key}
              field={field}
              value={formData[field.key] || ''}
              onChange={(value) => onFieldChange(field.key, value)}
            />
          ))}
        </div>
      )}
    </div>
  )
})

/**
 * Sprint 31: 스티커 패널
 * Sprint 34: 유저 스티커 업로드 기능 추가
 *
 * 탭 구조:
 * - 내 스티커: 유저가 업로드한 스티커
 * - 스티커 팩: 기본 제공 스티커 팩
 */
type StickerTabType = 'my' | 'packs'

function StickerPanel({
  onAddSticker,
  stickers,
  selectedStickerId,
  onSelectSticker,
  onRemoveSticker,
}: {
  onAddSticker: (sticker: StickerType) => void
  stickers: StickerLayer[]
  selectedStickerId: string | null
  onSelectSticker: (id: string | null) => void
  onRemoveSticker: (id: string) => void
}) {
  const [activeTab, setActiveTab] = useState<StickerTabType>('my')
  const [searchQuery, setSearchQuery] = useState('')
  const [activePack, setActivePack] = useState<string>(ALL_STICKER_PACKS[0]?.id || '')

  const currentPack = ALL_STICKER_PACKS.find((p) => p.id === activePack)
  const searchResults = searchQuery.trim() ? searchStickers(searchQuery) : []

  const displayStickers = searchQuery.trim()
    ? searchResults
    : currentPack?.stickers || []

  const segment = (on: boolean) =>
    cn(
      'flex h-10 items-center justify-center rounded-full text-[13px] font-bold transition-colors duration-[80ms]',
      on ? 'border-[1.5px] border-outline bg-card text-ink' : 'text-ink-soft hover:text-ink'
    )

  return (
    <div className="space-y-4">
      {/* 메인 탭: 내 스티커 / 스티커 팩 */}
      <div className="grid grid-cols-2 gap-1 rounded-full bg-paper-sunk p-1" role="tablist" aria-label="스티커 종류">
        <button
          type="button"
          onClick={() => setActiveTab('my')}
          className={segment(activeTab === 'my')}
          aria-selected={activeTab === 'my'}
          role="tab"
        >
          내 스티커
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('packs')}
          className={segment(activeTab === 'packs')}
          aria-selected={activeTab === 'packs'}
          role="tab"
        >
          스티커 팩
        </button>
      </div>

      {/* 내 스티커 탭 */}
      {activeTab === 'my' && (
        <UserStickerPanel
          onAddToCanvas={onAddSticker}
          isPremium={false} // TODO: 프리미엄 상태 연동
        />
      )}

      {/* 스티커 팩 탭 */}
      {activeTab === 'packs' && (
        <>
          {/* 검색 */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-faint" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="스티커 찾기"
              className={cn(fieldInput, 'h-11 pl-10')}
              aria-label="스티커 검색"
            />
          </div>

          {/* 팩 선택 탭 */}
          {!searchQuery.trim() && (
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="스티커 팩">
              {ALL_STICKER_PACKS.map((pack) => (
                <button
                  type="button"
                  key={pack.id}
                  onClick={() => setActivePack(pack.id)}
                  className={cn(toggleOption(activePack === pack.id), 'shrink-0 whitespace-nowrap md:h-9')}
                  role="tab"
                  aria-selected={activePack === pack.id}
                >
                  {pack.name}
                </button>
              ))}
            </div>
          )}

          {/* 스티커 그리드 */}
          {displayStickers.length > 0 ? (
            <div className="grid grid-cols-4 gap-2">
              {displayStickers.map((sticker) => (
                <button
                  type="button"
                  key={sticker.id}
                  onClick={() => onAddSticker(sticker)}
                  className={cn(
                    'aspect-square overflow-hidden rounded-[14px] border-[1.5px] border-line bg-card p-1.5',
                    'transition-[border-color,transform] duration-[80ms] ease-press hover:border-outline active:translate-y-px'
                  )}
                  title={sticker.tags.join(', ')}
                  aria-label={`${sticker.tags[0] || '스티커'} 스티커 추가`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- 정적 스티커 그림 */}
                  <img
                    src={sticker.thumbnailUrl || sticker.imageUrl}
                    alt=""
                    className="size-full object-contain"
                    loading="lazy"
                  />
                </button>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-[14px] text-ink-soft">
              {searchQuery.trim() ? '찾는 스티커가 없어요' : '스티커가 없어요'}
            </p>
          )}
        </>
      )}

      {/* 배치된 스티커 목록 */}
      {stickers.length > 0 && (
        <div className="space-y-2 border-t border-line pt-4">
          <h4 className="text-[12px] font-bold text-ink-faint">
            붙인 스티커 {stickers.length}
          </h4>
          <div className="max-h-48 space-y-2 overflow-y-auto">
            {stickers.map((sticker, index) => (
              <div
                key={sticker.id}
                aria-label={`붙인 스티커 ${index + 1}`}
                className={cn(
                  'flex cursor-pointer items-center justify-between rounded-[14px] border-[1.5px] bg-card py-1 pl-2 pr-1 transition-colors',
                  selectedStickerId === sticker.id ? 'border-outline' : 'border-line hover:border-ink-faint'
                )}
                onClick={() => onSelectSticker(sticker.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    onSelectSticker(sticker.id)
                  }
                }}
                aria-pressed={selectedStickerId === sticker.id}
              >
                <div className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element -- 붙인 스티커 미리 보기 */}
                  <img
                    src={sticker.imageUrl}
                    alt=""
                    className="size-9 object-contain"
                  />
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onRemoveSticker(sticker.id)
                  }}
                  className="flex size-11 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-paper-sunk hover:text-error-dark"
                  title="스티커 지우기"
                  aria-label="스티커 지우기"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================
// 메인 사이드바 컴포넌트
// ============================================

type Tab = 'slots' | 'general' | 'colors' | 'stickers'

const TABS: { id: Tab; label: string; icon: typeof ImageIcon }[] = [
  { id: 'slots', label: '자캐', icon: ImageIcon },
  { id: 'general', label: '글', icon: Type },
  { id: 'stickers', label: '스티커', icon: Sticker }, // Sprint 31
  { id: 'colors', label: '색', icon: Palette },
]

const isMobileViewport = () =>
  typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches

export interface EditorAssetContext {
  userId: string
  documentId: string
}

interface EditorSidebarProps {
  /** 모바일 패널 열림(데스크톱은 늘 보임) */
  isOpen?: boolean
  onOpenChange?: (open: boolean) => void
  assetContext?: EditorAssetContext
  onAssetError?: (error: Error) => void
}

/**
 * 편집 패널 — 한 벌만 마운트한다.
 * 데스크톱: 오른쪽 패널(위 탭 4칸). 모바일: 아래 도구 줄 4칸 + 그 위로 열리는 패널(화면 절반까지).
 */
export default function EditorSidebar({
  isOpen = true,
  onOpenChange,
  assetContext,
  onAssetError,
}: EditorSidebarProps) {
  const {
    templateConfig,
    formData,
    images,
    colors,
    slotTransforms,
    selectedSlotId,
    selectedTextId,
    selectedStickerId, // Sprint 31
    selectionNonce,
    documentGeneration,
    updateFormField,
    updateImage,
    updateColor,
    resetSlotTransform,
    toggleFlipX,
    toggleFlipY,
    setImageOpacity,
    setImageFilters,
    // Sprint 30: 텍스트 효과
    updateTextEffects,
    updateTextStyle,
    clearTextEffects,
    // Sprint 31: 스티커
    addSticker,
    removeSticker,
    selectSticker,
  } = useCanvasEditorStore(
    useShallow((state) => ({
      templateConfig: state.templateConfig,
      formData: state.formData,
      images: state.images,
      colors: state.colors,
      slotTransforms: state.slotTransforms,
      selectedSlotId: state.selectedSlotId,
      selectedTextId: state.selectedTextId,
      selectedStickerId: state.selectedStickerId,
      selectionNonce: state.selectionNonce,
      documentGeneration: state.documentGeneration,
      updateFormField: state.updateFormField,
      updateImage: state.updateImage,
      updateColor: state.updateColor,
      resetSlotTransform: state.resetSlotTransform,
      toggleFlipX: state.toggleFlipX,
      toggleFlipY: state.toggleFlipY,
      setImageOpacity: state.setImageOpacity,
      setImageFilters: state.setImageFilters,
      updateTextEffects: state.updateTextEffects,
      updateTextStyle: state.updateTextStyle,
      clearTextEffects: state.clearTextEffects,
      addSticker: state.addSticker,
      removeSticker: state.removeSticker,
      selectSticker: state.selectSticker,
    }))
  )

  const [activeTab, setActiveTab] = useState<Tab>('slots')
  const [expandedSlots, setExpandedSlots] = useState<Set<string>>(new Set())
  const assetUserId = assetContext?.userId
  const assetDocumentId = assetContext?.documentId

  // 슬롯 섹션 refs
  const slotRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const isMountedRef = useRef(false)
  const activeDocumentGenerationRef = useRef(documentGeneration)
  const activeAssetContextRef = useRef<EditorAssetContext | undefined>(
    assetUserId !== undefined && assetDocumentId !== undefined
      ? { userId: assetUserId, documentId: assetDocumentId }
      : undefined
  )
  const uploadSequenceRef = useRef(0)
  const latestUploadBySlotRef = useRef<Map<string, number>>(new Map())

  useEffect(() => {
    const uploads = latestUploadBySlotRef.current
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      uploads.clear()
    }
  }, [])

  // 템플릿 로드/복구/전체 초기화는 같은 id를 재사용할 수 있으므로
  // store의 문서 세대로 이전 비동기 이미지 처리를 모두 무효화한다.
  useEffect(() => {
    if (activeDocumentGenerationRef.current !== documentGeneration) {
      activeDocumentGenerationRef.current = documentGeneration
      latestUploadBySlotRef.current.clear()
    }
  }, [documentGeneration])

  // 로그인/문서 범위가 바뀌면 이전 범위에서 진행 중이던 업로드도 stale 처리한다.
  useEffect(() => {
    const previous = activeAssetContextRef.current
    if (
      previous?.userId !== assetUserId ||
      previous?.documentId !== assetDocumentId
    ) {
      activeAssetContextRef.current =
        assetUserId !== undefined && assetDocumentId !== undefined
          ? { userId: assetUserId, documentId: assetDocumentId }
          : undefined
      latestUploadBySlotRef.current.clear()
    }
  }, [assetDocumentId, assetUserId])

  // 버그 수정: 템플릿 변경 시 expandedSlots 동기화
  // 틀이 바뀔 때만(칸 목록 기준) — 글 꾸미기 · 스티커처럼 templateConfig 가 바뀔 때마다 접어 둔 칸이 다시 펼쳐지지 않게
  const slotIdsKey = templateConfig?.layers.slots.map((s) => s.id).join('|') ?? ''
  useEffect(() => {
    if (slotIdsKey) setExpandedSlots(new Set(slotIdsKey.split('|')))
  }, [slotIdsKey])

  // 슬롯을 누를 때만(같은 칸을 다시 눌러도 selectionNonce 로) 자동 탭 전환 및 스크롤. 틀 내용 변경 — 스티커 붙이기 등 — 에는 반응하지 않는다
  useEffect(() => {
    if (selectedSlotId && useCanvasEditorStore.getState().templateConfig) {
      // 슬롯 탭으로 전환
      setActiveTab('slots')

      // 해당 슬롯 펼치기
      setExpandedSlots((prev) => {
        const next = new Set(prev)
        next.add(selectedSlotId)
        return next
      })

      // 약간의 딜레이 후 스크롤 (DOM 업데이트 대기)
      setTimeout(() => {
        const slotElement = slotRefs.current[selectedSlotId]
        if (slotElement) {
          slotElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      }, 100)
    }
  }, [selectedSlotId, selectionNonce])

  // 글을 누를 때만(다시 눌러도 selectionNonce 로) 해당 필드로 스크롤. 글 꾸미기로 templateConfig 가 바뀔 때는 그대로
  useEffect(() => {
    const templateConfig = useCanvasEditorStore.getState().templateConfig
    if (selectedTextId && templateConfig) {
      // 텍스트 ID로 입력 필드 찾기 (textId는 보통 field.key와 매핑됨)
      const field = templateConfig.inputFields.find(f => f.key === selectedTextId)

      if (field) {
        if (field.slotId) {
          // 슬롯에 속한 필드면 슬롯 탭으로 이동
          setActiveTab('slots')
          setExpandedSlots((prev) => {
            const next = new Set(prev)
            next.add(field.slotId!)
            return next
          })

          setTimeout(() => {
            const slotElement = slotRefs.current[field.slotId!]
            if (slotElement) {
              slotElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }
          }, 100)
        } else {
          // 일반 텍스트 필드면 텍스트 탭으로 이동
          setActiveTab('general')
        }
      }
    }
  }, [selectedTextId, selectionNonce])

  const revokeBlobUrl = useCallback((url: string) => {
    if (!url.startsWith('blob:')) return
    try {
      URL.revokeObjectURL(url)
    } catch {
      // 이미 해제됐거나 브라우저가 URL 해제를 거부한 경우 무시한다.
    }
  }, [])

  const isLatestUpload = useCallback(
    (dataKey: string, requestId: number, documentGeneration: number) =>
      isMountedRef.current &&
      activeDocumentGenerationRef.current === documentGeneration &&
      latestUploadBySlotRef.current.get(dataKey) === requestId,
    []
  )

  const handleImageUpload = useCallback(
    (dataKey: string, slotId: string) => async (file: File) => {
      const requestId = ++uploadSequenceRef.current
      const requestDocumentGeneration = activeDocumentGenerationRef.current
      const requestAssetContext = activeAssetContextRef.current
      latestUploadBySlotRef.current.set(dataKey, requestId)
      let processedBlobUrl: string | null = null

      // 지원되는 형식과 원본 크기를 디코딩 전에 확인하고, 거절하면 안내한다(파일 고르기 · 끌어다 놓기 · 자캐 그림 공통).
      let rejection: string | null = null
      if (!isSupportedImageType(file)) {
        rejection = '지원하지 않는 그림 형식이에요'
      } else if (file.size > IMAGE_COMPRESSION_CONFIG.maxSourceFileSize) {
        rejection = `${IMAGE_COMPRESSION_CONFIG.maxSourceFileSize / 1024 / 1024}MB보다 큰 그림은 올릴 수 없어요`
      }
      if (rejection) {
        latestUploadBySlotRef.current.delete(dataKey)
        onAssetError?.(new Error(rejection))
        return
      }

      try {
        // 기존 이미지는 새 결과가 성공하고 최신 요청임이 확인될 때까지 유지한다.
        const result = await processImageFile(file)
        processedBlobUrl = result.url

        if (!isLatestUpload(dataKey, requestId, requestDocumentGeneration)) {
          revokeBlobUrl(result.url)
          return
        }

        // 압축 결과 로깅 (개발용)
        if (result.compressionRatio < 1) {
          console.log(
            `이미지 압축: ${formatFileSize(result.originalSize)} → ${formatFileSize(result.compressedSize)} (${Math.round(result.compressionRatio * 100)}%)`
          )
        }

        if (requestAssetContext) {
          const uploaded = await uploadEditorImage(
            requestAssetContext.userId,
            requestAssetContext.documentId,
            slotId,
            result.blob
          )

          if (!isLatestUpload(dataKey, requestId, requestDocumentGeneration)) {
            revokeBlobUrl(result.url)
            processedBlobUrl = null
            if (uploaded.path) {
              await deleteEditorImage(uploaded.path)
            }
            return
          }

          // 영속 URL만 store/history/Yjs에 들어가도록 로컬 미리보기 URL은 즉시 해제한다.
          revokeBlobUrl(result.url)
          processedBlobUrl = null

          if (uploaded.error || !uploaded.url || !uploaded.path) {
            if (uploaded.path) await deleteEditorImage(uploaded.path)
            const uploadError =
              uploaded.error || new Error('그림을 올리지 못했어요. 다시 시도해 주세요')
            console.error('에디터 이미지 업로드 실패:', uploadError)
            onAssetError?.(uploadError)
            latestUploadBySlotRef.current.delete(dataKey)
            return
          }

          updateImage(dataKey, uploaded.url)
          latestUploadBySlotRef.current.delete(dataKey)
          return
        }

        updateImage(dataKey, result.url)
        processedBlobUrl = null
        latestUploadBySlotRef.current.delete(dataKey)
      } catch (error) {
        if (processedBlobUrl) {
          revokeBlobUrl(processedBlobUrl)
          processedBlobUrl = null
        }

        if (!isLatestUpload(dataKey, requestId, requestDocumentGeneration)) {
          return
        }

        console.error('이미지 처리 실패:', error)
        if (requestAssetContext) {
          const uploadError =
            error instanceof Error
              ? error
              : new Error('그림을 올리지 못했어요. 다시 시도해 주세요')
          onAssetError?.(uploadError)
          latestUploadBySlotRef.current.delete(dataKey)
          return
        }

        // 지원 브라우저 차이 등 압축 실패 시, 이미 크기 검사를 통과한 원본만 사용한다.
        const url = URL.createObjectURL(file)
        updateImage(dataKey, url)
        latestUploadBySlotRef.current.delete(dataKey)
      }
    },
    [
      isLatestUpload,
      onAssetError,
      revokeBlobUrl,
      updateImage,
    ]
  )

  // 자캐 고르기: 그 칸의 이름 · 칸 색(A = primaryColor · B = secondaryColor) · 그림을 채운다. 그림은 올리기와 같은 길로.
  const handlePickCharacter = useCallback(
    async (slotIndex: number, character: Character) => {
      const config = useCanvasEditorStore.getState().templateConfig
      const slot = config?.layers.slots[slotIndex]
      if (!config || !slot) return

      const nameField = nameFieldOf(config.inputFields.filter((f) => f.slotId === slot.id))
      if (nameField) updateFormField(nameField.key, character.name)

      const colorKey = slotIndex === 0 ? 'primaryColor' : 'secondaryColor'
      const color = (character.metadata as { mainColor?: string } | null)?.mainColor || character.color
      if (color && config.colors.some((c) => c.key === colorKey)) updateColor(colorKey, color)

      if (!character.avatar_url) return
      try {
        const blob = await (await fetch(character.avatar_url)).blob()
        await handleImageUpload(slot.dataKey, slot.id)(
          new File([blob], `${character.name}.${blob.type.split('/')[1] || 'png'}`, { type: blob.type })
        )
      } catch {
        onAssetError?.(new Error('자캐 그림을 불러오지 못했어요'))
      }
    },
    [handleImageUpload, onAssetError, updateColor, updateFormField]
  )

  const handleImageRemove = useCallback(
    (dataKey: string) => () => {
      // 제거는 진행 중 업로드보다 최신 사용자 의도이므로 해당 결과를 무효화한다.
      latestUploadBySlotRef.current.delete(dataKey)
      updateImage(dataKey, null)
    },
    [updateImage]
  )

  const handleAddSticker = useCallback(
    async (sticker: StickerType) => {
      const requestGeneration = activeDocumentGenerationRef.current
      const requestAssetContext = activeAssetContextRef.current
      let imageUrl = sticker.imageUrl
      let uploadedPath: string | null = null

      try {
        if (
          requestAssetContext &&
          (imageUrl.startsWith('blob:') || imageUrl.startsWith('data:'))
        ) {
          const response = await fetch(imageUrl)
          if (!response.ok) {
            throw new Error('스티커를 넣지 못했어요. 다시 시도해 주세요')
          }

          const uploaded = await uploadEditorImage(
            requestAssetContext.userId,
            requestAssetContext.documentId,
            `sticker-${sticker.id}`,
            await response.blob()
          )
          uploadedPath = uploaded.path
          if (uploaded.error || !uploaded.url || !uploaded.path) {
            if (uploaded.path) await deleteEditorImage(uploaded.path)
            throw (
              uploaded.error ||
              new Error('스티커를 넣지 못했어요. 다시 시도해 주세요')
            )
          }
          imageUrl = uploaded.url
        } else if (imageUrl.startsWith('blob:')) {
          // 보관함의 주소를 같이 쓰면 보관함에서 지울 때 캔버스에 붙인 그림까지 죽는다(저장도 깨진다).
          // 캔버스 몫을 따로 만든다 — 이 주소의 수명은 스토어가 맡는다(revokeUnreferencedBlobUrls).
          imageUrl = URL.createObjectURL(await (await fetch(imageUrl)).blob())
        }

        const activeAssetContext = activeAssetContextRef.current
        const activeConfig = useCanvasEditorStore.getState().templateConfig
        const isCurrent =
          isMountedRef.current &&
          activeDocumentGenerationRef.current === requestGeneration &&
          activeAssetContext?.userId === requestAssetContext?.userId &&
          activeAssetContext?.documentId === requestAssetContext?.documentId

        if (!isCurrent || !activeConfig) {
          if (uploadedPath) await deleteEditorImage(uploadedPath)
          else if (imageUrl !== sticker.imageUrl) URL.revokeObjectURL(imageUrl)
          return
        }

        // 연달아 붙이면 한가운데에 겹쳐 앞의 것이 가려진다 → 조금씩 비껴 놓는다(여섯 장마다 제자리로)
        const shift = ((activeConfig.layers.stickers?.length ?? 0) % 6) * 28
        const newSticker: StickerLayer = {
          id: `sticker-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
          stickerId: sticker.id,
          imageUrl,
          transform: {
            x: activeConfig.canvas.width / 2 - sticker.defaultSize.width / 2 + shift,
            y: activeConfig.canvas.height / 2 - sticker.defaultSize.height / 2 + shift,
            width: sticker.defaultSize.width,
            height: sticker.defaultSize.height,
            rotation: 0,
          },
          opacity: 1,
          flipX: false,
          flipY: false,
        }
        addSticker(newSticker)
      } catch (stickerError) {
        console.error('개인 스티커 추가 실패:', stickerError)
        onAssetError?.(
          stickerError instanceof Error
            ? stickerError
            : new Error('스티커를 넣지 못했어요. 다시 시도해 주세요')
        )
      }
    },
    [addSticker, onAssetError]
  )

  // 도구 줄 · 탭: 데스크톱은 탭만 바꾸고, 모바일은 패널을 열거나(같은 탭을 다시 누르면) 닫는다.
  const handleTabClick = (tab: Tab) => {
    if (isMobileViewport()) {
      onOpenChange?.(!(isOpen && activeTab === tab))
    }
    setActiveTab(tab)
  }

  if (!templateConfig) {
    return (
      <aside
        className="flex h-16 shrink-0 items-center justify-center border-t border-line bg-paper md:h-auto md:w-[340px] md:border-l md:border-t-0"
        aria-label="고치기 패널"
      >
        <PairDots label="패널 불러오는 중" />
      </aside>
    )
  }

  const { layers, inputFields, colors: colorConfigs } = templateConfig

  // 슬롯별로 입력 필드 그룹화
  const slotFieldGroups = layers.slots.map((slot) => ({
    slot,
    fields: inputFields.filter((f) => f.slotId === slot.id),
  }))

  // 슬롯에 속하지 않은 일반 필드
  const generalFields = inputFields.filter(
    (f) => !f.slotId && f.type !== 'color'
  )

  const characterSlots = slotFieldGroups.map(({ fields }, index) => {
    const nameKey = nameFieldOf(fields)?.key
    return { zone: index === 0 ? ('A' as const) : ('B' as const), pickedName: nameKey ? formData[nameKey] : undefined }
  })
  const pickCharacter = (index: number, character: Character) => void handlePickCharacter(index, character)

  const toggleSlotExpand = (slotId: string) => {
    setExpandedSlots((prev) => {
      const next = new Set(prev)
      if (next.has(slotId)) {
        next.delete(slotId)
      } else {
        next.add(slotId)
      }
      return next
    })
  }

  const activeLabel = TABS.find((t) => t.id === activeTab)?.label

  return (
    <aside
      id="editor-sidebar"
      className={cn(
        'flex shrink-0 flex-col-reverse border-t border-line bg-paper',
        'md:w-[340px] md:flex-col md:border-l md:border-t-0'
      )}
      aria-label="고치기 패널"
    >
      {/* 탭 — 모바일은 화면 아래 도구 줄, 데스크톱은 패널 머리 */}
      <div
        className="grid shrink-0 grid-cols-4 px-1 pb-[env(safe-area-inset-bottom)] md:gap-1 md:border-b md:border-line md:p-3"
        role="tablist"
        aria-label="고치기 메뉴"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          const isLit = isActive && isOpen
          return (
            <button
              type="button"
              key={tab.id}
              onClick={() => handleTabClick(tab.id)}
              className={cn(
                'group flex h-16 flex-col items-center justify-center gap-1 text-[12px] font-bold',
                'md:h-10 md:flex-row md:gap-1.5 md:rounded-full md:border-[1.5px] md:text-[13px]',
                'transition-[color,background-color,border-color] duration-[80ms]',
                isLit ? 'text-ink' : 'text-ink-soft hover:text-ink',
                isActive
                  ? 'md:border-outline md:bg-card md:text-ink'
                  : 'md:border-transparent md:hover:bg-paper-sunk'
              )}
              role="tab"
              aria-selected={isActive}
              aria-controls={`tabpanel-${tab.id}`}
              aria-expanded={isOpen}
              id={`tab-${tab.id}`}
            >
              <span
                className={cn(
                  'flex h-7 w-12 items-center justify-center rounded-full border-[1.5px] transition-[background-color,border-color] duration-[80ms]',
                  'md:h-auto md:w-auto md:border-0 md:bg-transparent',
                  isLit ? 'border-outline bg-sticker-pink text-on-sticker' : 'border-transparent'
                )}
                aria-hidden="true"
              >
                <Icon className="size-[18px] md:size-4" />
              </span>
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* 탭 내용 — 모바일은 열렸을 때만(화면 절반까지), 데스크톱은 늘 */}
      <div
        className={cn(
          'min-h-0 flex-col md:flex md:flex-1',
          // 캔버스 줄(머리 56 · 알약 줄 57 · 도구 줄 64 · 1000px 틀의 최소 25% 250 + 여백 32 ≈ 490)을 남기고 화면 절반까지
          isOpen ? 'flex max-h-[min(50dvh,calc(100dvh-490px))] md:max-h-none' : 'hidden'
        )}
      >
        <div className="flex h-12 shrink-0 items-center justify-between pl-4 pr-1 md:hidden">
          <p className="text-[15px] font-bold text-ink">{activeLabel}</p>
          <button
            type="button"
            onClick={() => onOpenChange?.(false)}
            className="flex size-11 items-center justify-center rounded-full text-ink-soft hover:bg-paper-sunk hover:text-ink"
            aria-label="고치기 패널 닫기"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 md:pt-4">
          {/* 슬롯(캐릭터) 탭 */}
          {activeTab === 'slots' && (
            <div
              className="space-y-3"
              role="tabpanel"
              id="tabpanel-slots"
              aria-labelledby="tab-slots"
              data-tour="slot-panel"
            >
              {/* Sprint 33: 캐릭터 선택 섹션 */}
              <CharacterSection className="pb-1" slots={characterSlots} onPick={pickCharacter} />

              {slotFieldGroups.map(({ slot, fields }, index) => {
                const slotTransform = slotTransforms[slot.id]
                const hasTransform = slotTransform && (
                  slotTransform.x !== 0 ||
                  slotTransform.y !== 0 ||
                  slotTransform.scale !== 1 ||
                  slotTransform.rotation !== 0
                )
                return (
                  <SlotInputGroup
                    key={slot.id}
                    ref={(el) => { slotRefs.current[slot.id] = el }}
                    slot={slot}
                    zone={index === 0 ? 'A' : 'B'}
                    fields={fields}
                    formData={formData}
                    imageUrl={images[slot.dataKey] || null}
                    onFieldChange={updateFormField}
                    onImageUpload={handleImageUpload(slot.dataKey, slot.id)}
                    onImageRemove={handleImageRemove(slot.dataKey)}
                    onResetTransform={() => resetSlotTransform(slot.id)}
                    hasTransform={hasTransform}
                    isExpanded={expandedSlots.has(slot.id)}
                    onToggle={() => toggleSlotExpand(slot.id)}
                    isSelected={selectedSlotId === slot.id}
                    slotTransform={slotTransform}
                    onFlipX={() => toggleFlipX(slot.id)}
                    onFlipY={() => toggleFlipY(slot.id)}
                    onOpacityChange={(opacity) => setImageOpacity(slot.id, opacity)}
                    onFiltersChange={(filters) => setImageFilters(slot.id, filters)}
                  />
                )
              })}
            </div>
          )}

          {/* 일반 텍스트 탭 */}
          {activeTab === 'general' && (
            <div
              className="space-y-4"
              role="tabpanel"
              id="tabpanel-general"
              aria-labelledby="tab-general"
              data-tour="text-panel"
            >
              {/* Sprint 36: 텍스트 스타일 패널 */}
              {selectedTextId && (() => {
                const selectedTextField = layers.texts.find((t) => t.id === selectedTextId)
                if (selectedTextField) {
                  return (
                    <>
                      <TextStylePanel
                        textField={selectedTextField}
                        onUpdateStyle={(style) => updateTextStyle(selectedTextId, style)}
                        onUpdateEffects={(effects) => updateTextEffects(selectedTextId, effects)}
                        currentText={formData[selectedTextField.dataKey] || ''}
                        colors={colors}
                      />
                      <TextEffectsPanel
                        textField={selectedTextField}
                        onUpdateEffects={(effects) => updateTextEffects(selectedTextId, effects)}
                        onClearEffects={() => clearTextEffects(selectedTextId)}
                      />
                    </>
                  )
                }
                return null
              })()}

              {generalFields.length > 0 ? (
                generalFields.map((field) => (
                  <TextInputField
                    key={field.key}
                    field={field}
                    value={formData[field.key] || ''}
                    onChange={(value) => updateFormField(field.key, value)}
                  />
                ))
              ) : (
                <p className="py-8 text-center text-[14px] text-ink-soft">
                  글 칸이 없어요
                </p>
              )}
            </div>
          )}

          {/* Sprint 31: 스티커 탭 */}
          {activeTab === 'stickers' && (
            <div
              role="tabpanel"
              id="tabpanel-stickers"
              aria-labelledby="tab-stickers"
            >
              <StickerPanel
                onAddSticker={(sticker) => void handleAddSticker(sticker)}
                stickers={templateConfig.layers.stickers || []}
                selectedStickerId={selectedStickerId}
                onSelectSticker={selectSticker}
                onRemoveSticker={removeSticker}
              />
            </div>
          )}

          {/* 색상 탭 */}
          {activeTab === 'colors' && (
            <div
              className="space-y-3"
              role="tabpanel"
              id="tabpanel-colors"
              aria-labelledby="tab-colors"
              data-tour="color-panel"
            >
              {colorConfigs.map((config) => (
                <ColorPickerField
                  key={config.key}
                  config={config}
                  value={colors[config.key] || config.defaultValue}
                  onChange={(value) => updateColor(config.key, value)}
                />
              ))}

              {/* Sprint 33: 캐릭터 컬러 섹션 */}
              <div className="border-t border-line pt-4">
                <CharacterSection slots={characterSlots} onPick={pickCharacter} />
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}
