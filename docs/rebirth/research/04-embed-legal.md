# 04. 임베드 · 법 · 약관 조사 (웹게임 · 웹앱 · 코코포리아 자료)

조사일: 2026-11-29 / 이 문서는 법률 자문이 아니라 공개 자료 조사다. 확인한 사실에는 출처를 붙였고 추측은 「추측」으로 적었다. 못 찾은 것은 맨 끝 표에 모았다.

## 0. 한 줄 판정

- 외부 웹게임은 「링크로만 받기」가 기본이다. 「누른 뒤 임베드」는 허용 목록 도메인에만 선택으로 연다. 「바로 임베드」와 「zip 받아 우리 도메인에서 실행」은 지금 규모에서 권하지 않는다.
- 유료는 「작가가 올린 파일 · 링크를 파는 중개」까지만 허용하고, 2차 창작 · 타인 소재가 섞인 것은 유료 금지로 시작한다. 웹게임 본체의 유료 판매는 게임산업법 등급분류 문제가 걸려 1차 범위에서 뺀다(추천).

## 1. 외부 웹게임 iframe 임베드

헤더는 직접 `curl -sI` 로 2026-11-29 에 확인했다. 공개 첫 화면 · 샘플 페이지 기준이고, 사용자가 자기 사이트에 따로 건 헤더는 못 본다.

