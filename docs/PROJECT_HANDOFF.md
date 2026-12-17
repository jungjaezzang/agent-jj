# 정재비서 (Agent JJ) — 프로젝트 진행 현황 · 전문가 점검 · 인수인계서

> **작성 기준일:** 2026-12-17 (KST) / 1차 완성(v1.0) 최종 마감
> **전문가 점검 페르소나:** 30년 차 프로덕트 아키텍트 · AI 서비스 총괄 디렉터(CPO / CTO 겸임)
> **목적:** 어떤 PC, 어떤 AI 에이전트(Claude / ChatGPT / Cursor / Gemini / 새 Antigravity 세션)에서 열더라도 **맥락 유실 없이 1분 만에 그대로 이어서 개발·배포**할 수 있도록 확정 규칙, 현황, 코드 구조, 냉정한 개선점을 하나로 정리한 단일 기준 문서(Single Source of Truth)입니다.

---

## 1. 프로젝트 정체성 및 확정 기준 (Source of Truth)

| 항목 | 확정 내용 | 비고 |
| --- | --- | --- |
| **한국어 앱 제목** | **정재비서** | 초기 작업명 `빈틈제로` → `비서정재` → 최종 `정재비서` 확정 |
| **영문명 / 폴더 / 저장소** | **Agent JJ** / **`agent-jj`** | |
| **전용 작업 폴더** | `/home/antigravity/agent-jj` | 프로젝트 외 폴더와 혼합 금지 |
| **GitHub 저장소 (Public)** | `https://github.com/jungjaezzang/agent-jj` | `main`(소스·Vercel 자동배포) / `gh-pages`(정적 미러) |
| **실배포 URL (기본 · Vercel)** | `https://agent-jj.vercel.app` | `/api/chat` Gemini AI 프록시 포함 (**1차 완성 v1.0**) |
| **정적 백업 URL (GitHub Pages)** | `https://jungjaezzang.github.io/agent-jj/` | 로컬 엔진 전용 정적 미러 |
| **브랜드 로고** | **시안 A** (딥 틸 `#1E3A3A` 배경 + 동글동글 허니옐로우·브라운 시바/코기 + 둥근 안경 + 주황 `#D96B27` 보타이) | `public/icon-512.png`, `icon-192.png`, `apple-touch-icon.png`, `favicon-64.png` + `?v=4` |
| **서비스 워커 캐시** | `agent-jj-v6` (`/api/*` 우회 + 네트워크 우선) | `public/sw.js` |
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

### 1.4 AI 대화 유도 구조 및 2중 가드레일 (v1.0 확정)
* **2중 규칙 강제:**
  * **서버 프롬프트 (`api/chat.ts` `SYSTEM_PROMPT`):** JSON 강제 스키마와 톤·호흡·예외 규칙을 Gemini에 주입합니다.
  * **클라이언트 코드 검증 (`src/services/geminiChatEngine.ts`):** 선택된 `lens`에 따라 정확한 철자의 배지(`hookPhrase`)를 매핑하고, AI가 본문 맨 앞에 동일 시그니처를 또 붙인 경우 `stripDuplicateLeadingHook`으로 중복 제거하며, 가짜 일정/반론 오염을 차단합니다.
* **모델 우선순위 & 안전망:**
  * 무료 티어 한도(500 RPD · 15 RPM)와 최저 지연 기준 **`gemini-3.5-flash-lite`** 우선 → `gemini-3.1-flash-lite` → `gemini-3.6-flash` → `gemini-4-hydrogen` → `gemini-3.8-flash` → `/v1beta/models` 자동 탐색 순으로 폴백하며, 네트워크 장애·한도 초과 시 내장 스마트 로컬 엔진(`localChatEngine.ts`)이 대화를 이어받습니다.
* **대화 유도 규칙 5축:**
  1. 친근한 반말 + 지정 6개 위트 문구 배지만 고정
  2. 고민 무게(`light` 1~2턴 / `medium` 2~3턴 / `heavy` 3~4턴)에 맞춘 **1턴 1질문 + 빠른 답장 칩 2~3개**
  3. 구체적 제약 조건 직격 + 반론 수용(`capturedLens: null`로 답안 오염 방지) + 단독 인사·불만 항의 `'chat'` 분리
  4. 확정된 날짜·약속만 상단 서랍 일정으로 자동 추출(`준비 중`·`할인 홍보` 제외)
  5. 5대 렌즈 `잘해씸니다!` 요약 카드 완성 + 단일 서랍 자동 보관 및 카톡 복사·PNG 저장

