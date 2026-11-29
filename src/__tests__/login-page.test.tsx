import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LoginPage from '@/app/(main)/login/page'

// 로그인 화면 세 상태: ① 브라우저 모드 ② 세션 없음 ③ 둘러보기(익명) 세션 — 배선이 살아 있는지
const mockConfigured = jest.fn(() => true)
const mockUser = jest.fn()
const mockEnsureSession = jest.fn()
const mockLinkProvider = jest.fn()

jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
}))
jest.mock('@/lib/supabase/client', () => ({
  isSupabaseConfigured: () => mockConfigured(),
  createClient: jest.fn(),
}))
jest.mock('@/hooks/useUser', () => ({ useUser: () => mockUser() }))
jest.mock('@/lib/auth/session', () => ({
  ensureSession: () => mockEnsureSession(),
  linkProvider: (...a: unknown[]) => mockLinkProvider(...a),
  attachEmail: jest.fn(),
}))

beforeEach(() => {
  jest.clearAllMocks()
  mockConfigured.mockReturnValue(true)
  mockUser.mockReturnValue({ user: null, isLoading: false, isAnonymous: false })
})

it('① 브라우저 모드: 폼 대신 틀 채우기', () => {
  mockConfigured.mockReturnValue(false)
  render(<LoginPage />)
  expect(screen.getByRole('link', { name: '틀 채우기' })).toHaveAttribute('href', '/editor/new')
  expect(screen.queryByPlaceholderText('이메일')).toBeNull()
})

it('② 세션 없음: 첫 단추 둘러보기로 시작 → ensureSession', async () => {
  mockEnsureSession.mockResolvedValue(null)
  render(<LoginPage />)
  expect(screen.getByRole('heading', { name: '로그인' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: '둘러보기로 시작' }))
  expect(mockEnsureSession).toHaveBeenCalledTimes(1)
  // 실패하면 한 줄 오류
  expect(await screen.findByRole('alert')).toHaveTextContent('시작하지 못했어요')
})

it('③ 익명 세션: 계정 연결 · 소셜은 linkProvider', async () => {
  mockUser.mockReturnValue({ user: { id: 'u1' }, isLoading: false, isAnonymous: true })
  mockLinkProvider.mockResolvedValue({ error: '연결하지 못했어요.' })
  render(<LoginPage />)
  expect(screen.getByRole('heading', { name: '계정 연결' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '둘러보기로 시작' })).toBeNull()
  expect(screen.getByRole('button', { name: '이메일 연결' })).toBeInTheDocument()
  // 로그인 수단은 이메일 · Google 뿐(DL-0002)
  expect(screen.queryByRole('button', { name: /X 계정/ })).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'Google 계정 연결' }))
  await waitFor(() => expect(mockLinkProvider).toHaveBeenCalledWith('google', '/'))
  expect(await screen.findByRole('alert')).toHaveTextContent('연결하지 못했어요.')
})
