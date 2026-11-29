'use client'

/**
 * 고급 컬러 피커 컴포넌트
 *
 * 기능:
 * - HSV 기반 2D 스펙트럼 피커
 * - 무지개 Hue 슬라이더
 * - HEX 직접 입력
 * - RGB 개별 입력
 * - 최근 사용 색상
 * - 드래그 & 클릭 지원
 * - 키보드 접근성
 */

import {
  useState,
  useEffect,
  useCallback,
  useId,
  useRef,
  memo,
  type PointerEvent as ReactPointerEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils/cn'
import {
  hexToHsv,
  hsvToHex,
  hexToRgb,
  rgbToHex,
  isValidHex,
  getRecentColors,
  addRecentColor,
  type HSV,
  type RGB,
} from '@/lib/utils/color'

// ============================================
// 타입 정의
// ============================================

interface ColorPickerProps {
  /** 현재 색상 (HEX) */
  value: string
  /** 색상 변경 핸들러 */
  onChange: (color: string) => void
  /** 비활성화 여부 */
  disabled?: boolean
  /** 추가 클래스명 */
  className?: string
  /** 최근 색상 표시 여부 */
  showRecentColors?: boolean
  /** 프리셋 색상 목록 */
  presetColors?: string[]
  /** 라벨 */
  label?: string
}

// ============================================
// 상수
// ============================================

const DEFAULT_PRESETS = [
  '#FF6B6B', '#FF8E53', '#FECA57', '#48DBFB', '#1DD1A1',
  '#5F27CD', '#EE5A24', '#009432', '#0652DD', '#833471',
  '#2C3E50', '#7F8C8D', '#FFFFFF', '#000000',
]

const DEFAULT_HSV: HSV = { h: 0, s: 100, v: 100 }

function normalizeHex(hex: string): string | null {
  const rgb = hexToRgb(hex)
  return rgb ? rgbToHex(rgb) : null
}

/**
 * HEX로는 표현되지 않는 무채색의 색조와 검정의 채도 의도를 유지한다.
 * 실제 색이 다시 채도를 갖거나 밝아지면 새 값의 HSV를 그대로 따른다.
 */
function preserveUnencodedHsvIntent(next: HSV, previous: HSV): HSV {
  return {
    h: next.s === 0 ? previous.h : next.h,
    s: next.v === 0 ? previous.s : next.s,
    v: next.v,
  }
}

// ============================================
// 서브 컴포넌트: ColorSpectrum (2D 피커)
// ============================================

interface ColorSpectrumProps {
  hue: number
  saturation: number
  value: number
  onChange: (s: number, v: number) => void
  disabled?: boolean
}

const ColorSpectrum = memo(function ColorSpectrum({
  hue,
  saturation,
  value,
  onChange,
  disabled,
}: ColorSpectrumProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const saturationId = useId()
  const brightnessId = useId()
  const [isDragging, setIsDragging] = useState(false)

  const updateColor = useCallback(
    (clientX: number, clientY: number) => {
      if (disabled) return
      const container = containerRef.current
      if (!container) return

      const rect = container.getBoundingClientRect()
      const x = Math.max(0, Math.min(clientX - rect.left, rect.width))
      const y = Math.max(0, Math.min(clientY - rect.top, rect.height))

      const newSaturation = Math.round((x / rect.width) * 100)
      const newValue = Math.round(100 - (y / rect.height) * 100)

      onChange(newSaturation, newValue)
    },
    [onChange, disabled]
  )

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (disabled) return
      e.preventDefault()
      setIsDragging(true)
      ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
      updateColor(e.clientX, e.clientY)
    },
    [updateColor, disabled]
  )

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!isDragging || disabled) return
      updateColor(e.clientX, e.clientY)
    },
    [isDragging, updateColor, disabled]
  )

  const handlePointerUp = useCallback(() => {
    setIsDragging(false)
  }, [])

  const cursorX = (saturation / 100) * 100
  const cursorY = 100 - (value / 100) * 100

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        aria-hidden="true"
        className={cn(
          // 모바일: 컴팩트 비율, 데스크탑: 약간 넓게
          'relative w-full aspect-[5/3] sm:aspect-[16/10] max-h-[180px] sm:max-h-[220px] rounded-xl overflow-hidden cursor-crosshair touch-none',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
        style={{
          background: `
            linear-gradient(to top, #000, transparent),
            linear-gradient(to right, #fff, hsl(${hue}, 100%, 50%))
          `,
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {/* 커서 */}
        <motion.div
          className="absolute w-5 h-5 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          style={{
            left: `${cursorX}%`,
            top: `${cursorY}%`,
          }}
          animate={{
            scale: isDragging ? 1.2 : 1,
          }}
          transition={{ duration: 0.08, ease: [0.3, 0, 0.5, 1] }}
        >
          <div
            className={cn(
              'w-full h-full rounded-full border-2 border-white shadow-lg',
              'ring-1 ring-black/20'
            )}
            style={{ backgroundColor: hsvToHex({ h: hue, s: saturation, v: value }) }}
          />
        </motion.div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label htmlFor={saturationId} className="space-y-1 text-xs text-ink-soft">
          <span className="flex items-center justify-between">
            <span>채도</span>
            <span aria-hidden="true">{saturation}%</span>
          </span>
          <input
            id={saturationId}
            type="range"
            min={0}
            max={100}
            value={saturation}
            onChange={(event) => onChange(Number(event.target.value), value)}
            disabled={disabled}
            aria-valuetext={`${saturation}%`}
            className="h-2 w-full cursor-pointer accent-ink disabled:cursor-not-allowed"
          />
        </label>
        <label htmlFor={brightnessId} className="space-y-1 text-xs text-ink-soft">
          <span className="flex items-center justify-between">
            <span>밝기</span>
            <span aria-hidden="true">{value}%</span>
          </span>
          <input
            id={brightnessId}
            type="range"
            min={0}
            max={100}
            value={value}
            onChange={(event) => onChange(saturation, Number(event.target.value))}
            disabled={disabled}
            aria-valuetext={`${value}%`}
            className="h-2 w-full cursor-pointer accent-ink disabled:cursor-not-allowed"
          />
        </label>
      </div>
    </div>
  )
})

