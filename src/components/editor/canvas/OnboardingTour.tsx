'use client'

/**
 * Sprint 33: 온보딩 투어 컴포넌트
 * 첫 사용자를 위한 단계별 가이드
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui'
import { cn } from '@/lib/utils/cn'

// ============================================
// 타입 정의
// ============================================

export interface TourStep {
  target: string // CSS 선택자
  title: string
  placement: 'top' | 'bottom' | 'left' | 'right'
  highlight?: boolean
}

interface OnboardingTourProps {
  steps: TourStep[]
  isOpen: boolean
  onClose: () => void
  onComplete: () => void
}

// ============================================
// 기본 투어 스텝
// ============================================

export const DEFAULT_TOUR_STEPS: TourStep[] = [
  { target: '[data-tour="canvas-area"]', title: '그림 칸', placement: 'right', highlight: true },
  // 패널 내용은 고른 탭만 마운트되고 모바일에선 닫혀 있으니, 늘 보이는 탭 단추를 가리킨다.
  { target: '#tab-slots', title: '자캐', placement: 'bottom' },
  { target: '#tab-general', title: '글 칸', placement: 'bottom' },
  { target: '#tab-colors', title: '색', placement: 'bottom' },
  { target: '[data-tour="export-btn"]', title: '내보내기', placement: 'bottom' },
]

// ============================================
// 스토리지 키
// ============================================

const TOUR_COMPLETED_KEY = 'pairy-onboarding-completed'

export function hasCompletedTour(): boolean {
  if (typeof window === 'undefined') return true
  return localStorage.getItem(TOUR_COMPLETED_KEY) === 'true'
}

export function markTourCompleted(): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(TOUR_COMPLETED_KEY, 'true')
}

export function resetTour(): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(TOUR_COMPLETED_KEY)
}

// ============================================
// 메인 컴포넌트
// ============================================

export function OnboardingTour({
  steps,
  isOpen,
  onClose,
  onComplete,
}: OnboardingTourProps) {
  const [currentStep, setCurrentStep] = useState(0)
  const [tooltipPosition, setTooltipPosition] = useState({ top: 0, left: 0 })
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null)
  const tooltipRef = useRef<HTMLDivElement>(null)

  const step = steps[currentStep]
  const isFirstStep = currentStep === 0
  const isLastStep = currentStep === steps.length - 1

  // 타겟 요소 위치 계산
  const updatePosition = useCallback(() => {
    if (!step) return

    const targetElement = document.querySelector(step.target)
    const rect = targetElement?.getBoundingClientRect()
    // 못 찾거나 안 보이는 자리면 가운데에 띄운다(지난 단계 자리에 남지 않게).
    const visible = rect && rect.width > 0 && rect.height > 0 ? rect : null
    setTargetRect(visible)

    // 툴팁 위치 계산 — 실제 크기로 잰다
    const tooltipWidth = tooltipRef.current?.offsetWidth ?? 288
    const tooltipHeight = tooltipRef.current?.offsetHeight ?? 140
    const padding = 16

    if (!visible) {
      setTooltipPosition({
        top: (window.innerHeight - tooltipHeight) / 2,
        left: (window.innerWidth - tooltipWidth) / 2,
      })
      return
    }

    let top = 0
    let left = 0
    // 좁은 화면은 패널이 아래 도구 줄이라 옆자리가 없다 → 위/아래로 바꾼다.
    let placement =
      window.innerWidth < 768 && (step.placement === 'left' || step.placement === 'right')
        ? visible.top + visible.height / 2 > window.innerHeight / 2 ? 'top' : 'bottom'
        : step.placement
    // 아래 · 위 자리가 모자라면 반대편으로(모바일 도구 줄은 화면 맨 아래에 있다)
    if (placement === 'bottom' && visible.bottom + padding + tooltipHeight > window.innerHeight) placement = 'top'
    else if (placement === 'top' && visible.top - padding - tooltipHeight < 0) placement = 'bottom'

    switch (placement) {
      case 'top':
        top = visible.top - tooltipHeight - padding
        left = visible.left + visible.width / 2 - tooltipWidth / 2
        break
      case 'bottom':
        top = visible.bottom + padding
        left = visible.left + visible.width / 2 - tooltipWidth / 2
        break
      case 'left':
        top = visible.top + visible.height / 2 - tooltipHeight / 2
        left = visible.left - tooltipWidth - padding
        break
      case 'right':
        top = visible.top + visible.height / 2 - tooltipHeight / 2
        left = visible.right + padding
        break
    }

    // 화면 밖으로 나가지 않도록 조정
    const maxLeft = window.innerWidth - tooltipWidth - padding
    const maxTop = window.innerHeight - tooltipHeight - padding
    left = Math.max(padding, Math.min(left, maxLeft))
    top = Math.max(padding, Math.min(top, maxTop))

    setTooltipPosition({ top, left })
  }, [step])

  // 위치 업데이트
  useEffect(() => {
    if (!isOpen) return

    // eslint-disable-next-line react-hooks/set-state-in-effect
    updatePosition()

    // 리사이즈 시 위치 재계산
    window.addEventListener('resize', updatePosition)
    return () => window.removeEventListener('resize', updatePosition)
  }, [isOpen, currentStep, updatePosition])

  const handleComplete = useCallback(() => {
    markTourCompleted()
    onComplete()
  }, [onComplete])

  const handleSkip = useCallback(() => {
    markTourCompleted()
    onClose()
  }, [onClose])

  // 키보드 네비게이션
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleSkip()
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        if (isLastStep) {
          handleComplete()
        } else {
          setCurrentStep((prev) => prev + 1)
        }
      } else if (e.key === 'ArrowLeft' && !isFirstStep) {
        setCurrentStep((prev) => prev - 1)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isFirstStep, isLastStep, handleSkip, handleComplete])

  if (!isOpen || !step) return null

  return (
    <>
      {/* 오버레이 */}
      <div className="fixed inset-0 z-[100]">
        {/* 어두운 배경 — 가리킬 자리가 있으면 아래 구멍의 그림자가 대신 깐다(겹치면 자리까지 어두워진다) */}
        {!targetRect && (
          <div className="absolute inset-0 bg-[rgb(46_34_38/0.45)]" aria-hidden="true" />
        )}

        {/* 하이라이트 영역 (타겟 요소 주변을 밝게) */}
        {targetRect && (
          <div
            className="absolute bg-transparent pointer-events-none"
            style={{
              top: targetRect.top - 8,
              left: targetRect.left - 8,
              width: targetRect.width + 16,
              height: targetRect.height + 16,
              boxShadow: '0 0 0 9999px rgba(46, 34, 38, 0.45)',
              borderRadius: 12,
            }}
          />
        )}

        {/* 하이라이트 테두리 */}
        {targetRect && step.highlight && (
          <div
            className="absolute border-2 border-outline rounded-xl pointer-events-none"
            style={{
              top: targetRect.top - 8,
              left: targetRect.left - 8,
              width: targetRect.width + 16,
              height: targetRect.height + 16,
            }}
          />
        )}

        {/* 툴팁 */}
        <div
          ref={tooltipRef}
          role="dialog"
          aria-modal="true"
          aria-label={`처음 안내 ${currentStep + 1}/${steps.length}`}
          className={cn(
            'absolute w-72 bg-card rounded-2xl shadow-paper p-5 z-[101]',
            'animate-paper-in'
          )}
          style={{
            top: tooltipPosition.top,
            left: tooltipPosition.left,
          }}
        >
          {/* 닫기 버튼 */}
          <button
            onClick={handleSkip}
            className="absolute top-2 right-2 grid h-11 w-11 place-items-center text-ink-faint hover:text-ink-soft rounded-full hover:bg-paper-sunk"
            aria-label="닫기"
          >
            <X className="w-4 h-4" />
          </button>

          <h3 className="mb-4 pr-10 font-bold text-ink">{step.title}</h3>

          {/* 진행 표시 */}
          <div className="flex items-center gap-1.5 mb-4">
            {steps.map((_, index) => (
              <div
                key={index}
                className={cn(
                  'h-1.5 rounded-full transition-[width] duration-150 ease-press',
                  index === currentStep
                    ? 'w-6 bg-sticker-pink'
                    : index < currentStep
                      ? 'w-1.5 bg-line'
                      : 'w-1.5 bg-line'
                )}
              />
            ))}
          </div>

          {/* 네비게이션 버튼 */}
          <div className="flex items-center justify-between">
            <button
              onClick={handleSkip}
              className="text-sm text-ink-faint hover:text-ink-soft"
            >
              건너뛰기
            </button>

            <div className="flex items-center gap-2">
              {!isFirstStep && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentStep((prev) => prev - 1)}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
              )}

              <Button
                size="sm"
                onClick={() => {
                  if (isLastStep) {
                    handleComplete()
                  } else {
                    setCurrentStep((prev) => prev + 1)
                  }
                }}
              >
                {isLastStep ? (
                  '시작'
                ) : (
                  <>
                    다음
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

// ============================================
// 훅: 온보딩 상태 관리
// ============================================

export function useOnboarding() {
  const [isOpen, setIsOpen] = useState(false)
  const [hasChecked, setHasChecked] = useState(false)

  // 초기 체크 (첫 사용자인지)
  useEffect(() => {
    if (!hasCompletedTour()) {
      // 약간의 딜레이 후 투어 시작 (페이지 로드 완료 대기)
      const timer = setTimeout(() => {
        setIsOpen(true)
      }, 1000)
      return () => clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHasChecked(true)
  }, [])

  const startTour = useCallback(() => {
    resetTour()
    setIsOpen(true)
  }, [])

  const closeTour = useCallback(() => {
    setIsOpen(false)
  }, [])

  const completeTour = useCallback(() => {
    setIsOpen(false)
    setHasChecked(true)
  }, [])

  return {
    isOpen,
    hasChecked,
    startTour,
    closeTour,
    completeTour,
  }
}
