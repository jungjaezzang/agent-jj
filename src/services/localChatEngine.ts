import {
  WRAP_UP_CELEBRATIONS,
  buildContextualQuestion,
  buildContextualQuickReplies,
} from '../data/nudgeLibrary';
import { LENS_META, LENS_ORDER } from '../types';
import type {
  ActiveTopicSession,
  EngineTurnOutput,
  LensType,
  RelationTag,
  ScheduleEntry,
  SummaryCard,
  SummaryPoints,
  TopicWeight,
} from '../types';

export function detectRelation(text: string): RelationTag {
  const t = text.toLowerCase();
  if (/(연인|남친|여친|애인|여자친구|남자친구|와이프|남편|데이트)/.test(t)) {
    return 'lover';
  }
  if (/(동료|팀|팀장|상사|사수|후배|회사|업무|클라이언트|회의|미팅)/.test(t)) {
    return 'coworker';
  }
  if (/(가족|엄마|아빠|부모|동생|형|누나|언니|오빠|집안)/.test(t)) {
    return 'family';
  }
  if (/(친구|지인|모임|동창|애들)/.test(t)) {
    return 'friend';
  }
  return 'self';
}

export function extractSchedule(
  text: string
): { title: string; whenLabel: string } | undefined {
  const timeMatch = text.match(
    /(오늘|내일|모레|이번\s?주말|주말|월요일|화요일|수요일|목요일|금요일|토요일|일요일)?\s*(오전|오후|저녁|아침|점심|밤)?\s*(\d{1,2}\s?시(\s?\d{1,2}\s?분|\s?반)?|\d{1,2}:\d{2})?/
  );

  const dayPart = timeMatch?.[1]?.trim() ?? '';
  const periodPart = timeMatch?.[2]?.trim() ?? '';
  const clockPart = timeMatch?.[3]?.trim() ?? '';
  const whenLabel = [dayPart, periodPart, clockPart].filter(Boolean).join(' ').trim();

  const hasScheduleCue =
    /(회의|약속|데이트|피크닉|여행|예약|치과|병원|마감|발표|미팅|출근|만나|식사|점심|저녁|기념일|생일|면접|시험|수업|운동|모임|출장)/.test(
      text
    );

  if (!whenLabel && !hasScheduleCue) return undefined;

  const cleanTitle = text.trim().slice(0, 40) + (text.trim().length > 40 ? '…' : '');
  return {
    title: cleanTitle,
    whenLabel: whenLabel || '오늘 체크',
  };
}

export function assessTopicWeight(
  text: string,
  relation: RelationTag,
  hasSchedule: boolean
): TopicWeight {
  const t = text.toLowerCase();

  const heavyCues =
    /(이직|퇴사|창업|계약|이사|대출|투자|결혼|이별|진로|수백|몇십|심각|진지|싸웠|큰돈|갈등|포기|계속 다닐|그만둘)/;
  if (heavyCues.test(t) || (text.trim().length >= 48 && /(고민|어떡|걱정|모르겠)/.test(t))) {
    return 'heavy';
  }

  const mediumCues =
    /(피크닉|데이트|여행|회의|제안|거절|사과|부탁|서운|옮길|살까|고민|할인|장비|비싼|걱정|연기|말해야|질러|바꿀까|갈까|선택|비교|선물|기념일|면접|시험|공부|구독|연락|답장)/;
  if (mediumCues.test(t) || relation !== 'self') {
    return 'medium';
  }

  if (hasSchedule && text.trim().length <= 28) {
    return 'light';
  }

  return text.trim().length > 26 ? 'medium' : 'light';
}

export function planLensSequence(
  text: string,
  relation: RelationTag,
  weight: TopicWeight,
  hasSchedule: boolean,
  lensCounts: Record<LensType, number>
): LensType[] {
  const t = text.toLowerCase();
  const scores: Record<LensType, number> = {
    variable: 0,
    synergy: 0,
    mitigation: 0,
    perspective: 0,
    timeline: 0,
  };

  if (hasSchedule || /(비|날씨|야외|피크닉|여행|예약|일정|마감|면접|시험|선물|이사|계약)/.test(t)) {
    scores.variable += 3.5;
  }
  if (relation !== 'self' || /(말해야|거절|사과|부탁|서운|회의|제안|미루|연기|연락|답장)/.test(t)) {
    scores.perspective += 3.2;
  }
  if (/(살까|옮길|장비|헬스|이직|선택|비교|질러|고민|공부|자격증|독서|구독|선물)/.test(t)) {
    scores.synergy += 3.0;
    scores.mitigation += 2.2;
  }
  if (/(걱정|단점|비싼|위험|실패|미루|부담|식단|수면|야근|컨디션)/.test(t)) {
    scores.mitigation += 2.8;
  }
  if (/(할인|오늘만|충동|당장|야근|귀찮|이직|진로|퇴사|수면|식단)/.test(t)) {
    scores.timeline += 2.6;
  }

  // Slight balance boost toward less-used lenses
  const minCount = Math.min(...LENS_ORDER.map((l) => lensCounts[l] ?? 0));
  for (const lens of LENS_ORDER) {
    if ((lensCounts[lens] ?? 0) === minCount) {
      scores[lens] += 0.7;
    }
  }

  const ordered = [...LENS_ORDER].sort((a, b) => scores[b] - scores[a]);
  const targetCount = weight === 'light' ? 1 : weight === 'medium' ? 2 : 4;
  return ordered.slice(0, targetCount);
}

