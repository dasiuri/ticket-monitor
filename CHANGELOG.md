# 다시, 우리 — 고도화 변경 기록 (2026-12-08)

대상: `https://dasiuri.github.io/ticket-monitor/`
작업 범위: 순수 정적 웹앱(HTML/CSS/JS) 유지 — 백엔드·실결제·로그인 없음
원칙: 기존 계산 엔진(사주·카톡·애착 조합)과 감성/톤(이별·재회 심리·무료 카톡 확인)은 그대로 두고, 그 위에 검색 유입·인앱 UX·수익화 레이어를 얹었습니다.

---

## 1. 한 줄 요약

검색에 잡히는 머리(SEO 메타 + 구조화 데이터 + sitemap/robots)를 달고, 유튜브·카톡 인앱 브라우저에서도 복사·공유·진행이 끊기지 않게 손봤으며, 무료 리포트 아래에 1,900 / 3,900 / 4,900원 심층 리딩 미리보기(결제 없음, 준비 중)를 정직하게 붙였습니다.

---

## 2. 산출물

| 파일 | 내용 |
|---|---|
| `index.html` | 메타/OG/Twitter/JSON-LD, 진행 표시, 이어서 하기, 인앱 안내, 로딩 화면, 공유 카드, 프리미엄 시트, 복사 시트, SEO 본문·FAQ, 푸터 |
| `style.css` | 기존 861줄 유지 + v2 레이어 약 320줄 추가(총 1,183줄)(진행·스티키 CTA·로딩·공유·프리미엄·가이드·다크모드 대응) |
| `app.js` | 진행률/로딩 시퀀스, 3단계 복사 폴백, 공유, 프리미엄 훅, 이어서 하기, 스티키 CTA, 접근성 보강 |
| `data.js` | 기존 카드·조합·답장 데이터 유지 + 심층 리딩 3종 정의(`PREMIUM_ITEMS`)와 설정(`DASIURI_PREMIUM_CONFIG`) |
| `sitemap.xml` | canonical 기준 1 URL |
| `robots.txt` | 전체 허용 + Googlebot-Image/Yeti/Daumoa + Sitemap |
| `og-image.png` | 1200×630 공유 카드 이미지(신규 제작) |
| `CHANGELOG.md` | 이 문서 |

원본 대비 diff 요약: `index.html`은 헤드/구조가 크게 확장, `style.css`는 **추가만**(기존 규칙 뒤에 v2 레이어), `app.js`는 기존 함수 유지 + 신규 모듈 추가, `data.js`는 **말미에 프리미엄 데이터만 추가**.

---

## 3. 무엇이 달라졌나

### 3-1. SEO & 검색 유입

- `<title>` — `다시, 우리 · 재회 타로 & 카톡 분석 | 전남친 마지막 카톡 심리 테스트` (46자, 브랜드+핵심 키워드+롱테일)
- `meta description` — 103자. “재회 온도·속마음 3줄·맞춤 답장 3종·3분 무료”까지 요약
- `meta keywords` — 재회, 재회 타로, 카톡 분석, 전남친 심리, 애착유형 테스트, 재회 확률, 연락 타이밍 등 12개
- `robots` — `index,follow,max-image-preview:large,max-snippet:-1`
- `link rel=canonical` — `https://dasiuri.github.io/ticket-monitor/`
- OpenGraph — `og:type/site_name/locale(ko_KR)/url/title/description/image` + `og:image` 1200×630, width/height/alt
- Twitter Card — `summary_large_image` + title/description/image/alt
- JSON-LD 2종
  - `WebApplication` — 카테고리(LifestyleApplication), 무료 Offer(0 KRW), `featureList` 6개, `inLanguage: ko-KR`
  - `FAQPage` — 화면에 실제로 보이는 FAQ 5문항과 같은 답변(구글 정책상 보이는 내용과 일치해야 함)
- `sitemap.xml` — `lastmod 2026-12-08`, `changefreq weekly`, `priority 1.0`
- `robots.txt` — `Sitemap:` 절대 URL 포함
- 본문 SEO 블록 신설 — “재회 타로와 카톡 분석, 이렇게 읽어요”(3단계) + FAQ `<details>` 5개. 자바스크립트 없이도 크롤러가 읽는 텍스트.
- 파비콘/애플 터치 아이콘 — 인라인 SVG(✦)로 추가
- `noscript` 안내 추가

### 3-2. 모바일 / 유튜브 인앱 브라우저 UX

**복사 3단계 폴백**
1. `navigator.clipboard.writeText` (secure context일 때만)
2. `textarea` + `execCommand('copy')` — iOS에서 선택이 풀리는 문제를 막기 위해 `readonly` + `setSelectionRange` + 기존 selection 복원
3. 둘 다 실패하면 **수동 복사 시트**(`#copySheet`)를 열고 문장을 자동 선택 + “길게 눌러 복사” 안내 + 재시도 버튼

토스트 문구도 성공/실패를 구분: `복사했어요` / `자동 복사가 막혀 있어요 · 길게 눌러 복사해 주세요`. 인앱 브라우저 안내 배너(`#webviewTip`)는 YouTube·KakaoTalk·NAVER·Instagram·Line UA에서만 1회 노출(닫으면 세션 기억).

