# Agent JJ (정재비서)

일상 일정과 머릿속 고민을 카톡처럼 말로 던지면, 고민 무게(1~4턴)에 맞춰 **변수 통제 · 복합 장점 · 단점 대책 · 상대 시점 · 시간축**의 빈틈을 짚어주는 모바일 사고 파트너입니다.

* **모바일 앱 바로 열기 (Vercel · 기본 추천):** https://agent-jj.vercel.app
* **백업 정적 미러 (GitHub Pages):** https://jungjaezzang.github.io/agent-jj/
* **문서:** [작업설계서 v2](docs/WORK_SPEC_v2.md) · [진행현황 · 전문가 점검 · 인수인계서](docs/PROJECT_HANDOFF.md) · [AI 에이전트 작업 규칙](AGENTS.md)

---

## 주요 특징

* **1화면 대화형 UX:** 카톡처럼 말 걸면 상황과 고민 무게(가벼움 1~2턴 / 보통 2~3턴 / 무거움 3~4턴)를 스스로 판단해 필요한 질문만 짚어줍니다.
* **하이브리드 AI 두뇌 (Gemini 프록시 + 스마트 로컬 폴백):** Vercel 도메인에서는 서버리스 함수(`/api/chat`)를 통해 API 키 노출 없이 Gemini AI가 맥락을 짚어주고, 오프라인·정적 환경에서는 내장 스마트 로컬 엔진이 자동으로 이어받습니다.
* **일정 자동 핀 & 생각 정리 카드:** 대화 중 일정이 감지되면 상단 서랍에 자동 저장되고, 대화가 끝나면 **`잘해씸니다!`** 카드가 생성되어 카카오톡용 텍스트 복사 또는 PNG 이미지 저장으로 바로 공유할 수 있습니다.
* **무료·무설치 모바일 웹 앱(PWA):** 스마트폰 브라우저에서 **홈 화면에 추가**하면 앱처럼 실행됩니다.

---

## 로컬 실행 및 검증

```bash
npm install
npm run dev
npm test
```

## Vercel 배포 및 환경변수

`main` 브랜치에 푸시되면 Vercel이 자동으로 `https://agent-jj.vercel.app`에 배포합니다.

* **필수 환경변수 (Vercel Project Settings → Environment Variables):**
  * `GEMINI_API_KEY`: Google AI Studio Gemini API 키 (서버리스 함수 `/api/chat` 전용, 클라이언트 노출 없음)
  * `GEMINI_MODEL` *(선택, 기본값 `gemini-3.5-flash-lite`, 실패 시 `gemini-3.1-flash-lite` · `gemini-3.6-flash` · `gemini-4-hydrogen` · `gemini-3.8-flash` 및 자동 탐색 폴백)*
