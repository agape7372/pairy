'use client'

/**
 * 초대 공유 모달 컴포넌트
 * 같이 채우기 초대 코드 및 링크 공유
 */

import { useState, useCallback, useEffect } from 'react'
import QRCode from 'qrcode'
import { Copy, Check, Share2, Link, QrCode, MessageCircle } from 'lucide-react'
import { Modal, PairDots } from '@/components/ui'
import { IS_DEMO_MODE } from '@/lib/supabase/client'
import { cn } from '@/lib/utils/cn'

interface InviteShareModalProps {
  isOpen: boolean
  onClose: () => void
  inviteCode: string
  sessionId: string
  maxParticipants?: number
  currentParticipants?: number
}

const copyButton = (done: boolean) =>
  cn(
    'flex size-12 shrink-0 items-center justify-center rounded-[14px] border-[1.5px]',
    'transition-[background-color,border-color,transform] duration-[80ms] ease-press active:translate-y-px',
    done ? 'border-outline bg-sticker-mint text-on-sticker' : 'border-line bg-card text-ink-soft hover:border-outline hover:text-ink'
  )

export function InviteShareModal({
  isOpen,
  onClose,
  inviteCode,
  maxParticipants = 2,
  currentParticipants = 1,
}: InviteShareModalProps) {
  const [copied, setCopied] = useState<'code' | 'link' | null>(null)
  const [showQR, setShowQR] = useState(false)
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)

  const inviteLink = typeof window !== 'undefined'
    ? `${window.location.origin}/collab/${inviteCode}`
    : `/collab/${inviteCode}`

  // QR 실 생성 (M6) — 열 때 한 번 생성, 링크 바뀌면 갱신
  useEffect(() => {
    if (!showQR) return
    let cancelled = false
    QRCode.toDataURL(inviteLink, { width: 320, margin: 1 })
      .then((url) => { if (!cancelled) setQrDataUrl(url) })
      .catch(() => { if (!cancelled) setQrDataUrl(null) })
    return () => { cancelled = true }
  }, [showQR, inviteLink])

  const copyToClipboard = useCallback(async (text: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(type)
      setTimeout(() => setCopied(null), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }, [])

  const shareViaWebShare = useCallback(async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: '페어리 같이 채우기',
          text: `초대 코드: ${inviteCode}`,
          url: inviteLink,
        })
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          console.error('Share failed:', err)
        }
      }
    } else {
      await copyToClipboard(inviteLink, 'link')
    }
  }, [inviteCode, inviteLink, copyToClipboard])

  // 카카오톡 공유 — SDK(앱 키) 없이는 직접 열기가 불가.
  // 모바일이면 OS 공유 시트(카카오톡 선택 가능), 아니면 링크 복사로 대신한다.
  const [kakaoHint, setKakaoHint] = useState(false)
  const shareViaKakao = useCallback(async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: '페어리 같이 채우기',
          text: `초대 코드: ${inviteCode}`,
          url: inviteLink,
        })
        return
      } catch (err) {
        if ((err as Error).name === 'AbortError') return
      }
    }
    await copyToClipboard(inviteLink, 'link')
    setKakaoHint(true)
    setTimeout(() => setKakaoHint(false), 3000)
  }, [inviteCode, inviteLink, copyToClipboard])

  if (!isOpen) return null

  const shareButton = (on = false) =>
    cn(
      'flex h-[60px] flex-col items-center justify-center gap-1 rounded-[14px] border-[1.5px] text-[12px] font-bold',
      'transition-[background-color,border-color,transform] duration-[80ms] ease-press active:translate-y-px',
      on ? 'border-outline bg-sticker-butter text-on-sticker' : 'border-line bg-card text-ink-soft hover:border-outline hover:text-ink'
    )

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="같이 채우기" size="sm">
      <p className="-mt-1 text-[13px] tabular-nums text-ink-soft">
        {currentParticipants}/{maxParticipants}명
      </p>

      <div className="mt-5 space-y-4">
        <div>
          <p className="mb-1.5 text-[13px] font-bold text-ink-soft">초대 코드</p>
          <div className="flex items-center gap-2">
            <p className="flex h-12 flex-1 items-center justify-center rounded-[14px] border-[1.5px] border-dashed border-line bg-paper-sunk font-mono text-[22px] font-bold tracking-[0.3em] text-ink">
              {inviteCode}
            </p>
            <button
              type="button"
              onClick={() => copyToClipboard(inviteCode, 'code')}
              className={copyButton(copied === 'code')}
              aria-label={copied === 'code' ? '코드 복사됨' : '코드 복사'}
            >
              {copied === 'code' ? <Check className="size-5" aria-hidden="true" /> : <Copy className="size-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-[13px] font-bold text-ink-soft">초대 링크</p>
          <div className="flex items-center gap-2">
            <p className="flex h-12 min-w-0 flex-1 items-center rounded-[14px] border-[1.5px] border-line bg-paper-sunk px-3.5 text-[13px] text-ink-soft">
              <span className="truncate">{inviteLink}</span>
            </p>
            <button
              type="button"
              onClick={() => copyToClipboard(inviteLink, 'link')}
              className={copyButton(copied === 'link')}
              aria-label={copied === 'link' ? '링크 복사됨' : '링크 복사'}
            >
              {copied === 'link' ? <Check className="size-5" aria-hidden="true" /> : <Link className="size-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button type="button" onClick={shareViaWebShare} className={shareButton()}>
            <Share2 className="size-5" aria-hidden="true" />
            공유
          </button>
          <button type="button" onClick={shareViaKakao} className={shareButton()}>
            <MessageCircle className="size-5" aria-hidden="true" />
            카카오톡
          </button>
          <button
            type="button"
            onClick={() => setShowQR(!showQR)}
            aria-pressed={showQR}
            className={shareButton(showQR)}
          >
            <QrCode className="size-5" aria-hidden="true" />
            QR
          </button>
        </div>

        {kakaoHint && (
          <p className="text-center text-[12px] text-ink-soft" role="status">
            링크를 복사했어요
          </p>
        )}

        {showQR && (
          <div className="flex justify-center rounded-[14px] border-[1.5px] border-line bg-[#FFFFFF] p-4 animate-paper-in">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- data URL QR, next/image 불필요
              <img src={qrDataUrl} alt={`초대 링크 QR 코드 (${inviteLink})`} className="size-40" />
            ) : (
              <div className="flex size-40 items-center justify-center">
                <PairDots label="QR 만드는 중" />
              </div>
            )}
          </div>
        )}

        {IS_DEMO_MODE && (
          <p className="text-center text-[12px] text-ink-faint">이 브라우저 안에서만 열려요</p>
        )}
      </div>
    </Modal>
  )
}

export default InviteShareModal
