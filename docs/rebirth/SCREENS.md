# 화면 묶음 명세 (2단계)

> `DESIGN.md` 를 먼저 읽는다. 여기는 묶음별로 「무엇을 어떤 뼈대로」만 적는다.
> 공용 부품 쓰는 법은 `DESIGN.md` §10.

## 모든 묶음 공통

- 화면을 **새 뼈대로 다시 짠다**. 옛 화면에 색만 입히지 않는다. 기능(훅 호출 · 폼 · 저장)은 그대로 살린다.
- 손대는 파일에서 걷어낼 것(끝나면 grep 으로 0 확인):
  - `bg-white` → `bg-card`
  - 파스텔 면 위 `text-white`
  - 글자색 `text-primary-400|500|600` · `text-accent-400|500|600` → `-700` 또는 `text-ink`
  - `bg-gradient-to-*` · `from-primary-*` · `to-accent-*`
  - 아이콘 대신 쓴 이모지, 하드코딩 숫자 · 가짜 사람 · 가짜 후기
  - 「데모 모드」 「준비 중」 문구(없는 기능은 단추를 빼거나 빈 상태로)
  - `fixed inset-0` 로 직접 짠 오버레이 → 공용 `Modal`
- 상태를 다 그린다: 불러오는 중(뼈대) · 비어 있음(한 줄 + 단추 하나) · 오류(한 줄 + 「다시 시도」) · 긴 글(말줄임) · 360px 폭.
- 모달은 중앙 팝업. 큰 면은 제자리에서 바뀐다. 깜빡임 없음. 화면 글은 이름표(설명 문장 · 권유 문구 금지).
- 같은 종류가 나란하면 같은 칸 · 같은 바닥선 · 줄마다 고른 개수.
- 기존 접근성 이름(aria-label · role)과 e2e 가 기대는 문구는 유지하거나, 바꾸면 시험도 같이 고친다.
- 브라우저 모드(Supabase 설정 없음)에서 화면이 끝까지 동작해야 한다. 계정이 꼭 필요한 칸은 「로그인이 필요해요」 한 줄 + 「로그인」 단추.

## 묶음 1 — 틀 · 작가 · 공유

소유: `src/app/(main)/templates/page.tsx` · `templates/layout.tsx` · `templates/[id]/**` · `creators/**` · `creator/**` · `share/**` · `src/components/pages/TemplateDetailClient.tsx` · `CreatorProfileClient.tsx` · `FollowersClient.tsx` · `FollowingClient.tsx` · `SharePageClient.tsx` · `src/components/social/**`

- `/templates` 「틀」
  - 머리: 제목 「틀」 + 검색 칸 + 오른쪽 「틀 올리기」.
  - 탭 둘: 「채우는 틀」(내장 + 올라온 틀) · 「자료」(이메레스 · 트레틀 · 세션로그 · 코코포리아 · 웹게임 · 웹앱 · 프로그램).
  - 채우는 틀: 꼬리표 칩(내장 목록의 tags 에서) + 정렬 · `TemplateCard` 격자(모바일 2열 · 태블릿 3열 · 데스크톱 4열).
  - 자료: 종류 칩 + 카드 격자. 가짜 샘플(`sampleResources`)은 지운다. 없으면 빈 상태 + 「자료 올리기」.
  - 아래 「카테고리 안내」 구역은 칩과 겹치니 없앤다.
- `/templates/[id]` 「틀 상세」
  - 왼쪽: 큰 미리 보기(종이 위에 놓인 한 장). 오른쪽: 이름 · 작가 · 꼬리표 · 「이 틀 채우기」(주 단추) · 「같이 채우기」 · 좋아요 · 북마크 · 공유.
  - 내장 틀 id 면 내장 목록에서 읽는다(서버 없이도 뜬다). 아래: 댓글(계정 필요 안내 포함) · 「비슷한 틀」 한 줄(같은 꼬리표, 4개).
  - 자료 상세도 같은 뼈대(주 단추: 파일 = 「내려받기」 · 주소만 = 「열기」).
- `/creators` 「작가」: 실데이터 목록(틀을 올린 프로필). 없으면 빈 상태 + 「틀 올리기」. 「곧 만나볼 수 있어요」 껍데기 삭제.
- `/creator/[username]`(+ followers · following): 프로필 머리(아바타 · 이름 · 소개 · 팔로우) + 올린 틀 격자.
- `/share/[shareId]`: 종이 위에 작품 한 장 + 만든 사람 + 「나도 이 틀 채우기」.
- 좋아요 · 북마크 · 팔로우 단추: 아이콘만 한 번 톡(`pop`).

