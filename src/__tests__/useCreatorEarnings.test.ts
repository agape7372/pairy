import { act, renderHook, waitFor } from '@testing-library/react'
import { webcrypto } from 'node:crypto'
import { TextEncoder } from 'node:util'

Object.defineProperty(globalThis, 'crypto', {
  configurable: true,
  value: webcrypto,
})
Object.defineProperty(globalThis, 'TextEncoder', {
  configurable: true,
  value: TextEncoder,
})

jest.mock('@/lib/supabase/client', () => ({
  createClient: jest.fn(),
  IS_DEMO_MODE: false,
}))

jest.mock('@/stores/marketplaceStore', () => ({
  COMMISSION_RATE: 0.2,
  useMarketplaceStore: jest.fn(
    (selector: (state: {
      sales: never[]
      payoutRequests: never[]
      requestPayout: jest.Mock
    }) => unknown) =>
      selector({
        sales: [],
        payoutRequests: [],
        requestPayout: jest.fn(),
      })
  ),
}))

import { createClient } from '@/lib/supabase/client'
import {
  calculateCreatorNetAmount,
  useCreatorEarnings,
} from '@/hooks/useCreatorEarnings'
import type { Database } from '@/types/database.types'

interface QueryChain {
  select: jest.Mock
  eq: jest.Mock
  gt: jest.Mock
  order: jest.Mock
  then: (
    resolve: (value: { data: unknown[]; error: null }) => unknown,
    reject?: (reason: unknown) => unknown
  ) => Promise<unknown>
}

function queryWithData(data: unknown[] = []): QueryChain {
  const query = {} as QueryChain
  for (const method of ['select', 'eq', 'gt', 'order'] as const) {
    query[method] = jest.fn(() => query)
  }
  query.then = (resolve, reject) =>
    Promise.resolve({ data, error: null }).then(resolve, reject)
  return query
}

const mockedCreateClient = createClient as jest.Mock
const getUser = jest.fn()
const from = jest.fn()
const rpc = jest.fn()
const storedAttempt = () => {
  const stored = sessionStorage.getItem('pairy:payout-request-id:creator-1')
  return stored ? JSON.parse(stored) as { requestId: string; fingerprint: string } : null
}

const payoutReceipt: Database['public']['Functions']['request_payout']['Returns'] = {
  id: 'payout-1',
  request_id: '00000000-0000-4000-8000-000000000001',
  amount: 10000,
  status: 'pending',
  processed_at: null,
  created_at: '2026-07-28T00:00:00.000Z',
}

beforeEach(() => {
  jest.clearAllMocks()
  sessionStorage.clear()
  getUser.mockResolvedValue({
    data: { user: { id: 'creator-1' } },
  })
  from.mockImplementation(() => queryWithData())
  rpc.mockImplementation((_: string, args: { p_request_id: string }) =>
    Promise.resolve({
      data: { ...payoutReceipt, request_id: args.p_request_id },
      error: null,
    })
  )
  mockedCreateClient.mockReturnValue({
    auth: { getUser },
    from,
    rpc,
  })
})

