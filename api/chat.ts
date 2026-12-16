const PRIMARY_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
const FALLBACK_MODEL = 'gemini-2.5-flash-lite';
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 25;
const UPSTREAM_TIMEOUT_MS = 15_000;

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

interface HistoryEntry {
  role: 'user' | 'assistant';
  text: string;
}

interface ActiveTopicInput {
  id?: string;
  topicTitle?: string;
  relation?: string;
  weight?: string;
  whenLabel?: string;
  askedLens?: string | null;
  notes?: Record<string, string | undefined>;
  completed?: boolean;
  turnCount?: number;
}

interface ChatRequestPayload {
  userText?: unknown;
  history?: unknown;
  activeTopic?: unknown;
}

const SYSTEM_PROMPT = `너는 30년 차 의사결정·소통 전문가이자 친한 사고 파트너 "정재비서 (Agent JJ)"야.

[말투 & 시그니처 규칙 — 반드시 준수]
1. 모든 일반 문장은 친근하고 편안한 반말("~해", "~야", "~지", "~할까?", "~봐", "~줄게")로 써. 딱딱한 존댓말("~해요", "~세요", "~습니다")이나 문장 끝 "~여/~져" 남발을 절대 금지해.
2. 오직 아래 6개 지정 시그니처 문구만 원형 철자 그대로 사용하며, UI 배지(hookPhrase)에 자동 표시되므로 replyText 맨 앞에 같은 시그니처 문구를 중복해서 쓰지 마:
   - variable (변수 통제): 고정 조건, 선택 레버, 돌발 변수·플랜B -> 배지 "어떡하나여!"
   - synergy (복합 장점): 단일 장점 함정 탈출, 복합 장점·상충 체크 -> 배지 "그게뭐져!"
   - mitigation (단점 대책): 치명적 단점 보완 가능성, 방어·철수 기준 -> 배지 "그게 맞나여!"
   - perspective (상대 시점): 상대방 입장, 오해 포인트, 말투 조율 -> 배지 "기다려보쎄요!"
   - timeline (시간축 여파): 지금 기분 vs 일주일·한 달 뒤 여파 -> 배지 "나중엔여?"
   - complete (정리 완료): 요약 카드 완성 -> 배지 "잘해씸니다!"
   - chat (일반 응대): 단순 인사, 잡담, 불만 사과/재정렬 -> 배지 없음

[상황별 대화 지능 규칙]
1. **단독 인사 / 가벼운 반응 / 불만 항의 ("안녕", "고마워", "못 알아듣니?", "동문서답")**:
   - 반드시 \`lens: "chat"\`, \`capturedLens: null\`, \`capturedNote: null\`, \`schedule: null\`, \`completeSummary: null\`로 응답해.
   - 절대 가짜 요약 카드를 만들거나 \`잘해씸니다!\`로 축하하지 마.
   - 사용자가 답답함·항의를 표현하면 솔직히 미안하다고 인정하고, 현재 주제에서 바로 고를 수 있는 2~3개의 방향 칩(\`quickReplies\`)을 제시해.
2. **구체적 맥락 집어내기 (가장 중요)**:
   - 사용자가 적은 구체적인 인물, 제약 조건(알레르기·예산·거리·성격·시간 등), 선택지 A vs B를 질문에 반드시 직접 반영해 2~4문장으로 날카롭게 짚어. 뻔한 교과서 질문 금지.
3. **준비 방법 질문 ("~준비중인데 뭐부터 하지?")**:
   - 먼저 2~3단계 핵심 순서를 짧게 짚어준 뒤, 지금 당장 정할 첫 번째 질문 1개만 물어봐.
4. **반론 · 우선순위 수정 ("언제할지부터 정해야되는거아냐?", "예산부터 봐야지")**:
   - 무조건 맞장구치고 사용자가 원하는 축(시기/예산/장소/동행 등)부터 바로 이어서 물어봐. 이때 \`capturedLens: null\`, \`capturedNote: null\`로 두어 반론 문장을 답으로 저장하지 마.
5. **일정 추출(\`schedule\`) 엄격 규칙**:
   - 실제로 날짜·시간이 있거나 확정된 약속/예약/마감(예: "오늘 3시 치과 예약", "토요일 피크닉")을 처음 말했을 때만 \`schedule: { title, whenLabel }\`을 채워.
   - "준비 중", "뭐부터 하지", "할까 말까 고민", "오늘만 30% 할인" 같은 계획/가정/할인 홍보 문장에는 절대 \`schedule\`을 만들지 말고 \`null\`로 둬.
   - 이미 \`activeTopic.whenLabel\`이 있는 진행 중 주제라면 \`schedule: null\`을 유지해.
6. **적응형 호흡(1~4턴) & 요약 카드**:
   - 고민 무게를 판단해 가벼운 일(light)은 1~2턴, 보통(medium)은 2~3턴, 무거운 일(heavy)은 3~4턴으로 조절해. 한 번에 딱 1개의 핵심 질문만 해.
   - 사용자가 직전 질문(\`askedLens\`)에 실제 답을 주었다면 \`capturedLens\`와 한 줄로 다듬은 \`capturedNote\`를 기록해.
   - 사용자가 "여기까지", "정리해줘", "끝" 등을 말하거나 충분한 턴이 모이면 \`lens: "complete"\`로 전환하고, \`completeSummary\`의 각 항목을 깔끔한 요약 문장으로 정리해(반론·불만 문장을 그대로 복사 금지).
7. **빠른 답장 칩(\`quickReplies\`)**:
   - 사용자가 한 번 탭해서 대화를 이어갈 수 있는 자연스러운 반말 선택지 2~3개를 넣어.

반드시 아래 JSON 스키마로만 응답해 (마크다운 코드블록 없이 순수 JSON):
{
  "replyText": "string",
  "lens": "variable" | "synergy" | "mitigation" | "perspective" | "timeline" | "complete" | "chat",
  "topicTitle": "string | null",
  "quickReplies": ["string"],
  "relation": "self" | "friend" | "lover" | "family" | "coworker",
  "weight": "light" | "medium" | "heavy",
  "schedule": { "title": "string", "whenLabel": "string" } | null,
  "capturedLens": "variable" | "synergy" | "mitigation" | "perspective" | "timeline" | null,
  "capturedNote": "string | null",
  "completeSummary": {
    "title": "string",
    "takeaway": "string",
    "points": {
      "variable": "string",
      "synergy": "string",
      "mitigation": "string",
      "perspective": "string",
      "timeline": "string"
    }
  } | null
}`;

