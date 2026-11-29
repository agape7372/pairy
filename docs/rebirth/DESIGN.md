# 페어리 재탄생 설계 (2026-11-29)

> 가지 `rebirth/2026-11` · 작업 자리 `D:\pairy-rebirth`. 프론트 전면 재설계 + 데이터 계층 정비.
> 구현 담당은 이 문서를 먼저 읽는다. 여기 없는 판단은 기존 코드 패턴을 따른다.

## 0. 지금 상태(조사 요지)

- 에디터 본체는 `canvas-editor/[templateId]` 하나. 로직은 `CanvasEditor.tsx` 2534줄에 뭉쳐 있다.
- 홈은 하드코딩 숫자 · 이모지 카드 목업. `/creators`는 빈 껍데기. 실제로 쓸 수 있는 틀 JSON은 `couple-magazine` 1개.
- 운영 Supabase(`bbvuqbzbniappgsxajkd`)는 정지. 무료 자리 둘은 다른 앱이 쓴다. 이번 작업은 **Supabase 없이도 끝까지 쓸 수 있는 「이 브라우저에 저장」 모드**를 1급으로 만들고, Supabase 코드는 새 프로젝트에 바로 붙도록 정리한다.
- 색 토큰은 있으나 글자 대비가 약하고(#5A5252 on #FEFEFE, 파스텔 위 흰 글씨), 장식 부품(sparkles · blob · glass · bento)이 기본 부품보다 크다. 모바일 하단 내비 없음.

## 1. 콘셉트 — 「한 장을 둘이 채운다」

페어틀은 칸이 둘인 종이 한 장이다. 디자인 전체가 그 한 장에서 나온다.

- **두 색에 뜻을 준다**: 딸기(분홍) = 나(A) · 민트 = 너(B). 틀의 두 칸, 협업 커서, 참여자 표시, 로고의 두 프레임이 모두 이 규칙을 따른다. 장식으로 섞어 쓰지 않는다.
- **재료는 문구**: 크림 종이 바닥 + 얇은 선을 두른 스티커(단추 · 칩 · 카드) + 마스킹 테이프(구역 이름표). 유리 · 블러 · 그라데이션 메시 · 떠다니는 방울은 쓰지 않는다.
- **요정은 반짝 하나로**: 네 갈래 별 `✦`(버터색)이 「둘이 다 채웠다 · 저장됐다 · 내보냈다」 순간에만 뜬다. 상시 반짝이 · 파티클은 없다.
- 채택된 딸기 크림 파스텔은 유지한다. 바뀌는 것은 뼈대 · 대비 · 완성도다.
- 그림 자산은 코드로 그린 SVG 낙서(별 · 리본 · 하트 · 테이프)만. 캐릭터 그림을 AI로 만들지 않는다(자캐 커뮤니티 정서). 캐릭터 자리는 실루엣 자리 표시로 둔다.
  - 이 목록은 틀(콘텐츠) 이야기다. 사이트 장식에는 아래 「쓰지 않는 것」이 우선한다.
- **쓰지 않는 것(사용자 2026-11-29 판정)**: 리본 · 날개 · 스크롤 점선 길 · 요정/캐릭터 커서 · 손글씨 「나」「너」 · 색조 겹침과 그라데이션 면 · 굵은 외곽선 + 딱딱한 그림자 단추. 콘셉트(요정)는 소품이 아니라 모션과 빛으로 푼다.

## 2. 토큰

기존 스케일 이름(`primary-*` `accent-*` `gray-*`)은 값만 새로 정의해 기존 클래스가 통째로 새 색으로 넘어오게 한다. 뜻 토큰을 더한다.

| 뜻 | 이름 | 밝은 판 | 어두운 판 |
|---|---|---|---|
| 종이 바닥 | `--paper` | `#FFF8F1` | `#1F191C` |
| 꺼진 바닥 | `--paper-sunk` | `#FAEEE3` | `#171214` |
| 카드 | `--card` | `#FFFDFA` | `#2A2226` |
| 먹(글자) | `--ink` | `#2E2226` | `#F6ECE6` |
| 먹 둘째 | `--ink-soft` | `#6B5A5F` | `#C4B5B9` |
| 먹 셋째 | `--ink-faint` | `#78676C` | `#9A8A8F` |
| 가는 선 | `--line` | `#EADBD3` | `#43373C` |
| 스티커 외곽선 | `--outline` | `#2E2226` | `#F6ECE6` |
| 스티커 위 글자(고정) | `--on-sticker` | `#2E2226` | `#2E2226` |
| 스티커 면(고정) | `--sticker-pink` `--sticker-mint` `--sticker-butter` `--sticker-paper` | `#FF9FB1` `#84E2D0` `#FFE08A` `#FFFDFA` | 밝은 판과 같은 값 |

- 딸기 `primary`: 50 `#FFF1F3` · 100 `#FFE1E6` · 200 `#FFC7D1` · 300 `#FF9FB1` · 400 `#FF7A93` · 500 `#F5557A` · 600 `#DD3B62` · 700 `#B52A4D` · 800 `#8C2140` · 900 `#661A31`
- 민트 `accent`: 50 `#EFFCF9` · 100 `#D8F7F0` · 200 `#B2EFE2` · 300 `#84E2D0` · 400 `#52CDB8` · 500 `#2FB5A0` · 600 `#1F9484` · 700 `#1A7468` · 800 `#165C53` · 900 `#124A43`
- 버터 `butter`: 100 `#FFF4CC` · 200 `#FFEAA3` · 300 `#FFE08A` · 400 `#FFD15C` · 500 `#F0B429`
- 회색 `gray`는 먹색 쪽으로 기운 따뜻한 스케일로 다시 정의(50 `#FFFBF7` … 900 `#2E2226`).
- 상태색(글자 · 아이콘): 성공 `#1A7468` · 경고 `#8A5E00` · 오류 `#C22543` · 정보 `#2F68B5`. 어두운 판 짝: `#5FD3BE` · `#F0C25A` · `#FF8FA3` · `#8DB8F0`. (11-29 계산: 밝은 판 종이 바닥 4.9~6.1:1 · 어두운 판 8~10:1 · `--ink-faint` 는 원안 3.1:1 미달이라 진하게 고침 → 밝은 5.0 · 어두운 5.3) 종이 바닥 대비 4.5:1 이상을 스크립트로 계산해 확인한다(`--ink-faint` 포함, 미달이면 값을 더 진하게).
- 채운 단추는 **파스텔 면(300) + 먹 글자 + 얇은 선(면 색 계열, 아래 「꼴」)**. 파스텔 위 흰 글씨 금지.
- 스케일(`primary-*` 등)은 어두운 판에서 지금처럼 뒤집힌다. 그래서 스티커 면은 스케일 클래스(`bg-primary-300`)로 칠하지 않고 **고정 토큰**(`bg-sticker-pink` 등)으로 칠한다. 그 위 글자는 `--on-sticker`.
- `bg-white`는 쓰지 않는다(`bg-card`). 파스텔 면 위 `text-white`, 글자색 `text-primary-400/500/600`(대비 미달 → `text-primary-700` 또는 먹색), `from-primary-* to-accent-*` 그라데이션은 손대는 화면에서 모두 걷어낸다.

글꼴
- 제목 `--font-display`: **Bagel Fat One**(next/font/google, `preload: false`). 히어로 · 구역 제목 · 큰 숫자 · 로고. 사용자 생성 글(틀 이름 · 닉네임)에는 쓰지 않는다.
- 본문 `--font-sans`: **Pretendard Variable**(npm `pretendard` 동적 서브셋 CSS 를 `src/app/layout.tsx`에서 JS import).
- 손글씨 `--font-hand`: Gaegu. 테이프 이름표 · 여백 메모 몇 군데에만.
- 에디터 캔버스용 글꼴(나눔고딕 · 나눔명조 · Jua · Gaegu)은 지금 방식 유지.

꼴
- 반경: 칩 · 단추 = 알약(`9999px`) 또는 14 · 카드 20 · 큰 판 28.
- 선은 전부 1.5px(단추 · 칩 · 눌리는 카드). 주 단추도 같다.
  - 선 색: 분홍 면 = `--sticker-pink-line: rgb(178 58 96 / .4)` · 민트 면 = `--sticker-mint-line: rgb(30 116 102 / .42)` · 종이 면 = 먹 선(`--on-sticker`) + `bg-clip-padding`.
- 그림자: 단추에는 그림자가 없다. 스티커 토큰은 부드러운 그림자로 바꿨다(11-29).
  - `--shadow-sticker: 0 1px 0 rgb(46 34 38 / .05), 0 8px 18px -12px rgb(46 34 38 / .3)`
  - `--shadow-sticker-sm: 0 1px 0 rgb(46 34 38 / .05), 0 5px 12px -9px rgb(46 34 38 / .28)`
  - 종이 카드 = `0 1px 0 var(--line), 0 8px 24px -12px rgb(46 34 38 / .18)`.
- 점 모눈 바닥(`radial-gradient` 1px 점 · 22px 간격 · `--line` 60%)은 히어로와 구역 머리에만. 본문 뒤에는 깔지 않는다.

## 3. 모션

- **큰 면은 제자리에서**: 페이지 · 모달 · 패널 · 탭 내용은 옮기지 않고 불투명도만 120~160ms. 튕김 · 밀려 들어옴 · 확대 등장 금지.
- **움직임은 손가락 근처 작은 것에**: 면 단추는 올리면 면이 한 톤 짙어지고(`color-mix` 90%) 누르면 `scale(.97)`(150ms). 꺼진 단추는 올려도 반응하지 않는다(`not-disabled:hover:`). 좋아요 · 북마크는 아이콘만 한 번 톡(1.0 → 1.18 → 1.0, 220ms).
- 스크롤 등장(홈 밖 화면): 카드 단위 불투명도 + 8px 오름, 한 번만, 40ms 간격 최대 6개. 홈은 아래 「홈 장면 문법」을 따른다.
- 깜빡임 금지: 꺼졌다 켜지는 반복 · 점멸 · 번쩍 없음. 로딩은 뼈대(shimmer 없이 옅은 면) 또는 두 점이 번갈아 커지는 `PairDots`.
- 대표 장면(히어로 「같이 채우기」 시연, `HeroDemo.tsx`, 서버 컴포넌트, SVG 520×366): 종이 선이 그려지고 면이 번진다 → 빈 칸 둘 → 분홍 커서가 A칸을 눌러 채운다 → 민트 커서가 B칸을 눌러 채운다 → 가운데 `✦` 가 피며 빛이 한 번 번졌다 스러진다. 약 5초, 한 번만. 커서는 글자 없는 보통 화살표. `prefers-reduced-motion`이면 완성 장면.
- **홈 장면 문법**(11-29): 선이 그려진다 → 색이 번진다 → 빛이 한 번 피고 스러진다.
  - 구현: `src/components/home/scene.module.css`(움직임 클래스 draw · bleed · rise · fadeIn · fadeUp · bloom · flash · fall · ring · cursor · breathe) + `SceneRoot.tsx`(관찰자 셋) + `art.tsx`(공용 조각 · 지연 도우미 `d()`).
  - 장전(`data-armed`): 화면 아래에서 다가오는 장면만 첫 장면으로 잡아 둔다. 이미 보이는 장면은 장전하지 않는다(깜빡임 없음).
  - 깨움(`data-awake`): 장면 윗선이 화면 아래 22% 선을 넘으면 한 번. 보임(`data-inview`): 보이는 동안만 재생.
  - 첫 장면은 `animation … backwards` + `animation-play-state: paused` 로 잡는다. 끝 장면 = 요소의 제 모습(키프레임에 `to` 없음). 그래서 움직임 줄이기 설정 · JS 없음이면 완성 장면이 그대로 보인다.
  - 되풀이 없음. 예외 하나 = 히어로 가운데 ✦ 의 느린 숨(4.4초 왕복 · 1 → 1.035).
  - 그라데이션은 순간 빛(`flash`) 한 곳에만 쓴다. 면에는 쓰지 않는다.
  - 구역별: 제목 두 줄이 차례로 뜨고 「둘이」 밑줄이 그려진다 / 틀 선반은 카드마다 장면(이미 보이는 카드는 그대로, 아래 줄만 스크롤 때 떠오름) / 쓰는 순서 1 → 2 → 3 차례 / 같이 채우기 카드에 커서 둘 + ✦ / 마무리 = 로고 뒤 금빛 고리 셋 + 빛 한 번.
- 공용 프리셋은 `src/lib/motion.ts` 한 파일(`fadeIn` · `riseIn` · `stagger` · `press` · `pop`). framer-motion 은 `MotionConfig reducedMotion="user"`로 감싼다.
- 이징은 `--ease-out: cubic-bezier(.22,1,.36,1)` 하나와 `--ease-press: cubic-bezier(.3,0,.5,1)` 하나로 줄인다.

## 4. 뼈대

전역
- 데스크톱 머리: 로고 · 「틀」 「자료」 「작가」 「프리미엄」 · 검색 · 알림 · 주 단추 「틀 채우기」 · 내 메뉴. 종이 바닥 + 아래 가는 선, 블러 없음.
- 모바일: 위 얇은 머리(로고 · 검색 · 알림) + **아래 탭 5칸**(홈 · 틀 · 가운데 분홍 면 단추 「채우기」(공용 단추와 같은 결) · 서재 · 내 정보). 누름 칸 44px 이상.
- 꼬리: 워드마크 · 링크 두 줄 · 저작 표기. 한 화면 안 넘게.
- 폭: 본문 최대 1120px, 좌우 여백 모바일 16 · 데스크톱 32.

주소 정리(이름만 바꾸고 주소는 유지)
| 주소 | 이름 | 뼈대 |
|---|---|---|
| `/` | 홈 | 히어로(화살표 커서 둘이 두 칸을 채우는 시연) · 바로 쓰는 틀 · 쓰는 순서 3칸 · 같이 채우기(초대 코드 칸) · 틀 올리기 · 마무리 단추(로고 뒤 금빛 고리 + 빛 한 번) |
| `/templates` | 틀 | 검색 + 종류 칩 + 정렬 · 카드 격자(고른 줄) · 「자료」 탭 통합 유지 |
| `/templates/[id]` | 틀 상세 | 왼쪽 큰 미리 보기 · 오른쪽 이름 · 작가 · 「이 틀 채우기」 「같이 채우기」 · 아래 댓글 |
| `/templates/new` · `/resources/new` | 틀 올리기 · 자료 올리기 | 단계 표시 있는 한 판 폼 |
| `/creators` · `/creator/[username]` | 작가 | 목록(실데이터, 없으면 빈 상태) · 프로필 머리 + 틀 격자 |
| `/editor/new` | 채우기 시작 | 혼자/같이 → 틀 고르기 → 제목. 한 화면에서 단계만 바뀜 |
| `/canvas-editor/[id]` | 에디터 | 머리 바 · 캔버스 · 데스크톱 오른쪽 패널 / 모바일 아래 도구 줄 + 패널 |
| `/collab/[code]` | 같이 채우기 참가 | 초대 카드 한 장 |
| `/my/*` | 내 서랍 | 데스크톱 왼쪽 목록 / 모바일 위 가로 칩. 빠진 서재 · 알림 · 구매 내역을 목록에 넣는다 |
| `/premium` · `/my/subscription` · `/payments/*` | 프리미엄 | 무료/프리미엄 2칸 비교 · 가짜 후기 삭제 |
| `/login` 외 인증 | 로그인 | 종이 한 장 카드. 「둘러보기로 시작」이 첫 단추 |
| `/about` `/help` `/terms` `/privacy` · 404 · 오류 | 정보 | 읽기 폭 680px 문서 틀 |

## 5. 글 규칙

- 화면 글은 한국어 해요체, 짧게. 단추 · 라벨은 기능 이름 그대로(「틀 채우기」 「같이 채우기」 「내보내기」). 권유 · 감성 문장 · 예시 곁들인 안내 금지.
- 만져 보면 아는 조작에 설명 글을 붙이지 않는다. 빈 상태는 한 줄 + 단추 하나.
- 내부 사정을 화면에 쓰지 않는다(「데모 모드」 → 「이 브라우저에만 저장돼요」).
- 가짜 숫자 · 가짜 후기 · 가짜 작가 금지. 데이터가 없으면 빈 상태를 보인다.
- 이모지를 아이콘 대신 쓰지 않는다(lucide 또는 자체 SVG).

## 6. 콘텐츠 — 내장 틀

- `public/templates/*.json`에 내장 틀 8개. **전부 두 칸(A · B)형**이다(에디터가 0번 칸 = A, 나머지 = B 로 본다. 3인 이상 틀은 안 한다). 도형 · 글 · 칸만으로 그려 외부 이미지가 없다. 라벨은 한국어. 글꼴은 에디터가 실제로 불러오는 것만 쓴다.
- 목록 정본 `src/lib/templates/catalog.ts`(키 = 파일 이름). 홈 · 틀 목록 · 채우기 시작이 모두 이 목록 + (Supabase 가 있으면) DB 틀을 합쳐 보인다.
- 썸네일은 실제 에디터 렌더러로 찍은 그림(`public/templates/thumbnails/<id>.webp`). 통합 단계에 개발 서버 + Playwright 로 에디터를 열어 `Konva.stages[0].toDataURL({mimeType:'image/webp'})`로 뽑는다(`scripts/render-thumbnails.mjs`, 찍기 전 `document.fonts.load`). 손으로 그린 가짜 미리 보기를 쓰지 않는다. 썸네일이 생기기 전까지 카드는 자리 표시를 보인다.

## 7. 데이터 계층

운영 빌드는 Supabase 설정이 있어야 한다(`next.config.ts` 가드). 설정 없는 「브라우저 모드」는 개발 · 미리 보기용이다. 그래서 세 상태를 모두 버틴다: ① 설정 없음 ② 설정 있음 + DB 죽음(지금 운영) ③ 정상.

- **내장 틀 먼저**: 틀 목록은 catalog 를 먼저 깔고 DB 결과를 덧붙인다. DB 가 죽었거나 없으면 catalog 만 보이고 오류 벽을 세우지 않는다. `useTemplates` · `useWorks`의 빈 분기를 메운다.
- **작품 목록은 로컬 + 서버**: 내 서랍의 작품은 이 브라우저에 저장된 것(「이 브라우저」 꼬리표)과 서버 것을 함께 보인다. 설정이 생겨도 로컬 작품이 사라지지 않는다.
- **내장 틀 작품의 서버 저장**: `works`에 `builtin_template text` 칸을 더하고(마이그레이션), 내장 틀로 만든 작품은 `template_id` 없이 그 칸으로 저장한다. 지금은 UUID 가 아닌 틀이면 로컬에만 쓴다(`CanvasEditor.tsx:1313`).
- **브라우저 저장 용량**: 저장 실패(용량 초과)가 조용히 묻히지 않게 한다. 이미지가 localStorage 를 채우는 구조면 이미지 덩어리만 IndexedDB 로 옮긴다(기존 `editorStorage` 유틸 안에서 끝나는 만큼만).
- **계정**: 「둘러보기로 시작」 = `signInAnonymously` → 나중에 Google `linkIdentity` · 이메일 `updateUser`로 덧붙인다(X 는 뺐다 — `DL-0002`)(본보기 = 종이톡 레포의 `src\features\auth\auth.ts` · `authCore.ts`). 새 로그인 수단은 늘리지 않는다.
  - 익명 로그인은 모듈 하나에서 promise 하나로 묶는다(`useUser`가 16곳에서 따로 구독한다). 기존 세션 위에서 다시 부르지 않는다.
  - 에디터 **진입 전에** 끝낸다(에디터 안에서 user 가 생기면 `CollabProvider` 트리로 바뀌며 재마운트된다).
  - 익명 세션에서 OAuth 단추는 `signInWithOAuth`가 아니라 `linkIdentity`로 간다.
  - 작가 목록 · 프로필 조회에서 익명(이름 없는) 프로필은 뺀다.
  - `@/lib/supabase/client`의 `createClient` · `IS_DEMO_MODE` · `isSupabaseConfigured` 이름은 유지한다(시험 3개가 통째 mock).
  - 운영 DB 가 정지라 실검증 못 함 — 끝 보고에 「미검증」으로 적는다.
- **같이 채우기**: 설정이 있으면 익명 세션으로 가입 없이 참가한다. 브라우저 모드에서는 탭마다 손님 신원(sessionStorage)을 만들어 기존 `BroadcastChannelProvider`로 **같은 브라우저 탭끼리 실제로 동작**하게 하고, 초대 창에 「이 브라우저 안에서만 열려요」 한 줄을 보인다. 손님 신원은 에디터 첫 마운트 전에 준비돼 있어야 한다.
- **결제 세션**: 쿠키 · proxy 전환은 하지 않는다. 결제 fetch 에 `Authorization: Bearer <access_token>`을 붙이고 Route Handler 가 `getUser(token)`으로 읽는다.
- 정산 서버 진실(DL-0006: 마이그레이션 `20260728000000` + `useCreatorEarnings` + 타입)은 이미 이 가지에 옮겼다.
- `database.types.ts`를 마이그레이션과 맞춘다(없는 `character_relationships` 삭제, `realtime_key` · `granted_at` · 빠진 함수 추가).
- 에디터 주소 버그(확인됨): 마법사 끝과 「이 틀 채우기」가 `/editor/new?template=…`로 가서 마법사가 다시 뜬다. `/canvas-editor/<id>?title=…(&collab=1)`로 바로 보낸다. 죽은 길(`editor/[id]`의 template 분기)과 그 시험도 정리한다.
- `my/layout.tsx`의 가짜 사용자(`demo@pairy.app`)는 지운다. 계정이 없으면 「손님」으로 보이고, 계정이 있어야 하는 칸(구독 · 수익 · 알림 · 구매 · 위스퍼 · 계정 설정)은 로그인 안내 한 줄 + 단추로 바꾼다.
- 보안 점검은 이번 범위 밖(PR #114 보류 그대로, 익명 계정용 RLS 정책 포함).

## 8. 지울 것

- 지우기는 통합 단계에 `knip` 결과로 한 번에 한다(1 · 2단계 담당은 공용 부품 · `globals.css` 유틸을 지우지 않는다).
- 안 쓰는 에디터 파일: `ExportDialog` · `CollabPanel` · `InviteModal` · `canvas/ZoneSelector` · `LayerPanel` · `ColorPresets` · `lib/utils/psdParser.ts`(+ 의존성 `@webtoon/psd`).
- 새 디자인이 안 쓰는 장식 부품: `sparkles` · `blob` · `glass-card` · `bento-grid` · `text-reveal` · `confetti` · `onboarding`(쓰는 곳 확인 뒤) · `badge`(게이미피케이션 보류분은 남김).
- `globals.css`의 안 쓰는 키프레임 · 유틸. `public/`의 Next 기본 SVG 5개.
- 11-29 밤 정리 점검에서 `sparkles` · `blob` · `glass-card` · `bento-grid` · `text-reveal` · `confetti` 와 `globals.css` 옛 유틸 대부분을 지웠다. 남긴 것 · 검증 = `STATUS.md` 「커밋 전 정리 점검」.

## 9. 순서와 소유

1. 바탕(동시 셋)
   - 바탕 담당: `src/app/globals.css` · `src/app/layout.tsx` · `src/app/(main)/layout.tsx` · `src/components/ui/**` · `src/components/layout/**` · `src/components/common/**` · `src/components/providers/**` · `src/lib/motion.ts` · 홈(`src/app/(main)/page.tsx` · `src/components/pages/MainPageClient.tsx` · `src/components/home/**`).
   - 틀 저작 담당: `public/templates/**` · `src/lib/templates/**`.
   - 데이터 담당: `src/hooks/**` · `src/lib/**`(위 둘 제외) · `src/stores/**` · `src/types/**` · `supabase/**` · `src/app/api/**` · `CanvasEditor.tsx`의 저장 분기 · `(editor)/editor/**` 라우트.
2. 홈 캡처 검토 → 화면 묶음 동시 진행
   - 틀 · 작가 · 공유: `(main)/templates/page.tsx` · `templates/[id]` · `creators` · `creator/**` · `share/**` + 해당 `components/pages/*` · `components/social/**`
   - 에디터: `components/editor/**` · `(editor)/**` · `(main)/collab/**` · `CollabJoinClient`
   - 내 서랍: `(main)/my/**` · `components/characters/**` · `components/notifications/**` · `components/whisper/**` · `components/marketplace/**`
   - 로그인 · 프리미엄 · 정보: `login` · `auth` · `reset-password` · `update-password` · `premium` · `payments` · `about` · `help` · `terms` · `privacy` · `not-found` · `error` · `components/premium/**`
   - 올리기: `templates/new` · `resources/new` · `components/editor/psd/**`(에디터 묶음과 겹치면 올리기 쪽 소유)
3. 통합(두뇌): 빌드 · 린트 · 시험 · e2e 선택자 갱신, 썸네일 찍기, 모션 · 글 · 접근성 검수, `knip` 정리.
4. 화면 캡처 묶음(360 · 390 · 1280, 밝은/어두운 판) → 끝 보고.

공통 규칙(모든 담당)
- 자기 소유 밖 파일은 고치지 않는다. 필요하면 끝 보고에 「두뇌에게 요청」으로 적는다.
- `package.json` 의존성은 두뇌만 바꾼다. `next build` · `next dev`를 직접 띄우지 않는다(개발 서버는 두뇌가 3210 포트에 띄워 둔다).
- 자기 검증: `npx tsc --noEmit` 출력에서 **자기 파일 줄만** 본다 + 자기 파일 `npx eslint <경로>` + 자기 영역 jest 파일.
- 공용 부품(`components/ui`)의 기존 export · props 는 2단계가 끝날 때까지 호환을 유지한다.
- 커밋하지 않는다.

## 10. 공용 부품 · 훅 쓰는 법 (1단계 산출)

부품(`@/components/ui`. 서버 컴포넌트에서는 `@/components/ui/<파일>` 로 직접 import)
- 색 유틸: `bg-paper` `bg-paper-sunk` `bg-card` `text-ink` `text-ink-soft` `text-ink-faint` `border-line` `border-outline`. 스티커 면 = `bg-sticker-pink|mint|butter|paper` + `text-on-sticker`. 그림자 `shadow-sticker`(부드러운 그림자, 단추에는 안 씀) `shadow-paper`. 이징 `ease-out` `ease-press`. 큰 면 등장 `animate-paper-in`.
- 글꼴: `font-display`(제목 전용 · 사용자 글 금지) · `font-hand`(테이프) · `bg-dots`(히어로 · 구역 머리에만).
- `<Button variant="primary|accent|secondary|outline|ghost" size="sm|md|lg" asChild isLoading>` — primary = 분홍 면 · accent = 민트 면 · secondary = 종이 면(먹 선). 셋 다 그림자 없음 · 선 1.5px. outline · ghost 는 누르면 1px 내려간다.
- `<Chip selected size="sm|md">` 고르기 칩(aria-pressed).
- `<SectionHeading title id action={{href,label}} eyebrow>`
- `<TemplateCard template={CatalogTemplate}>` 4:5 칸. 썸네일 없으면 palette 두 칸 자리 표시.
- `<TapeLabel tone="butter|pink|mint">` · `<Sparkle size label>`(완성 순간에만) · `<PairDots size label>`(로딩) · `<Logo size wordmark>` · `<Silhouette className>`(캐릭터 자리).
- `<EmptyState title actionLabel actionHref|onAction>` 한 줄 + 단추 하나.
- `Modal` 중앙 · 불투명도만. `Skeleton` 옅은 면. 토스트는 모바일에서 아래 탭 위.
- 모션 프리셋 `@/lib/motion`: `fadeIn` `riseIn` `stagger` `press` `pop` `staggerDelay`.
- 본보기 화면: 홈(`src/components/home/*`). 새 화면은 홈과 한 세트로 보여야 한다.

데이터
- `useTemplates` / `useTemplate`: 내장 틀이 먼저 깔린다. 항목에 `isBuiltin?: true`. 내장 틀은 `creator.id = 'pairy'` — 작가 링크 · 좋아요 · 결제를 숨긴다.
- `useWorks`: 항목에 `href`(열기 주소)와 `isLocal?`(「이 브라우저」 꼬리표). 열기는 `work.href`. 로컬 작품은 `updateWork` 가 title 만, `deleteWork` 는 로컬도 지운다.
- `editorHref(templateId, { title, collab, work, draft })` from `@/lib/routes` — 에디터로 가는 모든 링크는 이것으로.
- `useCreators()` → `{ creators, isLoading, error }`(없으면 빈 배열).
- 내장 틀 목록 `TEMPLATE_CATALOG` · `getCatalogTemplate(id)` from `@/lib/templates/catalog`.

계정(`@/lib/auth/session` · `@/lib/auth/guest` · `useUser`)
- `ensureSession()`: 초대 참가 · 에디터 진입 직전. null 이면 로그인 화면으로.
- `linkProvider('google', redirectTo)`: 로그인 · 설정의 소셜 단추. `{error}` 가 오면 그대로 보인다.
- `attachEmail(email, pw, redirectTo)`: 익명 상태의 이메일 연결. `passwordPending` 이면 「메일 확인 뒤 비밀번호를 정해 주세요」.
- `useUser()` 에 `isAnonymous` · `displayName`(익명 · 계정 없음 = 「손님」).
- `authHeaders()`: 결제 API fetch 헤더. `oauthFailureMessage(params)`: 소셜 복귀 오류 문구.
- 머리 검색 칸은 `/templates?q=…`, 머리 「자료」는 `/templates?tab=resources` 로 보낸다.