---

## 2. 지금까지의 진행 현황 (Milestones & Commits)

| 단계 | 작업 내용 | 상태 | 기준 커밋 |
| --- | --- | --- | --- |
| **Step 1. 기획 & 설계** | 일상 사고 구조화 + 넛지 컨셉 정립, v1 4탭 설계(`docs/WORK_SPEC_v1.md`) 검토 후 대화형 1화면+상단 서랍 구조(`docs/WORK_SPEC_v2.md`)로 재설계 | 완료 | `be52158` 이전 |
| **Step 2. MVP v2 개편** | React 19 + TS + Vite 8 기반 1화면 카톡형 대화창 + 1탭 서랍 + 무게감지 1~4턴 로컬 엔진(`A안`) + Gemini 어댑터(`B안` 대기) + 요약 카드 카톡 복사/PNG 저장 구현 | 완료 | `be52158` (`main`) |
| **Step 3. 브랜드 & 실배포** | `정재비서` / `Agent JJ` 확정, GitHub Public 저장소 개설 및 `gh-pages` 배포, QR 코드 및 아이폰 PWA 설치 안내 | 완료 | `89223ea` (`gh-pages`) |
| **Step 4-A. 실사용 피드백 (대화 지능)** | 해외여행·반론·항의 대화 로그 분석 후 ① 9개 일상 도메인 + `해외여행` 전용 순서 가이드 ② `"준비중/뭐부터/오늘만 할인"` 가짜 `"오늘 체크"` 일정 오탐 차단 ③ `"~부터 정해야되는거아냐?"` 반론 수용 ④ `"못알아듣니?"` 항의 방어 + 솔직한 사과/선택 칩 ⑤ 단독 `"안녕"` 가드 구현 | 완료 | `a7ad776` (`main`) |
| **Step 4-B. 로고 확정 & 캐시 갱신** | 1차 강아지 로고(“느끼·진지함”) 반려 후 귀여운 시안 A/B/C/D 검토 → 최종 **시안 A**(딥 틸·플랫 시바/코기) 채택, 4종 PNG 추출 및 `sw.js` `v4` / `?v=4` 캐시 무효화 배포 | 완료 | `9ddb601` (`main`), `0b01425` (`gh-pages`) |
| **Step 5. 공유 안전장치 & 카톡 미리보기** | 서랍 `대화 기록 초기화` 2단계 확인 UI, 카톡 Open Graph 메타태그, `npm test` 스크립트 정식 등록, 미사용 템플릿 에셋 정리, `sw.js` `v5` 배포 | 완료 | `541c37f` (`main`), `0b3f92e` (`gh-pages`) |
| **Step 6. 1차 완성(v1.0) — Gemini AI & 짧은 주소** | Vercel(`https://agent-jj.vercel.app`) 연결, 서버리스 프록시 `api/chat.ts` 구축(`gemini-3.5-flash-lite` 500 RPD 우선 + 다중 모델 자동 폴백 + 속도제한 + 배지 중복 제거 `stripDuplicateLeadingHook`), 프록시 우선 하이브리드 라우팅 & `sw.js` `v6` 배포 | 완료 | `16aba2c` → `7eac9de` → `9ca4384` → `542c9c4` (`main`), `f325f0e` (`gh-pages`) |

### 최근 검증 확인 내역
* `npx tsc -p tsconfig.node.json --noEmit && npx tsc -p tsconfig.app.json --noEmit && npm run build && npm run lint` — **오류 0건, 경고 0건**.
* 핵심 엔진·Gemini 매퍼 회귀 테스트 (`npm test` / `scripts/verify-core.ts`) — **13종 시나리오 전체 통과** (`CORE_V2_VERIFICATION_PASSED`, 배지 문구 중복 제거 테스트 포함).
* 라이브 `POST https://agent-jj.vercel.app/api/chat` 3턴 연속 복합 대화 검증 통과 (1턴 `2.27s` · 2턴 `7.49s` · 3턴 `8.95s`, 전 턴 `HTTP 200`, 5대 렌즈 `잘해씸니다!` 요약 카드 생성).
* 모바일 뷰포트(`390×844`) 실브라우저 QA 통과 (콘솔/페이지 에러 0건, 가로 넘침 0px, 시안 A 로고·단일 서랍·요약 카드 확인).

