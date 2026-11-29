import { test, expect, type Page } from '@playwright/test'

/**
 * 브라우저 모드(서버 설정 없음) 같이 채우기 — 같은 브라우저의 두 탭이 BroadcastChannel 로 실제로 이어진다.
 * 탭 1: 에디터 → 「같이」 시작 → 초대 코드 / 탭 2: /collab/<코드> → 참가 → 서로 참여자 표시 · 글 반영 · 탭 닫으면 빠짐.
 * 선택자는 role/aria 이름 위주(에디터 겉모습은 계속 바뀐다).
 */

test.skip(({ isMobile }) => Boolean(isMobile), '데스크톱 시나리오')
test.setTimeout(120_000)

const participants = (page: Page) =>
  page.getByRole('list', { name: '지금 함께하는 사람' }).getByRole('listitem')

// 0번 칸은 「작업 제목」(동기화 대상 아님) — 1번부터가 틀 안 글 칸.
const field = (page: Page, index: number) => page.getByRole('textbox').nth(index)

async function waitForEditor(page: Page) {
  await page.locator('canvas').first().waitFor({ state: 'visible', timeout: 60_000 })
}

test('두 탭이 같이 채우고, 닫은 탭은 참여자에서 빠진다', async ({ context }) => {
  await context.addInitScript(() => {
    localStorage.setItem('pairy-onboarding-completed', 'true')
  })

  const host = await context.newPage()
  await host.goto('/canvas-editor/couple-magazine')
  await waitForEditor(host)

  await host.getByRole('button', { name: /협업 세션 시작|같이/ }).first().click()
  await host.waitForURL(/session=/, { timeout: 20_000 })
  const inviteCode = await host.evaluate(
    () => JSON.parse(localStorage.getItem('pairy-collab-session') || '{}').inviteCode as string
  )
  expect(inviteCode).toMatch(/^[A-Z0-9]{6}$/)
  // 시작하자마자 초대 창에 코드가 보인다
  await expect(host.getByText(inviteCode).first()).toBeVisible()

  const guest = await context.newPage()
  await guest.goto(`/collab/${inviteCode}`)
  await guest.getByRole('button', { name: /참가/ }).click()
  await guest.waitForURL(/\/canvas-editor\/.*session=/, { timeout: 30_000 })
  await waitForEditor(guest)

  // 서로의 참여자 표시
  await expect(participants(host)).toHaveCount(2, { timeout: 20_000 })
  await expect(participants(guest)).toHaveCount(2, { timeout: 20_000 })

  // 탭 1 → 탭 2
  await field(host, 1).fill('같이 채운 이름')
  await expect(field(guest, 1)).toHaveValue('같이 채운 이름', { timeout: 10_000 })

  // 탭 2 → 탭 1
  await field(guest, 2).fill('손님이 쓴 소개')
  await expect(field(host, 2)).toHaveValue('손님이 쓴 소개', { timeout: 10_000 })

  // 탭을 닫으면 유령 참여자가 남지 않는다
  await guest.close({ runBeforeUnload: true })
  await expect(participants(host)).toHaveCount(1, { timeout: 10_000 })

  // 비운 자리는 새 탭이 쓴다(2인 세션이 「가득 찼어요」로 막히지 않는다) · 들어오면 지금 글을 받는다
  const next = await context.newPage()
  await next.goto(`/collab/${inviteCode}`)
  await next.getByRole('button', { name: /참가/ }).click()
  await next.waitForURL(/\/canvas-editor\/.*session=/, { timeout: 30_000 })
  await waitForEditor(next)
  await expect(participants(host)).toHaveCount(2, { timeout: 20_000 })
  await expect(field(next, 1)).toHaveValue('같이 채운 이름', { timeout: 10_000 })
})
