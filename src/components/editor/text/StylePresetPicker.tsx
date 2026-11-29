'use client'

/**
 * Sprint 36: 텍스트 스타일 프리셋 피커
 *
 * 기능:
 * - 커스텀 프리셋 저장/적용/삭제
 * - 드롭다운 UI (공간 효율적)
 *
 * UX 원칙:
 * - 컴팩트한 드롭다운으로 공간 절약
 * - 프리셋이 늘어나도 스크롤로 대응
 */

import React, { memo, useCallback, useRef, useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { fadeIn } from '@/lib/motion'
import {
  Sparkles,
  Save,
  Trash2,
  ChevronDown,
  Plus,
  Check,
} from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import type { TextStyle, TextEffects } from '@/types/template'

// ============================================
// 타입 정의
// ============================================

/** 스타일 프리셋 */
export interface StylePreset {
  id: string
  name: string
  style: Partial<TextStyle>
  effects?: Partial<TextEffects>
}

// ============================================
// localStorage 키
// ============================================

const CUSTOM_PRESETS_KEY = 'pairy_text_style_presets'

// ============================================
// 타입 정의
// ============================================

interface StylePresetPickerProps {
  /** 현재 스타일 */
  currentStyle: TextStyle
  /** 현재 효과 */
  currentEffects?: TextEffects
  /** 프리셋 적용 콜백 */
  onApplyPreset: (style: Partial<TextStyle>, effects?: Partial<TextEffects>) => void
  /** 클래스명 */
  className?: string
}

// ============================================
// 메인 컴포넌트
// ============================================

export const StylePresetPicker = memo(function StylePresetPicker({
  currentStyle,
  currentEffects,
  onApplyPreset,
  className,
}: StylePresetPickerProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [customPresets, setCustomPresets] = useState<StylePreset[]>(() => {
    if (typeof window === 'undefined') return []
    try {
      const stored = localStorage.getItem(CUSTOM_PRESETS_KEY)
      if (stored) {
        return JSON.parse(stored)
      }
    } catch {
      // 파싱 실패 무시
    }
    return []
  })
  const [isSaveMode, setIsSaveMode] = useState(false)
  const [newPresetName, setNewPresetName] = useState('')
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null)

  const dropdownRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // 외부 클릭 시 드롭다운 닫기
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false)
        setIsSaveMode(false)
      }
    }

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isDropdownOpen])

  // 저장 모드 진입 시 input focus
  useEffect(() => {
    if (isSaveMode && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isSaveMode])

  // 커스텀 프리셋 저장
  const saveCustomPresets = useCallback((presets: StylePreset[]) => {
    setCustomPresets(presets)
    try {
      localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(presets))
    } catch {
      // 저장 실패 무시
    }
  }, [])

  // 프리셋 적용
  const handleApplyPreset = useCallback(
    (preset: StylePreset) => {
      onApplyPreset(preset.style, preset.effects)
      setSelectedPresetId(preset.id)
      setIsDropdownOpen(false)
    },
    [onApplyPreset]
  )

  // 새 프리셋 저장
  const handleSaveNewPreset = useCallback(() => {
    if (!newPresetName.trim()) return

    const newPreset: StylePreset = {
      id: `custom-${Date.now()}`,
      name: newPresetName.trim(),
      style: { ...currentStyle },
      effects: currentEffects ? { ...currentEffects } : undefined,
    }

    saveCustomPresets([...customPresets, newPreset])
    setNewPresetName('')
    setIsSaveMode(false)
    setSelectedPresetId(newPreset.id)
  }, [newPresetName, currentStyle, currentEffects, customPresets, saveCustomPresets])

  // 프리셋 삭제
  const handleDeletePreset = useCallback(
    (e: React.MouseEvent, presetId: string) => {
      e.stopPropagation()
      saveCustomPresets(customPresets.filter((p) => p.id !== presetId))
      if (selectedPresetId === presetId) {
        setSelectedPresetId(null)
      }
    },
    [customPresets, saveCustomPresets, selectedPresetId]
  )

  // CSS 그라디언트 문자열 생성
  const getPreviewStyle = useCallback((style: Partial<TextStyle>): React.CSSProperties => {
    const baseStyle: React.CSSProperties = {
      fontFamily: style.fontFamily || 'inherit',
      fontWeight: style.fontWeight || 'normal',
    }

    if (style.gradient) {
      const colors = style.gradient.stops
        .map((s) => `${s.color} ${s.offset * 100}%`)
        .join(', ')

      const gradient = style.gradient.type === 'linear'
        ? `linear-gradient(${style.gradient.angle ?? 0}deg, ${colors})`
        : `radial-gradient(circle, ${colors})`

      return {
        ...baseStyle,
        background: gradient,
        color: 'transparent',
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
      }
    }

    return {
      ...baseStyle,
      color: typeof style.color === 'string' ? style.color : '#333',
    }
  }, [])

  // 선택된 프리셋 이름
  const selectedPresetName = customPresets.find((p) => p.id === selectedPresetId)?.name

  // ============================================
  // 렌더링
  // ============================================

  return (
    <div className={cn('relative', className)} ref={dropdownRef}>
      {/* 드롭다운 트리거 */}
      <button
        type="button"
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        className={cn(
          'w-full flex items-center justify-between px-3 py-2 rounded-lg border transition-colors',
          isDropdownOpen
            ? 'bg-paper-sunk border-line text-ink'
            : 'bg-card border-line text-ink hover:border-outline'
        )}
      >
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4" />
          <span className="text-sm font-medium">
            {selectedPresetName || '저장한 스타일'}
          </span>
        </div>
        <ChevronDown
          className={cn(
            'w-4 h-4 transition-transform',
            isDropdownOpen && 'rotate-180'
          )}
        />
      </button>

      {/* 드롭다운 메뉴 */}
      <AnimatePresence>
        {isDropdownOpen && (
          <motion.div
            variants={fadeIn}
            initial="hidden"
            animate="show"
            exit="hidden"
            className={cn(
              'absolute z-50 w-full mt-1 py-1',
              'bg-card border border-line ',
              'rounded-lg shadow-paper overflow-hidden'
            )}
          >
            {/* 프리셋 목록 */}
            <div className="max-h-[200px] overflow-y-auto">
              {customPresets.length === 0 ? (
                <div className="px-3 py-4 text-center text-sm text-ink-faint">
                  저장한 스타일이 없어요
                </div>
              ) : (
                customPresets.map((preset) => (
                  <div
                    key={preset.id}
                    className={cn(
                      'w-full flex items-center justify-between pr-3 transition-colors',
                      'hover:bg-paper-sunk ',
                      selectedPresetId === preset.id && 'bg-paper-sunk '
                    )}
                  >
                    {/* 적용 · 지우기 단추를 나란히(단추 안에 단추를 넣지 않는다) */}
                    <button
                      type="button"
                      onClick={() => handleApplyPreset(preset)}
                      className="flex items-center gap-2 min-w-0 flex-1 py-2 pl-3 text-left"
                    >
                      {/* 선택 체크 */}
                      <div className="w-4 h-4 flex-shrink-0">
                        {selectedPresetId === preset.id && (
                          <Check className="w-4 h-4 text-ink-soft" />
                        )}
                      </div>

                      {/* 미리보기 텍스트 */}
                      <span
                        className="text-sm truncate"
                        style={getPreviewStyle(preset.style)}
                      >
                        {preset.name}
                      </span>
                    </button>

                    {/* 삭제 버튼 */}
                    <button
                      type="button"
                      onClick={(e) => handleDeletePreset(e, preset.id)}
                      className={cn(
                        'p-1 rounded text-ink-faint hover:text-error-dark hover:bg-paper-sunk',
                        'transition-colors flex-shrink-0'
                      )}
                      title="지우기"
                      aria-label={`${preset.name} 지우기`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* 구분선 */}
            <div className="border-t border-line my-1" />

            {/* 새 프리셋 저장 */}
            {isSaveMode ? (
              <div className="px-2 py-2 space-y-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={newPresetName}
                  onChange={(e) => setNewPresetName(e.target.value)}
                  placeholder="스타일 이름"
                  aria-label="스타일 이름"
                  className={cn(
                    'w-full px-2.5 py-1.5 text-sm',
                    'bg-paper-sunk border border-line ',
                    'rounded focus:outline-none focus:ring-2 focus:ring-outline'
                  )}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleSaveNewPreset()
                    } else if (e.key === 'Escape') {
                      setIsSaveMode(false)
                      setNewPresetName('')
                    }
                  }}
                />
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsSaveMode(false)
                      setNewPresetName('')
                    }}
                    className="flex-1 px-2 py-1 text-xs text-ink-soft bg-paper-sunk rounded hover:bg-line"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveNewPreset}
                    disabled={!newPresetName.trim()}
                    className={cn(
                      'flex-1 px-2 py-1 text-xs rounded flex items-center justify-center gap-1',
                      newPresetName.trim()
                        ? 'bg-sticker-pink text-on-sticker'
                        : 'bg-line text-ink-faint cursor-not-allowed'
                    )}
                  >
                    <Plus className="w-3 h-3" />
                    저장
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsSaveMode(true)}
                className={cn(
                  'w-full flex items-center gap-2 px-3 py-2 text-sm',
                  'text-ink-soft hover:bg-paper-sunk ',
                  'transition-colors'
                )}
              >
                <Save className="w-4 h-4" />
                현재 스타일 저장
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
})

export default StylePresetPicker
