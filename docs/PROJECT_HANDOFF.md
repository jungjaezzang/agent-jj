# 정재비서 (Agent JJ) — 프로젝트 진행 현황 · 전문가 점검 · 인수인계서

> **작성 기준일:** 2026-12-16 (UTC) / `main` 기준 최신 커밋 이후
> **전문가 점검 페르소나:** 30년 차 프로덕트 아키텍트 · AI 서비스 총괄 디렉터(CPO / CTO 겸임)
> **목적:** 어떤 PC, 어떤 AI 에이전트(Claude / ChatGPT / Cursor / Gemini / 새 Antigravity 세션)에서 열더라도 **맥락 유실 없이 1분 만에 그대로 이어서 개발·배포**할 수 있도록 확정 규칙, 현황, 코드 구조, 냉정한 개선점을 하나로 정리한 단일 기준 문서(Single Source of Truth)입니다.

---

## 1. 프로젝트 정체성 및 확정 기준 (Source of Truth)

| 항목 | 확정 내용 | 비고 |
| --- | --- | --- |
| **한국어 앱 제목** | **정재비서** | 초기 작업명 `빈틈제로` → `비서정재` → 최종 `정재비서` 확정 |
| **영문명 / 폴더 / 저장소** | **Agent JJ** / **`agent-jj`** | |
| **전용 작업 폴더** | `/home/antigravity/agent-jj` | 프로젝트 외 폴더와 혼합 금지 |
| **GitHub 저장소 (Public)** | `https://github.com/jungjaezzang/agent-jj` | `main`(소스) / `gh-pages`(정적 배포 산출물) |
| **실배포 URL (모바일 PWA)** | `https://jungjaezzang.github.io/agent-jj/` | 추후 Vercel/Cloudflare 전환 예정 |
| **브랜드 로고** | **시안 A** (딥 틸 `#1E3A3A` 배경 + 동글동글 허니옐로우·브라운 시바/코기 + 둥근 안경 + 주황 `#D96B27` 보타이) | `public/icon-512.png`, `icon-192.png`, `apple-touch-icon.png`, `favicon-64.png` + `?v=4` |
| **서비스 워커 캐시** | `agent-jj-v4` (네트워크 우선 전략) | `public/sw.js` |
| **로컬 스토리지 키** | `agent_jj_v2` (`AppState v2`) | `src/services/storage.ts` |

### 1.1 핵심 기획 의도
* 사용자가 일상 일정·고민·소통 문제를 가볍게 던졌을 때 **훈련 앱처럼 지치지 않으면서(넛지 효과)** 자연스럽게 아래 5가지 사고 렌즈로 빈틈을 짚어주는 **대화형 일상 사고 파트너**:
  1. **변수 통제 (`어떡하나여!`)** — 고정 조건, 선택 레버, 돌발 변수·플랜B
  2. **복합 장점 (`그게뭐져!`)** — 단일 장점 함정 탈출, 다른 장점과의 시너지/상충 체크
  3. **단점 대책 (`그게 맞나여!`)** — 치명적 단점 보완 가능성 및 철수/방어 기준
  4. **상대 시점 (`기다려보쎄요!`)** — 친구·연인·가족·동료의 입장·오해 포인트·말투
  5. **시간축 여파 (`나중엔여?`)** — 지금 당장의 기분 vs 1주~1달 뒤의 여파
  6. **정리 완료 (`잘해씸니다!`)** — 요약 카드 자동 생성 + 카카오톡 공유/PNG 저장

### 1.2 절대 불변 톤앤매너 규칙
* **일반 대화 말투:** 친근하고 자연스러운 **반말** (`~해`, `~야`, `~지`, `~할까?`, `~봐`, `~줄게`)만 사용합니다. 딱딱한 존댓말(`~해요`, `~세요`, `~습니다`) 금지.
* **지정 시그니처 문구 6종 예외 규칙:** 모든 문장을 `~여`로 끝내지 않으며, **오직 아래 6개 시그니처 문구만** 원래 철자 그대로 배지/포인트에 사용합니다.
  * `어떡하나여!` / `그게뭐져!` / `그게 맞나여!` / `기다려보쎄요!` / `나중엔여?` / `잘해씸니다!`