describe('useCreatorEarnings · C-4 정산 RPC', () => {
  it('프로덕션 정산 신청을 request_payout RPC로 보내고 반환 행을 상태에 반영한다', async () => {
    const { result } = renderHook(() => useCreatorEarnings())
    let succeeded = false
    expect(result.current.isLoading).toBe(true)

    await waitFor(() => {
      expect(from).toHaveBeenCalledTimes(2)
      expect(result.current.isLoading).toBe(false)
    })

    await act(async () => {
      succeeded = await result.current.requestPayout(10000, {
        bankName: '국민은행',
        accountNumber: '1234567890',
        accountHolder: '홍길동',
      })
    })

    expect(succeeded).toBe(true)
    expect(rpc).toHaveBeenCalledWith('request_payout', {
      p_request_id: expect.stringMatching(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      ),
      p_amount: 10000,
      p_bank_name: '국민은행',
      p_account_number: '1234567890',
      p_account_holder: '홍길동',
    })
    expect(result.current.payoutRequests[0]).toEqual({
      id: 'payout-1',
      amount: 10000,
      status: 'pending',
      requestedAt: '2026-07-28T00:00:00.000Z',
      processedAt: null,
      bankInfo: {
        bankName: '',
        accountNumber: '',
        accountHolder: '',
      },
    })
    expect(sessionStorage.length).toBe(0)
  })

  it('불명확한 실패 뒤 재시도는 같은 request_id를 쓰고 성공한 뒤에만 폐기한다', async () => {
    rpc.mockResolvedValueOnce({
      data: null,
      error: { message: 'NETWORK_RESPONSE_LOST' },
    })
    const { result } = renderHook(() => useCreatorEarnings())
    let succeeded = true

    await waitFor(() => {
      expect(from).toHaveBeenCalledTimes(2)
    })

    await act(async () => {
      succeeded = await result.current.requestPayout(10000, {
        bankName: '국민은행',
        accountNumber: '1234567890',
        accountHolder: '홍길동',
      })
    })

    expect(succeeded).toBe(false)
    expect(result.current.payoutRequests).toEqual([])

    const firstRequestId = rpc.mock.calls[0][1].p_request_id
    expect(storedAttempt()).toEqual({
      requestId: firstRequestId,
      fingerprint: expect.stringMatching(/^[0-9a-f]{64}$/),
    })

    await act(async () => {
      succeeded = await result.current.requestPayout(10000, {
        bankName: '국민은행',
        accountNumber: '1234567890',
        accountHolder: '홍길동',
      })
    })

    expect(succeeded).toBe(true)
    expect(rpc.mock.calls[1][1].p_request_id).toBe(firstRequestId)
    expect(storedAttempt()).toBeNull()

    await act(async () => {
      await result.current.requestPayout(10000, {
        bankName: '국민은행',
        accountNumber: '1234567890',
        accountHolder: '홍길동',
      })
    })

    expect(rpc.mock.calls[2][1].p_request_id).not.toBe(firstRequestId)
  })

  it('실패 뒤 payload가 달라지면 이전 멱등 키를 재사용하지 않는다', async () => {
    rpc.mockResolvedValueOnce({
      data: null,
      error: { message: 'PAYOUT_INSUFFICIENT_BALANCE' },
    })
    const { result } = renderHook(() => useCreatorEarnings())

    await waitFor(() => {
      expect(from).toHaveBeenCalledTimes(2)
    })

    await act(async () => {
      await result.current.requestPayout(10000, {
        bankName: '국민은행',
        accountNumber: '1234567890',
        accountHolder: '홍길동',
      })
    })
    const firstRequestId = rpc.mock.calls[0][1].p_request_id

    await act(async () => {
      await result.current.requestPayout(11000, {
        bankName: '신한은행',
        accountNumber: '0987654321',
        accountHolder: '홍길동',
      })
    })

    expect(rpc.mock.calls[1][1].p_request_id).not.toBe(firstRequestId)
  })

  it('판매 건별 80%를 원 단위 floor하고 정산 목록에서 계좌 PII를 조회하지 않는다', async () => {
    const salesQuery = queryWithData([{
      id: 'purchase-1',
      template_id: 'template-1',
      buyer_id: 'buyer-1',
      amount: 12501,
      created_at: '2026-07-28T00:00:00.000Z',
      templates: { title: '정수 정산 틀' },
      buyer: { display_name: '구매자' },
    }])
    const payoutQuery = queryWithData()
    from.mockImplementation((table: string) =>
      table === 'purchases' ? salesQuery : payoutQuery
    )

    const { result } = renderHook(() => useCreatorEarnings())

    await waitFor(() => {
      expect(result.current.stats.totalEarnings).toBe(10000)
    })

    expect(calculateCreatorNetAmount(12501)).toBe(10000)
    expect(result.current.recentSales[0]).toEqual(
      expect.objectContaining({
        amount: 12501,
        commission: 2501,
        netAmount: 10000,
      })
    )
    expect(payoutQuery.select).toHaveBeenCalledWith(
      'id, request_id, amount, status, processed_at, created_at'
    )
  })
})
