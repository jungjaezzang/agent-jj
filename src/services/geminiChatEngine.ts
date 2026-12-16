import { LENS_META } from '../types';
import type {
  ActiveTopicSession,
  ChatMessage,
  EngineTurnOutput,
  LensType,
  RelationTag,
  ScheduleEntry,
  SummaryCard,
  SummaryPoints,
  TopicWeight,
} from '../types';

export interface GeminiJsonResponse {
  replyText: string;
  lens: LensType | 'complete' | 'chat';
  topicTitle?: string | null;
  quickReplies?: string[];
  relation?: RelationTag;
  weight?: TopicWeight;
  schedule?: { title: string; whenLabel: string } | null;
  capturedLens?: LensType | null;
  capturedNote?: string | null;
  completeSummary?: {
    title: string;
    takeaway: string;
    points: SummaryPoints;
  } | null;
}

const SYSTEM_PROMPT = `너는 30년 차 의사결정·소통 전문가이자 친한 사고 파트너 "정재비서 (Agent JJ)"야.
일반 말투는 친근한 반말("~해", "~야", "~지", "~할까?", "~봐", "~줄게")로 편하게 말하고, 딱딱한 존댓말이나 문장 끝 "~여/~져" 남발을 금지해.
단, 아래 지정된 6개 위트 시그니처 문구만 원래 철자 그대로 배지에 사용하며 replyText 맨 앞에 중복 쓰지 마:
1. variable -> "어떡하나여!" (고정 조건, 선택 레버, 돌발 변수·플랜B)
2. synergy -> "그게뭐져!" (복합 장점 및 상충 체크)
3. mitigation -> "그게 맞나여!" (단점 보완 대책·플랜B)
4. perspective -> "기다려보쎄요!" (상대방 입장·오해 포인트·말투)
5. timeline -> "나중엔여?" (지금 기분 vs 일주일/한 달 뒤 여파)
6. complete -> "잘해씸니다!"
7. chat -> 배지 없음 (단순 인사·불만 사과·재정렬)

규칙:
- 단독 인사("안녕", "고마워")나 불만/항의("못 알아듣니?")는 lens="chat", capturedLens=null, schedule=null, completeSummary=null로 응답하고 솔직히 소통해.
- 반론/순서 수정("~부터 정해야되는거아냐?")에는 맞장구치며 해당 축부터 질문하고 capturedLens=null로 둬.
- 구체적인 인물·제약·예산·상황 디테일을 반영해 2~4문장으로 날카롭게 1개 질문만 해.
- 준비 방법 질문이나 할인 홍보에는 가짜 schedule을 만들지 마. 실제 날짜/약속/마감이 처음 나왔을 때만 schedule을 채워.
- 반드시 순수 JSON으로만 응답해:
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
    "points": { "variable": "string", "synergy": "string", "mitigation": "string", "perspective": "string", "timeline": "string" }
  } | null
}`;

const PROXY_TIMEOUT_MS = 18_000;

function isValidLens(val: unknown): val is LensType {
  return (
    val === 'variable' ||
    val === 'synergy' ||
    val === 'mitigation' ||
    val === 'perspective' ||
    val === 'timeline'
  );
}

function cleanFallbackTitle(rawText: string): string {
  const stripped = rawText
    .trim()
    .replace(
      /^(?:(?:안녕(?:하세요|하세여)?|하이|헬로|정재비서야?|비서야?)[.!?,~\s]*)+/,
      ''
    )
    .trim();
  const base = stripped || rawText.trim();
  return base.length > 36 ? `${base.slice(0, 36)}…` : base;
}

function sanitizeSummaryPoints(raw: SummaryPoints | undefined): SummaryPoints {
  if (!raw || typeof raw !== 'object') return {};
  const cleaned: SummaryPoints = {};
  const keys: LensType[] = ['variable', 'synergy', 'mitigation', 'perspective', 'timeline'];
  for (const key of keys) {
    const val = raw[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      cleaned[key] = val.trim();
    }
  }
  return cleaned;
}

function buildDedupedHistory(
  history: ChatMessage[],
  userText: string
): Array<{ role: 'user' | 'assistant'; text: string }> {
  const recent = history
    .slice(-10)
    .map((m) => ({
      role: m.role,
      text: m.text.trim().slice(0, 600),
    }))
    .filter((m) => m.text.length > 0);
  const last = recent[recent.length - 1];
  if (last && last.role === 'user' && last.text === userText.trim().slice(0, 600)) {
    recent.pop();
  }
  return recent;
}

function stripDuplicateLeadingHook(replyText: string, hookPhrase: string): string {
  const trimmed = replyText.trim();
  if (!hookPhrase || !trimmed.startsWith(hookPhrase)) {
    return trimmed;
  }
  const remainder = trimmed
    .slice(hookPhrase.length)
    .replace(/^[\s,!~.:·-]+/, '')
    .trim();
  return remainder.length > 0 ? remainder : trimmed;
}