**공유/요약**
- 결과 상단에 `ONE-LINE SUMMARY` 카드 — 속마음 한 줄 + 온도 + 카드 + 조합 + 다음 연락 운을 한 화면에
- `공유하기`: `navigator.share` 지원 시 네이티브 공유, 미지원/실패 시 요약 문구 복사로 자동 폴백
- `요약 복사`: 결과 전체 요약 텍스트(온도·카드·조합·한 줄·연락 운·추천 답장·URL)를 한 번에 복사

**진행 표시(완료율)**
- 폼 하단 상시 진행 바 — `필수 7개 중 N개 입력`, 남은 항목 표시, 4개 블록별 ✓ 표시, 7/7이면 “좋아요, 카드를 뽑을 준비가 됐어요”
- 모바일 하단 고정 CTA — 폼 제출 버튼이 화면 밖으로 나가면 등장, `7/7` 진행률과 함께 즉시 제출 가능(데스크톱·시트 열림 시 숨김)
- 카드 선택 후 **리딩 로딩 화면**(`#viewLoading`) — 4단계(사주 오행 → 카톡 온도 → 애착 조합 → 리포트 정리) + 진행 바, 약 1.85초. “기다림”을 “읽히는 중”으로 바꿔 이탈 대신 기대를 만듦
- 이어서 하기 배너 — 임시 저장된 입력이 있으면 첫 화면에서 “이어서 하기 / 새로 시작” 제공

**모바일 조작성**
- 칩 최소 높이 44px, 유형 행 56px, 날짜 입력 54px, 버튼 44px (터치 타겟)
- `viewport-fit=cover` + `safe-area-inset-top/bottom` (헤더·시트·스티키 CTA·토스트·푸터)
- 바텀시트 `overscroll-behavior: contain`, `-webkit-overflow-scrolling: touch`, 최대 88dvh
- 입력 포커스 시 자동 확대 방지(16px 이상), `scroll-margin`/`scroll-padding`으로 키보드·앵커 이동 보정
- 카드를 고르기 어려운 사용자를 위한 “카드가 먼저 손을 내밀게” 랜덤 픽
- 시트 열림 상태에서 토스트가 하단 CTA를 가리지 않도록 상단으로 이동

### 3-3. 수익화 레이어 (프론트엔드만, 결제 없음)

무료 리포트(사주 궁합·카톡 심리·애착 심층·답장 3종·30일 리듬)는 **그대로 무료로 즉시 열리도록** 바꿨습니다. 기존 “풀 리포트 열기 (FREE TEST)” 잠금 게이트는 제거하고, 잠금 연출은 심층 리딩 미리보기로 옮겼습니다. (무료인데 잠금이 있으면 이탈만 늘고, 유료 티저와 역할이 겹치기 때문)

결과 하단 `DEEP READING` 섹션 — 3개 카드:

| id | 가격 | 이름 | 한 줄 |
|---|---|---|---|
| `kakao-timing` | 1,900원 | 카톡 타이밍 리포트 | 내 카톡에 맞는 “보내도 되는 시간” 3일과 피해야 할 시간 |
| `reply-script` | 3,900원 | 맞춤 답장 시나리오 | 첫 답장에서 3턴까지, 상대 반응별 분기 대화 |
| `reunion-strategy` | 4,900원 | 종합 재회 전략 | 30일 캘린더 · 연락 창 · 금기일까지 한 장에 |

- 카드 탭 → **미리보기 시트**: 가격(출시 예정·결제 없음), 포함 항목, 실제 계산된 개인화 미리보기(연락 창 날짜 등)를 블러 처리해 잠금 연출
- CTA는 `출시 알림 신청` — localStorage `rt.v1.wishlist`에만 저장. “지금은 결제가 일어나지 않아요 / 신청은 이 기기에만 저장되고 실제 알림 발송은 준비 중”을 화면에 명시
- 향후 연결 훅
  - `window.DASIURI_PREMIUM_CONFIG = { enabled, currency, checkoutUrl, contactUrl, items }` (`data.js`)
  - `window.DASIURI_PREMIUM = { config, items, open(id), notify(id), ready() }` (`app.js`)
  - `enabled:true` + `checkoutUrl`을 넣으면 각 카드 CTA가 결제 링크(`<a target="_blank" rel="noopener">`)로 자동 전환. 현재 값은 `enabled:false`, `checkoutUrl:null`이라 어떤 결제도 발생하지 않음

### 3-4. 그 외 (접근성·안정성·디자인)

