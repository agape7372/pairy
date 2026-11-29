'use client'

/**
 * 위스퍼 작성 폼 — 공용 Modal 안에 놓인다(바깥 껍데기 없음).
 * 받는 사람 · 메시지 · 선물 · 테마 · 사라짐 · 예약 · 선착순 → onSend.
 */

import { useCallback, useState, memo, useMemo, useId, type ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'
import { playClickSound } from '@/lib/utils/whisperSound'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { Input } from '@/components/ui/input'
import type { WhisperTheme, WhisperType, WhisperPayload, WhisperGiftPayload } from '@/types/whisper'
import { WHISPER_THEMES, getGiftTypeLabel } from '@/types/whisper'
import { normalizeUsername, type SendWhisperInput } from '@/hooks/useWhisper'

interface WhisperComposerProps {
  /** 열림 여부(Modal 이 맡지만 호환용으로 받는다) */
  isOpen: boolean
  onClose: () => void
  /** 한 사람에게 보낸다(받는 사람 = 아이디) */
  onSend: (input: SendWhisperInput) => Promise<void>
  /** 붙일 수 있는 선물 */
  availableGifts?: WhisperGiftPayload[]
}

const THEMES = Object.values(WHISPER_THEMES)

function giftName(gift: WhisperGiftPayload): string {
  switch (gift.type) {
    case 'STICKER':
      return gift.stickerName
    case 'TEMPLATE':
      return gift.templateName
    case 'COUPON':
      return gift.couponCode
    case 'EXCLUSIVE_CONTENT':
      return gift.contentTitle
  }
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="space-y-2">
      <p className="text-[13px] font-bold text-ink-soft">{label}</p>
      {children}
    </div>
  )
}

function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <span className="text-sm font-semibold text-ink">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => {
          playClickSound()
          onChange(!checked)
        }}
        className={cn(
          "relative h-6 w-10 shrink-0 rounded-full border-[1.5px] border-outline transition-colors duration-[120ms] after:absolute after:-inset-x-1 after:-inset-y-2.5 after:content-['']",
          checked ? 'bg-sticker-mint' : 'bg-paper-sunk'
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'absolute top-1/2 left-0.5 size-4 -translate-y-1/2 rounded-full border border-outline bg-sticker-paper transition-transform duration-[120ms] ease-out',
            checked && 'translate-x-4'
          )}
        />
      </button>
    </div>
  )
}