### 1.3 의도적으로 폐기·제외된 기능 (다른 AI가 임의로 되살리지 말 것)
* 초기 v1의 **4개 탭 입력 폼 UI** (`오늘/깊게/함께/시야`) — 사용자 피로감 유발로 전면 폐기.
* 서랍 내 **2개 탭 분리**, **데이터 백업 저장 / 불러오기 UI** — 불필요한 복잡성으로 제거.
* 일반 사용자 화면의 **API 키 직접 입력 / 두뇌 전환 설정 UI** — MVP 단순화를 위해 숨김(지인 공유 시 진입장벽 제거).
* **`lz-string` URL 비교 링크 공유** — 카카오톡으로 앱/요약 카드 공유 기능으로 단순화.
* **TailwindCSS** — 앱 소스(`src/`)에는 사용하지 않고 Vanilla CSS(`tokens.css`, `index.css`)만 사용.

---

## 2. 지금까지의 진행 현황 (Milestones & Commits)

| 단계 | 작업 내용 | 상태 | 기준 커밋 |
| --- | --- | --- | --- |
| **Step 1. 기획 & 설계** | 일상 사고 구조화 + 넛지 컨셉 정립, v1 4탭 설계(`docs/WORK_SPEC_v1.md`) 검토 후 대화형 1화면+상단 서랍 구조(`docs/WORK_SPEC_v2.md`)로 재설계 | 완료 | `be52158` 이전 |
| **Step 2. MVP v2 개편** | React 19 + TS + Vite 8 기반 1화면 카톡형 대화창 + 1탭 서랍 + 무게감지 1~4턴 로컬 엔진(`A안`) + Gemini 어댑터(`B안` 대기) + 요약 카드 카톡 복사/PNG 저장 구현 | 완료 | `be52158` (`main`) |
| **Step 3. 브랜드 & 실배포** | `정재비서` / `Agent JJ` 확정, GitHub Public 저장소 개설 및 `gh-pages` 배포, QR 코드 및 아이폰 PWA 설치 안내 | 완료 | `89223ea` (`gh-pages`) |
| **Step 4-A. 실사용 피드백 (대화 지능)** | 해외여행·반론·항의 대화 로그 분석 후 ① 9개 일상 도메인 + `해외여행` 전용 순서 가이드 ② `"준비중/뭐부터/오늘만 할인"` 가짜 `"오늘 체크"` 일정 오탐 차단 ③ `"~부터 정해야되는거아냐?"` 반론 수용 ④ `"못알아듣니?"` 항의 방어 + 솔직한 사과/선택 칩 ⑤ 단독 `"안녕"` 가드 구현 | 완료 | `a7ad776` (`main`) |
| **Step 4-B. 로고 확정 & 캐시 갱신** | 1차 강아지 로고(“느끼·진지함”) 반려 후 귀여운 시안 A/B/C/D 검토 → 최종 **시안 A**(딥 틸·플랫 시바/코기) 채택, 4종 PNG 추출 및 `sw.js` `v4` / `?v=4` 캐시 무효화 배포 | 완료 | `9ddb601` (`main`), `0b01425` (`gh-pages`) |

### 최근 검증 확인 내역
* `npx tsc --noEmit` / `npm run build` / `npm run lint`(`oxlint`) — **오류 0건, 경고 0건**.
* 핵심 엔진 회귀 테스트 (`scripts/verify-core.ts`) — **9종 시나리오 전체 통과** (`CORE_V2_VERIFICATION_PASSED`).
* 실배포 주소(`https://jungjaezzang.github.io/agent-jj/`) 모바일 뷰포트(`390×844`) 브라우저 실테스트 — HTTP 200, 콘솔/페이지 에러 0건, 가로 스크롤 0, 헤더(38×38) 및 말풍선(28×28) 시안 A 로고 렌더링 및 3턴 대화 흐름 검증 완료.