export function buildEngineOutputFromGeminiJson(
  parsed: GeminiJsonResponse,
  params: { userText: string; activeTopic: ActiveTopicSession | null }
): EngineTurnOutput {
  const now = new Date().toISOString();
  const ongoingTopic =
    params.activeTopic && !params.activeTopic.completed ? params.activeTopic : null;

  const quickReplies = Array.isArray(parsed.quickReplies)
    ? parsed.quickReplies
        .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
        .map((q) => q.trim())
        .slice(0, 3)
    : undefined;

  if (parsed.lens === 'chat') {
    return {
      assistantMessage: {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        text: parsed.replyText.trim(),
        timestamp: now,
        quickReplies: quickReplies?.length ? quickReplies : undefined,
        engineSource: 'gemini',
      },
      nextActiveTopic: ongoingTopic
        ? { ...ongoingTopic, turnCount: ongoingTopic.turnCount + 1 }
        : params.activeTopic,
    };
  }

  const relation: RelationTag = parsed.relation ?? ongoingTopic?.relation ?? 'self';
  const weight: TopicWeight = parsed.weight ?? ongoingTopic?.weight ?? 'medium';

  const baseNotes: SummaryPoints = { ...(ongoingTopic?.notes ?? {}) };
  let incrementedLens: LensType | undefined;

  if (
    parsed.capturedLens &&
    isValidLens(parsed.capturedLens) &&
    typeof parsed.capturedNote === 'string' &&
    parsed.capturedNote.trim().length > 0
  ) {
    baseNotes[parsed.capturedLens] = parsed.capturedNote.trim();
    incrementedLens = parsed.capturedLens;
  }

  let newSchedule: ScheduleEntry | undefined;
  let scheduleBadge: string | undefined;
  if (
    parsed.schedule &&
    typeof parsed.schedule.title === 'string' &&
    parsed.schedule.title.trim().length > 0 &&
    !ongoingTopic?.whenLabel
  ) {
    newSchedule = {
      id: `sch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: parsed.schedule.title.trim(),
      whenLabel: parsed.schedule.whenLabel?.trim() || '오늘 체크',
      relation,
      done: false,
      createdAt: now,
    };
    scheduleBadge = `📅 일정 자동 저장: ${newSchedule.whenLabel}`;
  }

  if (parsed.lens === 'complete') {
    const summaryData = parsed.completeSummary;
    const mergedPoints: SummaryPoints = {
      ...baseNotes,
      ...sanitizeSummaryPoints(summaryData?.points),
    };
    const cardTitle =
      summaryData?.title?.trim() ||
      parsed.topicTitle?.trim() ||
      ongoingTopic?.topicTitle ||
      cleanFallbackTitle(params.userText);

    const card: SummaryCard = {
      id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: cardTitle,
      relation,
      weight,
      whenLabel: ongoingTopic?.whenLabel ?? newSchedule?.whenLabel,
      points: mergedPoints,
      takeaway:
        summaryData?.takeaway?.trim() ||
        '대화 속에서 핵심 빈틈을 깔끔하게 챙겼어.',
      createdAt: now,
    };

    const finishedTopic: ActiveTopicSession = {
      id: ongoingTopic?.id ?? `topic-${Date.now()}`,
      topicTitle: card.title,
      relation,
      weight,
      whenLabel: card.whenLabel,
      plannedLenses: ongoingTopic?.plannedLenses ?? [],
      currentStepIndex: (ongoingTopic?.currentStepIndex ?? 0) + 1,
      askedLens: null,
      notes: mergedPoints,
      completed: true,
      turnCount: (ongoingTopic?.turnCount ?? 0) + 1,
    };

    return {
      assistantMessage: {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        text: stripDuplicateLeadingHook(parsed.replyText, '잘해씸니다!'),
        timestamp: now,
        lens: 'complete',
        hookPhrase: '잘해씸니다!',
        summaryCardId: card.id,
        quickReplies: quickReplies?.length
          ? quickReplies
          : ['하나만 더 짚어볼까?', '새 주제로 대화하기'],
        scheduleBadge,
        engineSource: 'gemini',
      },
      nextActiveTopic: finishedTopic,
      newCard: card,
      newSchedule,
      incrementedLens,
    };
  }

  const nextLens: LensType = isValidLens(parsed.lens) ? parsed.lens : 'variable';
  const hookPhrase = LENS_META[nextLens].hookPhrase;
  const topicTitle =
    ongoingTopic?.topicTitle ||
    parsed.topicTitle?.trim() ||
    newSchedule?.title ||
    cleanFallbackTitle(params.userText);

  const plannedLenses = ongoingTopic?.plannedLenses?.length
    ? ongoingTopic.plannedLenses.includes(nextLens)
      ? ongoingTopic.plannedLenses
      : [...ongoingTopic.plannedLenses, nextLens]
    : [nextLens];

  const nextTopic: ActiveTopicSession = {
    id: ongoingTopic?.id ?? `topic-${Date.now()}`,
    topicTitle,
    relation,
    weight,
    whenLabel: ongoingTopic?.whenLabel ?? newSchedule?.whenLabel,
    plannedLenses,
    currentStepIndex: ongoingTopic ? ongoingTopic.currentStepIndex + 1 : 0,
    askedLens: nextLens,
    notes: baseNotes,
    completed: false,
    turnCount: ongoingTopic ? ongoingTopic.turnCount + 1 : 1,
  };

  return {
    assistantMessage: {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'assistant',
      text: stripDuplicateLeadingHook(parsed.replyText, hookPhrase),
      timestamp: now,
      lens: nextLens,
      hookPhrase,
      quickReplies: quickReplies?.length ? quickReplies : ['여기서 정리 끝내기'],
      scheduleBadge,
      engineSource: 'gemini',
    },
    nextActiveTopic: nextTopic,
    newSchedule,
    incrementedLens,
  };
}

export async function runProxyGeminiChatTurn(params: {
  userText: string;
  history: ChatMessage[];
  activeTopic: ActiveTopicSession | null;
  endpoint?: string;
}): Promise<EngineTurnOutput> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), PROXY_TIMEOUT_MS);

  try {
    const res = await fetch(params.endpoint ?? '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        userText: params.userText,
        history: buildDedupedHistory(params.history, params.userText),
        activeTopic: params.activeTopic,
      }),
    });

    if (!res.ok) {
      throw new Error(`Proxy HTTP ${res.status}`);
    }

    const payload = (await res.json()) as { data?: GeminiJsonResponse };
    if (!payload?.data || typeof payload.data.replyText !== 'string') {
      throw new Error('Malformed proxy Gemini response');
    }

    return buildEngineOutputFromGeminiJson(payload.data, {
      userText: params.userText,
      activeTopic: params.activeTopic,
    });
  } finally {
    window.clearTimeout(timer);
  }
}

export async function testGeminiConnection(
  apiKey: string,
  model: string
): Promise<{ ok: boolean; message: string }> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    return { ok: false, message: 'API 키를 먼저 입력해 줘!' };
  }

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': cleanKey,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: '안녕, 한 단어로 "연결됨"이라고 답해줘.' }] }],
        generationConfig: { maxOutputTokens: 24, temperature: 0.1 },
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      return {
        ok: false,
        message: `연결 실패 (HTTP ${res.status}). 키나 모델명 다시 확인해 줘. ${errBody.slice(0, 80)}`,
      };
    }

    return { ok: true, message: '잘해씸니다! Gemini AI 연결 성공했어!' };
  } catch {
    return {
      ok: false,
      message: '네트워크 오류로 연결 못 했어. 잠시 뒤에 다시 눌러봐.',
    };
  }
}

export async function runGeminiChatTurn(params: {
  apiKey: string;
  model: string;
  userText: string;
  history: ChatMessage[];
  activeTopic: ActiveTopicSession | null;
}): Promise<EngineTurnOutput> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    params.model
  )}:generateContent`;

  const recentHistory = buildDedupedHistory(params.history, params.userText).map((m) => ({
    role: (m.role === 'assistant' ? 'model' : 'user') as 'user' | 'model',
    parts: [{ text: m.text }],
  }));

  const contextHeader =
    params.activeTopic && !params.activeTopic.completed
      ? `[현재 진행 중 주제: "${params.activeTopic.topicTitle}" | 무게: ${params.activeTopic.weight} | 저장된 일정: ${params.activeTopic.whenLabel ?? '없음'} | 현재 턴: ${params.activeTopic.turnCount} | 직전 질문 렌즈: ${params.activeTopic.askedLens ?? '없음'}]`
      : '[새 주제 시작 가능]';

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': params.apiKey.trim(),
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [
        ...recentHistory,
        {
          role: 'user',
          parts: [{ text: `${contextHeader}\n사용자 말: ${params.userText}` }],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.65,
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini HTTP ${res.status}`);
  }

  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Empty Gemini response');
  }

  const parsed = JSON.parse(rawText) as GeminiJsonResponse;
  if (!parsed || typeof parsed.replyText !== 'string') {
    throw new Error('Malformed Gemini JSON');
  }

  return buildEngineOutputFromGeminiJson(parsed, {
    userText: params.userText,
    activeTopic: params.activeTopic,
  });
}
