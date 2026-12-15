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

interface GeminiJsonResponse {
  replyText: string;
  lens: LensType | 'complete';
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
일반 말투는 친근한 반말("~해", "~야", "~지", "~할까?", "~봐")로 편하게 말하고, 절대 딱딱한 존댓말이나 모든 문장 끝 "~여/~져"를 남발하지 마.
단, 아래 지정된 6개 위트 시그니처 문구만 원래 철자 그대로 포인트로 써:

1. variable -> 훅 배지용(본문엔 중복 쓰지 말기) 또는 강조 포인트로 "어떡하나여!" (고정 조건, 선택 레버, 돌발 변수·플랜B)
2. synergy -> "그게뭐져!" (장점 하나에 꽂히지 않고 복합 장점 및 상충 체크)
3. mitigation -> "그게 맞나여!" (단점 치명도와 보완 대책·플랜B)
4. perspective -> "기다려보쎄요!" (상대방 입장·오해 포인트·말투)
5. timeline -> "나중엔여?" (지금 기분 vs 일주일/한 달 뒤 여파)
6. 정리 완료(complete) -> "잘해씸니다!"

규칙:
- 고민 무게(light 1~2턴, medium 2~3턴, heavy 3~4턴)를 스스로 판단해서 한 번에 딱 1개의 질문만 짧게(2~3문장 이내, 친근한 반말) 물어봐.
- 사용자가 "여기까지", "정리해줘", "끝" 등을 말하거나 충분한 턴이 채워지면 lens="complete"로 설정하고 친근한 반말 칭찬과 completeSummary를 채워.
- 일정/약속(시간·요일·회의·피크닉·예약 등)이 처음 언급되면 schedule 필드에 { title, whenLabel }을 채워.
- quickReplies에는 사용자가 1초 만에 누를 수 있는 자연스러운 반말 답장 칩 2~3개를 넣어.
- 반드시 아래 JSON 스키마로만 응답해:
{
  "replyText": "string",
  "lens": "variable" | "synergy" | "mitigation" | "perspective" | "timeline" | "complete",
  "quickReplies": ["string"],
  "relation": "self" | "friend" | "lover" | "family" | "coworker",
  "weight": "light" | "medium" | "heavy",
  "schedule": { "title": "string", "whenLabel": "string" } | null,
  "capturedLens": "variable" | "synergy" | "mitigation" | "perspective" | "timeline" | null,
  "capturedNote": "string" | null,
  "completeSummary": {
    "title": "string",
    "takeaway": "string",
    "points": { "variable": "string", "synergy": "string", "mitigation": "string", "perspective": "string", "timeline": "string" }
  } | null
}`;

function isValidLens(val: unknown): val is LensType {
  return (
    val === 'variable' ||
    val === 'synergy' ||
    val === 'mitigation' ||
    val === 'perspective' ||
    val === 'timeline'
  );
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
    )}:generateContent?key=${encodeURIComponent(cleanKey)}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
  )}:generateContent?key=${encodeURIComponent(params.apiKey.trim())}`;

  const recentHistory = params.history.slice(-8).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.text }],
  }));

  const contextHeader = params.activeTopic && !params.activeTopic.completed
    ? `[현재 주제: ${params.activeTopic.topicTitle} | 무게: ${params.activeTopic.weight} | 현재 턴: ${params.activeTopic.turnCount} | 직전 질문 렌즈: ${params.activeTopic.askedLens ?? '없음'}]`
    : '[새 주제 시작 가능]';

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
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
        temperature: 0.7,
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

  const now = new Date().toISOString();
  const relation: RelationTag = parsed.relation ?? params.activeTopic?.relation ?? 'self';
  const weight: TopicWeight = parsed.weight ?? params.activeTopic?.weight ?? 'medium';

  const baseNotes: SummaryPoints = { ...(params.activeTopic?.notes ?? {}) };
  let incrementedLens: LensType | undefined;

  if (parsed.capturedLens && isValidLens(parsed.capturedLens) && parsed.capturedNote) {
    baseNotes[parsed.capturedLens] = parsed.capturedNote;
    incrementedLens = parsed.capturedLens;
  } else if (params.activeTopic?.askedLens) {
    baseNotes[params.activeTopic.askedLens] = params.userText.trim();
    incrementedLens = params.activeTopic.askedLens;
  }

  let newSchedule: ScheduleEntry | undefined;
  let scheduleBadge: string | undefined;
  if (parsed.schedule && parsed.schedule.title) {
    newSchedule = {
      id: `sch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: parsed.schedule.title,
      whenLabel: parsed.schedule.whenLabel || '오늘 체크',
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
      ...(summaryData?.points ?? {}),
    };
    const card: SummaryCard = {
      id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title:
        summaryData?.title ||
        params.activeTopic?.topicTitle ||
        params.userText.trim().slice(0, 32),
      relation,
      weight,
      whenLabel: params.activeTopic?.whenLabel ?? newSchedule?.whenLabel,
      points: mergedPoints,
      takeaway: summaryData?.takeaway || '대화 속에서 핵심 빈틈을 깔끔하게 챙겼어.',
      createdAt: now,
    };

    const finishedTopic: ActiveTopicSession = {
      id: params.activeTopic?.id ?? `topic-${Date.now()}`,
      topicTitle: card.title,
      relation,
      weight,
      whenLabel: card.whenLabel,
      plannedLenses: params.activeTopic?.plannedLenses ?? [],
      currentStepIndex: (params.activeTopic?.currentStepIndex ?? 0) + 1,
      askedLens: null,
      notes: mergedPoints,
      completed: true,
      turnCount: (params.activeTopic?.turnCount ?? 0) + 1,
    };

    return {
      assistantMessage: {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        text: parsed.replyText,
        timestamp: now,
        lens: 'complete',
        hookPhrase: '잘해씸니다!',
        summaryCardId: card.id,
        quickReplies: parsed.quickReplies?.length
          ? parsed.quickReplies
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
  const nextTopic: ActiveTopicSession = {
    id: params.activeTopic && !params.activeTopic.completed
      ? params.activeTopic.id
      : `topic-${Date.now()}`,
    topicTitle:
      params.activeTopic && !params.activeTopic.completed
        ? params.activeTopic.topicTitle
        : newSchedule?.title || params.userText.trim().slice(0, 36),
    relation,
    weight,
    whenLabel: params.activeTopic?.whenLabel ?? newSchedule?.whenLabel,
    plannedLenses: params.activeTopic?.plannedLenses ?? [nextLens],
    currentStepIndex: (params.activeTopic?.currentStepIndex ?? 0) + 1,
    askedLens: nextLens,
    notes: baseNotes,
    completed: false,
    turnCount:
      params.activeTopic && !params.activeTopic.completed
        ? params.activeTopic.turnCount + 1
        : 1,
  };

  return {
    assistantMessage: {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'assistant',
      text: parsed.replyText,
      timestamp: now,
      lens: nextLens,
      hookPhrase: LENS_META[nextLens].hookPhrase,
      quickReplies: parsed.quickReplies?.slice(0, 3) ?? ['여기서 정리 끝내기'],
      scheduleBadge,
      engineSource: 'gemini',
    },
    nextActiveTopic: nextTopic,
    newSchedule,
    incrementedLens,
  };
}
