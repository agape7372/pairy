'use client'

import { forwardRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Input, type InputProps } from '@/components/ui/input'

/** 비밀번호 칸 + 보기 단추(44px 누름 칸) */
export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputProps, 'type'>>(
  function PasswordInput({ className, disabled, ...props }, ref) {
    const [shown, setShown] = useState(false)
    return (
      <div className="relative">
        <Input ref={ref} type={shown ? 'text' : 'password'} disabled={disabled} className={`pr-12 ${className ?? ''}`} {...props} />
        <button
          type="button"
          onClick={() => setShown((v) => !v)}
          disabled={disabled}
          aria-label={shown ? '비밀번호 숨기기' : '비밀번호 표시'}
          className="absolute right-0 top-0 flex size-11 items-center justify-center rounded-full text-ink-faint transition-colors hover:text-ink disabled:cursor-not-allowed"
        >
          {shown ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
        </button>
      </div>
    )
  }
)
