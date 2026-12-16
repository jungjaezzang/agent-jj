# Agent JJ (정재비서)

일상 일정과 머릿속 고민을 카톡처럼 말로 던지면, 고민 무게(1~4턴)에 맞춰 **변수 통제 · 복합 장점 · 단점 대책 · 상대 시점 · 시간축**의 빈틈을 짚어주는 모바일 사고 파트너입니다.

* **모바일 앱 바로 열기 (GitHub Pages):** https://jungjaezzang.github.io/agent-jj/
* **문서:** [작업설계서 v2](docs/WORK_SPEC_v2.md) · [진행현황 · 전문가 점검 · 인수인계서](docs/PROJECT_HANDOFF.md) · [AI 에이전트 작업 규칙](AGENTS.md)

---

## 주요 특징

* **1화면 대화형 UX:** 카톡처럼 말 걸면 상황과 고민 무게(가벼움 1~2턴 / 보통 2~3턴 / 무거움 3~4턴)를 스스로 판단해 필요한 질문만 짚어줍니다.
* **일정 자동 핀 & 생각 정리 카드:** 대화 중 일정이 감지되면 상단 서랍에 자동 저장되고, 대화가 끝나면 **`잘해씸니다!`** 카드가 생성되어 카카오톡용 텍스트 복사 또는 PNG 이미지 저장으로 바로 공유할 수 있습니다.
* **무료·무설치 모바일 웹 앱(PWA):** 스마트폰 브라우저에서 **홈 화면에 추가**하면 앱처럼 실행됩니다.

---

## 로컬 실행

```bash
npm install
npm run dev
```

## 더 짧은 URL로 연결하고 싶다면 (무료 1분)

`https://jungjaezzang.github.io/agent-jj/` 대신 `https://agent-jj.vercel.app` 또는 `https://agent-jj.pages.dev`처럼 짧은 주소가 필요하면:

1. [Vercel](https://vercel.com) 또는 [Cloudflare Pages](https://pages.cloudflare.com)에 GitHub 계정으로 로그인합니다.
2. **Add New Project** → **`jungjaezzang/agent-jj`** 저장소를 선택하고 그대로 **Deploy**를 누르면 자동으로 짧은 무료 HTTPS 주소가 발급됩니다.