## 묶음 2 — 에디터

소유: `src/components/editor/**`(단 `psd/**` 제외) · `src/app/(editor)/**` · `src/app/(main)/collab/**` · `src/components/pages/CollabJoinClient.tsx` · `e2e/canvas-editor.spec.ts`

- `/editor/new` 「채우기 시작」: 한 화면에서 단계만 바뀜 — ① 혼자 / 같이 ② 틀 고르기(`TemplateCard` 격자, 내장 목록) ③ 제목 → 에디터. 떠다니는 별 · 점 배경 삭제. **움직임 줄이기 설정에서 내용이 안 보이는 버그**(지금 판은 빈 화면)를 고친다. `?template=<id>` 로 들어오면 ②를 건너뛴다.
- `/canvas-editor/[id]` 「에디터」 — 껍데기만 새로 입힌다.
  - 머리 바: 뒤로 · 제목(고칠 수 있음) · 되돌리기/다시 · 저장 상태 · 「같이」 · 「내보내기」(주 단추).
  - 데스크톱: 가운데 캔버스(점 모눈 바닥) + 오른쪽 패널(탭: 캐릭터 · 텍스트 · 스티커 · 색상).
  - 모바일: 캔버스 위, **아래 도구 줄 4칸** + 그 위로 열리는 패널(화면 절반까지). 오른쪽 서랍 방식은 버린다. 패널은 한 벌만 마운트한다(두 벌이면 내부 상태가 갈린다).
  - 확대/축소는 캔버스 구석의 작은 알약.
  - 내보내기 · 단축키 · 초대 창은 공용 `Modal`.
  - 같이 채우기 표시: A = 분홍 · B = 민트(영역 고르기 · 참여자 아바타 테두리 · 커서 이름표). 표시 색만 바꾸고 `generateUserColor` 로직은 건드리지 않는다.
  - 틀 JSON 의 라벨이 영어여도 패널 제목은 한국어 기본값(「A 캐릭터」 「B 캐릭터」)으로 받친다.
- 건드리지 않는 것: `canvasEditorStore` · `historyMiddleware` · `TemplateRenderer` 와 `renderers/*` 의 그리기 로직 · `CanvasEditor.tsx` 의 저장/자동 저장/복구/협업 시작/키보드 로직(대략 300~1950줄). JSX(1950줄 이후)와 `EditorSidebar` 의 겉을 바꾼다.
  - 11-29 밤 기능 재검수에서는 고장을 고치느라 이 범위(스토어 · `TemplateRenderer` · 렌더러 · 키보드 처리)도 손댔다. 목록 = `STATUS.md` 「에디터 기능 재검수」.
  - 단축키 무시 목록(1490줄 근처)에 새 패널 · 입력 칸이 들어가야 한다(입력 중 Delete · Ctrl+Z 오작동 방지).
  - ~~`data-tour` 속성 5곳 유지(`OnboardingTour.tsx:38-63`).~~ 11-29 밤 첫 방문 안내를 에디터에서 뗐다(`STATUS.md` 「에디터 기능 재검수」 6). 파일은 남아 있다.
  - e2e 가 기대는 것 유지: `<header>` 요소 · `button[title="확대"|"축소"|"100%로 리셋"]` · `실행 취소` · `다시 실행` · `작업 제목` · `작업 저장` · `브라우저에 저장되었습니다` · `복구하기` · `내보내기` · `이미지 내보내기` · role=tab 이름(캐릭터 · 텍스트 · 스티커 · 색상). 바꾸면 e2e 를 같이 고친다.
  - Konva 선택 테두리 · 핸들 색(`#3B82F6`) · 빈 칸 색은 상수 한 곳으로 모아 새 팔레트(먹색 선 · 분홍 핸들)로.
- `/collab/[code]` 「같이 채우기 참가」: 초대 카드 한 장(틀 미리 보기 · 초대한 사람 · 「참가」).

## 묶음 3 — 내 서랍

소유: `src/app/(main)/my/**` · `src/components/characters/**` · `src/components/notifications/**` · `src/components/whisper/**` · `src/components/marketplace/**` · `src/components/pages/CharacterEditPageClient.tsx`