---

## 3. 코드베이스 구조 및 기술 스펙

### 3.1 디렉터리 및 주요 파일 역할
```
agent-jj/
├── AGENTS.md                       # 모든 AI 에이전트용 핵심 작업 규칙 요약
├── README.md                       # 저장소 개요 및 실행·짧은 주소 안내
├── docs/
│   ├── PROJECT_HANDOFF.md          # (현재 문서) 진행현황 · 전문가 감사 · 인수인계서
│   ├── WORK_SPEC_v2.md             # 대화형 v2 제품 작업설계서
│   └── WORK_SPEC_v1.md             # 초기 4탭 설계 기록(아카이브)
├── public/
│   ├── apple-touch-icon.png        # 180x180 iOS 홈 화면 아이콘 (시안 A)
│   ├── favicon-64.png              # 64x64 파비콘 (시안 A)
│   ├── icon-192.png / icon-512.png # PWA 매니페스트 및 앱 내부 아바타 (시안 A)
│   ├── manifest.webmanifest        # PWA 메타데이터 (`?v=4`)
│   └── sw.js                       # `agent-jj-v4` 네트워크 우선 서비스 워커
├── scripts/
│   └── verify-core.ts              # 로컬 대화 엔진·일정 추출·카드 포맷 회귀 테스트
└── src/
    ├── App.tsx                     # 상태 조율, 새 대화, 메시지 전송, 서랍 연동
    ├── types/index.ts              # `AppState`, `LensType`, `TopicDomain`, 6개 훅 메타
    ├── data/nudgeLibrary.ts        # 9개 도메인 분류기, 시작 가이드, 상황별 질문/빠른 답장 칩
    ├── services/
    │   ├── chatEngine.ts           # 하이브리드 라우터 (`local` vs `gemini`)
    │   ├── localChatEngine.ts      # A안: 인사·일정·무게·반론·항의·보류 의도 처리 엔진
    │   ├── geminiChatEngine.ts     # B안: Gemini REST 직접 호출 어댑터 (추후 프록시 연동 대상)
    │   ├── storage.ts              # `localStorage('agent_jj_v2')` + 메모리 폴백
    │   └── cardExporter.ts         # 카톡용 텍스트 포맷 복사 + 2x HiDPI Canvas PNG 저장
    ├── components/
    │   ├── ChatHeader.tsx          # 상단 헤더 (시안 A 로고, 오늘 날짜, + 새 대화, 서랍 배지)
    │   ├── ScheduleStrip.tsx       # 미완료 일정 상단 스트립
    │   ├── ChatMessageList.tsx     # 말풍선, 시안 A 미니 아바타, 빠른 답장 칩, 요약 카드
    │   ├── SummaryCardBubble.tsx   # 대화 내/서랍 공용 정리 카드 + 카톡 복사/이미지 저장
    │   ├── ChatComposer.tsx        # 자동 높이 조절 입력창 + 전송 버튼
    │   ├── DrawerSheet.tsx         # 1탭 통합 서랍 (일정, 카드, 최근 시야, 카톡 공유, 초기화)
    │   └── Toast.tsx               # 상단 알림 토스트
    └── styles/tokens.css & index.css
```

### 3.2 로컬 실행 · 검증 · 배포 명령어
```bash
# 1. 의존성 설치 및 개발 서버
npm install
npm run dev

# 2. 타입체크 + 프로덕션 빌드 + 린트 (필수 게이트)
npx tsc --noEmit && npm run build && npm run lint

# 3. 핵심 대화 엔진 회귀 테스트 실행 (Vite 8 내장 rolldown 활용)
./node_modules/.bin/rolldown scripts/verify-core.ts --platform=node --format=esm --file /tmp/verify-core.mjs \
  && node /tmp/verify-core.mjs && rm -f /tmp/verify-core.mjs

# 4. GitHub Pages 배포 (dist 산출물을 gh-pages 브랜치에 반영)
git fetch origin gh-pages && rm -rf /tmp/jj-ghp
git worktree add --detach /tmp/jj-ghp origin/gh-pages
find /tmp/jj-ghp -mindepth 1 -maxdepth 1 ! -name '.git' -exec rm -rf {} +
cp -r dist/* /tmp/jj-ghp/ && touch /tmp/jj-ghp/.nojekyll
git -C /tmp/jj-ghp add -A && git -C /tmp/jj-ghp commit -m "deploy: update build"
git -C /tmp/jj-ghp push origin HEAD:gh-pages
git worktree remove --force /tmp/jj-ghp && rm -rf /tmp/jj-ghp
```