| 서비스 | 확인한 헤더 | 임베드 | 비고 |
|---|---|---|---|
| itch.io 본 사이트 | `X-Frame-Options: SAMEORIGIN` | 불가 | https://itch.io/ |
| itch.io 게임 페이지 | `Content-Security-Policy: frame-ancestors 'self' https://itch.io` | 페이지째 불가 | https://leafo.itch.io/x-moon . 게임은 itch 쪽 iframe 안에서 돈다(https://itch.io/docs/creators/html5). 서드파티가 게임 본체를 직접 띄우는 공식 주소는 못 찾았다. 「Embed game」 위젯은 Distribute 탭에서 만든다고만 확인(https://itch.io/updates/introducing-game-embeds , 검색 요약). 위젯 형식은 미확인 |
| GitHub Pages | 샘플(octocat.github.io) 헤더 없음 | 가능 | 사용자가 헤더를 못 바꾸는 호스팅이라 기본은 열려 있음(추측) |
| Netlify | 샘플 `*.netlify.app` 헤더 없음 | 가능 | 작가가 `_headers` 로 막을 수 있음 |
| Vercel | 샘플 `*.vercel.app` 헤더 없음 | 가능 | vercel.com 자체는 `X-Frame-Options: DENY` 라 별개. 작가가 `vercel.json` 으로 막을 수 있음 |
| Neocities | 본 사이트 `X-Frame-Options: DENY`. `kitties.neocities.org` 는 `frame-ancestors` 없음 | 개인 사이트는 가능 | DENY 는 neocities.org 소개 페이지에만 해당 |
| Scratch | scratch.mit.edu `X-Frame-Options: SAMEORIGIN`. `/projects/ID/embed` 는 헤더 없이 200 | 임베드 주소만 가능 | 공식 도움말이 iframe 임베드를 안내(https://mitscratch.freshdesk.com/en/support/solutions/articles/4000156765-how-can-i-embed-a-scratch-project-on-another-website- ). 프로젝트 페이지 자체는 불가 |
| 엔트리(playentry) | 작품 페이지 `CSP frame-ancestors 'self' https://space.playentry.org` | 불가 | 퍼가기 기능 유무는 못 찾음 |
| unityroom | 첫 화면 · 게임 페이지 `x-frame-options: SAMEORIGIN` | 불가 | 공식 임베드 코드 유무 못 찾음 |
| 노벨게임 컬렉션(novelgame.jp) | 게임 페이지 헤더 없음 | 페이지는 열려 있음 | 플레이 화면 주소 · 약관 미확인 |
| PLiCy | Cloudflare 확인 화면(403)만 받음. `X-Frame-Options: SAMEORIGIN` | 확인 불가 | 자동 요청 차단 |
| 티스토리 | www.tistory.com `X-Frame-Options: "allow-from tistory.com"`. 블로그 샘플은 헤더 없음 | 블로그 글 페이지는 가능 | `allow-from` 은 현행 브라우저가 무시하는 옛 값(추측: 사실상 제한 없음). 게임은 보통 글 안의 또 다른 iframe 이라 이중 구조 |

정리: 임베드 가능 여부는 「서비스 기본값 + 작가 설정 + 플랫폼 정책」의 곱이라, 도메인마다 따로 확인해야 한다. 그래서 「허용 도메인 목록」이 필요하다.

### 속성 · 제약

| 항목 | 내용 | 출처 |
|---|---|---|
| `sandbox` | 빈 값이 전부 막기. `allow-scripts` 부터 푼다. 같은 출처 콘텐츠에 `allow-scripts` + `allow-same-origin` 을 같이 주면 iframe 이 sandbox 를 스스로 제거할 수 있다. 다른 출처 외부 게임엔 둘 다 줘야 로컬 저장이 도는 게임이 많다(추측) | https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe |
| 팝업 · 주소 이동 | `allow-popups`(필요하면 `allow-popups-to-escape-sandbox`)는 필요할 때만. 상위 창 이동은 `allow-top-navigation` 을 안 주면 막힌다. 주려면 `allow-top-navigation-by-user-activation` | 같은 MDN |
| `allow` | `fullscreen` · `autoplay` · `gamepad` 등 필요한 것만. `allowfullscreen` 은 옛 표기 | 같은 MDN |
| 소리 자동 재생 | 사용자 조작 없이는 소리 있는 재생이 막힌다. iframe 은 `allow="autoplay"` 로 위임 가능하나 첫 터치 뒤 시작이 정석. Web Audio 는 클릭 핸들러에서 `resume()` | https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay |
| 모바일 | itch.io 는 모바일에서 항상 「눌러서 시작 · 전체 화면」. iOS 는 브라우저 전체 화면 API 가 없어 「최대화」로 대체 | https://itch.io/updates/more-embed-options-for-html5-games |
| `loading="lazy"` · `referrerpolicy` | 목록에서 여러 개 띄우지 않는다. 필요하면 `referrerpolicy="no-referrer"` | MDN |

### 보안 주의 (일반 지식, 추측 포함)

- 피싱: 게임 화면 안에 가짜 로그인 창을 그릴 수 있다. 사용자는 우리 사이트라 믿으므로 「외부 콘텐츠입니다」 표시 띠가 필수다.
- 상위 창 이동: `allow-top-navigation` 을 안 주면 막힌다.
- 쿠키: 다른 출처 iframe 은 우리 쿠키를 못 읽는다. 우리 인증 토큰을 URL 이나 postMessage 로 넘기지 않는다.
- 성능 · 소리: 한 화면에 하나만, 눌러야 로드.

### 권장 (임베드 방식)

| 방식 | 판정 | 이유 |
|---|---|---|
| 링크로 내보내기 | 기본 | 법 · 보안 · 약관 위험이 가장 작다. `rel="noopener noreferrer ugc nofollow"` |
| 누른 뒤에 임베드 | 선택, 허용 도메인만 | 도메인마다 헤더 · 약관이 달라 개별 확인이 필요하다. 후보: itch.io 위젯(공식 형식 확인 후), Scratch 임베드 주소, GitHub Pages, Netlify, Vercel |
| 바로 임베드 | 비추천 | 페이지를 열자마자 외부 코드가 실행되고 소리 · 부하 · 추적이 따라온다 |

## 2. HTML 게임 zip 을 직접 받아 호스팅

| 위험 | 설명 |
|---|---|
| 같은 출처 XSS | 업로드 HTML 이 우리 도메인에서 돌면 그 스크립트가 로그인 세션 · localStorage · API 를 쓴다. 한 건으로 전 계정이 위험 |
| 쿠키 · 저장 공간 | 같은 출처면 쿠키 · localStorage · IndexedDB 를 공유한다. 작가 게임끼리도 서로 읽는다 |
| 악성 코드 · 남용 | 피싱 페이지 · 코인 채굴 · 악성 다운로드 |
| 비용 | 게임 에셋은 크고 트래픽이 Vercel 종량 과금으로 이어진다(내부 메모의 과금 이력) |

- 업계 근거: Google 보안팀 가이드는 활성 콘텐츠(HTML · SVG)를 메인과 다른 **별도 샌드박스 도메인**에서 서빙하고, 그 도메인을 **Public Suffix List** 에 올려 사용자끼리도 cross-site 로 만들라고 한다. `Content-Security-Policy: sandbox` 만으로 충분할 수도 있으나 도메인 분리가 정석이다(https://web.dev/articles/securely-hosting-user-data).
- itch.io 는 게임을 「itch.io 의 HTML CDN」 하위 경로에서 서빙한다고 공식 문서에 있다(https://itch.io/docs/creators/html5). 도메인 이름은 문서에 없고 직접 확인하지 못했다. 위 가이드의 별도 도메인 원칙과 같은 방식이라는 해석은 추측이다.
- itch.io 업로드 한도: zip 안에 `index.html`, 압축 해제 후 1,000개 파일 · 총 500MB · 파일당 200MB · 경로 240자(같은 문서).

### 권장 (작은 서비스)

1. 1차: 직접 호스팅하지 않는다. 링크와 허용 도메인 임베드만.
2. 꼭 필요해지면: 별도 등록 도메인(PSL 등록은 승인 필요) + `CSP: sandbox allow-scripts` + 업로드마다 고유 서브도메인 + 크기 · 파일 수 한도 + 신고 · 내림 절차. 비용이 크므로 수요가 확인된 뒤에.
3. Supabase 저장소는 아래 6번 이유로 게임 서빙에 쓰지 않는다.

## 3. 한국 법: 게임산업법 등급분류

국가법령정보센터 본문은 자바스크립트로 그려져 자동 열람에 실패했다. 조문 문구는 비공식 요약 사이트와 문체부 보도자료로 대조했다. 최종 문구는 사람이 국가법령정보센터에서 한 번 확인해야 한다.

| 항목 | 확인한 내용 | 출처 |
|---|---|---|
| 원칙 | 게임물을 유통하거나 이용에 제공할 목적으로 제작 · 배급하려면 사전 등급분류. 등급 없는 유통 · 제공 금지(법 제21조, 제32조제1항제1호) | https://www.nepla.ai/law/%EA%B2%8C%EC%9E%84%EC%82%B0%EC%97%85%EC%A7%84%ED%9D%A5%EC%97%90-%EA%B4%80%ED%95%9C-%EB%B2%95%EB%A5%A0 (비공식 요약, 오류 가능) |
| 벌칙 | 등급 없이 유통 · 제공 시 5년 이하 징역 또는 5천만 원 이하 벌금(제44조제1항제2호), 양벌규정 제47조 | 같은 요약. 숫자는 공식 조문으로 재확인 필요 |
| 비영리 면제 | 시행령 제11조의3: 영리 목적 없이 국내에서 제작 · 배급하는 게임물은 등급분류 제외. 단 청소년이용불가 기준 내용이 있으면 제외 안 됨. 별도로 「개인 · 동호회 등이 국내에서 단순 공개를 목적으로 창작한 게임물」(2021-11-30 신설 표기). 사전에 위원회에 해당 여부를 확인받을 수 있다 | https://www.nepla.ai/law/%EA%B2%8C%EC%9E%84%EC%82%B0%EC%97%85%EC%A7%84%ED%9D%A5%EC%97%90-%EA%B4%80%ED%95%9C-%EB%B2%95%EB%A5%A0-%EC%8B%9C%ED%96%89%EB%A0%B9 (비공식) |
| 2019 개정 | 개인 · 동호회 비영리 단순공개 게임물 면제. 국무회의 2019-08-27, 시행 2019-09-03. 청소년이용불가 해당 내용은 제외. 계기는 2019년 초 게임위의 주전자닷컴 시정권고 | https://www.mcst.go.kr/site/s_notice/press/pressView.jsp?pSeq=17434 |
| 「비영리」「단순공개」 기준 | 보도자료에 구체 기준 없음. 게임위 안내가 「게임 내 유료화 없음, 수익 목적 아님」을 요건으로 든다는 서술을 검색 요약에서 봤으나 원문 페이지는 방화벽에 막혀 열지 못했다. **후원 · 광고 · 유료 판매가 붙으면 면제인지는 공식 해석을 못 찾았다. 해석이 갈릴 수 있다** | 미확인 |
| 중개 플랫폼 | 법 제21조의2 · 제21조의3: 중개계약을 맺은 자체등급분류사업자와 게임물 관련사업자의 협력 · 통보 의무. 우리가 「중개계약」 대상인지는 문헌을 못 찾았다. 「링크만 모으는 사이트」가 게임제공업 · 게임배급업인지에 대한 문헌 · 해석례도 못 찾았다 | 같은 법 요약 |
| 자체등급분류사업자 | 2025-03-20 국회 통과 개정: 지정 요건 완화, 재지정 기간 3년에서 5년, 내용수정신고 경미 사항 면제, 청소년이용불가도 민간 위탁 가능. 오픈마켓 등 일정 요건 게임물의 자체등급 근거 | https://www.kimchang.com/ko/insights/preview.kc?sch_section=4&idx=31706 , https://www.bkl.co.kr/law/insight/newsletter/5999 |
| 2026 동향 | 2026-10-01 본회의 통과 개정: 이용자 피해보호 · 불만처리 의무, 자료제출 요구, 국내대리인 강화(공포 후 6개월 시행). **등급분류 · 개인 개발자 내용은 기사에 없음.** 2026-04 · 08 전부개정안 전문가포럼에서 등급분류 부담 완화가 논의 중이라는 보도(확정 아님) | https://www.lawtimes.co.kr/news/articleViewAmp.html?idxno=228326 , https://sports.khan.co.kr/article/202604160452003 |

### 해석 (추측 포함)

- 작가가 무료로 올린 단순 공개 웹게임은 면제될 가능성이 높다. 후원 링크 · 게임 내 광고 · 유료 판매가 붙으면 면제 근거(영리 목적 없음)와 부딪칠 수 있다. 갈리는 지점이라 단정하지 않는다.
- pairy 안에서 유료 결제(토스페이먼츠)로 웹게임 접근권을 팔면 pairy 가 「영리 목적으로 유통 · 이용에 제공」하는 쪽으로 읽힐 위험이 크다(추측). 그러면 등급 없는 게임 유통이 되어 형사 책임 문구가 문제된다.
- 링크 모음만 하는 경우: 법은 등급 없는 게임물을 유통 · 이용에 제공하려고 진열 · 보관하는 행위까지 금지하는데(제32조제1항제1호 요약), 링크가 여기에 닿는지는 해석이 없다. 위험을 줄이려면 「외부 게임 링크, 등급 · 법 준수는 작가 책임」 고지와 신고 · 내림 절차를 둔다.
- 확인 경로: 게임물관리위원회 · 문체부 질의(담당 연락처는 못 찾음).

## 4. 코코포리아(ccfolia) 약관

- 최종 개정 2024-04-01. 출처: https://ccfolia.com/termsOfService.html
- 약관의 「商品」은 운영자가 등록 이용자에게 유상으로 이용을 허락하는 **운영자 판매 콘텐츠**다(정의 제7호). 구매자 외의 룸 데이터 입수 금지, 재배포 · 전재 · 복제 · 개작 금지 조항은 이 「商品」과 거기서 만든 룸 데이터에 걸린다. 이용자가 만든 룸 데이터의 제3자 사이트 등록 · 판매를 직접 다루는 조항은 이 페이지에서 찾지 못했다.
- 이용자 게시물의 저작권은 이용자 또는 기존 권리자에게 남는다(지식재산권 제2항). 이용자는 법적으로 허용된 용도 · 수단으로만 문장 · 이미지 · 영상을 게시할 수 있다(제1항).
- 별도 가이드라인 · 도움말 페이지는 못 찾았다. help.ccfolia.com 은 응답이 없었다.
- BOOTH 관행: 룸 데이터 · 素材를 파는 작가가 많고(예 https://booth.pm/ja/items/4783774 ) 규약은 작가마다 다르다. 「재배포 · 양도 금지」「素材 자체 · 素材를 쓴 작품의 유료 판매 금지」「素材集 · 에셋집 편입 판매 금지」「AI 학습 금지」가 흔하다. 시나리오 배포 용도에 한해 재배포를 허용하는 작가도 있다(https://booth.pm/ko/items/3998619 ). 시나리오와 함께 룸 데이터를 유료로 팔 때 「素材 그 자체의 판매」 금지에 걸리는지 모르겠다는 질문 사례가 있다(https://detail.chiebukuro.yahoo.co.jp/qa/question_detail/q10318031390 , 답변은 못 읽음).
- 결론(추측): 약관상 이용자가 만든 룸 데이터 판매 금지 조항은 확인되지 않는다. 다만 안에 든 배경 · 아이콘 · BGM 이 타인 素材이면 그 작가 규약이 우선한다. pairy 는 중개자라 「소재 출처 · 규약 확인 책임은 작가」 문구가 필요하다.

## 5. 2차 창작 소재가 섞인 자료의 유료 중개

| 항목 | 내용 | 출처 |
|---|---|---|
| BOOTH | 권리자 요청 시 2차 창작 작품을 수시로 내린다. 권리자와 협의해 IP별로 판매 가능 범위를 공인한다(東方Project 유료 DL 포함, 東北ずん子는 DL 제외 등). 공인 없는 작품은 권리자 가이드라인 · 관습을 따르라고 안내 | https://booth.pm/rights_clearance |
| itch.io | 2차 창작 전용 조항 없음. 게시자가 권리 보유를 보증하고 전적으로 책임진다. 권리자 DMCA 서면 통지 시 내리고, 반론(counter notice) 절차가 있고, 부적합 시 계정을 종료할 수 있다 | https://itch.io/docs/legal/terms |
| 한국 저작권법 | 온라인서비스제공자(OSP) 책임 제한(제102조): 침해를 안 즉시 전송을 중단하면 면책 요건 충족. 제103조는 복제 · 전송 중단 요구와 재개 절차. 구체적 삭제 요구가 없어도 불법 게시를 인식하고 통제할 수 있으면 방조책임(민법 제760조 제3항)이라는 판례 흐름. 조문 원문 · 오픈마켓 특화 판례는 못 찾음 | https://www.nepla.ai/wiki/지식재산/저작권/온라인서비스제공자의-책임제한조항-54gnvypden1p , https://www.nepla.ai/case/서울고법/2015나2049406 |
| 포스타입 등 한국 플랫폼 | 2차 창작 유료 판매 정책 원문을 못 찾았다 | 미확인 |

### 위험 (추측 포함)

- 유료 중개는 「영리 + 대가 수취」라, 2차 창작 · 팬 소재가 섞이면 권리자 요구 시 내림과 방조책임 주장 위험이 크다. 무료 · 비영리 링크 소개는 상대적으로 낮다.
- 자캐 페어틀 커뮤니티 특성상 게임 · 애니 IP 팬 소재(소재집, 아이콘)가 많을 것으로 예상된다.

### 권장 정책 틀 (플랫폼이 흔히 두는 항목)

1. 유료 자료는 작가 본인 창작물 또는 상업 이용이 허용된 소재만 허용. 타인 IP 파생(2차 창작)은 유료 금지, 무료는 출처 표기 필수.
2. 게시자 보증(권리 보유 · 소재 규약 준수) 체크.
3. 신고 · 내림 절차: 신고 폼(권리자 · 대상 주소 · 근거), 즉시 비공개, 작가 소명, 재개 또는 삭제, 반복 위반 시 계정 제한. 저작권법 제103조 구조와 같다.
4. 유료는 미리 보기 필수(환불 사유를 줄이는 내부 규칙).

## 6. 파일 올리기 허용 형식 제안

| 구분 | 형식 | 한도 제안 | 검사 |
|---|---|---|---|
| 이미지 미리 보기 | png · jpg · webp | 파일당 5MB | 확장자 + 서명(매직 바이트) 일치, 재인코딩 |
| 자료 파일 | zip, json(ccfolia 룸 데이터), txt, pdf | zip 100MB(추측, 비용으로 조정) | 확장자 허용 목록, 압축 해제 크기 · 항목 수 상한, 실행 파일(exe · bat · js · html) 포함 시 거부 |
| 오디오 | mp3 · ogg · wav | 20MB | 서명 확인 |
| html | **직접 업로드 허용 안 함**(zip 안에 있어도 우리가 서빙하지 않는다) | - | - |

- 업계 사례: itch.io 는 zip 만 지원하고 `index.html` 필수, 압축 해제 후 1,000개 · 500MB · 파일당 200MB(https://itch.io/docs/creators/html5). 참고값이지 우리 한도가 아니다.
- 바이러스 검사 관행은 근거를 못 찾았다. 형식 제한 + 내려받기 전용 서빙 + 「실행 파일 금지」 문구로 대신하고, 외부 검사 API 는 따로 검토한다.

### Supabase Storage 에 html 을 올리면

| 사실 | 출처 |
|---|---|
| 공유 도메인에서는 브라우저가 직접 렌더링하는 콘텐츠 유형(HTML · XHTML)이 오랫동안 막혀 있었다(남용 방지) | https://supabase.com/changelog/29633-xhtml-responses-are-only-allowed-with-a-custom-domain-enabled (2024-10-02) |
| 2024-10 부터 **Custom Domain 애드온을 쓸 때만** Storage 에서 HTML · XHTML 응답 허용 | 같은 changelog |
| 2021 유지관리자 답변: html 을 text/plain 으로 덮어쓴다. 이유는 남용 | https://github.com/orgs/supabase/discussions/2557 |
| `?download` 를 붙이면 내려받기가 시작된다 | https://supabase.com/docs/guides/storage/serving/downloads |
| 업로드 때 contentType 을 지정하면 된다는 사용자 보고가 있으나 공식 확인은 없다 | 위 discussion |

실무 결론: Custom Domain 이 없으면 html 은 실행되지 않는다(문서 근거). 이 동작에 기대지 말고 html 은 아예 받지 않는다. 이미지 · zip 은 `X-Content-Type-Options: nosniff` · `Content-Disposition: attachment` 성격으로 내려받게 한다(web.dev 가이드). 쓰기 요청 금지 규칙 때문에 현재 프로젝트의 실제 응답은 시험하지 않았다.

## 7. 바깥 링크 등록 안전 관행

| 항목 | 권장 | 근거 |
|---|---|---|
| 스킴 | `https` 만. `http` · `javascript:` · `data:` · `file:` 거부 | 일반 관행 |
| 형식 | 서버에서 `new URL()` 로 파싱, 길이 제한(예 2,048자), 자격 정보(`user:pass@`) 거부 | 일반 |
| 단축 주소 | bit.ly · t.co 등 단축 도메인 거부(목적지가 숨는다) | 일반 |
| 리다이렉트 | 등록 시 목적지 호스트 확인(HEAD 요청, 3회까지 추적). 서버가 사용자 URL 을 요청하므로 사설 IP · localhost 차단(SSRF) | 일반(추측) |
| 링크 속성 | `rel="noopener noreferrer ugc nofollow"` + `target="_blank"` | Google: 사용자 생성 링크는 `rel="ugc"` (https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links) |
| 나가기 안내 | 「바깥 사이트로 나갑니다. 내용 · 안전은 pairy 가 보증하지 않아요」 확인 1회 | 일반(사례 주소는 못 찾음) |
| 죽은 링크 | 신고 버튼 + 주기 점검(HEAD 4xx · 5xx 연속 시 「링크 확인 필요」 표시, 작가 알림, 일정 기간 뒤 비공개) | 일반 |
| 도메인 정책 | 허용 목록 임베드 + 차단 목록(피싱 · 성인) | 일반 |

## 8. 못 찾았거나 확정 못 한 것

| 항목 | 상태 |
|---|---|
| 법령 공식 원문(국가법령정보센터) | 자동 열람 실패. 비공식 요약으로 대조했고 사람 확인 필요 |
| 후원 · 광고 · 유료 판매가 붙으면 「비영리」 면제가 깨지는가 | 공식 해석 못 찾음. 갈림 |
| 「링크만 모으는 사이트」가 게임배급 · 제공 대상인가 | 문헌 · 해석례 못 찾음 |
| 게임위 등급분류 면제 안내 원문 | 방화벽에 막혀 열지 못함 |
| itch.io 서드파티 임베드 정식 주소 · 서빙 도메인 이름 | 확인 못 함 |
| 엔트리 · unityroom · PLiCy · 노벨게임 컬렉션의 외부 임베드 약관 | 못 찾음 |
| 코코포리아 이용자 제작 룸 데이터의 제3자 판매 공식 입장 · 가이드라인 | 못 찾음(약관 「商品」은 운영자 판매 콘텐츠) |
| 한국 플랫폼(포스타입 등)의 2차 창작 유료 판매 정책 | 못 찾음 |
| 저작권법 제102 · 103조 조문 원문, 오픈마켓 판례 | 해설만 확인 |
| 현재 Supabase 프로젝트에서 html 실제 응답 | 쓰기 요청 금지로 시험 안 함 |
| 업로드 파일 바이러스 검사 관행 | 근거 못 찾음 |
