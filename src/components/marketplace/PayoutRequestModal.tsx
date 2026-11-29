'use client'

import { useState, useEffect, useId } from 'react'
import { CheckCircle } from 'lucide-react'
import { Button, Modal, Input } from '@/components/ui'
import { cn } from '@/lib/utils/cn'
import { formatCurrency } from '@/hooks/useCreatorEarnings'

interface PayoutRequestModalProps {
  isOpen: boolean
  onClose: () => void
  availableAmount: number
  /** 신청 처리 — false 반환 시 실패로 표시 (M4: 서버 원장 기록) */
  onSubmit: (amount: number, bankInfo: BankInfo) => Promise<boolean> | boolean
}

interface BankInfo {
  bankName: string
  accountNumber: string
  accountHolder: string
}

const BANKS = [
  '국민은행',
  '신한은행',
  '우리은행',
  '하나은행',
  'IBK기업은행',
  '농협은행',
  '카카오뱅크',
  '토스뱅크',
  'SC제일은행',
  '케이뱅크',
]

export const MIN_PAYOUT = 10000 // 최소 정산 금액

type Errors = Partial<BankInfo & { amount: string }>

function Field({ id, label, error, aside, children }: {
  id: string
  label: string
  error?: string
  aside?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div>
      <div className="mb-1.5 flex min-h-6 items-center justify-between">
        <label htmlFor={id} className="text-sm font-bold text-ink">{label}</label>
        {aside}
      </div>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-error-dark">{error}</p>
      )}
    </div>
  )
}

/** 줄 맞춘 이름표 · 값 한 줄 */
function Row({ label, value, strong }: { label: string; value: React.ReactNode; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="shrink-0 text-sm text-ink-soft">{label}</dt>
      <dd className={cn('min-w-0 truncate text-right tabular-nums text-ink', strong ? 'text-lg font-extrabold' : 'font-semibold')}>
        {value}
      </dd>
    </div>
  )
}