---

## 4. 전문가 점검 및 우선순위별 개선 로드맵 (CPO/CTO Audit)

> **현재 종합 진단 (MVP 완성도: 8.2 / 10):** 모바일 1화면 UX, 귀여운 캐릭터 브랜딩, 톤앤매너(반말+6개 시그니처), 일정·요약 카드 자동화, 가벼운 공유 흐름은 **실제 지인에게 바로 건네고 써볼 수 있는 탄탄한 수준**에 도달했습니다. 다만 **“모든 대화에서 사람처럼 빈틈을 파고드는 AI 비서”**라는 최종 목표 관점에서는 아래와 같은 구조적 병목과 실사용 위험이 남아 있습니다.

### [P0] 최우선 — 제품의 본질 완성 (자유 대화 지능 + 짧은 주소)
1. **로컬 규칙 엔진(A안)의 천장 돌파 → Gemini API 프록시(B안) 연결**
   * **현황:** `localChatEngine.ts`가 9개 도메인·반론·항의까지 꽤 영리하게 대응하지만, 본질적으로 정규식·패턴 분기 구조입니다. 예를 들어 *"엄마 환갑을 한정식으로 할지 호텔 뷔페로 할지 고민인데 고모가 해산물을 못 드셔"* 같은 복합 문장에서는 핵심 조건(‘고모의 해산물 알레르기’)을 읽어 질문하지 못합니다.
   * **조치:** **Vercel** 또는 **Cloudflare Pages + Workers**로 호스팅을 옮기고 서버리스 프록시(`/api/chat` 또는 `/api/gemini`) 뒤에 Gemini API 키(`gemini-2.5-flash`)를 배치합니다.
   * **기대 효과:** ① `agent-jj.vercel.app` / `agent-jj.pages.dev` 짧은 주소 동시 해결 ② 지인에게 링크만 보내도 API 키 입력 없이 전원이 진짜 AI 비서 사용 ③ API 키 브라우저 노출 원천 차단.
2. **`geminiChatEngine.ts` 가드레일 동기화**
   * **현황:** 현재 `geminiChatEngine.ts`는 클라이언트 직접 API 키 호출 방식(`generativelanguage.googleapis.com`)만 구현되어 있으며, 최근 로컬 엔진에 추가한 최신 규칙(단독 인사 시 카드/일정 미생성, `"준비중/뭐부터"` 가짜 일정 금지, 반론 존중)이 시스템 프롬프트에 아직 보강되지 않았습니다.
   * **조치:** 프록시 URL 우선 호출 구조로 변경하고 `SYSTEM_PROMPT`에 위 가드레일을 정식 반영합니다.

### [P1] 단기 개선 — 실사용 안전성 및 바이럴 완성도
1. **`대화 기록 초기화` 오터치 사고 방지 (`src/components/DrawerSheet.tsx`)**
   * **발견된 위험:** 서랍 하단에 주 버튼 `💬 카카오톡으로 공유하기`(`#btn-share-kakao`) 바로 아래 `대화 기록 초기화`(`#btn-reset-all`)가 있으며, 클릭 시 **확인창 없이 즉시 전체 대화·일정·카드가 삭제**됩니다. 실사용 중 손가락 오터치 시 사용자 데이터를 한 번에 날릴 위험이 큽니다.
   * **조치:** 1탭 즉시 삭제 대신 2단계 확인(예: 인라인 `"정말 다 지울까? [취소] [삭제]"`)을 붙이세요.