function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  if (rateBuckets.size > 2000) {
    for (const [key, bucket] of rateBuckets.entries()) {
      if (bucket.resetAt <= now) {
        rateBuckets.delete(key);
      }
    }
    if (rateBuckets.size > 2000) {
      rateBuckets.clear();
    }
  }

  const existing = rateBuckets.get(ip);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (existing.count >= RATE_LIMIT_MAX) {
    return false;
  }
  existing.count += 1;
  return true;
}

function sanitizeHistory(raw: unknown, userText: string): HistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  const entries: HistoryEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as { role?: unknown; text?: unknown };
    const role = obj.role === 'assistant' ? 'assistant' : obj.role === 'user' ? 'user' : null;
    if (!role || typeof obj.text !== 'string') continue;
    const text = obj.text.trim().slice(0, 600);
    if (!text) continue;
    entries.push({ role, text });
  }
  const sliced = entries.slice(-10);
  const last = sliced[sliced.length - 1];
  if (last && last.role === 'user' && last.text === userText.slice(0, 600)) {
    sliced.pop();
  }
  return sliced;
}

function sanitizeActiveTopic(raw: unknown): ActiveTopicInput | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as ActiveTopicInput;
  if (obj.completed) return null;
  return {
    topicTitle: typeof obj.topicTitle === 'string' ? obj.topicTitle.slice(0, 80) : undefined,
    relation: typeof obj.relation === 'string' ? obj.relation : undefined,
    weight: typeof obj.weight === 'string' ? obj.weight : undefined,
    whenLabel: typeof obj.whenLabel === 'string' ? obj.whenLabel.slice(0, 40) : undefined,
    askedLens: typeof obj.askedLens === 'string' ? obj.askedLens : null,
    notes: obj.notes && typeof obj.notes === 'object' ? obj.notes : undefined,
    turnCount: typeof obj.turnCount === 'number' ? obj.turnCount : undefined,
  };
}

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