---

## 3. 코드베이스 구조 및 기술 스펙

### 3.1 디렉터리 및 주요 파일 역할
```
agent-jj/
├── AGENTS.md                       # 모든 AI 에이전트용 핵심 작업 규칙 요약
├── README.md                       # 저장소 개요 및 실행·Vercel 배포 안내
├── api/
│   └── chat.ts                     # Vercel 서버리스 Gemini AI 프록시 (`GET` 헬스체크 / `POST` 대화)
├── docs/
│   ├── PROJECT_HANDOFF.md          # (현재 문서) 진행현황 · 전문가 감사 · 인수인계서
│   ├── WORK_SPEC_v2.md             # 대화형 v2 제품 작업설계서
│   └── WORK_SPEC_v1.md             # 초기 4탭 설계 기록(아카이브)
├── public/
│   ├── apple-touch-icon.png        # 180x180 iOS 홈 화면 아이콘 (시안 A)
│   ├── favicon-64.png              # 64x64 파비콘 (시안 A)
│   ├── icon-192.png / icon-512.png # PWA 매니페스트 및 앱 내부 아바타 (시안 A)
│   ├── manifest.webmanifest        # PWA 메타데이터 (`?v=4`)
│   └── sw.js                       # `agent-jj-v6` (`/api/*` 우회 + 네트워크 우선)
├── scripts/
│   └── verify-core.ts              # 로컬 대화 엔진·Gemini 매퍼 회귀 테스트
└── src/
    ├── App.tsx                     # 상태 조율, 새 대화, 메시지 전송, 서랍 연동
    ├── types/index.ts              # `AppState`, `LensType`, `TopicDomain`, 6개 훅 메타
    ├── data/nudgeLibrary.ts        # 9개 도메인 분류기, 시작 가이드, 상황별 질문/빠른 답장 칩
    ├── services/
    │   ├── chatEngine.ts           # 하이브리드 라우터 (`Vercel /api/chat 우선` + `로컬 폴백`)
    │   ├── localChatEngine.ts      # A안: 오프라인·폴백용 스마트 로컬 엔진
    │   ├── geminiChatEngine.ts     # B안: 프록시 호출 + JSON 매퍼 + 직접 호출 호환 어댑터
    │   ├── storage.ts              # `localStorage('agent_jj_v2')` + 메모리 폴백
    │   └── cardExporter.ts         # 카톡용 텍스트 포맷 복사 + 2x HiDPI Canvas PNG 저장
    ├── components/
    │   ├── ChatHeader.tsx          # 상단 헤더 (시안 A 로고, 오늘 날짜, + 새 대화, 서랍 배지)
    │   ├── ScheduleStrip.tsx       # 미완료 일정 상단 스트립
    │   ├── ChatMessageList.tsx     # 말풍선, 시안 A 미니 아바타, 빠른 답장 칩, 요약 카드
    │   ├── SummaryCardBubble.tsx   # 대화 내/서랍 공용 정리 카드 + 카톡 복사/이미지 저장
    │   ├── ChatComposer.tsx        # 자동 높이 조절 입력창 + 전송 버튼
    │   ├── DrawerSheet.tsx         # 1탭 통합 서랍 (일정, 카드, 최근 시야, 카톡 공유, 2단계 초기화)
    │   └── Toast.tsx               # 상단 알림 토스트
    └── styles/tokens.css & index.css
```

### 3.2 로컬 실행 · 검증 · 배포 명령어
```bash
# 1. 의존성 설치 및 개발 서버
npm install
npm run dev

# 2. 타입체크 + 프로덕션 빌드 + 린트 + 핵심 테스트 (필수 게이트)
npx tsc -p tsconfig.node.json --noEmit && npx tsc -p tsconfig.app.json --noEmit && npm run build && npm run lint && npm test

# 3. GitHub Pages 배포 (dist 산출물을 gh-pages 브랜치에 반영)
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

> **v1.0 1차 완성 종합 진단 (실사용 준비도: 9.3 / 10 — 지인 배포·실사용 완료):** 모바일 1화면 UX, 시안 A 캐릭터 브랜딩, 톤앤매너(반말+지정 6개 시그니처), 2중 가드레일 기반 Gemini AI 자유 대화, 일정·요약 카드 자동화, 2단계 초기화 방어, 카톡 공유 흐름이 모두 통합되어 **초기 감사에서 식별한 P0·P1 리스크를 전부 해소하고 실배포 검증까지 마친 상태**입니다.

### [P0] ✅ 해결 완료 (v1.0 반영) — 제품의 본질 완성 (자유 대화 지능 + 짧은 주소)
1. **Gemini API 서버리스 프록시 연결 + 짧은 Vercel 도메인 전환 완료**
   * **구현:** `api/chat.ts` 서버리스 함수 뒤에 `GEMINI_API_KEY`를 은닉하고, `https://agent-jj.vercel.app` 공식 짧은 주소로 배포했습니다. 무료 티어 한도(500 RPD)와 응답 지연을 잡기 위해 `gemini-3.5-flash-lite` 우선 → `gemini-3.1-flash-lite` → `gemini-3.6-flash` → `gemini-4-hydrogen` → `gemini-3.8-flash` → 자동 탐색 순으로 폴백하며, 장애 시 `localChatEngine.ts`가 대화를 안전하게 이어받습니다.
   * **결과:** 지인에게 링크만 보내도 로그인·API 키 입력 없이 즉시 문맥형 AI 대화가 가능하며, 실서버 3턴 연속 복합 대화(`HTTP 200`, 2.27s~8.95s)를 검증했습니다.
2. **`geminiChatEngine.ts` 2중 가드레일 동기화 & 배지 중복 제거 완료**
   * **구현:** 서버 `SYSTEM_PROMPT`와 클라이언트 `buildEngineOutputFromGeminiJson`을 동기화해 단독 인사/항의 `'chat'` 분리, 반론 수용(`capturedLens: null`), 가짜 일정 차단, 본문 앞 중복 시그니처 자동 제거(`stripDuplicateLeadingHook`)를 적용했습니다.

### [P1] ✅ 해결 완료 (v1.0 반영) — 실사용 안전성 및 바이럴 완성도
1. **`대화 기록 초기화` 오터치 사고 방지 (`src/components/DrawerSheet.tsx`):** 1회 클릭 즉시 삭제를 인라인 2단계 확인(`취소` / `전부 삭제`)으로 전환해 실수 삭제를 차단했습니다.
2. **카카오톡 링크 공유 시 썸네일 카드(Open Graph) (`index.html`):** `og:url`(`https://agent-jj.vercel.app/`), `og:image`(`https://agent-jj.vercel.app/icon-512.png?v=4`) 등 메타태그를 반영해 카톡 미리보기 카드를 완성했습니다.
3. **테스트 자동화 연결 및 템플릿 잔여 파일 정리:** `package.json`의 `npm test`에 `scripts/verify-core.ts`(13종 테스트)를 정식 등록했고 Vite 초기 템플릿 미사용 에셋을 제거했습니다.

### [P2] 실사용 피드백 이후 선택 고도화 (v1.1 / v2.0 백로그)
1. **지인 2~5명 실사용 로그 기반 v1.1 프롬프트/톤 미세 튜닝:** 실제 일상 고민·소통 질문을 모아 질문 길이, 직격 강도, 빠른 답장 칩(`quickReplies`)을 다듬는 단계.
2. **`+ 새 대화` 메시지 세션 분리/슬라이싱 (`src/App.tsx`, `src/services/storage.ts`):** 장기 누적 시 `localStorage` 단일 JSON 비대화 방지를 위해 최근 세션 기준 슬라이싱 또는 세션 분리 보관 검토.
3. **초경량 일정 직접 수정 & 날짜 정렬 (`DrawerSheet.tsx`):** 자동 추출된 일정 제목/시점을 입력 폼 피로감 없이 가볍게 수정·정렬하는 소폭 편의 개선.
4. **(필요 시 v2.0 확장) 로그인 · 클라우드 동기화 · 음성 입력 · 커스텀 도메인:** 실사용 반응을 본 뒤 다기기 동기화나 음성 입력이 필요해질 때 확장.

---

## 5. 다음으로 해야 할 일 (단계별 실행 체크리스트)

아래 **Step 5 → Step 6** 순서로 **1차 완성(v1.0)** 을 마무리했습니다. *(Step 7은 사용자 결정에 따라 추후 선택 보류.)*

### Step 5. 지인 공유 전 안전장치 & 카톡 미리보기 마감 *(완료)*
* [x] **오터치 초기화 방어 (`src/components/DrawerSheet.tsx`):** `대화 기록 초기화` 클릭 시 1회 탭으로 즉시 삭제되지 않도록 인라인 2단계 확인(`"정말 다 지울까? [취소] [삭제]"`) 추가
* [x] **카카오톡 공유 썸네일 카드 (`index.html`):** `og:title`, `og:description`, `og:image`(`https://agent-jj.vercel.app/icon-512.png?v=4`), `og:url` 메타태그 추가
* [x] **테스트 표준화 & 잔여 에셋 정리 (`package.json`, `src/assets/`):** `npm test` 스크립트에 `verify-core.ts` 등록 + Vite 초기 템플릿 미사용 파일(`hero.png`, `react.svg`, `vite.svg`) 제거
* [x] **배포 & 캐시 갱신:** 서비스 워커 `agent-jj-v5` 업데이트 후 `main` · `gh-pages` 배포

### Step 6. `1차 완성(v1.0) 최종 단계` — Gemini AI(B안) + 짧은 도메인 전환 *(완료 · 1차 완성 달성)*
* **사용자 작업**
  * [x] Google AI Studio(`https://aistudio.google.com/apikey`)에서 무료 `GEMINI_API_KEY` 발급
  * [x] Vercel(`https://vercel.com`)에서 GitHub `jungjaezzang/agent-jj` 연결해 짧은 주소(`https://agent-jj.vercel.app`) 배포
  * [x] Vercel 환경변수에 `GEMINI_API_KEY` 등록 *(클라이언트 코드 노출 차단)*
* **AI 구현 작업**
  * [x] 서버리스 프록시(`api/chat.ts`) 구현 (`GET` 헬스체크 + `POST` API 키 은닉 · 속도 제한 · 모델 폴백)
  * [x] `src/services/geminiChatEngine.ts` 프록시 호출 + 가드레일 동기화(단독 인사/불만 `'chat'` 분리, 반론 수용, 가짜 일정 차단, 1~4턴 반말 + 지정 6개 시그니처 유지)
  * [x] `src/services/chatEngine.ts` Vercel 도메인 프록시 우선 + 오프라인·정적 폴백 하이브리드 전환 및 `public/sw.js` `v6` `/api/*` 우회
  * [x] `npm test` Gemini 매퍼 회귀 테스트 4종(총 13종) 추가 + 고속 `flash-lite` 우선 체인 · 라이브 3턴 속도 검증 · 모바일 QA · 새 짧은 주소 QR 코드 발급

### Step 7. 선택 보류 *(사용자 확정: Step 6까지를 1차 완성으로 기준 설정)*
* 추후 필요 시에만 검토: 지인 실사용 피드백 튜닝, `+ 새 대화` 메시지 세션 분리, 초경량 일정 직접 수정/정렬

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
나는 '정재비서 (Agent JJ)' 프로젝트(1차 완성 v1.0: https://agent-jj.vercel.app)를 이어서 개선하려고 해.
먼저 저장소의 AGENTS.md, docs/PROJECT_HANDOFF.md, docs/WORK_SPEC_v2.md를 읽고
확정된 컨셉, 톤앤매너(일반 반말 + 지정 6개 시그니처 문구만 사용), 의도적 제외 항목,
Vercel /api/chat + 로컬 폴백 하이브리드 구조를 정확히 파악해.
파악이 끝나면 [여기에 추가 요청사항 입력]을 진행해 줘.
```
