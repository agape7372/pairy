# pairy 재탄생 — 현황 (2026-11-29 종료 기록 · 밤 에디터 재검수 · 정리 점검 · 커밋 `635c6f0`)

재개하는 사람은 이 파일 하나로 이어 간다. 설계 정본 = `docs/rebirth/DESIGN.md`(콘셉트 · 토큰 · 모션 · 글 규칙 · §10 공용 부품 쓰는 법) · `docs/rebirth/SCREENS.md`(화면 묶음 명세).

## 지시

- 원문: 「만들다 중단했던 서비스 pairy 총체적으로 뒤엎어서 프론트 백엔드 디자인 모두다 과감하게(특히 프론트) 뒤엎고 완성형 홈페이지로 재탄생시켜줘 내부 기능들도 재검수하고 … 보안은 나중에 따로 검사해서 해결할테니 일단 기능과 디자인, 배치, 모션 등에 집중해줘」
- 보안은 범위 밖. PR #114 보류 그대로.
- 추가 지시(11-29): 「기존 요정컨셉이랑 모션 애니메이션 스타일은 묻힌거같아서 홈페이지 시안 한 두세개만 더 병렬로짜줄래?」
- 그 뒤 사용자 말 셋(11-29, 원문):
  - A: 「요즘 웹게임이나 개인이 만든 웹 앱(커스텀?) 코코포리아 이런것도 엄청 유행해서 관련 카테고리도있으면 좋겠어 / 사전조사 철저히 하고 진행」
  - B: 「홈페이지 자체는 첫 시안이 깔끔한데 / 모션같은건 다른시안이 맘에드는대신 / 리본이랑 나 너 커서가 구리고(그냥 마우스커서가 나음) / 스크롤할때 점선으로가는것도 유치한날개도 별로야」
  - C: 「첫번째가제일깔끔 / 두번짼 색조랑 그라데이션떡칠에 촌스럽고 ai티남 / 세번째는 깔끔한대신 그림자버튼이 ai티남」
  - C 의 그림 순서: 첫째 = 그림책 시안 `/lab/story` · 둘째 = 크림 시안 `/lab/cream` · 셋째 = 요정 가루 시안 `/lab/dust`(「틀 채우기」 단추와 날개 달린 나/너 커서).

## 지금 상태

- 워크트리 `D:\pairy-rebirth` · 가지 `rebirth/2026-11`(origin/main `7b99cde` 에서 땀).
- **커밋 `635c6f0`** `feat(rebirth): pairy 재탄생 — 전 화면 재설계 · 홈 장면 모션 · 에디터 기능 재검수`. 그 위에 이 문서 갱신과 `scripts/shot-compare.mjs` 를 담은 문서 커밋이 하나 더 있다. origin/main 보다 2 앞섬. **푸시 안 함.**
  - 366파일 · +30,889 −34,842(추가 154 · 삭제 40 · 수정 172). 시안 폴더(`src/app/lab` · `src/components/lab`)도 들어 있다.
  - `.shots/` · `.dev.log` · `.uncommitted-codex.patch` 는 `.git/info/exclude` 로 빠져 있어 커밋에 없다.
  - `635c6f0` 메시지의 「136장 중 134장 동일」은 채널 차이 12 이하를 같다고 친 수다. 정확한 수는 아래 「커밋 전 정리 점검」에 있다.
- 원래 체크아웃(바탕화면 `코딩\pairy`, 가지 `codex/editor-hardening-deploy-20260728`, 미커밋 15파일)은 건드리지 않음. 그 diff = `D:\pairy-rebirth\.uncommitted-codex.patch`.

### 한 일

- 바탕
  - 디자인 토큰: 크림 종이 · 먹색 외곽선 스티커 · 분홍 = 나 / 민트 = 너.
  - 글꼴: Bagel Fat One · Pretendard · Gaegu.
  - 공용 부품 `src/components/ui`: Button · Chip · TemplateCard · PageHeader · StepBar · EmptyState · Modal · PairDots 등.
  - 머리 · 아래 탭 · 꼬리 · 홈(`src/components/home`).
- 내장 틀
  - 8개 새로 저작(`public/templates/*.json`, 전부 두 칸형) + 썸네일.
  - 목록 `src/lib/templates/catalog.ts`.
  - 생성기 `scripts/templates/gen.mjs` · `lib.mjs`. 지금 JSON 과 차이 0 확인.