function isWrapUpIntent(text: string): boolean {
  const t = text.trim();
  return /^(여기서 정리 끝내기|여기까지|정리해\s?줘|정리 끝|끝|됐어|충분해|고마워|오케이 끝|마무리)/.test(
    t
  );
}

function detectExplicitLensRequest(text: string): LensType | null {
  const t = text.toLowerCase();
  if (/(하나만 더|더 파|더 짚|추가)/.test(t)) return 'mitigation';
  if (/(단점|리스크|대책|플랜b|보완)/.test(t)) return 'mitigation';
  if (/(장점|시너지|이득)/.test(t)) return 'synergy';
  if (/(변수|날씨|돌발|조건)/.test(t)) return 'variable';
  if (/(상대|입장|오해|기분)/.test(t)) return 'perspective';
  if (/(나중|시간|후회|미래)/.test(t)) return 'timeline';
  return null;
}

function summarizeSnippet(text: string): string {
  const clean = text.trim().replace(/\s+/g, ' ');
  return clean.length > 26 ? `${clean.slice(0, 26)}…` : clean;
}

function buildTakeaway(title: string, notes: SummaryPoints): string {
  const parts = [
    notes.variable ? `변수는 '${summarizeSnippet(notes.variable)}'로 잡고` : '',
    notes.mitigation ? `대책으로 '${summarizeSnippet(notes.mitigation)}' 챙겼어` : '',
    notes.perspective ? `상대 시점 '${summarizeSnippet(notes.perspective)}'까지 고려 완료` : '',
    notes.synergy ? `복합 관점('${summarizeSnippet(notes.synergy)}') 확인` : '',
    notes.timeline ? `시간축('${summarizeSnippet(notes.timeline)}') 점검 완료` : '',
  ].filter(Boolean);

  if (parts.length === 0) {
    return `'${title}' 핵심 포인트만 깔끔하게 챙겼어.`;
  }
  return parts.join(', ') + '.';
}

function createSummaryCard(session: ActiveTopicSession): SummaryCard {
  return {
    id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: session.topicTitle,
    relation: session.relation,
    weight: session.weight,
    whenLabel: session.whenLabel,
    points: { ...session.notes },
    takeaway: buildTakeaway(session.topicTitle, session.notes),
    createdAt: new Date().toISOString(),
  };
}

function nowIso(): string {
  return new Date().toISOString();
}