- `my/layout.tsx`: 데스크톱 왼쪽 목록 / 모바일 위 가로 칩(가로 스크롤, 고른 칸).
  - 묶음: **내 것**(프로필 · 작품 · 자캐 · 서재 · 북마크) / **소식**(알림 · 위스퍼) / **작가**(수익 · 구매 내역 · 구독) / **설정**.
  - 가짜 사용자(`demo@pairy.app`)와 「데모 모드로 체험 중」 띠 삭제. 계정이 없으면 이름 「손님」.
- 작품: 로컬 + 서버를 한 격자로. 로컬은 「이 브라우저」 꼬리표. 카드 = 썸네일 · 제목 · 고친 날 · 메뉴(열기 · 공유 · 지우기).
- 자캐: 카드 격자 + 「자캐 추가」. 편집 폼은 한 판(이름 · 그림 · 색 · 소개).
- 서재 · 북마크: 폴더 칩 + 틀 격자.
- 알림 · 위스퍼 · 수익 · 구매 내역 · 구독 · 계정 설정: 계정 없으면 로그인 안내 한 칸. 있으면 지금 기능 그대로 새 뼈대로.
- 설정: 테마(밝은/어두운/기기 따라) · 계정 연결(익명이면 「계정 연결」: Google · 이메일. 새로 잇는 소셜은 Google 만이다(DL-0002). 이미 이어진 X 는 목록에 남아 끊을 수 있다) · 탈퇴.
- 프로필의 숫자 카드(작업 · 북마크 · 좋아요)는 실제 값만. 0 이면 숫자 카드 대신 빈 상태.

## 묶음 4 — 로그인 · 프리미엄 · 정보

소유: `src/app/(main)/login/**` · `auth/**` · `reset-password/**` · `update-password/**` · `premium/**` · `payments/**` · `about/**` · `help/**` · `terms/**` · `privacy/**` · `src/app/not-found.tsx` · `src/app/error.tsx` · `src/app/loading.tsx`(없으면 만든다) · `src/components/premium/**`

- `/login`: 종이 한 장 카드.
  - 서버가 있을 때: 첫 단추 「둘러보기로 시작」(`ensureSession()` 뒤 원래 가려던 곳으로) → 구분선 → 이메일 로그인/가입 → Google.
  - 익명 세션이면 같은 화면이 「계정 연결」로 바뀐다(OAuth 는 `linkProvider`, 이메일은 `attachEmail`).
  - 브라우저 모드: 로그인 폼 대신 「이 브라우저에만 저장돼요」 한 줄 + 「바로 시작」(`/editor/new`).
- `/auth/callback` · `/reset-password` · `/update-password`: 같은 카드 틀. 진행 중은 `PairDots`.
- `/premium`: 무료 / 프리미엄 2칸 비교표(같은 높이 · 같은 줄). 가격은 코드의 `PRICING` 정본. 가짜 후기(`communityVoices`) · 「(준비 중)」 결제수단 삭제. 결제 단추는 지금 훅 그대로.
- `/payments/success` · `/fail`: 결과 카드 한 장(성공이면 ✦).
- `/about`: 서비스 소개(콘셉트 한 장: 두 칸 · 같이 채우기 · 틀 올리기) — 홈과 겹치지 않게 짧게.
- `/help` · `/terms` · `/privacy`: 읽기 폭 680px 문서 틀(제목 · 목차 · 본문). 내용은 지금 글 유지.
- 404 · 오류: 한 줄 + 단추 하나(「홈으로」 / 「다시 시도」). 작은 SVG 그림 하나(빈 두 칸).
- `UpgradeModal`: 중앙 팝업, 2칸 비교 축약판.

## 묶음 5 — 올리기

소유: `src/app/(main)/templates/new/**` · `src/app/(main)/resources/new/**` · `src/components/editor/psd/**`

- `/templates/new` 「틀 올리기」: 단계 표시(① 파일 ② 칸 · 글 자리 ③ 정보 · 가격 ④ 확인)가 있는 한 판. 왼쪽 미리 보기 · 오른쪽 폼(모바일은 위아래).
- `/resources/new` 「자료 올리기」: 같은 틀(① 파일 ② 정보 · 이용 범위 ③ 확인). 올리기 방식 셋: 그림(미리 보기 그림 + 파일 · 배포 링크) · 파일(파일 · 배포 링크) · 링크(대표 그림 + 주소 필수, 파일 없음 · 유료 없음 — 웹게임 · 웹앱).
- 계정 없이 올린 것은 이 브라우저에만 저장된다는 것을 확인 단계에 한 줄로.
- PSD 올리기 칸: 끌어다 놓기 자리 · 진행 표시(`PairDots`) · 레이어 목록.
