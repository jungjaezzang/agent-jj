import {
  STARTER_CHIPS,
  WRAP_UP_CELEBRATIONS,
  buildContextualQuestion,
  buildContextualQuickReplies,
  buildHowToStartGuide,
  detectTopicDomain,
} from '../data/nudgeLibrary';
import { LENS_META, LENS_ORDER } from '../types';
import type {
  ActiveTopicSession,
  EngineTurnOutput,
  LensType,
  RelationTag,
  ScheduleEntry,
  SubFocusAngle,
  SummaryCard,
  SummaryPoints,
  TopicDomain,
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

function stripLeadingGreeting(text: string): string {
  return text
    .trim()
    .replace(
      /^(?:(?:안녕(?:하세요|하세여|하십니까)?|하이|헬로|반가워(?:요)?|정재비서야?|비서야?|저기(?:요)?|있잖아(?:요)?)[.!?,~\s]*)+/,
      ''
    )
    .trim();
}

function isStandaloneGreeting(text: string): boolean {
  const cleaned = text
    .trim()
    .replace(/[.!?,~\s]+/g, ' ')
    .replace(/(정재비서|비서)(야|님)?/g, '')
    .trim();
  if (!cleaned) return true;
  return /^(안녕|안녕하세요|안녕하세여|하이|헬로|반가워|반가워요|뭐해|뭐하니|잘\s?지냈어|테스트|test|hi|hello|고마워|고맙다|감사|감사해|감사합니다|오케이|알겠어|응|네|좋아|굿|잘\s?가|바이)$/i.test(
    cleaned
  );
}

function buildCleanTopicTitle(rawText: string, scheduleTitle?: string): string {
  if (scheduleTitle) return scheduleTitle;
  const stripped = stripLeadingGreeting(rawText) || rawText.trim();
  const concise = stripped
    .replace(
      /[을를]?\s*준비\s?(?:중인데|중이야|하려는데|하고\s?있는데)?\s*(?:뭐부터|어떻게).*$/i,
      ' 준비'
    )
    .replace(
      /\s*(?:뭐부터\s?(?:하지|해야\s?해|정해야\s?하지|시작하지)\??|어떻게\s?(?:준비|시작)?하지\??)$/i,
      ''
    )
    .trim();
  const base = concise || stripped;
  return base.length > 36 ? `${base.slice(0, 36)}…` : base;
}

export function extractSchedule(
  text: string
): { title: string; whenLabel: string } | undefined {
  const timeMatch = text.match(
    /(오늘(?!만)|내일|모레|이번\s?주말|다음\s?주말|주말|이번\s?주|다음\s?주|월요일|화요일|수요일|목요일|금요일|토요일|일요일|\d{1,2}월\s?\d{1,2}일)\s*(오전|오후|저녁|아침|점심|밤)?\s*(\d{1,2}\s?시(?:\s?\d{1,2}\s?분|\s?반)?|\d{1,2}:\d{2})?|(오전|오후|저녁|아침|점심|밤)\s*(\d{1,2}\s?시(?:\s?\d{1,2}\s?분|\s?반)?|\d{1,2}:\d{2})?|(\d{1,2}\s?시(?:\s?\d{1,2}\s?분|\s?반)?|\d{1,2}:\d{2})/
  );

  const dayPart = timeMatch?.[1]?.trim() ?? '';
  const periodPart = (timeMatch?.[2] ?? timeMatch?.[4])?.trim() ?? '';
  const clockPart = (timeMatch?.[3] ?? timeMatch?.[5] ?? timeMatch?.[6])?.trim() ?? '';
  const whenLabel = [dayPart, periodPart, clockPart].filter(Boolean).join(' ').trim();

  const hasScheduleCue =
    /(회의|약속|데이트|피크닉|예약|치과|병원|진료|검진|마감|발표|미팅|출근|만나|식사|기념일|생일|면접|시험|수업|모임|출장|회식)/.test(
      text
    );

  const isPlanningOrHypothetical =
    /(준비\s?중|뭐부터|할까|갈까|살까|옮길까|고민|생각\s?중|계획|어떻게\s?(준비|시작|해|해야)|추천|알려\s?줘)/.test(
      text
    );

  const isPromoOnly = /(할인|세일|특가)/.test(text) && !hasScheduleCue;

  const hasExplicitDatedSchedule =
    Boolean(whenLabel) &&
    (hasScheduleCue || Boolean(clockPart)) &&
    !isPromoOnly &&
    !(isPlanningOrHypothetical && !dayPart && !clockPart);

  const hasConcreteBookingOrDeadline =
    /(예약했|예약\s?잡|치과\s?예약|병원\s?예약|마감일|오늘까지)/.test(text) &&
    !isPlanningOrHypothetical;

  if (!hasExplicitDatedSchedule && !hasConcreteBookingOrDeadline) {
    return undefined;
  }

  const stripped = stripLeadingGreeting(text) || text.trim();
  const cleanTitle = stripped.slice(0, 40) + (stripped.length > 40 ? '…' : '');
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
    /(피크닉|데이트|여행|해외\s?여행|회의|제안|거절|사과|부탁|서운|옮길|살까|고민|할인|장비|비싼|걱정|연기|말해야|질러|바꿀까|갈까|선택|비교|선물|기념일|면접|시험|공부|구독|연락|답장|준비|뭐부터)/;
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
  lensCounts: Record<LensType, number>,
  domain?: TopicDomain,
  isHowToStart?: boolean
): LensType[] {
  const t = text.toLowerCase();
  const scores: Record<LensType, number> = {
    variable: 0,
    synergy: 0,
    mitigation: 0,
    perspective: 0,
    timeline: 0,
  };

  if (domain === 'overseas_travel') {
    scores.variable += 4.0;
    scores.synergy += 2.5;
    scores.mitigation += 2.2;
  }

  if (
    hasSchedule ||
    /(비|날씨|야외|피크닉|여행|예약|일정|마감|면접|시험|선물|이사|계약)/.test(t)
  ) {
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

  const minCount = Math.min(...LENS_ORDER.map((l) => lensCounts[l] ?? 0));
  for (const lens of LENS_ORDER) {
    if ((lensCounts[lens] ?? 0) === minCount) {
      scores[lens] += 0.7;
    }
  }

  const ordered = [...LENS_ORDER].sort((a, b) => scores[b] - scores[a]);
  const targetCount = weight === 'light' ? 1 : weight === 'medium' ? 2 : 4;
  if (isHowToStart && ordered[0] !== 'variable') {
    const prioritized: LensType[] = [
      'variable',
      ...ordered.filter((l) => l !== 'variable'),
    ];
    return prioritized.slice(0, targetCount);
  }
  return ordered.slice(0, targetCount);
}

type ActiveTurnIntent =
  | 'wrap_up'
  | 'frustration'
  | 'switch_topic'
  | 'skip_step'
  | 'pushback_or_redirect'
  | 'help_or_unsure'
  | 'answer';

function isWrapUpIntent(text: string): boolean {
  const t = text.trim();
  return /^(여기서 정리 끝내기|여기까지|정리해\s?줘|정리 끝|끝|됐어|충분해|고마워|오케이 끝|마무리)/.test(
    t
  );
}

function isFrustrationIntent(text: string): boolean {
  return /(못\s?알아듣|못\s?알아들|안\s?들려|동문서답|딴\s?소리|헛소리|무슨\s?소리|뭐라는|말이\s?안\s?통|이해\s?못|바보|멍청|답답|이상한\s?말|내\s?말을\s?못|못\s?이해|헛다리)/.test(
    text
  );
}

function isTopicSwitchIntent(text: string): boolean {
  return /^(다른\s?얘기|딴\s?얘기|새\s?주제|주제\s?바꿀|그건\s?됐고|이건\s?취소)/.test(
    text.trim()
  );
}

function isSkipStepIntent(text: string): boolean {
  return /^(일단 넘어가고 다음 짚기|일단 넘어가|다음 거 짚어줘|다음으로 넘어가)$/.test(
    text.trim()
  );
}

function isPushbackOrRedirect(text: string): boolean {
  const t = text.trim();
  return (
    /(?:부터\s*(?:정해|정할|해야|잡아|잡을|생각|봐야|볼|골라|확인|체크|알아|알고|시작)|먼저\s*(?:정해|정할|해야|아니|아냐|잡아|봐야|골라)|(?:되는\s?|하는\s?)?거\s*아냐\??$|(?:되는\s?|하는\s?)?거\s*아니야\??$|그게\s?아니라|그거보다|그것보다|말고\s+.*부터)/.test(
      t
    ) && !/(정해\s?뒀어|잡아\s?뒀어|골랐어|확인했어|정했어)/.test(t)
  );
}

function isHelpOrUnsureIntent(text: string): boolean {
  const t = text.trim();
  if (t.length > 45) return false;
  if (
    /(정했어|갈래|할게|맞춰|변경|확보|고정|포기|진행|추진|전환|가능해|예외|설명|제시|물어볼)/.test(
      t
    )
  ) {
    return false;
  }
  return /(잘\s?모르겠|모르겠어|모르겠네|막막|뭐부터|뭘\s?해야|어떻게\s?(정해|해야|할지|하냐|하지|준비|고르)|추천해\s?줘|추천\s?좀|알려\s?줘|기준\s?잡아|아직\s?(못\s?정|모르|안\s?정|고민\s?중|시기도\s?못|감이\s?안)|글쎄|좁혀보고\s?싶)/.test(
    t
  );
}

function classifyActiveTurnIntent(text: string): ActiveTurnIntent {
  if (isWrapUpIntent(text)) return 'wrap_up';
  if (isFrustrationIntent(text)) return 'frustration';
  if (isTopicSwitchIntent(text)) return 'switch_topic';
  if (isSkipStepIntent(text)) return 'skip_step';
  if (isPushbackOrRedirect(text)) return 'pushback_or_redirect';
  if (isHelpOrUnsureIntent(text)) return 'help_or_unsure';
  return 'answer';
}

function detectSubFocusAngle(text: string): SubFocusAngle {
  if (/(언제|시기|날짜|일정|기간|며칠|휴가|계절)/.test(text)) return 'when';
  if (/(예산|돈|비용|얼마|가격|경비)/.test(text)) return 'budget';
  if (/(어디|장소|나라|도시|목적지|여행지)/.test(text)) return 'where';
  if (/(누구|같이|혼자|동행|상대|사람)/.test(text)) return 'who';
  return 'general';
}

function buildPushbackReply(
  angle: SubFocusAngle,
  domain?: TopicDomain
): { reply: string; quickReplies: string[] } {
  const isOverseas = domain === 'overseas_travel';
  if (angle === 'when') {
    return {
      reply:
        '맞아, 네 말이 정확해! 언제 갈지 시기랑 기간이 먼저 잡혀야 예산·항공권·변수도 다 정리되지.\n대략 언제로 보고 있고, 며칠 정도 뺄 수 있어?',
      quickReplies: isOverseas
        ? ['연휴·주말 끼고 3~4일 정도', '일주일 이상 여유 있게 갈래', '아직 시기도 못 정했어']
        : ['이번 주 안에 바로 잡을래', '이번 달 안쪽으로 여유 있게', '아직 정확한 날짜는 못 정했어'],
    };
  }
  if (angle === 'budget') {
    return {
      reply:
        '맞아, 예산 상한선부터 딱 잡는 게 훨씬 똑똑하지! 예산이 정해지면 선택지가 확 좁혀지거든.\n총 얼마 선까지 생각하고 있어?',
      quickReplies: isOverseas
        ? ['100만원 안팎 가성비 여행', '150~250만원 정도 적당히', '아직 예산 감이 잘 안 잡혀']
        : ['최대한 비용 아끼는 선에서', '퀄리티 우선이라 예산 넉넉해', '아직 예산 기준이 안 섰어'],
    };
  }
  if (angle === 'where') {
    return {
      reply:
        '맞아, 어디로 갈지 방향부터 잡아야 이동시간이랑 준비물이 딱 나오지!\n휴양·맛집·관광 중에 어떤 분위기가 끌려? 떠올린 후보 있어?',
      quickReplies: isOverseas
        ? ['가까운 일본·대만·동남아', '장거리 유럽·미주 생각 중', '쉬기 좋은 휴양지 추천해줘']
        : ['집·회사 가까운 곳 위주로', '조금 멀어도 분위기 좋은 곳', '장소 후보를 아직 못 골랐어'],
    };
  }
  if (angle === 'who') {
    return {
      reply:
        '맞아, 누구랑 함께하느냐에 따라 예산·동선·기준이 완전히 달라지지!\n혼자 진행하는 거야, 아니면 같이 맞추는 사람이 있어?',
      quickReplies: [
        '혼자 자유롭게 진행할래',
        '연인·친구랑 둘이 맞춰야 해',
        '가족·동료 여럿이 같이 해',
      ],
    };
  }
  return {
    reply:
      '맞아, 네 말대로 그걸 먼저 짚고 넘어가는 게 순서가 딱 맞네!\n그 기준으로 지금 머릿속에 떠오르는 조건이나 후보가 뭐야?',
    quickReplies: [
      '기간·마감부터 먼저 고정할게',
      '예산·비용 한도부터 정할게',
      '이건 아직 결정이 막막해',
    ],
  };
}

function buildHelpNudgeReply(params: {
  domain?: TopicDomain;
  subFocus?: SubFocusAngle;
  askedLens: LensType;
  helpCount: number;
}): { reply: string; quickReplies: string[] } {
  const { domain, subFocus, askedLens, helpCount } = params;
  const allowSkip = helpCount >= 1;

  if (domain === 'overseas_travel') {
    if (subFocus === 'budget') {
      const chips = ['100만원 안쪽 근교로 가안 잡을게', '200만원 전후로 여유 둘게'];
      if (allowSkip) chips.push('일단 넘어가고 다음 짚기');
      return {
        reply:
          '예산 감이 안 오면 기준선만 세워보자!\n항공·숙박 기본비에 현지 식비까지 더하면 근교 3~4일은 보통 70~120만 원 선, 장거리는 250만 원+ 정도야.\n어느 구간이 제일 마음 편해?',
        quickReplies: chips,
      };
    }
    if (subFocus === 'where') {
      const chips = ['휴양·먹방 위주 근교로 갈래', '도심 감성·관광 위주로 볼래'];
      if (allowSkip) chips.push('일단 넘어가고 다음 짚기');
      return {
        reply:
          '휴양·먹방·관광 중에 딱 1개만 고르면 바로 좁혀져!\n• 4시간 이내 휴양/먹방 → 다낭·발리·오키나와·후쿠오카\n• 도심 쇼핑/감성 산책 → 도쿄·타이베이·싱가포르\n어느 쪽 분위기가 제일 끌려?',
        quickReplies: chips,
      };
    }
    if (askedLens === 'variable' || subFocus === 'when') {
      const chips = [
        '가안으로 연휴·주말 3~4일 잡을게',
        '비수기 5~6일 정도로 생각해 둘래',
      ];
      if (allowSkip) chips.push('일단 넘어가고 다음 짚기');
      return {
        reply:
          '괜찮아! 시기부터 막막하면 딱 3가지 기준만 놓고 골라봐:\n① 연차 아끼고 싶으면 → 금~일/연휴 3~4일\n② 항공권 가성비 노리면 → 비수기(3~4월·10~11월)\n③ 넉넉히 쉬고 싶으면 → 일주일 휴가\n일단 마음 편한 가안 하나만 찍어볼까?',
        quickReplies: chips,
      };
    }
  }

  const chips = ['가안으로 기간·조건 하나만 정할게', '우선 가장 무난한 기본안으로 갈래'];
  if (allowSkip) chips.push('일단 넘어가고 다음 짚기');
  return {
    reply:
      '지금 당장 완벽하게 안 정해도 돼!\n선택지를 딱 2개로만 좁혀서 가안 하나를 잡아두면 다음 판단이 훨씬 쉬워지거든. 지금 제일 끌리는 가안은 뭐야?',
    quickReplies: chips,
  };
}

function buildSmartAck(
  lens: LensType,
  answerText: string,
  subFocus?: SubFocusAngle
): string {
  if (
    subFocus === 'when' ||
    /(\d+일|주말|연휴|개월|내일|오늘|주\s?\d|일주일|3~4일|5~6일)/.test(answerText)
  ) {
    return '좋아, 시기·기간이 딱 잡히니까 이제 그림이 선명해지네!\n';
  }
  if (
    subFocus === 'budget' ||
    /(\d+만|\d+원|예산|가성비|아끼|상한)/.test(answerText)
  ) {
    return '딱 좋아! 예산 선을 정해두면 불필요한 고민이 확 줄어들지.\n';
  }
  if (lens === 'variable') {
    return '오, 고정 조건이랑 대안 기준을 야무지게 잘 잡았네!\n';
  }
  if (lens === 'synergy') {
    return '핵심 포인트랑 얻고 싶은 방향이 아주 명확해졌어!\n';
  }
  if (lens === 'mitigation') {
    return '좋아, 막을 수 있는 리스크까지 먼저 방어막 쳤네!\n';
  }
  if (lens === 'perspective') {
    return '상대 입장까지 미리 헤아린 거 진짜 센스 있네!\n';
  }
  return '지금 기분만이 아니라 뒤 여파까지 잘 짚었어!\n';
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
    return `'${title}' 대화 흐름을 가볍게 정리했어. 필요할 때 언제든 이어서 짚자!`;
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

  // Case 0: Standalone greeting or empty small-talk when no open active topic
  if ((!activeTopic || activeTopic.completed) && isStandaloneGreeting(text)) {
    return {
      assistantMessage: {
        id: msgId(),
        role: 'assistant',
        text: '안녕! 지금 머릿속에 걸리는 일정이나 결정할 일 있어? 카톡하듯 편하게 던져봐!',
        timestamp: nowIso(),
        quickReplies: STARTER_CHIPS.slice(0, 3),
        engineSource: 'local',
      },
      nextActiveTopic: activeTopic,
    };
  }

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
      subFocus: undefined,
      helpCount: 0,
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
          activeTopic.relation,
          activeTopic.domain
        )}`,
        timestamp: nowIso(),
        lens: nextLens,
        hookPhrase: LENS_META[nextLens].hookPhrase,
        quickReplies: buildContextualQuickReplies(
          nextLens,
          activeTopic.topicTitle,
          activeTopic.relation,
          true,
          activeTopic.domain
        ),
        engineSource: 'local',
      },
      nextActiveTopic: reopened,
    };
  }

  // Case 2: Ongoing active topic (handle pushback, frustration, help, wrap-up, or genuine answer)
  if (activeTopic && !activeTopic.completed && activeTopic.askedLens) {
    const intent = classifyActiveTurnIntent(text);

    if (intent === 'wrap_up') {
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

    if (intent === 'frustration') {
      const steeringReplies =
        activeTopic.domain === 'overseas_travel'
          ? [
              '시기·기간부터 정할래',
              '예산부터 잡아볼래',
              '어디 갈지부터 정할래',
              '새 주제로 대화하기',
            ]
          : ['시기·일정부터 정할래', '예산·조건부터 잡을래', '새 주제로 대화하기'];

      return {
        assistantMessage: {
          id: msgId(),
          role: 'assistant',
          text: `앗, 미안! 방금 내가 맥락을 엉뚱하게 짚었네 😅\n지금은 가벼운 오프라인 모드로 돌고 있어서 자유로운 흐름을 가끔 놓칠 때가 있어. '${activeTopic.topicTitle}'에서 지금 제일 먼저 정리하고 싶은 핵심 한 가지만 짧게 말해줄래?`,
          timestamp: nowIso(),
          quickReplies: steeringReplies,
          engineSource: 'local',
        },
        nextActiveTopic: {
          ...activeTopic,
          turnCount: activeTopic.turnCount + 1,
        },
      };
    }

    if (intent === 'switch_topic') {
      return {
        assistantMessage: {
          id: msgId(),
          role: 'assistant',
          text: '오케이! 이전 주제는 잠시 접어둘게. 새로 정리하고 싶은 일정이나 고민 편하게 말해봐!',
          timestamp: nowIso(),
          quickReplies: STARTER_CHIPS.slice(0, 2),
          engineSource: 'local',
        },
        nextActiveTopic: null,
      };
    }

    if (intent === 'pushback_or_redirect') {
      const angle = detectSubFocusAngle(text);
      const { reply, quickReplies } = buildPushbackReply(angle, activeTopic.domain);
      return {
        assistantMessage: {
          id: msgId(),
          role: 'assistant',
          text: reply,
          timestamp: nowIso(),
          lens: activeTopic.askedLens,
          hookPhrase: LENS_META[activeTopic.askedLens].hookPhrase,
          quickReplies,
          engineSource: 'local',
        },
        nextActiveTopic: {
          ...activeTopic,
          subFocus: angle,
          helpCount: 0,
          turnCount: activeTopic.turnCount + 1,
        },
      };
    }

    if (intent === 'help_or_unsure') {
      const currentHelpCount = activeTopic.helpCount ?? 0;
      const { reply, quickReplies } = buildHelpNudgeReply({
        domain: activeTopic.domain,
        subFocus: activeTopic.subFocus,
        askedLens: activeTopic.askedLens,
        helpCount: currentHelpCount,
      });

      return {
        assistantMessage: {
          id: msgId(),
          role: 'assistant',
          text: reply,
          timestamp: nowIso(),
          lens: activeTopic.askedLens,
          hookPhrase: LENS_META[activeTopic.askedLens].hookPhrase,
          quickReplies,
          engineSource: 'local',
        },
        nextActiveTopic: {
          ...activeTopic,
          helpCount: currentHelpCount + 1,
          turnCount: activeTopic.turnCount + 1,
        },
      };
    }

    const answeredLens = activeTopic.askedLens;
    const noteText = intent === 'skip_step' ? '추후 확정 (가안 보류)' : text;
    const updatedNotes: SummaryPoints = {
      ...activeTopic.notes,
      [answeredLens]: noteText,
    };
    const nextIndex = activeTopic.currentStepIndex + 1;
    const nextTurnCount = activeTopic.turnCount + 1;

    if (nextIndex < activeTopic.plannedLenses.length) {
      const nextLens = activeTopic.plannedLenses[nextIndex];
      const nextSession: ActiveTopicSession = {
        ...activeTopic,
        notes: updatedNotes,
        subFocus: undefined,
        helpCount: 0,
        currentStepIndex: nextIndex,
        askedLens: nextLens,
        turnCount: nextTurnCount,
      };

      const ack =
        intent === 'skip_step'
          ? '오케이, 요건 가안으로 두고 다음 포인트 짚자!\n'
          : buildSmartAck(answeredLens, text, activeTopic.subFocus);
      const question = buildContextualQuestion(
        nextLens,
        activeTopic.topicTitle,
        activeTopic.relation,
        activeTopic.domain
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
            true,
            activeTopic.domain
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
      subFocus: undefined,
      helpCount: 0,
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
  const cleanText = stripLeadingGreeting(text) || text;
  const relation = detectRelation(cleanText);
  const domain = detectTopicDomain(cleanText);
  const schedule = extractSchedule(text);
  const weight = assessTopicWeight(cleanText, relation, Boolean(schedule));
  const isHowToStart =
    /(뭐부터|어떻게\s?(준비|시작|해|하냐|하지)|준비\s?중|순서|체크리스트|알려\s?줘|추천해\s?줘|막막)/.test(
      cleanText
    );
  const plannedLenses = planLensSequence(
    cleanText,
    relation,
    weight,
    Boolean(schedule),
    lensCounts,
    domain,
    isHowToStart
  );
  const firstLens = plannedLenses[0];
  const topicTitle = buildCleanTopicTitle(text, schedule?.title);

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
    domain,
    helpCount: 0,
    plannedLenses,
    currentStepIndex: 0,
    askedLens: firstLens,
    notes: {},
    completed: false,
    turnCount: 1,
  };

  if (isHowToStart) {
    const startPack = buildHowToStartGuide(domain, topicTitle);
    const introPrefix = schedule ? '일정은 서랍에 먼저 챙겨뒀어!\n' : '';
    return {
      assistantMessage: {
        id: msgId(),
        role: 'assistant',
        text: `${introPrefix}${startPack.guide}\n\n${startPack.question}`,
        timestamp: nowIso(),
        lens: firstLens,
        hookPhrase: LENS_META[firstLens].hookPhrase,
        quickReplies: startPack.quickReplies,
        scheduleBadge,
        engineSource: 'local',
      },
      nextActiveTopic: session,
      newSchedule,
    };
  }

  const weightIntro =
    weight === 'light'
      ? '요건 가볍게 딱 하나만 챙기고 끝내자!\n'
      : weight === 'heavy'
        ? '묵직한 고민이네! 서두르지 말고 3~4가지만 찬찬히 같이 짚어보자.\n'
        : schedule
          ? '일정은 서랍에 먼저 챙겨뒀어!\n'
          : '';

  const question = buildContextualQuestion(firstLens, cleanText, relation, domain);

  return {
    assistantMessage: {
      id: msgId(),
      role: 'assistant',
      text: `${weightIntro}${question}`,
      timestamp: nowIso(),
      lens: firstLens,
      hookPhrase: LENS_META[firstLens].hookPhrase,
      quickReplies: buildContextualQuickReplies(
        firstLens,
        cleanText,
        relation,
        false,
        domain
      ),
      scheduleBadge,
      engineSource: 'local',
    },
    nextActiveTopic: session,
    newSchedule,
  };
}
