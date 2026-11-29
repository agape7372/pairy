import { forwardRef, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/utils/cn'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, type = 'text', ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        aria-invalid={error || undefined}
        className={cn(
          'h-11 w-full rounded-[14px] border-[1.5px] bg-card px-4 text-base text-ink',
          'placeholder:text-ink-faint',
          'transition-[border-color] duration-150 ease-out',
          'focus:outline-none focus-visible:outline-none',
          error ? 'border-error-dark' : 'border-line hover:border-ink-faint focus:border-outline',
          'disabled:cursor-not-allowed disabled:bg-paper-sunk disabled:opacity-60',
          className
        )}
        {...props}
      />
    )
  }
)
Input.displayName = 'Input'

export { Input }
