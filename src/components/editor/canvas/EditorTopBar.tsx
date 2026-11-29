'use client'

import Link from 'next/link'
import { ArrowLeft, Check, Download, Keyboard, Redo2, Save, Undo2, Users } from 'lucide-react'
import { Button, PairDots } from '@/components/ui'
import { cn } from '@/lib/utils/cn'
import { ConnectionIndicator } from '@/components/editor/collab'

/** 머리 바 · 캔버스 알약이 같이 쓰는 둥근 아이콘 단추(44px) */
export const iconButton = cn(
  'flex size-11 shrink-0 items-center justify-center rounded-full text-ink-soft',
  'transition-[background-color,color,transform] duration-[80ms] ease-press',
  'hover:bg-paper-sunk hover:text-ink enabled:active:translate-y-px',
  'disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent'
)

interface EditorTopBarProps {
  title: string
  onTitleChange: (value: string) => void
  onExit: (event: React.MouseEvent<HTMLAnchorElement>) => void
  isDirty: boolean
  isSaving: boolean
  lastAutoSave: Date | null
  formatTimeAgo: (date: Date) => string
  onSave: () => void
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  onShowShortcuts: () => void
  activeSessionId?: string
  isCollabConnected: boolean
  participantCount: number
  isStartingCollab: boolean
  onStartCollab: () => void
  onOpenInvite: () => void
  onExport: () => void
}

/** 에디터 머리 바: 뒤로 · 제목 · 저장 상태 · 되돌리기/다시 · 저장 · 같이 · 내보내기 */
export function EditorTopBar({
  title,
  onTitleChange,
  onExit,
  isDirty,
  isSaving,
  lastAutoSave,
  formatTimeAgo,
  onSave,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onShowShortcuts,
  activeSessionId,
  isCollabConnected,
  participantCount,
  isStartingCollab,
  onStartCollab,
  onOpenInvite,
  onExport,
}: EditorTopBarProps) {
  let saveStatus: string | null = null
  if (isSaving) saveStatus = '저장 중'
  else if (isDirty) saveStatus = lastAutoSave ? `자동 저장 ${formatTimeAgo(lastAutoSave)}` : '저장 안 됨'
  else if (lastAutoSave) saveStatus = '저장됨'

  return (
    <header className="flex h-14 shrink-0 items-center gap-1 border-b border-line bg-paper px-1.5 md:gap-2 md:px-3">
      <Link
        href="/templates"
        onClick={onExit}
        className={iconButton}
        aria-label="틀 목록으로"
      >
        <ArrowLeft className="size-5" aria-hidden="true" />
      </Link>

      <div className="flex min-w-0 flex-1 items-center gap-3">
        <input
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          aria-label="작업 제목"
          maxLength={100}
          className={cn(
            'h-10 min-w-0 flex-1 truncate rounded-[12px] border-[1.5px] border-transparent bg-transparent px-2',
            'text-[16px] font-bold text-ink md:max-w-[22rem] md:text-[17px]',
            'transition-colors hover:border-line focus:border-outline focus:bg-card focus:outline-none'
          )}
        />
        {saveStatus && (
          <span
            className="hidden shrink-0 items-center gap-1 text-[13px] text-ink-faint lg:inline-flex"
            aria-live="polite"
          >
            {!isDirty && !isSaving && <Check className="size-3.5" aria-hidden="true" />}
            {saveStatus}
          </span>
        )}
      </div>

      <div className="hidden items-center md:flex" role="group" aria-label="되돌리기 · 다시 하기">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className={iconButton}
          title="되돌리기 (Ctrl+Z)"
          aria-label="되돌리기"
        >
          <Undo2 className="size-[18px]" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          className={iconButton}
          title="다시 하기 (Ctrl+Y)"
          aria-label="다시 하기"
        >
          <Redo2 className="size-[18px]" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onShowShortcuts}
          className={iconButton}
          title="단축키 도움말 (?)"
          aria-label="단축키 도움말"
        >
          <Keyboard className="size-[18px]" aria-hidden="true" />
        </button>
        <span className="mx-1 h-6 w-px bg-line" aria-hidden="true" />
      </div>

      <button
        type="button"
        onClick={onSave}
        disabled={!isDirty || isSaving}
        aria-label={isSaving ? '저장 중' : '작업 저장'}
        title="저장 (Ctrl+S)"
        className={cn(iconButton, 'md:w-auto md:gap-1.5 md:px-3.5 md:text-[14px] md:font-bold')}
      >
        {isSaving ? (
          <PairDots size="sm" label="저장 중" />
        ) : (
          <Save className="size-[18px]" aria-hidden="true" />
        )}
        <span className="hidden md:inline">저장</span>
      </button>

      {activeSessionId ? (
        <button
          type="button"
          onClick={onOpenInvite}
          className={cn(
            'flex h-11 shrink-0 items-center gap-2 rounded-full border-[1.5px] border-line px-3 text-[14px] font-bold text-ink',
            'transition-colors duration-[80ms] hover:border-outline'
          )}
          title="초대 공유"
          aria-label={`초대 공유 (${participantCount}명)`}
        >
          <ConnectionIndicator
            sessionId={activeSessionId}
            isConnected={isCollabConnected}
            size="sm"
            showLabel={false}
          />
          <span aria-hidden="true">{isCollabConnected ? `${participantCount}명` : '대기'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onStartCollab}
          disabled={isStartingCollab}
          className={cn(iconButton, 'md:w-auto md:gap-1.5 md:px-3.5 md:text-[14px] md:font-bold md:text-ink')}
          title="같이 채우기"
          aria-label="같이 채우기 시작"
        >
          {isStartingCollab ? (
            <PairDots size="sm" label="시작하는 중" />
          ) : (
            <Users className="size-[18px]" aria-hidden="true" />
          )}
          <span className="hidden md:inline">같이</span>
        </button>
      )}

      <Button
        size="sm"
        onClick={onExport}
        data-tour="export-btn"
        aria-label="내보내기"
        className="ml-0.5 mr-2.5 size-11 px-0 md:ml-1 md:mr-0 md:h-10 md:w-auto md:px-4"
      >
        <Download className="size-[18px]" aria-hidden="true" />
        <span className="hidden md:inline">내보내기</span>
      </Button>
    </header>
  )
}