function msgId(): string {
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function runLocalChatTurn(params: {
  userText: string;
  activeTopic: ActiveTopicSession | null;
  lensCounts: Record<LensType, number>;
}): EngineTurnOutput {
  const text = params.userText.trim();
  const { activeTopic, lensCounts } = params;

  // Case 1: User wants to continue 1 extra lens on an already-completed topic
  if (
    activeTopic &&
    activeTopic.completed &&
    /(하나만 더|더 파|더 짚|단점|장점|변수|상대|나중)/.test(text)
  ) {
    const used = new Set(Object.keys(activeTopic.notes) as LensType[]);
    const requested = detectExplicitLensRequest(text);
    const nextLens =
      (requested && !used.has(requested) ? requested : null) ??
      LENS_ORDER.find((l) => !used.has(l)) ??
      'mitigation';

    const reopened: ActiveTopicSession = {
      ...activeTopic,
      completed: false,
      askedLens: nextLens,
      plannedLenses: [...activeTopic.plannedLenses, nextLens],
      currentStepIndex: activeTopic.plannedLenses.length,
    };

    return {
      assistantMessage: {
        id: msgId(),
        role: 'assistant',
        text: `좋아! '${activeTopic.topicTitle}'에서 딱 하나만 더 짚어볼까?\n${buildContextualQuestion(
          nextLens,
          activeTopic.topicTitle,
          activeTopic.relation
        )}`,
        timestamp: nowIso(),
        lens: nextLens,
        hookPhrase: LENS_META[nextLens].hookPhrase,
        quickReplies: buildContextualQuickReplies(
          nextLens,
          activeTopic.topicTitle,
          activeTopic.relation,
          true
        ),
        engineSource: 'local',
      },
      nextActiveTopic: reopened,
    };
  }

  // Case 2: Ongoing active topic (user is answering or wrapping up)
  if (activeTopic && !activeTopic.completed && activeTopic.askedLens) {
    if (isWrapUpIntent(text)) {
      const finished: ActiveTopicSession = { ...activeTopic, completed: true };
      const card = createSummaryCard(finished);
      const celeb =
        WRAP_UP_CELEBRATIONS[Math.floor(Math.random() * WRAP_UP_CELEBRATIONS.length)];
      return {
        assistantMessage: {
          id: msgId(),
          role: 'assistant',
          text: celeb,
          timestamp: nowIso(),
          lens: 'complete',
          hookPhrase: '잘해씸니다!',
          summaryCardId: card.id,
          quickReplies: ['하나만 더 짚어볼까?', '새 주제로 대화하기'],
          engineSource: 'local',
        },
        nextActiveTopic: finished,
        newCard: card,
      };
    }

    const answeredLens = activeTopic.askedLens;
    const updatedNotes: SummaryPoints = {
      ...activeTopic.notes,
      [answeredLens]: text,
    };
    const nextIndex = activeTopic.currentStepIndex + 1;
    const nextTurnCount = activeTopic.turnCount + 1;

    // More planned lenses remain -> ask the next lens cleanly
    if (nextIndex < activeTopic.plannedLenses.length) {
      const nextLens = activeTopic.plannedLenses[nextIndex];
      const nextSession: ActiveTopicSession = {
        ...activeTopic,
        notes: updatedNotes,
        currentStepIndex: nextIndex,
        askedLens: nextLens,
        turnCount: nextTurnCount,
      };

      const ack = `오, “${summarizeSnippet(text)}” 좋네!\n`;
      const question = buildContextualQuestion(
        nextLens,
        activeTopic.topicTitle,
        activeTopic.relation
      );

      return {
        assistantMessage: {
          id: msgId(),
          role: 'assistant',
          text: `${ack}${question}`,
          timestamp: nowIso(),
          lens: nextLens,
          hookPhrase: LENS_META[nextLens].hookPhrase,
          quickReplies: buildContextualQuickReplies(
            nextLens,
            activeTopic.topicTitle,
            activeTopic.relation,
            true
          ),
          engineSource: 'local',
        },
        nextActiveTopic: nextSession,
        incrementedLens: answeredLens,
      };
    }

    // All planned lenses finished -> Celebrate with 잘해씸니다! + Summary Card
    const completedSession: ActiveTopicSession = {
      ...activeTopic,
      notes: updatedNotes,
      currentStepIndex: nextIndex,
      askedLens: null,
      completed: true,
      turnCount: nextTurnCount,
    };
    const card = createSummaryCard(completedSession);
    const celeb =
      WRAP_UP_CELEBRATIONS[Math.floor(Math.random() * WRAP_UP_CELEBRATIONS.length)];

    return {
      assistantMessage: {
        id: msgId(),
        role: 'assistant',
        text: celeb,
        timestamp: nowIso(),
        lens: 'complete',
        hookPhrase: '잘해씸니다!',
        summaryCardId: card.id,
        quickReplies: ['하나만 더 짚어볼까?', '새 주제로 대화하기'],
        engineSource: 'local',
      },
      nextActiveTopic: completedSession,
      newCard: card,
      incrementedLens: answeredLens,
    };
  }

  // Case 3: Start a fresh topic (either activeTopic is null or already completed)
  const relation = detectRelation(text);
  const schedule = extractSchedule(text);
  const weight = assessTopicWeight(text, relation, Boolean(schedule));
  const plannedLenses = planLensSequence(
    text,
    relation,
    weight,
    Boolean(schedule),
    lensCounts
  );
  const firstLens = plannedLenses[0];
  const topicTitle = schedule ? schedule.title : summarizeSnippet(text);

  let newSchedule: ScheduleEntry | undefined;
  let scheduleBadge: string | undefined;
  if (schedule) {
    newSchedule = {
      id: `sch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: schedule.title,
      whenLabel: schedule.whenLabel,
      relation,
      done: false,
      createdAt: nowIso(),
    };
    scheduleBadge = `📅 일정 자동 저장: ${schedule.whenLabel}`;
  }

  const session: ActiveTopicSession = {
    id: `topic-${Date.now()}`,
    topicTitle,
    relation,
    weight,
    whenLabel: schedule?.whenLabel,
    plannedLenses,
    currentStepIndex: 0,
    askedLens: firstLens,
    notes: {},
    completed: false,
    turnCount: 1,
  };

  const weightIntro =
    weight === 'light'
      ? '요건 가볍게 딱 하나만 챙기고 끝내자!\n'
      : weight === 'heavy'
        ? '묵직한 고민이네! 서두르지 말고 3~4가지만 찬찬히 같이 짚어보자.\n'
        : schedule
          ? '일정은 서랍에 먼저 챙겨뒀어!\n'
          : '';

  const question = buildContextualQuestion(firstLens, text, relation);

  return {
    assistantMessage: {
      id: msgId(),
      role: 'assistant',
      text: `${weightIntro}${question}`,
      timestamp: nowIso(),
      lens: firstLens,
      hookPhrase: LENS_META[firstLens].hookPhrase,
      quickReplies: buildContextualQuickReplies(firstLens, text, relation, false),
      scheduleBadge,
      engineSource: 'local',
    },
    nextActiveTopic: session,
    newSchedule,
  };
}
