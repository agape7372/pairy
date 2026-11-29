'use client'

/**
 * Sprint 36: 텍스트 스타일 패널
 *
 * 기능:
 * - 폰트 선택 (FontSelector 통합)
 * - 폰트 크기/가중치
 * - 정렬 (가로/세로)
 * - 행간/자간
 * - 색상
 * - 장식 (밑줄, 취소선)
 * - 대소문자 변환
 *
 * UX 원칙:
 * - 실시간 미리보기
 * - 직관적인 아이콘 기반 UI
 * - 접근성 (ARIA)
 */

import React, { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { fadeIn } from '@/lib/motion'
import {
  Type,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignVerticalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  Minus,
  Plus,
  Underline,
  Strikethrough,
  Palette,
  LetterText,
  MoveVertical,
  Scaling,
  Waves,
} from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import { resolveColor } from '@/lib/utils/canvasUtils'
import { FontSelector } from './FontSelector'
import { GradientPicker } from './GradientPicker'
import { StylePresetPicker } from './StylePresetPicker'
import { CurvePicker } from './CurvePicker'
import type { TextStyle, TextEffects, TextField, TextGradient, TextCurve, ColorData } from '@/types/template'
import type { FontWeightNumeric } from '@/types/font'

// ============================================
// 타입 정의
// ============================================

/** AutoFit 설정 타입 */
type AutoFitConfig = NonNullable<TextField['autoFit']>

interface TextStylePanelProps {
  /** 텍스트 필드 */
  textField: TextField
  /** 스타일 업데이트 콜백 */
  onUpdateStyle: (style: Partial<TextStyle>) => void
  /** 효과 업데이트 콜백 */
  onUpdateEffects?: (effects: Partial<TextEffects>) => void
  /** 자동 맞춤 업데이트 콜백 */
  onUpdateAutoFit?: (autoFit: Partial<AutoFitConfig> | null) => void
  /** 곡선 업데이트 콜백 */
  onUpdateCurve?: (curve: TextCurve | undefined) => void
  /** 현재 텍스트 값 (미리보기용) */
  currentText?: string
  /** 틀 색(글 색이 `textColor` 같은 틀 색 이름이면 이 값으로 풀어 보인다) */
  colors?: ColorData
  /** 클래스명 */
  className?: string
}

// ============================================
// 버튼 그룹 컴포넌트
// ============================================

interface ButtonGroupOption<T> {
  value: T
  icon: React.ReactNode
  label: string
}

function ButtonGroup<T extends string>({
  value,
  options,
  onChange,
  size = 'md',
}: {
  value: T
  options: ButtonGroupOption<T>[]
  onChange: (value: T) => void
  size?: 'sm' | 'md'
}) {
  const sizeClasses = size === 'sm' ? 'p-1.5' : 'p-2'
  const iconSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'

  return (
    <div className="flex bg-paper-sunk rounded-lg p-0.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={cn(
            'flex items-center justify-center rounded-md transition-colors',
            sizeClasses,
            value === option.value
              ? 'bg-card text-ink shadow-sm'
              : 'text-ink-soft hover:text-ink '
          )}
          onClick={() => onChange(option.value)}
          title={option.label}
          aria-label={option.label}
          aria-pressed={value === option.value}
        >
          <span className={iconSize}>{option.icon}</span>
        </button>
      ))}
    </div>
  )
}

// ============================================
// 숫자 입력 컴포넌트
// ============================================

interface NumberInputProps {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  unit?: string
  /** 컴팩트 모드 (라벨 숨김, 더 작은 사이즈) */
  compact?: boolean
}