2. **카카오톡 링크 공유 시 썸네일 카드(Open Graph) 추가 (`index.html`)**
   * **현황:** `index.html`에 `og:title`, `og:description`, `og:image`, `og:url` 메타태그가 없어 카톡에 링크를 붙여넣을 때 밋밋한 텍스트 링크로만 보일 수 있습니다.
   * **조치:** `og:image`에 `https://jungjaezzang.github.io/agent-jj/icon-512.png?v=4` 등을 지정해 카톡 공유 시 귀여운 시안 A 강아지 아이콘과 소개 문구가 예쁘게 뜨도록 보완합니다.
3. **테스트 자동화 연결 및 템플릿 잔여 파일 정리**
   * `package.json`의 `"scripts"`에 `"test": "rolldown scripts/verify-core.ts --platform=node --format=esm --file /tmp/verify-core.mjs && node /tmp/verify-core.mjs && rm -f /tmp/verify-core.mjs"` 같은 테스트 명령을 정식 등록해 CI/다른 PC에서도 `npm test` 한 줄로 검증되게 합니다.
   * Vite 초기 생성 시 남은 미사용 에셋(`src/assets/hero.png`, `react.svg`, `vite.svg`)을 삭제해 저장소를 깔끔하게 유지합니다.

### [P2] 중장기 고도화 — 장기 사용성
1. **`+ 새 대화` 시 메시지 무한 누적 완화 (`src/App.tsx`, `src/services/storage.ts`)**
   * 현재 `+ 새 대화`를 누르면 기존 메시지 뒤에 새 환영 메시지가 계속 append 되어 `localStorage` 단일 JSON 크기가 누적됩니다. 최근 세션 30~50개 메시지 슬라이싱 또는 세션 분리 보관 검토가 필요합니다.
2. **가벼운 일정 수정 & 날짜 정렬 (`DrawerSheet.tsx`)**
   * 자동 추출된 일정의 제목/시점을 짧게 다듬거나 임박 순으로 정렬하는 최소 기능 검토(단, 입력 폼 피로감이 생기지 않는 선에서 유지).
3. **지인 3~5명 실사용 로그 기반 프롬프트 튜닝**
   * B안 연결 후 실제 지인들이 어떤 말투로 말을 거는지 모아 `SYSTEM_PROMPT`의 질문 길이·예시 칩 품질을 다듬는 단계.

---

## 5. 다음으로 해야 할 일 (단계별 실행 체크리스트)

아래 **Step 5 → Step 6 → Step 7** 순서대로 진행하면 시행착오 없이 완성형 제품으로 이어집니다. 작업을 끝낸 에이전트는 완료한 항목을 `[x]`로 표시해 주세요.

### Step 5. 지인 공유 전 안전장치 & 카톡 미리보기 마감 *(AI 단독 작업 가능 · 약 15분)*
* [ ] **오터치 초기화 방어 (`src/components/DrawerSheet.tsx`):** `대화 기록 초기화` 클릭 시 1회 탭으로 즉시 삭제되지 않도록 인라인 2단계 확인(`"정말 다 지울까? [취소] [삭제]"`) 추가
* [ ] **카카오톡 공유 썸네일 카드 (`index.html`):** `og:title`, `og:description`, `og:image`(`https://jungjaezzang.github.io/agent-jj/icon-512.png?v=4`), `og:url` 메타태그 추가
* [ ] **테스트 표준화 & 잔여 에셋 정리 (`package.json`, `src/assets/`):** `npm test` 스크립트에 `verify-core.ts` 등록 + Vite 초기 템플릿 미사용 파일(`hero.png`, `react.svg`, `vite.svg`) 제거
* [ ] **배포 & 캐시 갱신:** 서비스 워커 `agent-jj-v5` 업데이트 후 `main` · `gh-pages` 배포
* **Done 기준:** 카톡 링크 미리보기에 시안 A 강아지 카드가 정상 표시되고, 초기화 2단계 확인 동작 및 `npm test` · `npm run build` · `npm run lint`가 통과할 것