// ============================================
// 서브 컴포넌트: HueSlider
// ============================================

interface HueSliderProps {
  hue: number
  onChange: (hue: number) => void
  disabled?: boolean
}

const HueSlider = memo(function HueSlider({
  hue,
  onChange,
  disabled,
}: HueSliderProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isDragging, setIsDragging] = useState(false)

  const updateHue = useCallback(
    (clientX: number) => {
      if (disabled) return
      const container = containerRef.current
      if (!container) return

      const rect = container.getBoundingClientRect()
      const x = Math.max(0, Math.min(clientX - rect.left, rect.width))
      const newHue = Math.round((x / rect.width) * 360)

      onChange(newHue)
    },
    [onChange, disabled]
  )

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (disabled) return
      e.preventDefault()
      setIsDragging(true)
      ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
      updateHue(e.clientX)
    },
    [updateHue, disabled]
  )

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!isDragging || disabled) return
      updateHue(e.clientX)
    },
    [isDragging, updateHue, disabled]
  )

  const handlePointerUp = useCallback(() => {
    setIsDragging(false)
  }, [])

  const handleKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLDivElement>) => {
      if (disabled) return
      const step = e.shiftKey ? 10 : 1

      switch (e.key) {
        case 'ArrowLeft':
        case 'ArrowDown':
          onChange(Math.max(0, hue - step))
          break
        case 'ArrowRight':
        case 'ArrowUp':
          onChange(Math.min(360, hue + step))
          break
        case 'Home':
          onChange(0)
          break
        case 'End':
          onChange(360)
          break
        default:
          return
      }
      e.preventDefault()
    },
    [hue, onChange, disabled]
  )

  const cursorX = (hue / 360) * 100

  return (
    <div
      ref={containerRef}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label="색조"
      aria-valuemin={0}
      aria-valuemax={360}
      aria-valuenow={hue}
      aria-disabled={disabled || undefined}
      className={cn(
        'relative h-4 rounded-full cursor-pointer touch-none',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-outline focus-visible:ring-offset-2',
        disabled && 'opacity-50 cursor-not-allowed'
      )}
      style={{
        background: `linear-gradient(to right,
          hsl(0, 100%, 50%),
          hsl(60, 100%, 50%),
          hsl(120, 100%, 50%),
          hsl(180, 100%, 50%),
          hsl(240, 100%, 50%),
          hsl(300, 100%, 50%),
          hsl(360, 100%, 50%)
        )`,
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onKeyDown={handleKeyDown}
    >
      <motion.div
        className="absolute top-1/2 -translate-y-1/2 w-5 h-5 -ml-2.5 pointer-events-none"
        style={{ left: `${cursorX}%` }}
        animate={{ scale: isDragging ? 1.2 : 1 }}
        transition={{ duration: 0.08, ease: [0.3, 0, 0.5, 1] }}
      >
        <div
          className="w-full h-full rounded-full bg-card border-2 border-line shadow-md"
          style={{
            backgroundColor: `hsl(${hue}, 100%, 50%)`,
          }}
        />
      </motion.div>
    </div>
  )
})