export function PayoutRequestModal({
  isOpen,
  onClose,
  availableAmount,
  onSubmit,
}: PayoutRequestModalProps) {
  const [step, setStep] = useState<'form' | 'confirm' | 'success'>('form')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [amount, setAmount] = useState(availableAmount)
  const [bankInfo, setBankInfo] = useState<BankInfo>({
    bankName: '',
    accountNumber: '',
    accountHolder: '',
  })
  const [errors, setErrors] = useState<Errors>({})
  const uid = useId()
  const ids = { amount: `${uid}-amount`, bank: `${uid}-bank`, account: `${uid}-account`, holder: `${uid}-holder` }

  // availableAmount prop이 변경되면 amount state 동기화
  useEffect(() => {
    if (isOpen && step === 'form') {
      setAmount(availableAmount)
    }
  }, [availableAmount, isOpen, step])

  const validate = (): boolean => {
    const newErrors: Errors = {}

    if (amount < MIN_PAYOUT) {
      newErrors.amount = `${formatCurrency(MIN_PAYOUT)}부터 신청할 수 있어요`
    }
    if (!Number.isSafeInteger(amount)) {
      newErrors.amount = '1원 단위 정수로 적어 주세요'
    }
    if (amount > availableAmount) {
      newErrors.amount = '정산 가능 금액보다 많아요'
    }
    if (!bankInfo.bankName) {
      newErrors.bankName = '은행을 골라 주세요'
    }
    if (!bankInfo.accountNumber || bankInfo.accountNumber.length < 10) {
      newErrors.accountNumber = '계좌번호를 확인해 주세요'
    }
    if (!bankInfo.accountHolder || bankInfo.accountHolder.length < 2) {
      newErrors.accountHolder = '예금주를 적어 주세요'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleNext = () => {
    if (validate()) {
      setStep('confirm')
    }
  }

  const handleSubmit = async () => {
    setIsSubmitting(true)
    try {
      const ok = await onSubmit(amount, bankInfo)
      if (ok) {
        setStep('success')
      } else {
        setErrors({ amount: '신청하지 못했어요. 다시 시도해 주세요' })
        setStep('form')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleClose = () => {
    if (isSubmitting) return
    setStep('form')
    setAmount(availableAmount)
    setBankInfo({ bankName: '', accountNumber: '', accountHolder: '' })
    setErrors({})
    onClose()
  }

  const described = (key: keyof Errors, id: string) =>
    errors[key] ? { 'aria-describedby': `${id}-error`, error: true } : {}

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={step === 'success' ? undefined : '정산 신청'}
      ariaLabel="정산 신청"
      size="sm"
    >
      {step === 'form' && (
        <form
          className="mt-4 space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            handleNext()
          }}
        >
          <dl className="rounded-[14px] bg-paper-sunk px-4 py-1">
            <Row label="정산 가능" value={formatCurrency(availableAmount)} strong />
          </dl>

          <Field
            id={ids.amount}
            label="금액"
            error={errors.amount}
            aside={
              <button
                type="button"
                onClick={() => setAmount(availableAmount)}
                className="rounded-full px-2 text-sm font-semibold text-primary-700 hover:underline"
              >
                전액
              </button>
            }
          >
            <div className="relative">
              <Input
                id={ids.amount}
                type="number"
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                min={MIN_PAYOUT}
                max={availableAmount}
                step={1}
                className="pr-10 text-right tabular-nums"
                {...described('amount', ids.amount)}
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-ink-faint" aria-hidden="true">
                원
              </span>
            </div>
          </Field>

          <Field id={ids.bank} label="은행" error={errors.bankName}>
            <select
              id={ids.bank}
              value={bankInfo.bankName}
              onChange={(e) => setBankInfo({ ...bankInfo, bankName: e.target.value })}
              aria-invalid={errors.bankName ? true : undefined}
              aria-describedby={errors.bankName ? `${ids.bank}-error` : undefined}
              className={cn(
                'h-11 w-full rounded-[14px] border-[1.5px] bg-card px-4 text-base text-ink',
                'focus:outline-none',
                errors.bankName ? 'border-error-dark' : 'border-line hover:border-ink-faint focus:border-outline'
              )}
            >
              <option value="">은행 고르기</option>
              {BANKS.map((bank) => (
                <option key={bank} value={bank}>
                  {bank}
                </option>
              ))}
            </select>
          </Field>

          <Field id={ids.account} label="계좌번호" error={errors.accountNumber}>
            <Input
              id={ids.account}
              inputMode="numeric"
              autoComplete="off"
              value={bankInfo.accountNumber}
              onChange={(e) => setBankInfo({ ...bankInfo, accountNumber: e.target.value.replace(/\D/g, '') })}
              placeholder="숫자만"
              className="tabular-nums"
              {...described('accountNumber', ids.account)}
            />
          </Field>

          <Field id={ids.holder} label="예금주" error={errors.accountHolder}>
            <Input
              id={ids.holder}
              value={bankInfo.accountHolder}
              onChange={(e) => setBankInfo({ ...bankInfo, accountHolder: e.target.value })}
              {...described('accountHolder', ids.holder)}
            />
          </Field>

          <Button type="submit" className="w-full">
            다음
          </Button>
        </form>
      )}

      {step === 'confirm' && (
        <div className="mt-4">
          <dl className="divide-y divide-line rounded-[14px] bg-paper-sunk px-4 py-1">
            <Row label="신청 금액" value={formatCurrency(amount)} strong />
            <Row label="은행" value={bankInfo.bankName} />
            <Row label="계좌번호" value={bankInfo.accountNumber} />
            <Row label="예금주" value={bankInfo.accountHolder} />
          </dl>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <Button variant="outline" onClick={() => setStep('form')} disabled={isSubmitting}>
              고치기
            </Button>
            <Button onClick={handleSubmit} isLoading={isSubmitting}>
              신청하기
            </Button>
          </div>
        </div>
      )}

      {step === 'success' && (
        <div className="flex flex-col items-center pt-4 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-success-light text-success-dark">
            <CheckCircle className="size-7" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-xl font-bold text-ink">신청했어요</h2>
          <p className="mt-1 text-sm tabular-nums text-ink-soft">{formatCurrency(amount)} · 영업일 3~5일 안에 입금돼요</p>
          <Button className="mt-6 w-full" onClick={handleClose}>
            확인
          </Button>
        </div>
      )}
    </Modal>
  )
}