- 데이터 계층
  - `useTemplates`: 내장 틀 먼저 + DB 덧붙임.
  - `useWorks`: 작품 로컬 + 서버.
  - 가짜 데이터 제거 · `editorHref`.
  - 마이그레이션 `supabase/migrations/20260729000002_works_builtin_template.sql`(미적용).
- 계정(종이톡 방식) — `src/lib/auth/session.ts`
  - 익명 `signInAnonymously` → `linkIdentity` Google · 이메일 `updateUser`.
  - X 로그인 뺌(레포 결정 DL-0002).
  - 결제는 Bearer 토큰.
  - 브라우저 모드(서버 설정 없음): 탭마다 손님 신원. 같은 브라우저 탭끼리 같이 채우기가 된다.
- 화면 전부 새 뼈대
  - 틀 · 자료 · 틀 상세 · 작가 · 공유.
  - 에디터: 머리 바 · 모바일 아래 도구 줄 · 내보내기 창 · 시작 마법사 · 같이 채우기 참가.
  - 내 서랍 14화면.
  - 로그인 · 프리미엄 · 결제 결과 · 소개 · 도움말 · 약관 틀.
  - 틀 · 자료 올리기(PSD 포함).
- 내보내기 등급 정책 `canvas/exportPolicy.ts`: 무료 1배 + 워터마크 · 2 · 3배 잠금 · 월 한도.
- 독립 검수 4종 → 고침 1회전 반영
  - 디자인 비평 24건 · 모션/접근성 · 문구 약 130곳 · 죽은 코드.
  - 보고 전문 = `.shots/review/*.md`(git 무시 폴더).
- 정리
  - 죽은 파일 28개 삭제.
  - 의존성 `@webtoon/psd` · `lib0` · `ts-jest` 제거 · `nanoid` 등록.

### 홈 시안 셋 → 판정 끝

| 경로 | 이름 | 판정(사용자 C) |
|---|---|---|
| `/lab/story` | 요정 그림책 | 「첫번째가제일깔끔」. 결과 모션을 가져옴 |
| `/lab/cream` | 딸기 크림 요정 | 「색조랑 그라데이션떡칠에 촌스럽고 ai티남」. 폐기 |
| `/lab/dust` | 요정 가루 | 「깔끔한대신 그림자버튼이 ai티남」. 날개 커서도 뺌 |

- 코드: `src/app/lab/<key>` · `src/components/lab/<key>`. 삭제 승인 대기(커밋 `635c6f0` 에 들어 있어 지워도 되살릴 수 있다).
- 옛 정체성 근거: `docs/master-prompt/12-fairy-motion-principles.md` · `00-overview.md`(Pairy = Pair + Fairy).
- 교훈: 「뒤엎어」라는 지시여도 이름에 담긴 브랜드 콘셉트(요정)와 모션 결은 먼저 확인해 살린다. 옛 설계 문서(`docs/master-prompt`)는 재설계 전에 읽는다.

### 합친 홈 (B · C 반영 · 11-29 밤 확정)

- 확정: 사용자 답 「예」(원문). 직전 끝 보고의 예/아니오 셋(① 스티커 23개를 이대로 쓸까요 ② 합친 홈으로 굳힐까요 ③ 가지 `rebirth/2026-11` 에 커밋할까요)에 한 마디로 답했다. 두뇌는 셋 모두 「예」로 읽었다(해석).

- 방향(두뇌의 해석): 뼈대 = 첫 시안 홈 구성(히어로 · 바로 쓰는 틀 · 쓰는 순서 · 같이 채우기/틀 작가 · 마무리). 결 = 그림책 시안(얇은 선 · 부드러운 단추 · 잔잔한 바탕). 모션 = 그림책 시안 것. 크림 시안은 폐기.
- 뺀 것: 리본 · 날개 · 스크롤 점선 길 · 요정 커서 · 손글씨 「나」「너」. 커서는 글자 없는 보통 화살표(분홍 · 민트).
- 모션 문법 = 「장면」. 선이 그려진다 → 색이 번진다 → 빛이 한 번 피고 스러진다. 정본 = `DESIGN.md` §3 「홈 장면 문법」.
- 대표 장면(`HeroDemo.tsx`): 분홍 커서가 A칸, 민트 커서가 B칸을 채우고 가운데 ✦ 가 핀다. 약 5초, 한 번만.
- 파일: `src/components/home/{Hero,HeroDemo,TemplateShelf,Steps,JoinAndUpload,SceneRoot,art}.tsx` · `scene.module.css` · `src/components/pages/MainPageClient.tsx`. `hero-demo.module.css` 는 지움. 바꾸기 전 원본 = `.shots/backup/home-1129/`.
- 문구는 더하지 않았다. 제목 글꼴도 그대로.