const NumberInput = memo(function NumberInput({
  label,
  value,
  onChange,
  min = 0,
  max = 999,
  step = 1,
  unit,
  compact = false,
}: NumberInputProps) {
  const handleDecrement = useCallback(() => {
    const newValue = Math.max(min, value - step)
    onChange(newValue)
  }, [value, min, step, onChange])

  const handleIncrement = useCallback(() => {
    const newValue = Math.min(max, value + step)
    onChange(newValue)
  }, [value, max, step, onChange])

  if (compact) {
    return (
      <div className="flex items-center">
        <button
          type="button"
          className={cn(
            'p-1 rounded transition-colors flex-shrink-0',
            'hover:bg-line ',
            'text-ink-faint hover:text-ink-soft ',
            value <= min && 'opacity-30 cursor-not-allowed'
          )}
          onClick={handleDecrement}
          disabled={value <= min}
          aria-label={`${label} 감소`}
        >
          <Minus className="w-3 h-3" />
        </button>
        <div className="relative flex-shrink-0">
          <input
            type="number"
            aria-label={label}
            value={step < 1 ? Number(value.toFixed(2)) : value}
            onChange={(e) => {
              const parsed = parseFloat(e.target.value)
              if (!isNaN(parsed)) {
                onChange(Math.min(max, Math.max(min, parsed)))
              }
            }}
            min={min}
            max={max}
            step={step}
            title={label}
            className={cn(
              'w-16 py-0.5 text-center text-xs tabular-nums',
              'bg-card border border-line ',
              'rounded focus:outline-none focus:ring-1 focus:ring-outline',
              '[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
              unit ? 'pl-1 pr-5' : 'px-1'
            )}
          />
          {unit && (
            <span className="absolute right-1 top-1/2 -translate-y-1/2 text-[9px] text-ink-faint pointer-events-none">
              {unit}
            </span>
          )}
        </div>
        <button
          type="button"
          className={cn(
            'p-1 rounded transition-colors flex-shrink-0',
            'hover:bg-line ',
            'text-ink-faint hover:text-ink-soft ',
            value >= max && 'opacity-30 cursor-not-allowed'
          )}
          onClick={handleIncrement}
          disabled={value >= max}
          aria-label={`${label} 증가`}
        >
          <Plus className="w-3 h-3" />
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-1">
      <label className="text-xs text-ink-soft">{label}</label>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className={cn(
            'p-1.5 rounded-lg transition-colors',
            'bg-paper-sunk hover:bg-line ',
            'text-ink-soft '
          )}
          onClick={handleDecrement}
          disabled={value <= min}
          aria-label={`${label} 감소`}
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <input
          type="number"
          aria-label={label}
          value={value}
          onChange={(e) => {
            const parsed = parseFloat(e.target.value)
            if (!isNaN(parsed)) {
              onChange(Math.min(max, Math.max(min, parsed)))
            }
          }}
          min={min}
          max={max}
          step={step}
          className={cn(
            'w-16 px-2 py-1.5 text-center text-sm',
            'bg-card border border-line ',
            'rounded-lg focus:outline-none focus:ring-2 focus:ring-outline'
          )}
        />
        {unit && <span className="text-xs text-ink-faint">{unit}</span>}
        <button
          type="button"
          className={cn(
            'p-1.5 rounded-lg transition-colors',
            'bg-paper-sunk hover:bg-line ',
            'text-ink-soft '
          )}
          onClick={handleIncrement}
          disabled={value >= max}
          aria-label={`${label} 증가`}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
})

// ============================================
// 섹션 컴포넌트
// ============================================

interface SectionProps {
  title: string
  icon?: React.ReactNode
  children: React.ReactNode
  className?: string
}

const Section = memo(function Section({
  title,
  icon,
  children,
  className,
  titleExtra,
}: SectionProps & { titleExtra?: React.ReactNode }) {
  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-medium text-ink-soft flex items-center gap-1.5">
          {icon}
          {title}
        </h4>
        {titleExtra}
      </div>
      {children}
    </div>
  )
})

// ============================================
// 메인 컴포넌트
// ============================================

export const TextStylePanel = memo(function TextStylePanel({
  textField,
  onUpdateStyle,
  onUpdateEffects,
  onUpdateAutoFit,
  onUpdateCurve,
  currentText,
  colors,
  className,
}: TextStylePanelProps) {
  const { style, autoFit, curve } = textField

  // 글 색: 틀 색 이름(`textColor` 등)은 실제 값으로 풀어 보이고, 칸에는 고치는 중인 글을 따로 둔다
  const shownColor = colors
    ? resolveColor(style.color, colors)
    : typeof style.color === 'string' ? style.color : '#000000'
  const [colorDraft, setColorDraft] = useState(shownColor.toUpperCase())
  useEffect(() => {
    setColorDraft(shownColor.toUpperCase())
  }, [shownColor])

  // ============================================
  // 정렬 옵션
  // ============================================

  const alignOptions: ButtonGroupOption<'left' | 'center' | 'right'>[] = useMemo(
    () => [
      { value: 'left', icon: <AlignLeft className="w-full h-full" />, label: '왼쪽 정렬' },
      { value: 'center', icon: <AlignCenter className="w-full h-full" />, label: '가운데 정렬' },
      { value: 'right', icon: <AlignRight className="w-full h-full" />, label: '오른쪽 정렬' },
    ],
    []
  )

  const verticalAlignOptions: ButtonGroupOption<'top' | 'middle' | 'bottom'>[] = useMemo(
    () => [
      { value: 'top', icon: <AlignVerticalJustifyStart className="w-full h-full" />, label: '상단 정렬' },
      { value: 'middle', icon: <AlignVerticalJustifyCenter className="w-full h-full" />, label: '중앙 정렬' },
      { value: 'bottom', icon: <AlignVerticalJustifyEnd className="w-full h-full" />, label: '하단 정렬' },
    ],
    []
  )

  // ============================================
  // 핸들러
  // ============================================

  const handleFontChange = useCallback(
    (family: string) => {
      onUpdateStyle({ fontFamily: family })
    },
    [onUpdateStyle]
  )

  const handleWeightChange = useCallback(
    (weight: FontWeightNumeric) => {
      onUpdateStyle({ fontWeight: String(weight) as TextStyle['fontWeight'] })
    },
    [onUpdateStyle]
  )

  const handleFontSizeChange = useCallback(
    (size: number) => {
      onUpdateStyle({ fontSize: size })
    },
    [onUpdateStyle]
  )

  const handleAlignChange = useCallback(
    (align: 'left' | 'center' | 'right') => {
      onUpdateStyle({ align })
    },
    [onUpdateStyle]
  )

  const handleVerticalAlignChange = useCallback(
    (verticalAlign: 'top' | 'middle' | 'bottom') => {
      onUpdateStyle({ verticalAlign })
    },
    [onUpdateStyle]
  )

  const handleLineHeightChange = useCallback(
    (lineHeight: number) => {
      onUpdateStyle({ lineHeight })
    },
    [onUpdateStyle]
  )

  const handleLetterSpacingChange = useCallback(
    (letterSpacing: number) => {
      onUpdateStyle({ letterSpacing })
    },
    [onUpdateStyle]
  )

  const handleColorChange = useCallback(
    (color: string) => {
      onUpdateStyle({ color })
    },
    [onUpdateStyle]
  )

  const handleGradientChange = useCallback(
    (gradient: TextGradient | undefined) => {
      onUpdateStyle({ gradient })
    },
    [onUpdateStyle]
  )

  const handleApplyPreset = useCallback(
    (presetStyle: Partial<TextStyle>, presetEffects?: Partial<TextEffects>) => {
      // 스타일 적용
      onUpdateStyle(presetStyle)
      // 효과 적용 (콜백이 있을 경우)
      if (onUpdateEffects && presetEffects) {
        onUpdateEffects(presetEffects)
      }
    },
    [onUpdateStyle, onUpdateEffects]
  )

  const handleCurveChange = useCallback(
    (newCurve: TextCurve | undefined) => {
      if (onUpdateCurve) {
        onUpdateCurve(newCurve)
      }
    },
    [onUpdateCurve]
  )

  const handleDecorationToggle = useCallback(
    (decoration: 'underline' | 'line-through') => {
      const current = style.textDecoration
      if (current === decoration) {
        onUpdateStyle({ textDecoration: 'none' })
      } else {
        onUpdateStyle({ textDecoration: decoration })
      }
    },
    [style.textDecoration, onUpdateStyle]
  )

  // ============================================
  // 자동 맞춤 핸들러
  // ============================================

  const handleAutoFitModeChange = useCallback(
    (mode: AutoFitConfig['mode']) => {
      if (!onUpdateAutoFit) return

      if (mode === 'none') {
        onUpdateAutoFit(null)
      } else {
        onUpdateAutoFit({
          mode,
          minFontSize: autoFit?.minFontSize ?? 8,
          maxFontSize: autoFit?.maxFontSize ?? style.fontSize * 2,
          wordBreak: autoFit?.wordBreak ?? 'normal',
        })
      }
    },
    [onUpdateAutoFit, autoFit, style.fontSize]
  )

  const handleAutoFitMinSizeChange = useCallback(
    (minFontSize: number) => {
      if (!onUpdateAutoFit || !autoFit) return
      onUpdateAutoFit({ ...autoFit, minFontSize })
    },
    [onUpdateAutoFit, autoFit]
  )

  const handleAutoFitMaxSizeChange = useCallback(
    (maxFontSize: number) => {
      if (!onUpdateAutoFit || !autoFit) return
      onUpdateAutoFit({ ...autoFit, maxFontSize })
    },
    [onUpdateAutoFit, autoFit]
  )

  const handleWordBreakChange = useCallback(
    (wordBreak: AutoFitConfig['wordBreak']) => {
      if (!onUpdateAutoFit || !autoFit) return
      onUpdateAutoFit({ ...autoFit, wordBreak })
    },
    [onUpdateAutoFit, autoFit]
  )

  // ============================================
  // 자동 맞춤 옵션
  // ============================================

  const autoFitModeOptions: ButtonGroupOption<AutoFitConfig['mode'] | 'none'>[] = useMemo(
    () => [
      { value: 'none', icon: <span className="text-[10px] font-medium">끄기</span>, label: '자동 맞춤 끄기' },
      { value: 'shrink', icon: <span className="text-[10px] font-medium">축소</span>, label: '넘치면 줄이기' },
      { value: 'grow', icon: <span className="text-[10px] font-medium">확대</span>, label: '남으면 키우기' },
      { value: 'fit-box', icon: <span className="text-[10px] font-medium">맞춤</span>, label: '칸에 맞추기' },
    ],
    []
  )

  const wordBreakOptions: ButtonGroupOption<'normal' | 'keep-all' | 'break-all'>[] = useMemo(
    () => [
      { value: 'normal', icon: <span className="text-[9px]">일반</span>, label: '일반 줄바꿈' },
      { value: 'keep-all', icon: <span className="text-[9px]">한글</span>, label: '한글 단어 유지' },
      { value: 'break-all', icon: <span className="text-[9px]">글자</span>, label: '글자 단위 줄바꿈' },
    ],
    []
  )

  // 현재 가중치 (숫자로 변환)
  const currentWeight: FontWeightNumeric = useMemo(() => {
    if (!style.fontWeight) return 400
    if (style.fontWeight === 'normal') return 400
    if (style.fontWeight === 'bold') return 700
    const parsed = parseInt(style.fontWeight)
    return (isNaN(parsed) ? 400 : parsed) as FontWeightNumeric
  }, [style.fontWeight])

  // ============================================
  // 렌더링
  // ============================================

  return (
    <motion.div
      className={cn(
        'space-y-5 p-4 bg-paper',
        ' ',
        'rounded-xl border border-line ',
        'overflow-hidden',
        className
      )}
      variants={fadeIn}
      initial="hidden"
      animate="show"
    >
      {/* 헤더 */}
      <div className="flex items-center gap-2">
        <Type className="w-4 h-4 text-ink-soft" />
        <h3 className="text-sm font-semibold text-ink ">
          글 꾸미기
        </h3>
      </div>

      {/* 스타일 프리셋 */}
      <StylePresetPicker
        currentStyle={style}
        currentEffects={textField.effects}
        onApplyPreset={handleApplyPreset}
      />

      {/* 폰트 선택 */}
      <Section
        title="글꼴"
        icon={<LetterText className="w-3.5 h-3.5" />}
        titleExtra={
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              className={cn(
                'p-1 rounded transition-colors',
                style.textDecoration === 'underline'
                  ? 'bg-sticker-pink text-on-sticker'
                  : 'text-ink-faint hover:text-ink-soft hover:bg-paper-sunk '
              )}
              onClick={() => handleDecorationToggle('underline')}
              title="밑줄"
            >
              <Underline className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              className={cn(
                'p-1 rounded transition-colors',
                style.textDecoration === 'line-through'
                  ? 'bg-sticker-pink text-on-sticker'
                  : 'text-ink-faint hover:text-ink-soft hover:bg-paper-sunk '
              )}
              onClick={() => handleDecorationToggle('line-through')}
              title="취소선"
            >
              <Strikethrough className="w-3.5 h-3.5" />
            </button>
          </div>
        }
      >
        <FontSelector
          value={style.fontFamily}
          onChange={handleFontChange}
          weight={currentWeight}
          onWeightChange={handleWeightChange}
          previewText={currentText}
        />
      </Section>

      {/* 크기 · 간격 */}
      <Section title="크기 · 간격" icon={<MoveVertical className="w-3.5 h-3.5" />}>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2">
          {/* 크기 */}
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-ink-faint">크기</span>
            <NumberInput
              label="크기"
              value={style.fontSize}
              onChange={handleFontSizeChange}
              min={8}
              max={200}
              step={1}
              unit="px"
              compact
            />
          </div>
          {/* 행간 */}
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-ink-faint">행간</span>
            <NumberInput
              label="행간"
              value={style.lineHeight || 1.2}
              onChange={handleLineHeightChange}
              min={0.5}
              max={3}
              step={0.1}
              compact
            />
          </div>
          {/* 자간 */}
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-ink-faint">자간</span>
            <NumberInput
              label="자간"
              value={style.letterSpacing || 0}
              onChange={handleLetterSpacingChange}
              min={-10}
              max={30}
              step={0.5}
              unit="px"
              compact
            />
          </div>
        </div>
      </Section>

      {/* 자동 맞춤 */}
      {onUpdateAutoFit && (
        <Section title="자동 맞춤" icon={<Scaling className="w-3.5 h-3.5" />}>
          {/* 모드 선택 */}
          <div className="space-y-2">
            <span className="text-xs text-ink-soft">모드</span>
            <ButtonGroup
              value={autoFit?.mode || 'none'}
              options={autoFitModeOptions}
              onChange={handleAutoFitModeChange}
              size="sm"
            />
          </div>

          {/* 상세 설정 (자동 맞춤 활성화 시) */}
          {autoFit && autoFit.mode !== 'none' && (
            <motion.div
              className="space-y-3 pt-2"
              variants={fadeIn}
              initial="hidden"
              animate="show"
            >
              {/* 최소/최대 크기 */}
              <div className="grid grid-cols-2 gap-3">
                {(autoFit.mode === 'shrink' || autoFit.mode === 'fit-box') && (
                  <NumberInput
                    label="최소 크기"
                    value={autoFit.minFontSize ?? 8}
                    onChange={handleAutoFitMinSizeChange}
                    min={4}
                    max={style.fontSize - 1}
                    step={1}
                    unit="px"
                  />
                )}
                {(autoFit.mode === 'grow' || autoFit.mode === 'fit-box') && (
                  <NumberInput
                    label="최대 크기"
                    value={autoFit.maxFontSize ?? style.fontSize * 2}
                    onChange={handleAutoFitMaxSizeChange}
                    min={style.fontSize + 1}
                    max={300}
                    step={1}
                    unit="px"
                  />
                )}
              </div>

              {/* 줄바꿈 모드 */}
              <div className="space-y-2">
                <span className="text-xs text-ink-soft">줄바꿈</span>
                <ButtonGroup
                  value={autoFit.wordBreak ?? 'normal'}
                  options={wordBreakOptions}
                  onChange={handleWordBreakChange}
                  size="sm"
                />
              </div>

            </motion.div>
          )}
        </Section>
      )}

      {/* 정렬 - 아이콘만 */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <ButtonGroup
          value={style.align || 'center'}
          options={alignOptions}
          onChange={handleAlignChange}
          size="sm"
        />
        <ButtonGroup
          value={style.verticalAlign || 'middle'}
          options={verticalAlignOptions}
          onChange={handleVerticalAlignChange}
          size="sm"
        />
      </div>

      {/* 색 · 그라데이션 */}
      <Section title="색" icon={<Palette className="w-3.5 h-3.5" />}>
        {/* 단색 (그라데이션이 꺼졌을 때만) */}
        {!style.gradient && (
          <div className="flex items-center gap-3 mb-3">
            <input
              type="color"
              value={/^#[0-9A-Fa-f]{6}$/.test(shownColor) ? shownColor : '#000000'}
              onChange={(e) => handleColorChange(e.target.value.toUpperCase())}
              className="w-10 h-10 rounded-lg border border-line cursor-pointer"
              title="글 색"
              aria-label="글 색"
            />
            <input
              type="text"
              value={colorDraft}
              onChange={(e) => {
                const hex = e.target.value.toUpperCase()
                setColorDraft(hex)
                if (/^#[0-9A-F]{6}$/.test(hex)) handleColorChange(hex)
              }}
              onBlur={() => setColorDraft(shownColor.toUpperCase())}
              maxLength={7}
              placeholder="#000000"
              aria-label="글 색 코드"
              className={cn(
                'min-w-0 flex-1 px-3 py-2 font-mono text-sm uppercase tabular-nums',
                'bg-card border border-line ',
                'rounded-lg focus:outline-none focus:ring-2 focus:ring-outline'
              )}
            />
          </div>
        )}

        {/* 그라데이션 고르개 */}
        <GradientPicker
          value={style.gradient}
          onChange={handleGradientChange}
        />
      </Section>

      {/* 곡선/아치 텍스트 */}
      {onUpdateCurve && (
        <Section title="휘어진 글" icon={<Waves className="w-3.5 h-3.5" />}>
          <CurvePicker
            value={curve}
            onChange={handleCurveChange}
          />
        </Section>
      )}
    </motion.div>
  )
})

export default TextStylePanel
