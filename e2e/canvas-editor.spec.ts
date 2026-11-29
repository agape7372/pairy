import { test, expect } from '@playwright/test'

test.describe('Canvas Editor', () => {
  test.skip(({ isMobile }) => Boolean(isMobile), '데스크톱 에디터 시나리오')

  test.beforeEach(async ({ page }) => {
    // 기능 테스트는 첫 방문용 온보딩과 독립적으로 실행한다.
    await page.addInitScript(() => {
      localStorage.setItem('pairy-onboarding-completed', 'true')
    })
    await page.goto('/canvas-editor/couple-magazine')
    await page.locator('canvas').first().waitFor({
      state: 'visible',
      timeout: 15_000,
    })
  })

  test('should load the canvas editor page', async ({ page }) => {
    // 페이지 로드 확인
    await expect(page).toHaveTitle(/pairy/i)

    // 에디터 UI 요소 확인
    await expect(page.locator('header')).toBeVisible()

    // 캔버스 영역 확인
    await expect(page.locator('canvas').first()).toBeVisible()
  })

  test('should have working zoom controls', async ({ page }) => {
    // 줌 컨트롤 버튼 확인
    const zoomInBtn = page.locator('button[title="확대"]')
    const zoomOutBtn = page.locator('button[title="축소"]')
    const zoomResetBtn = page.locator('button[title="처음 크기"]')

    await expect(zoomInBtn).toBeVisible()
    await expect(zoomOutBtn).toBeVisible()
    await expect(zoomResetBtn).toBeVisible()

    const zoomValue = page.getByText(/^\d+%$/).first()
    const beforeZoom = Number.parseInt(
      (await zoomValue.textContent()) || '0',
      10
    )

    // 현재 화면 맞춤 값과 무관하게 줌 인 결과가 증가하는지 확인
    await zoomInBtn.click()
    await expect
      .poll(async () =>
        Number.parseInt((await zoomValue.textContent()) || '0', 10)
      )
      .toBeGreaterThan(beforeZoom)
  })

  test('should have sidebar with tabs', async ({ page }) => {
    // 사이드바 탭 확인
    await expect(page.getByRole('tab', { name: '자캐', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: '글', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: '색', exact: true })).toBeVisible()
  })

  test('should switch sidebar tabs', async ({ page }) => {
    // 색상 탭 클릭
    await page.getByRole('tab', { name: '색', exact: true }).click()

    // 색상 피커 확인
    await expect(page.locator('input[type="color"]').first()).toBeVisible()
  })

  test('should have undo/redo buttons', async ({ page }) => {
    // Undo/Redo 버튼 확인
    const undoBtn = page.getByRole('button', { name: '되돌리기', exact: true })
    const redoBtn = page.getByRole('button', { name: '다시 하기', exact: true })

    await expect(undoBtn).toBeVisible()
    await expect(redoBtn).toBeVisible()
  })

  test('제목만 변경해도 즉시 브라우저에 저장한다', async ({ page }) => {
    const titleInput = page.getByRole('textbox', { name: '작업 제목' })
    const saveButton = page.getByRole('button', { name: '작업 저장' })

    await titleInput.fill('제목 전용 저장 검증')
    await expect(saveButton).toBeEnabled()
    await saveButton.click()

    await expect(page.getByText('이 브라우저에 저장했어요')).toBeVisible()
    const savedTitle = await page.evaluate(() => {
      const draftId = new URL(window.location.href).searchParams.get('draft')
      const raw = draftId
        ? localStorage.getItem(`pairy-autosave-draft-${draftId}`)
        : null
      return raw ? JSON.parse(raw).title : null
    })
    expect(savedTitle).toBe('제목 전용 저장 검증')

    // ?draft= 로 다시 열면 이 브라우저 저장본을 바로 펼친다(복구 제안 토스트 없이)
    await page.reload()
    await expect(
      page.getByRole('textbox', { name: '작업 제목' })
    ).toHaveValue('제목 전용 저장 검증')
  })

  test('그림을 올린 작품도 저장되고 새로 고쳐도 남는다', async ({ page }) => {
    // 올린 그림은 blob: 주소라 저장할 때 fetch 로 읽어 data: 로 바꾼다.
    // CSP connect-src 에 blob: 이 빠지면 여기서 「저장하지 못했어요」가 난다(jsdom 시험은 CSP 를 못 본다).
    const png = await page.locator('header').screenshot()
    await page.locator('input[type="file"]').first().setInputFiles({
      name: 'a.png',
      mimeType: 'image/png',
      buffer: png,
    })
    const saveButton = page.getByRole('button', { name: '작업 저장' })
    await expect(saveButton).toBeEnabled()
    await saveButton.click()
    await expect(page.getByText('이 브라우저에 저장했어요')).toBeVisible()

    const savedImages = await page.evaluate(() => {
      const draftId = new URL(window.location.href).searchParams.get('draft')
      const raw = draftId
        ? localStorage.getItem(`pairy-autosave-draft-${draftId}`)
        : null
      return raw ? Object.values(JSON.parse(raw).images ?? {}) : []
    })
    expect(
      savedImages.some(
        (url) => typeof url === 'string' && url.startsWith('data:image/')
      )
    ).toBe(true)

    await page.reload()
    await expect(page.locator('img[src^="data:image/"]').first()).toBeVisible()
  })

  test('내 스티커: Delete 는 캔버스 것만 지우고, 보관함에서 지워도 붙인 것은 저장된다', async ({ page }) => {
    // 보관함과 캔버스가 같은 blob: 주소를 쓰면 보관함에서 지울 때 붙인 그림까지 죽어 저장이 깨진다.
    // 붙인 직후 포커스는 패널 단추에 남는다 — 거기서 Delete 를 받으면 보관함의 스티커가 지워진다.
    const png = await page.locator('header').screenshot()
    await page.getByRole('tab', { name: '스티커', exact: true }).click()
    await page.getByRole('tab', { name: '내 스티커' }).click()
    await page.locator('input[type="file"]').last().setInputFiles({
      name: 's.png',
      mimeType: 'image/png',
      buffer: png,
    })
    const add = page.getByRole('button', { name: /스티커를 캔버스에 추가/ })
    // 캔버스에 붙은 스티커 수(렌더러가 묶음마다 `sticker:` id 를 붙인다)
    const onCanvas = () =>
      page.evaluate(
        "window.Konva.stages[0].find((n) => String(n.id()).startsWith('sticker:')).length"
      )

    await add.first().click()
    await expect.poll(onCanvas).toBe(1)
    await page.keyboard.press('Delete')
    await expect.poll(onCanvas).toBe(0)
    await expect(add).toHaveCount(1)

    await add.first().click()
    await expect.poll(onCanvas).toBe(1)
    // 보관함의 지우기(붙인 스티커 목록의 「스티커 지우기」와 다른 단추)
    await page.getByRole('button', { name: 's 스티커 지우기' }).click()
    await expect(add).toHaveCount(0)
    await page.getByRole('button', { name: '작업 저장' }).click()
    await expect(page.getByText('이 브라우저에 저장했어요')).toBeVisible()
  })

  test('should have export button', async ({ page }) => {
    // 내보내기 버튼 확인
    const exportBtn = page.getByRole('button', { name: /내보내기/ })
    await expect(exportBtn).toBeVisible()

    // 클릭하면 모달 열림
    await exportBtn.click()
    await expect(page.getByText('그림 내보내기')).toBeVisible()
  })
})

test.describe('Canvas Editor - Mobile', () => {
  test.use({ viewport: { width: 375, height: 667 } })

  test('should be responsive on mobile', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('pairy-onboarding-completed', 'true')
    })
    await page.goto('/canvas-editor/couple-magazine')

    // 모바일에서도 캔버스 표시
    await expect(page.locator('canvas').first()).toBeVisible()

    // 헤더 표시
    await expect(page.locator('header')).toBeVisible()
  })
})