### Step 6. 핵심 업그레이드 — Gemini AI(B안) + 짧은 도메인 전환 *(사용자 3분 + AI 구현)*
* **사용자가 먼저 할 일 (약 3분)**
  * [ ] Google AI Studio(`https://aistudio.google.com/apikey`)에서 무료 `GEMINI_API_KEY` 발급
  * [ ] Vercel(`https://vercel.com`) 또는 Cloudflare Pages(`https://pages.cloudflare.com`)에서 GitHub `jungjaezzang/agent-jj` 연결해 짧은 주소(`agent-jj.vercel.app` 등) 배포
  * [ ] 배포 플랫폼 환경변수(Environment Variables)에 `GEMINI_API_KEY` 등록 *(클라이언트 코드에 키 직접 삽입 금지)*
* **AI가 구현할 일**
  * [ ] 서버리스 프록시(`/api/chat`) 구현 (API 키 서버 은닉 + 호출량/입력 길이 가드 + 장애 시 로컬 엔진 자동 폴백)
  * [ ] `src/services/geminiChatEngine.ts`를 프록시 호출 구조로 전환하고, 최신 가드레일(단독 `"안녕"` 카드 미생성, `"준비중/뭐부터"` 가짜 일정 금지, 반론 존중, 친근한 반말 + 지정 6개 시그니처 문구 엄수)을 `SYSTEM_PROMPT`에 반영
  * [ ] `src/services/chatEngine.ts` 기본 라우팅을 프록시 우선 + 오프라인 폴백 하이브리드로 전환
  * [ ] 복합 실제 대화 5종(해외여행·가족행사·이직·연애·소비) QA 통과 및 새 짧은 주소용 QR 코드 재발급
* **Done 기준:** 짧은 주소에서 어떤 자유 주제를 던져도 정재비서 톤 그대로 1~4턴 빈틈 정리 성공, 지인에게 링크만 공유해도 가입·API 키 입력 없이 즉시 AI 비서 사용 가능

### Step 7. 지인 베타 테스트 & 장기 사용성 다듬기 *(실사용 피드백 반영)*
* [ ] 친구·연인·가족·동료 3~5명에게 링크 공유 후 3~7일 실사용 피드백 수집
* [ ] `+ 새 대화` 시 메시지 무한 누적 완화 (`App.tsx` / `storage.ts` — 최근 세션 N개 유지 또는 세션 분리)
* [ ] 서랍 내 일정의 초경량 수정·정렬 검토 (입력 폼 피로감 없이) 및 실대화 로그 기반 프롬프트 미세 튜닝
* **Done 기준:** 실사용 피드백 1차 반영 완료, 장기 사용 시에도 속도 저하나 피로감 없이 유지

---

## 6. 다른 PC · 다른 AI에서 즉시 이어서 작업하는 방법

### 6.1 다른 PC에서 이어받기
```bash
git clone https://github.com/jungjaezzang/agent-jj.git
cd agent-jj
npm install
npm run dev
```

### 6.2 다른 AI에게 그대로 붙여넣는 표준 인수인계 프롬프트
새 환경(Cursor, Claude Code, ChatGPT, 새 Antigravity 세션 등)을 열었을 때 아래 블록을 그대로 붙여넣으면 즉시 작업이 연결됩니다.

```text
나는 '정재비서 (Agent JJ)' 프로젝트를 이어서 작업하려고 해.
먼저 저장소의 AGENTS.md, docs/PROJECT_HANDOFF.md, docs/WORK_SPEC_v2.md를 읽고
확정된 컨셉, 톤앤매너(일반 반말 + 지정 6개 시그니처 문구만 사용), 의도적 제외 항목,
현재 기술 구조를 정확히 파악해.
파악이 끝나면 docs/PROJECT_HANDOFF.md의 5장(다음으로 해야 할 일) 체크리스트 중
[Step 5부터 진행해줘 / Step 6(Vercel+Gemini B안 연결)부터 진행해줘]를 순서대로 진행해 줘.
```