// ============================================
// 서브 컴포넌트: ColorInput (HEX)
// ============================================

interface ColorInputProps {
  value: string
  onChange: (hex: string) => void
  disabled?: boolean
}

const ColorInput = memo(function ColorInput({
  value,
  onChange,
  disabled,
}: ColorInputProps) {
  const inputId = useId()
  const [inputValue, setInputValue] = useState(value)
  const isValid = isValidHex(inputValue) || inputValue.length <= 1

  // 외부의 제어 값이 바뀌면 다음 태스크에서 편집 초안을 동기화한다.
  useEffect(() => {
    const timer = window.setTimeout(() => setInputValue(value), 0)
    return () => window.clearTimeout(timer)
  }, [value])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let newValue = e.target.value.toUpperCase()

    // # 자동 추가
    if (newValue && !newValue.startsWith('#')) {
      newValue = '#' + newValue
    }

    setInputValue(newValue)

    // HEX 유효성 검사
    if (isValidHex(newValue)) {
      onChange(newValue)
    }
  }

  const handleBlur = () => {
    // 유효하지 않으면 원래 값으로 복원
    if (!isValidHex(inputValue)) {
      setInputValue(value)
    }
  }

  return (
    <div className="flex-1">
      <label
        htmlFor={inputId}
        className="block text-[10px] font-medium text-ink-faint mb-1 uppercase tracking-wide"
      >
        HEX
      </label>
      <input
        id={inputId}
        type="text"
        value={inputValue}
        onChange={handleChange}
        onBlur={handleBlur}
        disabled={disabled}
        maxLength={7}
        placeholder="#FFFFFF"
        className={cn(
          'w-full px-3 py-2 text-sm font-mono text-center bg-paper border rounded-lg',
          'transition-colors focus:outline-none focus:ring-2 focus:ring-line',
          !isValid && 'border-red-300 bg-red-50',
          isValid && 'border-line',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
      />
    </div>
  )
})

// ============================================
// 서브 컴포넌트: RGBInputs
// ============================================

interface RGBInputsProps {
  rgb: RGB
  onChange: (rgb: RGB) => void
  disabled?: boolean
}

const RGBInputs = memo(function RGBInputs({
  rgb,
  onChange,
  disabled,
}: RGBInputsProps) {
  const inputGroupId = useId()

  const handleChange = (channel: keyof RGB, value: string) => {
    const numValue = parseInt(value, 10)
    if (isNaN(numValue)) {
      onChange({ ...rgb, [channel]: 0 })
    } else {
      onChange({ ...rgb, [channel]: Math.max(0, Math.min(255, numValue)) })
    }
  }

  const channels: Array<{ key: keyof RGB; label: string; color: string }> = [
    { key: 'r', label: 'R', color: 'text-red-500' },
    { key: 'g', label: 'G', color: 'text-green-500' },
    { key: 'b', label: 'B', color: 'text-blue-500' },
  ]

  return (
    <div className="flex gap-2">
      {channels.map(({ key, label, color }) => (
        <div key={key} className="flex-1">
          <label
            htmlFor={`${inputGroupId}-${key}`}
            className={cn('block text-[10px] font-medium mb-1 uppercase tracking-wide', color)}
          >
            {label}
          </label>
          <input
            id={`${inputGroupId}-${key}`}
            type="number"
            min={0}
            max={255}
            value={rgb[key]}
            onChange={(e) => handleChange(key, e.target.value)}
            disabled={disabled}
            className={cn(
              'w-full px-2 py-2 text-sm text-center bg-paper border border-line rounded-lg',
              'transition-colors focus:outline-none focus:ring-2 focus:ring-line',
              '[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none',
              disabled && 'opacity-50 cursor-not-allowed'
            )}
          />
        </div>
      ))}
    </div>
  )
})

// ============================================
// 서브 컴포넌트: RecentColors
// ============================================

interface RecentColorsProps {
  colors: string[]
  onSelect: (color: string) => void
  disabled?: boolean
}

const RecentColors = memo(function RecentColors({
  colors,
  onSelect,
  disabled,
}: RecentColorsProps) {
  if (colors.length === 0) {
    return (
      <p className="text-xs text-ink-faint text-center py-2">
        최근 쓴 색이 없어요
      </p>
    )
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {colors.map((color, index) => (
        <motion.button
          key={`${color}-${index}`}
          type="button"
          onClick={() => !disabled && onSelect(color)}
          disabled={disabled}
          whileTap={{ scale: 0.95 }}
          className={cn(
            'w-6 h-6 rounded-full border border-line shadow-sm',
            'transition-shadow hover:shadow-md focus:outline-none focus:ring-2 focus:ring-outline focus:ring-offset-1',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
          style={{ backgroundColor: color }}
          aria-label={`색상 ${color} 선택`}
        />
      ))}
    </div>
  )
})

// ============================================
// 서브 컴포넌트: PresetColors
// ============================================

interface PresetColorsProps {
  colors: string[]
  currentColor: string
  onSelect: (color: string) => void
  disabled?: boolean
}

const PresetColors = memo(function PresetColors({
  colors,
  currentColor,
  onSelect,
  disabled,
}: PresetColorsProps) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {colors.map((color) => (
        <motion.button
          key={color}
          type="button"
          onClick={() => !disabled && onSelect(color)}
          disabled={disabled}
          whileTap={{ scale: 0.95 }}
          className={cn(
            'w-6 h-6 rounded-full transition-[box-shadow]',
            'focus:outline-none focus:ring-2 focus:ring-outline focus:ring-offset-1',
            currentColor.toUpperCase() === color.toUpperCase()
              ? 'ring-2 ring-outline ring-offset-1'
              : 'border border-line shadow-sm hover:shadow-md',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
          style={{ backgroundColor: color }}
          aria-label={`프리셋 색상 ${color}`}
          aria-pressed={currentColor.toUpperCase() === color.toUpperCase()}
        />
      ))}
    </div>
  )
})

// ============================================
// 메인 컴포넌트: ColorPicker
// ============================================

export const ColorPicker = memo(function ColorPicker({
  value,
  onChange,
  disabled = false,
  className,
  showRecentColors = true,
  presetColors = DEFAULT_PRESETS,
  label,
}: ColorPickerProps) {
  const groupLabelId = useId()
  const [hsv, setHsv] = useState<HSV>(() => hexToHsv(value) || DEFAULT_HSV)
  const lastEmittedHexRef = useRef<string | null>(null)
  const [recentColors, setRecentColors] = useState<string[]>([])

  // 부모가 실제로 다른 값을 제공하면 동기화하되, HEX에 담기지 않는 무채색 의도는 보존한다.
  useEffect(() => {
    const normalizedValue = normalizeHex(value)
    const nextHsv = hexToHsv(value)
    if (!normalizedValue || !nextHsv) return

    if (lastEmittedHexRef.current === normalizedValue) {
      lastEmittedHexRef.current = null
      return
    }

    lastEmittedHexRef.current = null
    const timer = window.setTimeout(() => {
      setHsv((previous) => preserveUnencodedHsvIntent(nextHsv, previous))
    }, 0)

    return () => window.clearTimeout(timer)
  }, [value])

  // hydration 이후 브라우저 저장소에서 최근 색상을 로드한다.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setRecentColors(getRecentColors())
    }, 0)

    return () => window.clearTimeout(timer)
  }, [])

  // HSV 변경 → HEX 출력
  const handleHsvChange = useCallback(
    (newHsv: Partial<HSV>) => {
      const updatedHsv = { ...hsv, ...newHsv }
      const hex = hsvToHex(updatedHsv)
      setHsv(updatedHsv)
      lastEmittedHexRef.current = normalizeHex(hex)
      onChange(hex)
    },
    [hsv, onChange]
  )

  // 채도/밝기 변경
  const handleSpectrumChange = useCallback(
    (s: number, v: number) => {
      handleHsvChange({ s, v })
    },
    [handleHsvChange]
  )

  // Hue 변경
  const handleHueChange = useCallback(
    (h: number) => {
      handleHsvChange({ h })
    },
    [handleHsvChange]
  )

  // HEX 직접 입력
  const handleHexChange = useCallback(
    (hex: string) => {
      const parsedHsv = hexToHsv(hex)
      if (!parsedHsv) return

      setHsv((previous) => preserveUnencodedHsvIntent(parsedHsv, previous))
      lastEmittedHexRef.current = normalizeHex(hex)
      onChange(hex)
    },
    [onChange]
  )

  // RGB 입력
  const handleRgbChange = useCallback(
    (rgb: RGB) => {
      const hex = rgbToHex(rgb)
      const parsedHsv = hexToHsv(hex)
      if (!parsedHsv) return

      setHsv((previous) => preserveUnencodedHsvIntent(parsedHsv, previous))
      lastEmittedHexRef.current = normalizeHex(hex)
      onChange(hex)
    },
    [onChange]
  )

  // 색상 선택 (프리셋/최근)
  const handleColorSelect = useCallback(
    (color: string) => {
      const parsedHsv = hexToHsv(color)
      if (!parsedHsv) return

      setHsv((previous) => preserveUnencodedHsvIntent(parsedHsv, previous))
      lastEmittedHexRef.current = normalizeHex(color)
      onChange(color)
    },
    [onChange]
  )

  // 최근 색상에 추가 (색상 선택 완료 시)
  const handleAddToRecent = useCallback(() => {
    addRecentColor(value)
    setRecentColors(getRecentColors())
  }, [value])

  const currentRgb = hexToRgb(value) || { r: 255, g: 255, b: 255 }

  return (
    <div
      role="group"
      aria-label={label ? undefined : '색상 선택기'}
      aria-labelledby={label ? groupLabelId : undefined}
      className={cn('space-y-3 sm:space-y-4', className)}
    >
      {label && (
        <p id={groupLabelId} className="block text-sm font-medium text-ink">
          {label}
        </p>
      )}

      {/* 스펙트럼 피커 */}
      <ColorSpectrum
        hue={hsv.h}
        saturation={hsv.s}
        value={hsv.v}
        onChange={handleSpectrumChange}
        disabled={disabled}
      />

      {/* Hue 슬라이더 */}
      <HueSlider
        hue={hsv.h}
        onChange={handleHueChange}
        disabled={disabled}
      />

      {/* 미리보기 + 입력 */}
      <div className="flex gap-3 items-end">
        {/* 색상 미리보기 */}
        <div className="flex flex-col items-center gap-1">
          <span className="text-[10px] font-medium text-ink-faint uppercase tracking-wide">미리보기</span>
          <motion.div
            className="w-12 h-12 rounded-xl border border-line shadow-inner cursor-pointer"
            style={{ backgroundColor: value }}
            onClick={handleAddToRecent}
            whileTap={{ scale: 0.95 }}
            title="클릭하여 최근 색상에 추가"
          />
        </div>

        {/* HEX 입력 */}
        <ColorInput
          value={value}
          onChange={handleHexChange}
          disabled={disabled}
        />
      </div>

      {/* RGB 입력 */}
      <RGBInputs
        rgb={currentRgb}
        onChange={handleRgbChange}
        disabled={disabled}
      />

      {/* 프리셋 색상 */}
      {presetColors.length > 0 && (
        <div>
          <p className="text-[10px] font-medium text-ink-faint uppercase tracking-wide mb-2">
            프리셋
          </p>
          <PresetColors
            colors={presetColors}
            currentColor={value}
            onSelect={handleColorSelect}
            disabled={disabled}
          />
        </div>
      )}

      {/* 최근 사용 색상 */}
      {showRecentColors && (
        <div>
          <p className="text-[10px] font-medium text-ink-faint uppercase tracking-wide mb-2">
            최근 사용
          </p>
          <RecentColors
            colors={recentColors}
            onSelect={handleColorSelect}
            disabled={disabled}
          />
        </div>
      )}
    </div>
  )
})

export default ColorPicker