### 공용 단추 (「그림자버튼이 ai티남」 대응)

- 전: 굵은 먹 외곽선 + `0 3px 0` 딱딱한 턱 그림자 + 누르면 3px 내려앉음.
- 후: 면 + 얇은 선 1.5px, 그림자 없음. 올리면 면이 한 톤 짙어지고(`color-mix` 90%) 누르면 `scale(.97)`(150ms). 꺼진 단추는 올려도 반응하지 않는다.
- `--shadow-sticker` · `--shadow-sticker-sm` 을 부드러운 그림자로 다시 정했다. 이 토큰을 쓰는 요금 카드 · 토스트 · 에디터 선택 카드 등도 함께 부드러워졌다. 값은 `DESIGN.md` §2.
- 파일: `src/components/ui/button.tsx` · `src/app/globals.css` · `src/components/layout/bottom-tabs.tsx`(가운데 단추도 같은 결).

### 자료 종류 「웹게임」「웹앱」 (지시 A)

- 해석: 「커스텀」 = 개인이 직접 만든 웹앱으로 읽었다(사용자 확인 대기).
- 자료 종류 여덟: 이메레스 · 트레틀 · 페어틀 · 세션로그 · 코코포리아 · 웹게임 · 웹앱 · 프로그램.
- 웹게임 · 웹앱은 「주소만 올리는」 방식이다. 파일 없음 · 유료 불가 · 줄인 주소 거부. 상세의 주 단추는 「열기」.
- 반론에서 「둘을 한 종류로 합치자」가 나왔으나 따로 두었다(사용자 확인 대기).
- 파일: `src/types/resources.ts`(`UploadMode` · `resourceTarget` · `checkResourceUrl` · `CATEGORY_TAGS`) · `src/app/(main)/resources/new/page.tsx` · `src/components/pages/TemplateDetailClient.tsx` · `src/components/templates/{TemplatesBrowser,Tiles}.tsx` · `src/__tests__/resourceTarget.test.ts`(9건) · `supabase/migrations/20261129000000_resources_link_kinds.sql`(**파일만. 운영 DB 미적용**).
- 조사 자료: `docs/rebirth/research/`.

### 에디터 기능 재검수 (11-29 밤)

- 왜: 사용자가 「에디터는 다 고친거야?」라고 물었다. 아니었다. 앞 종료 기록은 에디터를 「눈으로 본 화면」으로만 닫았고 기능을 끝까지 눌러 보지 않았다. e2e 는 단추가 있는지 위주였고, jest 는 jsdom 이라 CSP · blob 수명을 못 본다.
- 그래서 실제 브라우저로 끝까지 눌러 보는 구동 점검(`scripts/editor-drive.mjs`)을 만들고 나온 고장을 고쳤다. 하위 담당 셋(캔버스 · 패널 · 스티커)이 먼저 고쳤고, 그 뒤 두뇌가 직접 고쳤다.

하위 담당이 고친 것(요지):

| 담당 | 고친 것 |
|---|---|
| 캔버스 | 오른쪽 누름 메뉴가 누른 대상(그림 칸 · 글 · 스티커)의 메뉴를 연다 · 핸들 크기 = 화면 12px(손가락 22px) ÷ 배율 · 틀 장식 층 `shapes` · `overlays` 가 누름을 받지 않게(그림 끌기 · 메뉴가 막혀 있었다) · 칸 안 그림 옮기기 범위 = 키운 크기 기준(`useKonvaImage.ts` `getSlotPanRange` · `nudgeSlotPosition`) · Delete 가 고른 스티커도 지움 · 스티커 층을 맨 위로 · Ctrl+Shift+Z · JPG 내보내기 `image/jpeg` · 붙여넣기 문구 · 검사를 패널과 같게 |
| 패널 | 거절을 토스트로 알림(크기 · 형식) · 글 색 칸이 실제 색을 보임 · 숫자 칸 잘림 · 이름표 중복 · 오류 화면을 앱 오류 화면 꼴로 · 시작 마법사 단계 막대를 공용 `StepBar` 로 · 「그라데이션」 펼침 · 저장한 스타일의 단추 안 단추 · 자캐 고르기 다시 짬(칸마다 이름 · 그림 · 색) · 스티커를 붙이면 「자캐」 탭으로 넘어가던 것 · 같은 글 · 칸을 다시 누르면 그 탭으로(스토어 `selectionNonce`) |
| 스티커 | 스티커 23개 새로 그림(팩 「장식」 13 · 「메모」 10, 팩 이름 「프레임」→「메모」) · 생성기 · 점검 스크립트 |