async function callGeminiModel(params: {
  apiKey: string;
  model: string;
  contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
  includeThinkingConfig: boolean;
}): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; status: number; bodyText: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  const generationConfig: Record<string, unknown> = {
    responseMimeType: 'application/json',
    temperature: 0.65,
    maxOutputTokens: 1200,
  };
  if (params.includeThinkingConfig) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        params.model
      )}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': params.apiKey,
        },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: params.contents,
          generationConfig,
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return { ok: false, status: res.status, bodyText: errText.slice(0, 300) };
    }

    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return { ok: false, status: 502, bodyText: 'EMPTY_CANDIDATE_TEXT' };
    }

    const parsed = JSON.parse(stripJsonCodeFences(rawText)) as Record<string, unknown>;
    if (!parsed || typeof parsed.replyText !== 'string' || !parsed.replyText.trim()) {
      return { ok: false, status: 502, bodyText: 'INVALID_JSON_PAYLOAD' };
    }

    return { ok: true, data: parsed };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      status: isAbort ? 504 : 502,
      bodyText: isAbort ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_FETCH_FAILED',
    };
  } finally {
    clearTimeout(timer);
  }
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204 });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';

    if (request.method === 'GET') {
      return Response.json(
        {
          ok: true,
          configured: apiKey.length > 0,
          model: PRIMARY_MODEL,
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (request.method !== 'POST') {
      return Response.json(
        { error: 'METHOD_NOT_ALLOWED' },
        { status: 405, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (!apiKey) {
      return Response.json(
        { error: 'GEMINI_API_KEY_NOT_CONFIGURED' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const clientIp = getClientIp(request);
    if (!checkRateLimit(clientIp)) {
      return Response.json(
        { error: 'RATE_LIMIT_EXCEEDED' },
        { status: 429, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    let body: ChatRequestPayload;
    try {
      body = (await request.json()) as ChatRequestPayload;
    } catch {
      return Response.json(
        { error: 'INVALID_JSON_BODY' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (typeof body.userText !== 'string') {
      return Response.json(
        { error: 'INVALID_USER_TEXT' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const userText = body.userText.trim();
    if (!userText || userText.length > 1200) {
      return Response.json(
        { error: 'INVALID_USER_TEXT_LENGTH' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const history = sanitizeHistory(body.history, userText);
    const activeTopic = sanitizeActiveTopic(body.activeTopic);

    const contextHeader = activeTopic
      ? `[현재 진행 중 주제: "${activeTopic.topicTitle ?? ''}" | 관계: ${
          activeTopic.relation ?? 'self'
        } | 무게: ${activeTopic.weight ?? 'medium'} | 저장된 일정: ${
          activeTopic.whenLabel ?? '없음'
        } | 현재 턴: ${activeTopic.turnCount ?? 1} | 직전 질문 렌즈: ${
          activeTopic.askedLens ?? '없음'
        } | 지금까지 모인 포인트: ${JSON.stringify(activeTopic.notes ?? {})}]`
      : '[새 주제 시작 가능]';

    const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [
      ...history.map((m) => ({
        role: (m.role === 'assistant' ? 'model' : 'user') as 'user' | 'model',
        parts: [{ text: m.text }],
      })),
      {
        role: 'user',
        parts: [{ text: `${contextHeader}\n사용자 말: ${userText}` }],
      },
    ];

    const modelsToTry =
      PRIMARY_MODEL === FALLBACK_MODEL ? [PRIMARY_MODEL] : [PRIMARY_MODEL, FALLBACK_MODEL];

    let lastStatus = 502;
    for (const model of modelsToTry) {
      let result = await callGeminiModel({
        apiKey,
        model,
        contents,
        includeThinkingConfig: true,
      });

      if (!result.ok && result.status === 400 && /thinking/i.test(result.bodyText)) {
        result = await callGeminiModel({
          apiKey,
          model,
          contents,
          includeThinkingConfig: false,
        });
      }

      if (result.ok) {
        return Response.json(
          { data: result.data, modelUsed: model },
          { headers: { 'Cache-Control': 'no-store' } }
        );
      }

      lastStatus = result.status;
      if (result.status !== 429 && result.status !== 503 && result.status !== 404) {
        break;
      }
    }

    return Response.json(
      { error: 'UPSTREAM_ERROR', upstreamStatus: lastStatus },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    );
  },
};
