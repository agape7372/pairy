'use client'

/**
 * PSD 올리기 칸 — 끌어다 놓기 · 읽는 중(PairDots) · 오류.
 * 읽은 결과(ParsedPSD)는 부모가 들고, 레이어 고르기는 PSDLayerList 가 맡는다.
 */

import { useCallback, useState } from 'react'
import { Button, PairDots } from '@/components/ui'
import { Dropzone } from '@/components/upload/Dropzone'
import { parseAgPsd, type ParsedPSD } from '@/lib/utils/agPsdParser'

const MAX_PSD_MB = 50

interface PSDUploaderProps {
  onParsed: (psd: ParsedPSD, fileName: string) => void
  disabled?: boolean
}

type UploadState = { kind: 'idle' } | { kind: 'parsing'; value: number; message: string } | { kind: 'error'; message: string }

export default function PSDUploader({ onParsed, disabled = false }: PSDUploaderProps) {
  const [state, setState] = useState<UploadState>({ kind: 'idle' })

  const processFile = useCallback(
    async (file: File) => {
      if (file.name.toLowerCase().split('.').pop() !== 'psd') {
        setState({ kind: 'error', message: 'PSD 파일만 올릴 수 있어요.' })
        return
      }
      if (file.size > MAX_PSD_MB * 1024 * 1024) {
        setState({ kind: 'error', message: `${MAX_PSD_MB}MB까지 올릴 수 있어요.` })
        return
      }

      setState({ kind: 'parsing', value: 0, message: '파일 읽는 중' })
      try {
        const result = await parseAgPsd(file, {
          extractLayerImages: true,
          extractComposite: true,
          maxImageSize: 2048,
          onProgress: (value, message) =>
            setState({ kind: 'parsing', value, message: message.replace(/\.\.\.|!$/g, '') }),
        })
        setState({ kind: 'idle' })
        onParsed(result, file.name)
      } catch (err) {
        console.error('PSD parsing error:', err)
        setState({ kind: 'error', message: '이 파일을 읽지 못했어요.' })
      }
    },
    [onParsed]
  )

  if (state.kind === 'parsing') {
    return (
      <div
        className="flex min-h-[260px] flex-col items-center justify-center gap-4 rounded-[20px] border-[1.5px] border-line bg-paper p-6"
        aria-live="polite"
      >
        <PairDots size="lg" label="PSD 읽는 중" />
        <p className="text-[15px] font-bold text-ink">{state.message}</p>
        <div className="h-2 w-full max-w-[240px] overflow-hidden rounded-full border border-line bg-paper-sunk">
          <div
            className="h-full rounded-full bg-sticker-pink transition-[width] duration-300 ease-out"
            style={{ width: `${state.value}%` }}
          />
        </div>
      </div>
    )
  }

  if (state.kind === 'error') {
    return (
      <div
        role="alert"
        className="flex min-h-[260px] flex-col items-center justify-center gap-4 rounded-[20px] border-[1.5px] border-line bg-paper p-6 text-center"
      >
        <p className="text-[15px] font-bold text-error-dark">{state.message}</p>
        <Button variant="secondary" size="sm" onClick={() => setState({ kind: 'idle' })}>
          다시 시도
        </Button>
      </div>
    )
  }

  return (
    <Dropzone
      label="PSD 끌어다 놓기"
      hint={`PSD · ${MAX_PSD_MB}MB까지`}
      accept=".psd"
      ariaLabel="PSD 파일 고르기"
      onFile={processFile}
      disabled={disabled}
    />
  )
}
