'use client'

import { useState, useCallback, useEffect, useId, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils/cn'
import { editorHref } from '@/lib/routes'
import { Button, Input } from '@/components/ui'
import { useEditorEntryStore } from '@/stores/editorEntryStore'
import { TemplateMini } from './TemplateMini'

interface TitleInputStepProps {
  className?: string
}

const MAX_TITLE_LENGTH = 50

export function TitleInputStep({ className }: TitleInputStepProps) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const inputId = useId()

  const {
    title,
    setTitle,
    selectedTemplate,
    mode,
    setLoading,
    setError,
    reset,
  } = useEditorEntryStore()

  const [isNavigating, setIsNavigating] = useState(false)
  const resetTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // 자동 포커스
  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  // 컴포넌트 언마운트 시 reset timeout 정리
  useEffect(() => {
    return () => {
      if (resetTimeoutRef.current) {
        clearTimeout(resetTimeoutRef.current)
      }
    }
  }, [])

  const handleTitleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value
      if (value.length <= MAX_TITLE_LENGTH) {
        setTitle(value)
      }
    },
    [setTitle]
  )

  const handleStart = useCallback(() => {
    if (!selectedTemplate || !title.trim()) {
      setError('틀과 제목을 확인해 주세요')
      return
    }

    setIsNavigating(true)
    setLoading(true)

    // 같이 채우기는 에디터에 들어간 뒤 실제 세션을 만든다(collab=1).
    router.push(editorHref(selectedTemplate.id, { title: title.trim(), collab: mode === 'duo' }))

    // 진입 스토어 리셋 (약간의 딜레이 후, ref로 추적하여 메모리 누수 방지)
    resetTimeoutRef.current = setTimeout(() => {
      reset()
    }, 500)
  }, [selectedTemplate, title, mode, router, setLoading, setError, reset])

  const isValid = title.trim().length > 0
  const isDuo = mode === 'duo'

  return (
    <section className={cn('mx-auto w-full max-w-md', className)} aria-labelledby="title-step-title">
      <h2 id="title-step-title" className="mb-6 text-center font-display text-[26px] leading-tight md:text-[30px]">
        제목 짓기
      </h2>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!isNavigating) handleStart()
        }}
        className="rounded-[28px] border-[1.5px] border-line bg-card p-5 md:p-6"
      >
        {selectedTemplate && (
          <div className="mb-5 flex items-center gap-4">
            <TemplateMini templateId={selectedTemplate.id} className="w-16" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[16px] font-bold text-ink">{selectedTemplate.title}</p>
              <p className="mt-1">
                <span
                  className={cn(
                    'inline-flex h-7 items-center rounded-full border-[1.5px] border-outline px-3 text-[12px] font-bold text-on-sticker',
                    isDuo ? 'bg-sticker-mint' : 'bg-sticker-pink'
                  )}
                >
                  {isDuo ? '같이 채우기' : '혼자 채우기'}
                </span>
              </p>
            </div>
          </div>
        )}

        <div className="mb-1.5 flex items-baseline justify-between">
          <label htmlFor={inputId} className="text-[13px] font-bold text-ink-soft">
            제목
          </label>
          <span className="text-[12px] tabular-nums text-ink-faint" aria-hidden="true">
            {title.length}/{MAX_TITLE_LENGTH}
          </span>
        </div>
        <Input
          ref={inputRef}
          id={inputId}
          type="text"
          value={title}
          onChange={handleTitleChange}
          maxLength={MAX_TITLE_LENGTH}
          disabled={isNavigating}
          autoComplete="off"
        />

        <Button type="submit" size="lg" className="mt-5 w-full" disabled={!isValid} isLoading={isNavigating}>
          채우기 시작
        </Button>
      </form>
    </section>
  )
}