- 키보드/스크린리더: 스킵 링크, `aria-pressed`(칩·유형), `aria-current`(단계), 진행률 `aria-live`, 뷰 전환 시 제목 포커스, FAQ `<details>` 시맨틱
- 버튼 `type="button"` 정리, 폼 검증 실패 시 첫 누락 항목으로 포커스 이동
- 글꼴: 원래 CSS가 참조만 하던 `Hahmlet`을 Google Fonts에서 실제 로드(`display=swap`, preconnect). 실패 시 기존 `Nanum Myeongjo` 폴백
- 다크 모드: 신규 컴포넌트 전부 `prefers-color-scheme` 대응(스크린샷 확인)
- `prefers-reduced-motion` 존중(스크롤·전환)
- 결과물 하단 고지: “오락·참고용 해석, 의학적·심리 치료적 조언 아님 / 입력값은 기기 저장” 명시

---

## 4. 구조·데이터 메모

- 계산 엔진(`sajuOf`, `compatOf`, `analyzeMsg`, `buildAnalysis`)과 `CARDS`/`COMBOS`/`ATYPES`/`REPLIES`/`BANDS`는 **변경 없음**
- 신규 localStorage 키: `rt.v1.wishlist` (출시 알림 신청, 최대 20개)
- 기존 키 유지: `rt.v1.draft`(session), `rt.v1.index`, `rt.v1.a.<id>`
- `window.RT`에 테스트용 노출 추가: `premium`, `premiumConfig`, `summaryText`, `openPremium`, `copyText`, `setView`

---

## 5. 검증

환경: 이 작업 환경에는 `node`가 설치되어 있지 않아 `node --check` 대신 **esprima 파서**로 문법을 검증하고, 실제 Chromium(Playwright)으로 런타임을 확인했습니다.

| 항목 | 결과 |
|---|---|
| `app.js` 문법 (esprima parseScript) | OK |
| `data.js` 문법 (esprima parseScript) | OK |
| `sitemap.xml` XML 파싱 | OK |
| JSON-LD 2블록 JSON 파싱 | OK (WebApplication, FAQPage) |
| 중복 id | 0개 (83개 id) |
| 로컬 참조 파일 존재 | style.css / data.js / app.js 모두 존재 |
| 모바일 390×844 렌더 | 가로 스크롤 없음(`scrollWidth 390`) |
| 데스크톱 1280 | 가로 스크롤 없음 |
| 기능 체크 49개 | **49/49 통과** |
| JS 런타임 에러 (`pageerror`) | 0 |
| 콘솔 에러 | 0 |
| 실패한 네트워크 요청 | 0 |

체크 항목(요약): 메타/캐노니컬/JSON-LD/FAQ/OG → 프리셋 채우기 → 진행률 7/7·블록 ✓ → 카드 6장 → 로딩 화면 → 결과(온도·요약·무료 리포트 5섹션·답장 3종·프리미엄 3카드·훅·가짜 결제 없음) → 프리미엄 시트/알림 저장/ESC 닫기 → 공유 폴백 → 답장 복사 → 강제 실패 시 복사 시트 → 스티키 CTA 7/7 → 새로고침 후 이어서 하기 → 전남친 생일 없음 경로 → 최근 분석 열기/복원 → 애착유형 3문항 → FAQ 토글 → 다크 모드.

스크린샷: `deliverables/dasiuri_checks/01-input-top.png` ~ `16-saju.png` (모바일 390×844 @2x, 데스크톱 1280, 다크 모드 포함)

---

## 6. 배포 방법 (코드만 준비됨)

이 작업에서는 **배포하지 않았습니다.** 라이브 사이트를 바꾸는 일은 별도 확인이 필요해서, 파일과 검증만 끝낸 상태입니다.

1. `dasiuri/ticket-monitor` 저장소 루트에 `index.html`, `style.css`, `app.js`, `data.js`, `sitemap.xml`, `robots.txt`, `og-image.png` 덮어쓰기
2. 기존 `.nojekyll` 유지 (GitHub Pages Jekyll 무시)
3. 커밋/푸시 → `https://dasiuri.github.io/ticket-monitor/` 반영(1~2분)
4. Google Search Console → `sitemap.xml` 제출, URL 검사 → 색인 요청
5. 네이버 서치어드바이저 → 사이트 소유 확인 후 `robots.txt`/`sitemap.xml` 제출
6. 카카오톡 공유 디버거(`developers.kakao.com/tool/debugger/sharing`)에서 OG 캐시 초기화

---

## 7. 남은 일 / 주의

- **실결제·실알림 없음**: 프리미엄은 UI/데이터 구조만. 붙일 때 `DASIURI_PREMIUM_CONFIG`의 `enabled`/`checkoutUrl`만 교체하면 됨. “출시 알림 신청”은 기기 저장이며 실제 발송은 아직 없음(화면에 명시)
- 오늘 날짜 기준 연락 운 날짜가 계산되므로, 결과는 사용자가 본 날짜에 따라 달라짐(기존 로직과 동일)
- 날짜 입력 표시 형식(`mm/dd/yyyy`)은 브라우저/OS 언어 설정을 따름 — 한국어 설정 기기에서는 한국식으로 표시됨
- 공유 이미지(결과 카드 PNG) 생성은 이번 범위 밖. 필요하면 다음 단계로 캔버스 저장 기능 추가 가능
- 문구는 기존 톤을 유지했으나, 유료 상품명·가격·혜택은 출시 전 실제 상품 기준으로 한 번 더 검수 필요