두뇌가 직접 고친 것:

1. 내 스티커를 붙인 직후 Delete 를 누르면 보관함의 스티커가 지워졌다. 포커스가 패널 단추에 남아 그 단추가 키를 받고 전파를 막았다. 지워지며 blob 주소가 해제돼 캔버스에 붙인 같은 그림이 죽었고 저장이 「저장하지 못했어요」로 실패했다.
   - `stickers/UserStickerPanel.tsx`: 단추의 Delete · Backspace 단축 제거. 보관함에서 지우기는 옆 단추.
   - `canvas/EditorSidebar.tsx` `handleAddSticker`: 보관함 주소를 같이 쓰지 않고 캔버스 몫 blob 주소를 새로 만든다. 수명은 스토어 `revokeUnreferencedBlobUrls`.
2. 글꼴 목록(`text/FontSelector.tsx`) · 오른쪽 누름 메뉴(`canvas/ContextMenu.tsx`)를 Esc 로 닫으면 캔버스의 Esc(선택 풀기)까지 가서 글 꾸미기 패널이 통째로 닫혔다 → Esc 처리에 `e.stopPropagation()`.
3. 캔버스 빈 곳을 눌러도 선택이 안 풀렸다(Esc 뿐. 폰에는 Esc 가 없다) → `canvas/TemplateRenderer.tsx` Stage `onClick` · `onTap` 에서 배경을 누르면 `onSlotClick(null)`. 오른쪽 누름은 메뉴 몫이라 뺐다.
4. 폰에서 스티커 핸들이 스티커를 덮었다(25% 배율이면 핸들이 캔버스 88px, 스티커는 110px). 몸통을 끌면 옮겨지는 대신 크기가 바뀌었다 → `renderers/StickerRenderer.tsx`: 짧은 변이 핸들의 3배보다 작으면 Transformer `padding` 을 핸들 반 크기로 줘 핸들을 바깥으로 민다.
5. 스티커를 연달아 붙이면 한가운데에 겹쳤다 → `EditorSidebar.tsx`: 이미 붙은 수 % 6 × 28px 만큼 비껴 놓는다.
6. 첫 방문 안내(OnboardingTour)를 에디터에서 뗐다. 제목만 든 카드 다섯 장이 화면을 어둡게 덮고 「다음」만 다섯 번 누르게 했다. `canvas/CanvasEditor.tsx` 에서 렌더 · `useOnboarding()` · import 를 뺐다. `OnboardingTour.tsx` 와 `index.ts` export 는 남겼다(되살리려면 그 세 곳을 다시 붙인다).
7. 사이드바 슬라이더의 나머지 트랙이 검게 보였다(`accent-sticker-pink`) → `accent-ink`. `EditorSidebar.tsx` 의 `rangeInput`.
8. 이름표: 「위치 초기화」→「처음대로」(사이드바 · 누름 메뉴. 크기 · 반전까지 되돌리기 때문) · 그라데이션 견본 위 「프리셋」 제목 삭제(`text/GradientPicker.tsx`) · 붙인 스티커 목록의 크기 숫자(「110×100」) 삭제.
9. 죽은 코드 삭제: 화면에 안 이어진 `updateTextCurve`(스토어 · 시험) · 안 쓰는 `ConnectionIndicator` import.
10. 그림을 올린 작품이 저장되지 않았다. CSP `connect-src` 에 `blob:` · `data:` 가 없어 저장 때 `fetch(blob:)` 이 막혔다 → `src/app/layout.tsx` CSP 에 둘을 더했다. ★보안 점검(PR #114) 때 다시 볼 항목.
11. 올린 틀(PSD)의 글 칸을 칸 카드에 묶었다(`customTemplateStorage.ts` + 시험).

새 점검 도구:

- `scripts/editor-drive.mjs`: 실제 브라우저(Playwright chromium · 바깥 주소 막음)로 에디터를 끝까지 눌러 본다. 36단계(데스크톱 28 · 모바일 7 · 마법사 1). 실패 수와 콘솔 오류를 찍는다.
- `scripts/stickers/gen.mjs [--sheet <png>]`: 스티커 SVG 생성 · 모음 그림. `scripts/stickers/check.mjs [outDir]`: 팩 점검(주소 3210 고정).
- `scripts/sweep.mjs`: `ONLY=canvas-editor` 처럼 주면 그 경로만. `PORT` 로 포트.
- e2e 새 시험 둘(`e2e/canvas-editor.spec.ts`): 「그림을 올린 작품도 저장되고 새로 고쳐도 남는다」 · 「내 스티커: Delete 는 캔버스 것만 지우고, 보관함에서 지워도 붙인 것은 저장된다」.
- 하위 담당의 끝 보고 · 점검 출력: `.shots/mix/{canvas-fix,panel-fix,stickers}/`.

### 커밋 전 정리 점검 (11-29 밤)

- Opus 담당 다섯이 영역별(에디터 · 화면 · 내 공간 · 홈/둘러보기 · 공용/바닥)로 동작이 그대로인 정리만 했다. 두뇌가 바뀐 부분을 전부 읽어 확인했다. 수정 57파일 · 삭제 11파일.
- 안 쓰는 export · prop 떼기 · 겹친 삼항 풀기 · 죽은 부품 삭제.
  - 지운 부품: marketplace `EarningsMiniCard` · `LockedContent` · `PriceButton` · `MiniChart` · `ColorPickerPopover` · `useIsFreeTemplate` · `toParticipant`.
  - 뗀 prop: WhisperCard `onRead` · `readOnly`(읽음 처리는 `my/whispers/page.tsx:145` 가 한다) · UpgradeModal `requiredTier` · Button · Input 의 옛 prop `cute`.
- `CanvasEditor.tsx` 오른쪽 누름 메뉴 항목: JSX 안 4단 삼항 → `buildMenuItems()` switch(내용 · 순서 그대로).
- 옛 모션 부품 정리(앞 「다음 할 일 1」). 지운 파일 11:
  - `src/components/ui/{bento-grid,blob,confetti,glass-card,sparkles,text-reveal}.tsx`
  - `src/hooks/useParticle.tsx` · `src/__tests__/useParticle.test.ts` · `src/styles/particles.module.css`
  - `src/hooks/useStaggeredGrid.ts` · `src/__tests__/useStaggeredGrid.test.ts`(자기 시험만 쓰던 훅이고 그 CSS 가 지워져 같이 지움)
- `src/app/globals.css` 옛 유틸: HEAD 대비 +256 −2373, 지금 405줄. 지운 것 = 규칙 247 · 클래스 153 · 키프레임 40 · 변수 29.
  - 남긴 옛 유틸: `.animate-slide-up` · `.animate-scale-in`(filter.tsx) · `.text-gradient` · `.typewriter-cursor`(useTypewriter.tsx) · `.cursor-pointer` · 키프레임 `slideUp` `scaleIn` `cursorBlink` · 모션 감소 규칙 · `--ease-magic`.
- CSS 검증 세 겹.
  - (가) postcss 로 지워진 규칙 · 클래스 · 키프레임 · 변수를 뽑아 `src` · `e2e` · `scripts` · `public` 에서 사용처를 따로 대조했다. 쓰는 곳 0. 클래스 없이 걸리던 규칙은 `[data-animation-mode]` 둘뿐이고 그 변수는 전부 미사용.
  - (나) 남은 CSS 를 정리 전과 선언 단위로 대조했다. 남은 선언 247개가 전부 같은 자리 · 같은 값이고 규칙 순서도 그대로다. 지운 테마 색 일곱(`--color-background` 등)에서 만들어지던 유틸(`bg-muted` 류)의 사용처도 0.
  - (다) 정리 전후 전 화면 캡처 136장을 화소 단위로 견줬다. 바이트까지 같은 것 112장 · 다른 화소가 전부 채널 차이 1~2(255 중)인 것 22장(장마다 16~303화소) · 눈에 보이게 다른 것 2장.
  - 눈에 보이게 다른 2장은 캡처 시점 차이다. `my_creator-m-light` 는 탭 줄의 가로 위치가 몇 화소 다르게 찍혔다(고른 탭을 가운데로 옮기는 `MyShell.tsx:138`). 같은 빌드를 세 번 다시 찍으니 어두운 장에서 같은 두 상태가 번갈아 나왔다. `editor_new-m-light` 는 10화소(움직이는 데모 커서).
  - 1~2 차이 22장도 정리 탓이 아니다. 차이가 난 자리는 셋이다: 데스크톱 왼쪽 메뉴의 고른 항목 옆 3×16화소 · 모바일 탭 줄 · 모바일 (168,563) 언저리 10×38화소. 같은 빌드로 `/my/library` 만 따로 세 번 찍으니 셋은 서로 바이트까지 같았는데, 전체 훑기 때와는 다른 장에서 차이가 났다(전체 훑기 = 데스크톱 밝은 · 어두운 · 모바일 어두운 / 따로 찍기 = 데스크톱 어두운 · 모바일 밝은). 같은 빌드 · 같은 화면도 실행에 따라 이만큼 달라진다.
- 새 도구 `scripts/shot-compare.mjs`: 캡처 두 폴더 화소 대조, 의존성 없음. `node scripts/shot-compare.mjs <전> <후> [나란히 그림 폴더]`. 결과를 바이트 동일 / 오차 안 / 다름 셋으로 나눠 낸다(오차 = 환경 변수 `TOL`, 기본 12). 인자 없이 부르면 자가 검사만 한다.

정리 후보(담당들이 보류로 남김. 손대지 않음):

- `useWorks.ts` `useWork` · `useTemplates.ts` `templateToResource` · `yjsProvider.ts:767` `syncRemoteUsers`.
- `InviteShareModal` 의 안 쓰는 `sessionId` prop · `WhisperComposer` `availableGifts`(넘기는 곳 없는 닫힌 길).
- `lib/motion.ts` `riseIn`(쓰는 곳 0인데 `DESIGN.md` 에 프리셋으로 적혀 있다) · `globals.css` `@keyframes paper-rise`.
- 옛 코드의 안 쓰는 export 십여 개.
- 화면 사이 중복: 공유 단추 묶음이 `SharePageClient` 와 `TemplateDetailClient` 에 똑같이 있다.

### 판정 자료

- 사용자에게 보낸 여덟 개: `.shots/mix/send/`(홈 데스크톱 밝은 · 어두운 · 모바일 / 모션 영상 둘 / 단추 전후 / 자료 종류 데스크톱 · 모바일).
- 원본: 홈 캡처 · 모션 영상 `.shots/mix/final/`(프로덕션 빌드로 찍음) · 자료 올리기 흐름 `.shots/mix/cat2/`.
- 에디터 판정 자료 넷: `.shots/mix/send-editor/`(스티커 23개 모음 · 스티커 탭 데스크톱 · 스티커 탭 폰 · 첫 화면). 11-29 밤 사용자에게 보냈다. 모음 그림은 `node scripts/stickers/gen.mjs --sheet <png>` 로 다시 뽑는다.

## 대기 (사용자 몫)

닫힘(11-29 밤 「예」): 합친 홈 판정 · 스티커 23개 판정 · 커밋.

1. 시안 폴더(`src/app/lab/*` · `src/components/lab/*`) 삭제 승인. 커밋에 들어 있어 지워도 되살릴 수 있다.
2. 푸시와 PR 승인.
3. 원래 체크아웃의 미커밋 15파일 처리.
4. 웹게임 · 웹앱을 따로 둔 판단 확인(「커스텀」 해석 포함).
5. 정책: 작가 책임 문구 · 신고 단추 · 수위.
6. Supabase 자리: 운영 프로젝트 `bbvuqbzbniappgsxajkd` = 정지(INACTIVE). 무료 2자리는 포도알 · 종이톡이 차지 → pairy DB 를 어디에 둘지.
7. `SUPABASE_SERVICE_ROLE_KEY` 주입.
8. Supabase 대시보드 「Allow anonymous sign-ins」 「Allow manual linking」 켜기 + 마이그레이션 적용.
9. 약관 · 개인정보처리방침 본문: 「포토카드」 표기 · 구독/환불/판매 조항 없음. 지금은 원문 유지.

## 다음 할 일

1. 승인 나면 시안 폴더(`lab/*`) 지움.
2. 승인 나면 푸시 · PR.
3. 정리 후보(위 「커밋 전 정리 점검」)는 손댈지 따로 정한다.

- 끝남: 옛 모션 부품 정리(11-29 밤, 위 「커밋 전 정리 점검」) · 커밋 `635c6f0`.

정해 둔 것(다시 묻지 않는다): 장면 모션은 홈에만 둔다. 다른 화면은 `DESIGN.md` §3 의 기존 규칙을 따른다. 단추 · 그림자 토큰은 이미 전 화면에 적용됐고 전 화면 훑기로 확인했다(아래 검증).

에디터에서 두뇌가 정한 것(취향이라 사용자가 뒤집을 수 있다):

- 첫 방문 안내를 뗌.
- 자동 맞춤 조절 창은 안 붙임.
- 곡선 글은 화면에 안 내보임. 부품 `text/CurvePicker.tsx` · `curvePath.ts` · `TextFieldRenderer` 의 TextPath 는 남아 있다.
- 내보낸 그림에 안 채운 칸의 자리 글(사람 모양 · 「이름」「한마디」)이 찍히는 것은 둠.
- 워터마크 「made with pairy」 둠.
- 색 탭의 「자캐 고르기」 중복은 원래 설계(origin/main 도 두 곳)라 둠.
- 빈 곳 누름 = 선택 풀기 · 슬라이더 먹색 · 「처음대로」 · 붙인 스티커 목록의 크기 숫자 뺌 · 스티커 비껴 놓기.

## 띄우는 법

```sh
cd D:\pairy-rebirth
npx next dev --webpack -p 3210
```

- `.env.local` 에 `NEXT_PUBLIC_SITE_URL=http://localhost:3210` 한 줄 = 브라우저 모드.
- 캡처: `MSYS_NO_PATHCONV=1 node scripts/shots.mjs <outDir> /경로...`(env `THEME=dark` · `FOLD=1` · `MOTION=1`).
- 전 화면 훑기: `node scripts/sweep.mjs <outDir>`. 34경로를 밝은 · 어두운 × 데스크톱 · 모바일로 열어 글 대비 3:1 미만 · 턱 그림자 잔재 · 모바일 가로 넘침 · 콘솔 오류를 찾는다. 걸린 화면만 찍는다. 10분쯤 걸린다. `SELFTEST=1` 이면 검사기가 일부러 깨뜨린 화면을 잡는지 본다.
- 개발 서버가 파일 삭제 뒤 500 을 내면 서버를 다시 띄운다.
- 내장 틀 대조: `OUT=<폴더> node scripts/templates/gen.mjs` 로 뽑아 `public/templates/` 와 비교.
- 에디터 구동 점검: `node scripts/editor-drive.mjs <outDir> [d|m|w ...]`(d = 데스크톱 · m = 모바일 · w = 마법사). 서버가 떠 있어야 한다. `PORT` 기본 3210.
- 스티커 팩 점검: `node scripts/stickers/check.mjs [outDir]`.
- 한 경로만 훑기: `ONLY=canvas-editor node scripts/sweep.mjs <outDir>`. ★Git Bash 에서 `ONLY=/canvas-editor` 처럼 슬래시로 시작하면 Windows 경로로 바뀌어 0화면이 된다.

프로덕션 번들(브라우저 모드). 점검은 이쪽에서 돌린다:

```sh
NEXT_PUBLIC_ALLOW_DEMO_BUILD=1 npm run build
NEXT_PUBLIC_ALLOW_DEMO_BUILD=1 npx next start -p 3210
```

- env 없이 `npm run build` 하면 `next.config.ts` 가 막는다(Supabase 값이 없다는 오류).
- 자리 표시 URL · KEY 로 빌드하면 브라우저 모드가 **아니게** 된다. `IS_DEMO_MODE` = URL 이나 KEY 가 없을 때다(`src/lib/supabase/client.ts:9`).
- 개발 서버(`next dev --webpack`)에서는 점검이 흔들린다. 요청 때 재컴파일하는 순간 그 요청이 500 + `SyntaxError: Unexpected end of JSON input` 을 내거나, 열린 화면이 통째로 새로 고쳐져 Playwright 가 `Execution context was destroyed` 로 깨진다(11-29 실측). `.shots` 쓰기 · `scripts` 수정이 원인이라는 가설 둘은 실험으로 기각했다.

- 화면 캡처 전후 대조: `node scripts/shot-compare.mjs <전> <후> [나란히 그림 폴더]`.

## 검증 (11-29 밤 정리 뒤 마지막 실행 · 최종 소스 · 프로덕션 번들 · 브라우저 모드)

| 명령 | 결과 |
|---|---|
| `npx tsc --noEmit` | 오류 0 |
| `npx eslint .` | 오류 0(경고 20, 옛 코드) |
| `npx jest src --silent` | 38묶음 465건 통과(죽은 시험 두 묶음 50건을 지워 40묶음 515건에서 줄었다) |
| `NEXT_PUBLIC_ALLOW_DEMO_BUILD=1 npm run build` | 통과(경로 46) |
| `PLAYWRIGHT_PORT=3210 npx playwright test --project=chromium --workers=1` | 37건 통과 |
| `node scripts/editor-drive.mjs <outDir>` | 실패 0 / 단계 36 · 콘솔 오류 0 |
| `node scripts/stickers/check.mjs` | 장식 13 · 메모 10 전부 뜨고 붙음 · 내보내기 1000×1000 · 오류 0(데스크톱 · 모바일) |
| `node scripts/sweep.mjs <outDir>` | 136화면(34경로 × 밝은 · 어두운 × 데스크톱 · 모바일) 걸린 것 0. 전부 200 |

- 정리 전후 전 화면 캡처 136장 화소 대조: 바이트 동일 112 · 채널 차이 1~2 가 22 · 캡처 시점 차이 2(위 「커밋 전 정리 점검」).
- `npx jest`(경로 없이)는 `.shots/mix/panel-fix/eb/eb.test.tsx`(하위 담당의 임시 시험)가 섞여 수가 달라진다. 수를 적을 땐 `npx jest src`.
- jest 간헐 실패 하나를 고쳤다(낮). jsdom 에 `scrollIntoView` 가 없어 `EditorSidebar` 의 지연 호출이 다른 시험 도중 터졌다 → `jest.setup.js` 에 목 한 줄.

## 미검증

- 서버 길 전부(운영 DB 정지): 익명 로그인 · `linkIdentity` · 결제 Bearer 길 · 작가 목록 · 구매 내역 · 위스퍼.
- 마이그레이션 둘(`20260729000002` · `20261129000000`) 미적용. 새 종류의 서버 올리기도 못 봄.
- 실기기 터치.
- 오른쪽 누름 메뉴의 붙여넣기는 코드로만 확인했다(클립보드 권한 때문에 자동 점검 못 함).
- 점검 환경이 구글 글꼴을 막아 글꼴 화소는 미확인.
- 같이 채우기에서 내 스티커(blob 주소)가 상대에게 보이는지 미확인(서버 길).
- 폰 25% 배율에서는 스티커 핸들이 스티커보다 크다(바깥으로 밀어 가리지는 않는다). 실기기 손맛은 미확인.
- 전 화면 훑기가 못 보는 것: 캔버스 안 글 · 그림 위 글 · 올림/꺼짐 상태. 눈으로 본 화면은 홈 · 틀 · 자료 올리기 · 틀 상세 · 프리미엄 · 로그인 · 서랍 · 시작 마법사 · 에디터 · 같이 채우기 참가(밝은 판 전부, 어두운 판은 홈 · 프리미엄 · 시작 마법사 · 에디터 · 참가).

## 알려진 것

- 내려받기 한도는 클라이언트 카운터뿐(우회 가능).
- 익명 계정도 RLS 상 글쓰기 가능(PR #114 몫).
- `app/layout.tsx` 의 CSP meta `frame-ancestors` 가 콘솔 경고를 낸다.
- 구독 만료 처리: `isSubscriptionActive` 호출처 없음. 미확인.
- 자료는 유료로 올려도 결제가 안 된다. 결제 준비 API(`src/app/api/payments/prepare/route.ts:26-36`)가 templates 만 찾는다.
- 올리기 화면에는 「페어틀」 종류가 있는데 목록 칩에는 없다(기존).
- 신고 기능이 없다.
- 줄인 주소 거부는 브라우저 쪽 가드뿐이다. 호스트가 정확히 같을 때만 막는다(하위 도메인은 통과).
- CSP `connect-src` 에 `blob:` · `data:` 를 더했다(저장에 필요). PR #114 보안 점검 때 다시 본다.
- 옛 저장본 중 크기 ≠ 1 이면서 옮겨 둔 그림은 열 때 자리가 조금 달라진다(옮기기 범위가 키운 크기 기준으로 바뀜).
- 그림 칸 핸들이 사진틀 선 · 테이프에 조금 겹쳐 보인다.
- 틀 올리기는 PSD 만 받는다. 올리는 도중 새로 고치면 입력이 사라진다.
- 밝기 · 대비 슬라이더는 양방향 값인데 왼쪽 절반이 찬 것처럼 보인다(네이티브 range 한계).
- 정리 후보: `.shots/`(위 임시 jest 시험 포함) · `.dev.log`. 승인 전에는 지우지 않는다.
