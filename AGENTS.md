# AGENTS.md — Agent JJ (정재비서)

이 저장소를 여는 모든 AI 코딩 에이전트는 작업 시작 전 아래 문서를 **필수로 먼저 읽고** 규칙을 준수하세요.

1. **`docs/PROJECT_HANDOFF.md`** — 현재 진행 현황, 30년 차 전문가 점검(P0/P1/P2 개선사항), 배포·테스트 명령, 다른 PC/AI 인수인계 기준
   * 작업 이어받을 때 특히 **5장(다음으로 해야 할 일: Step 5 → Step 6 → Step 7)** 체크리스트를 확인하고, 완료한 항목은 `[x]`로 갱신하세요.
2. **`docs/WORK_SPEC_v2.md`** — 대화형 UX 제품 설계 및 5가지 사고 렌즈 규칙

---

## 절대 규칙 (Non-Negotiable Rules)

1. **브랜드 & 배포 기준**
   * 한국어 앱 제목: **정재비서** / 영문·저장소명: **Agent JJ** (`agent-jj`)
   * GitHub: `jungjaezzang/agent-jj` (`main` 소스, `gh-pages` 배포 → `https://jungjaezzang.github.io/agent-jj/`)
   * 로고: **시안 A** (`public/icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `favicon-64.png`, `?v=4` 캐시 무효화 유지)
2. **톤앤매너 (엄격 준수)**
   * 앱 내 모든 일반 문구는 친근한 **반말** (`~해`, `~야`, `~지`, `~할까?`)만 사용합니다. 존댓말(`~해요`, `~세요`, `~습니다`)과 무분별한 `~여/~져` 종결을 금지합니다.
   * **오직 아래 6개 지정 시그니처 문구만** 원형 철자 그대로 사용합니다:
     `어떡하나여!` · `그게뭐져!` · `그게 맞나여!` · `기다려보쎄요!` · `나중엔여?` · `잘해씸니다!`
3. **의도적으로 폐기된 기능 (되살리지 말 것)**
   * 4탭 입력 폼 UI (`오늘/깊게/함께/시야`), 서랍 2탭 분리, 데이터 백업/불러오기 버튼, 일반 사용자용 API 키 입력 화면, TailwindCSS (앱 소스는 Vanilla CSS 전용).
4. **필수 검증 게이트 (수정 후 반드시 통과)**
   * `npx tsc --noEmit && npm run build && npm run lint` (`0 warnings`, `0 errors`)
   * `./node_modules/.bin/rolldown scripts/verify-core.ts --platform=node --format=esm --file /tmp/verify-core.mjs && node /tmp/verify-core.mjs && rm -f /tmp/verify-core.mjs` (`CORE_V2_VERIFICATION_PASSED`)
5. **Service Worker 캐시 주의**
   * `public/` 정적 자산이나 주요 UI를 바꾸고 재배포할 때는 `public/sw.js`의 `CACHE_NAME` 버전을 올리고 아이콘 쿼리(`?v=N`)를 함께 갱신하세요.