export const WhisperComposer = memo(function WhisperComposer({
  isOpen,
  onClose,
  onSend,
  availableGifts,
}: WhisperComposerProps) {
  const [recipient, setRecipient] = useState('')
  const [message, setMessage] = useState('')
  const [gift, setGift] = useState<WhisperGiftPayload | null>(null)
  const [theme, setTheme] = useState<WhisperTheme>('NIGHT')
  const [isScheduled, setIsScheduled] = useState(false)
  const [scheduledAt, setScheduledAt] = useState<string | null>(null)
  const [ephemeral, setEphemeral] = useState(false)
  const [limitedQuantity, setLimitedQuantity] = useState(0)
  const [isSending, setIsSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const messageId = useId()

  const whisperType: WhisperType = useMemo(() => {
    if (gift) return 'GIFT'
    if (limitedQuantity > 0) return 'SECRET_EVENT'
    return 'NOTICE'
  }, [gift, limitedQuantity])

  const isValid = useMemo(() => {
    if (!message.trim()) return false
    if (!normalizeUsername(recipient)) return false
    if (isScheduled && !scheduledAt) return false
    return true
  }, [message, recipient, isScheduled, scheduledAt])

  const handleSend = useCallback(async () => {
    if (!isValid || isSending) return

    setIsSending(true)
    setSendError(null)
    try {
      const payload: WhisperPayload = {
        message: message.trim(),
        gift: gift || undefined,
        ephemeral: ephemeral || undefined,
        limitedQuantity: limitedQuantity > 0 ? limitedQuantity : undefined,
      }

      await onSend({
        receiverUsername: normalizeUsername(recipient),
        whisperType,
        payload,
        scheduledAt: isScheduled ? scheduledAt : null,
        theme,
      })

      setMessage('')
      setGift(null)
      setEphemeral(false)
      setLimitedQuantity(0)
      setIsScheduled(false)
      setScheduledAt(null)
      onClose()
    } catch (error) {
      console.error('[WhisperComposer] Send failed:', error)
      // 쓴 글은 그대로 두고 오류 한 줄만 보인다
      setSendError(error instanceof Error && error.message ? error.message : '보내지 못했어요')
    } finally {
      setIsSending(false)
    }
  }, [
    isValid,
    isSending,
    message,
    gift,
    ephemeral,
    limitedQuantity,
    recipient,
    whisperType,
    isScheduled,
    scheduledAt,
    theme,
    onSend,
    onClose,
  ])

  if (!isOpen) return null

  const pick = <T,>(set: (v: T) => void, v: T) => () => {
    playClickSound()
    set(v)
  }

  return (
    <div className="mt-4 space-y-6">
      <div className="space-y-2">
        <label htmlFor={`${messageId}-to`} className="block text-[13px] font-bold text-ink-soft">
          받는 사람
        </label>
        <Input
          id={`${messageId}-to`}
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          placeholder="아이디"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
        />
      </div>

      <div className="space-y-2">
        <label htmlFor={messageId} className="block text-[13px] font-bold text-ink-soft">
          메시지
        </label>
        <textarea
          id={messageId}
          className="block min-h-[120px] w-full resize-none rounded-[14px] border-[1.5px] border-line bg-card px-4 py-3 text-base leading-relaxed text-ink transition-[border-color] duration-150 ease-out placeholder:text-ink-faint hover:border-ink-faint focus:border-outline focus:outline-none"
          placeholder="메시지"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={500}
        />
        <p className="text-right text-xs tabular-nums text-ink-faint">{message.length}/500</p>
      </div>

      {availableGifts && availableGifts.length > 0 && (
        <Field label="선물">
          <div className="flex flex-wrap gap-2">
            <Chip size="sm" selected={!gift} onClick={pick(setGift, null)}>
              없음
            </Chip>
            {availableGifts.map((g, index) => (
              <Chip key={index} size="sm" className="max-w-full" selected={gift === g} onClick={pick(setGift, g)}>
                <span className="shrink-0">{getGiftTypeLabel(g.type)}</span>
                <span className="truncate text-ink-faint">{giftName(g)}</span>
              </Chip>
            ))}
          </div>
        </Field>
      )}

      <Field label="테마">
        <div className="flex flex-wrap gap-2">
          {THEMES.map((t) => (
            <Chip key={t.id} size="sm" selected={theme === t.id} onClick={pick(setTheme, t.id)}>
              {t.name}
            </Chip>
          ))}
        </div>
      </Field>

      <div className="divide-y divide-line rounded-[20px] border-[1.5px] border-line px-4 py-1">
        <Switch label="사라지는 위스퍼" checked={ephemeral} onChange={setEphemeral} />

        <div className="pb-3">
          <Switch
            label="예약 발송"
            checked={isScheduled}
            onChange={(v) => {
              setIsScheduled(v)
              if (!v) setScheduledAt(null)
            }}
          />
          {isScheduled && (
            <Input
              type="datetime-local"
              aria-label="예약 시간"
              value={scheduledAt || ''}
              onChange={(e) => setScheduledAt(e.target.value || null)}
            />
          )}
        </div>

        <div className="flex min-h-14 items-center justify-between gap-3">
          <label htmlFor={`${messageId}-limit`} className="text-sm font-semibold text-ink">
            선착순 인원
          </label>
          <Input
            id={`${messageId}-limit`}
            type="number"
            inputMode="numeric"
            min={0}
            max={1000}
            className="h-10 w-24 text-center tabular-nums"
            value={limitedQuantity || ''}
            onChange={(e) => {
              const value = parseInt(e.target.value) || 0
              setLimitedQuantity(Math.max(0, Math.min(1000, value)))
            }}
            placeholder="없음"
          />
        </div>
      </div>

      <div className="space-y-2">
        {sendError && (
          <p className="text-center text-sm text-error-dark" role="alert">
            {sendError}
          </p>
        )}
        <Button className="w-full" onClick={handleSend} disabled={!isValid} isLoading={isSending}>
          {isScheduled ? '예약하기' : '보내기'}
        </Button>
      </div>
    </div>
  )
})

export default WhisperComposer
