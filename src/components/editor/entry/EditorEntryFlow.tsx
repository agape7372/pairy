'use client'

import { useEffect, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, X } from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import { PairDots } from '@/components/ui'
import { StepBar } from '@/components/ui/step-bar'
import { useEditorEntryStore } from '@/stores/editorEntryStore'
import { useUser } from '@/hooks/useUser'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { ensureSession } from '@/lib/auth/session'
import { getCatalogTemplate } from '@/lib/templates/catalog'
import { ModeSelectionStep } from './ModeSelectionStep'
import { TemplateSelectionStep, toSelectedTemplate } from './TemplateSelectionStep'
import { TitleInputStep } from './TitleInputStep'
import { ENTRY_STEPS, type EntryStep } from '@/types/editor-entry'

const STEP_LABEL: Record<EntryStep, string> = {
  'mode-select': '방식',
  'template-select': '틀',
  'title-input': '제목',
}

const iconButton =
  'flex size-11 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-paper-sunk hover:text-ink'

interface EditorEntryFlowProps {
  className?: string
}

/** 채우기 시작: ① 혼자/같이 → ② 틀 고르기 → ③ 제목. 한 화면에서 단계만 바뀐다(?template= 이면 ②를 건너뜀) */
export function EditorEntryFlow({ className }: EditorEntryFlowProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, isLoading: userLoading } = useUser()
  const isDemoMode = !isSupabaseConfigured()

  const { step, error, goBack, goToStep, clearError, reset, selectTemplate } = useEditorEntryStore()

  // ?template=<id> 로 들어오면 틀은 이미 골랐다
  const presetId = searchParams.get('template')
  const preset = useMemo(() => {
    const t = presetId ? getCatalogTemplate(presetId) : undefined
    return t ? toSelectedTemplate(t) : null
  }, [presetId])

  // 들어올 때마다 처음부터(지난 진입 상태가 남아 있지 않게)
  useEffect(() => {
    reset()
  }, [reset, presetId])

  // 계정이 없으면 둘러보기 계정부터(에디터로 넘어가기 전에 끝낸다). 만들 수 없을 때만 로그인으로.
  useEffect(() => {
    if (!isDemoMode && !userLoading && !user) {
      void ensureSession().then((session) => {
        if (!session) router.push('/login?redirectTo=/editor/new')
      })
    }
  }, [user, userLoading, router, isDemoMode])

  const steps = preset ? ENTRY_STEPS.filter((s) => s !== 'template-select') : ENTRY_STEPS
  const currentIndex = steps.indexOf(step)

  const handleBack = () => {
    if (step === 'mode-select') {
      router.push('/')
    } else if (preset && step === 'title-input') {
      goToStep('mode-select')
    } else {
      goBack()
    }
  }

  const handleClose = () => {
    reset()
    router.push('/')
  }

  if (userLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-paper">
        <PairDots size="lg" />
      </div>
    )
  }

  return (
    <div className={cn('flex min-h-dvh flex-col bg-paper text-ink', className)}>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-1.5 md:px-3">
        <button type="button" onClick={handleBack} className={iconButton} aria-label="뒤로">
          <ArrowLeft className="size-5" aria-hidden="true" />
        </button>
        <h1 className="min-w-0 flex-1 truncate text-[16px] font-bold">채우기 시작</h1>
        <button type="button" onClick={handleClose} className={iconButton} aria-label="닫기">
          <X className="size-5" aria-hidden="true" />
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col px-4 pb-16 pt-6 md:px-8 md:pt-10">
        {/* 단계 표시 — 올리기 화면과 같은 공용 단계 막대 */}
        <StepBar
          steps={steps.map((s) => STEP_LABEL[s])}
          current={currentIndex}
          onStepClick={(index) => goToStep(steps[index])}
          className="mb-8"
        />

        {error && (
          <div
            role="alert"
            className="mx-auto mb-6 flex w-full max-w-md items-center gap-2 rounded-[14px] border-[1.5px] border-line bg-card py-1 pl-4 pr-1 text-[14px] text-error-dark"
          >
            <p className="flex-1">{error}</p>
            <button type="button" onClick={clearError} className={iconButton} aria-label="알림 닫기">
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* 단계 내용 — 제자리에서 불투명도만 */}
        <div key={step} className="animate-paper-in">
          {step === 'mode-select' && (
            <ModeSelectionStep onSelected={preset ? () => selectTemplate(preset) : undefined} />
          )}
          {step === 'template-select' && <TemplateSelectionStep />}
          {step === 'title-input' && <TitleInputStep />}
        </div>
      </main>
    </div>
  )
}
