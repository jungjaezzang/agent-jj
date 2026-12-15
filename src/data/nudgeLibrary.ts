import type { LensType, RelationTag, TopicDomain } from '../types';

export type { TopicDomain } from '../types';

export const STARTER_CHIPS: string[] = [
  '토요일 연인이랑 한강 피크닉 가는데 비 올까 봐 걱정',
  '해외여행 준비 중인데 뭐부터 정해야 하지?',
  '오후 2시 팀 회의에서 일정 미루자고 말해야 해',
  '오늘만 30% 할인하는 장비 지금 질러도 될까?',
];

export const WELCOME_MESSAGE_TEXT =
  '안녕! 난 정재비서야 😊\n오늘 일정이나 머릿속 고민을 카톡하듯 편하게 던져봐. 고민 무게 보고 꼭 필요한 빈틈만 1~4마디로 짚어줄게!';

export const WRAP_UP_CELEBRATIONS: string[] = [
  '이 정도면 빈틈 없네! 카드 한 장으로 깔끔하게 정리해 뒀어.',
  '방어막까지 야무지게 쳤네! 이제 실전에서도 여유롭겠다.',
  '변수랑 대책까지 다 훑었네. 요 카드만 딱 챙겨가면 돼!',
  '생각 정리가 아주 명쾌해졌어. 서랍에도 넣어뒀어!',
];

export function detectTopicDomain(text: string): TopicDomain {
  const t = text.toLowerCase();

  if (
    /(해외\s?여행|유럽|일본\s?여행|동남아|미국\s?여행|태국|베트남|대만|발리|하와이|싱가포르|홍콩|항공권|비행기|여권|출국|비자|환전)/.test(
      t
    )
  ) {
    return 'overseas_travel';
  }
  if (/(치과|병원|진료|검진|예약|미용실)/.test(t)) {
    return 'appointment';
  }
  if (/(피크닉|한강|데이트|캠핑|나들이|야외|날씨|비\s?올|여행)/.test(t)) {
    return 'outing';
  }
  if (
    /(이직|퇴사|취업|면접|연봉|진로|창업|포트폴리오|회사|회의|미팅|마감|발표)/.test(t)
  ) {
    return 'career';
  }
  if (
    /(할인|살까|장비|구매|질러|비싼|구독|쇼핑|노트북|핸드폰|아이폰|갤럭시|가방|시계|자동차)/.test(
      t
    )
  ) {
    return 'purchase';
  }
  if (
    /(헬스|운동|습관|루틴|공부|자격증|시험|수업|독서|다이어트|식단|수면|야근|컨디션)/.test(
      t
    )
  ) {
    return 'study_habit';
  }
  if (/(이사|전세|월세|집|계약|대출|투자|적금|저축|부동산)/.test(t)) {
    return 'finance';
  }
  if (
    /(선물|기념일|생일|거절|사과|부탁|서운|싸웠|연락|답장|고백|이별|연인|남친|여친|친구|가족)/.test(
      t
    )
  ) {
    return 'relationship';
  }
  return 'general';
}

export function buildHowToStartGuide(
  domain: TopicDomain,
  _topicTitle: string
): { guide: string; question: string; quickReplies: string[] } {
  switch (domain) {
    case 'overseas_travel':
      return {
        guide:
          '해외여행은 순서만 잘 잡으면 절반은 끝나! 보통 ① 시기·기간 → ② 예산·동행 → ③ 목적지·항공권·여권 순으로 잡는 게 제일 안 꼬여.',
        question:
          '먼저 못 바꾸는 고정 조건부터 딱 정해볼까? 대략 언제쯤, 며칠 정도 뺄 수 있어?',
        quickReplies: [
          '연휴·주말 끼고 3~4일 정도',
          '일주일 정도 여유 있게 갈 생각',
          '아직 시기도 못 정했어',
        ],
      };
    case 'outing':
      return {
        guide:
          '나들이나 여행 계획은 ① 날짜·이동 동선 → ② 동행 취향·식사 → ③ 날씨·대기 플랜B 순으로 잡으면 헛걸음 안 해.',
        question: '먼저 날짜랑 대략적인 동선·시간대부터 정해볼까? 언제로 보고 있어?',
        quickReplies: [
          '이번 주말 하루 코스로 보고 있어',
          '1박 2일 정도로 가고 싶어',
          '아직 날짜랑 지역 고민 중이야',
        ],
      };
    case 'career':
      return {
        guide:
          '일·커리어 준비는 ① 절대 포기 못 할 기준(연봉·워라밸·직무) → ② 현재 가진 카드 정리 → ③ 데드라인·대안 순으로 잡는 게 정석이야.',
        question: '먼저 제일 우선으로 고정할 기준 1가지만 고르면 뭐야?',
        quickReplies: [
          '연봉·보상 조건이 최우선이야',
          '워라밸·근무 환경이 더 중요해',
          '커리어 성장·직무 전환이 핵심이야',
        ],
      };
    case 'purchase':
      return {
        guide:
          '큰 소비나 장비 구매는 ① 진짜 필요한 사용 빈도 → ② 예산 상한선 → ③ 대안·중고 방어선 순서로 따져야 후회 없어.',
        question: '먼저 이번 구매에 쓸 최대 예산 상한선이나 사용 횟수 기준부터 잡아볼까?',
        quickReplies: [
          '예산 상한선부터 딱 정할래',
          '일주일에 몇 번 쓸지 따져볼래',
          '다른 대체 모델이랑 비교 중이야',
        ],
      };
    case 'study_habit':
      return {
        guide:
          '운동·공부 루틴은 의욕만 앞세우면 3일 만에 지치거든. ① 주 몇 회·시간 고정 → ② 피곤한 날 최소 기준 → ③ 방해 요인 제거 순이 제일 오래 가!',
        question: '먼저 일주일에 현실적으로 뺄 수 있는 요일·시간대부터 고정해 볼까?',
        quickReplies: [
          '평일 퇴근 후 주 3회 정도',
          '주말 포함 매일 30분씩',
          '아직 일정이 불규칙해서 고민이야',
        ],
      };
    case 'finance':
      return {
        guide:
          '이사·계약·돈 문제는 ① 절대 못 넘길 금액·기간 상한 → ② 필수 조건 vs 타협 조건 분리 → ③ 해지·위약금 리스크 확인 순이 안전해.',
        question: '먼저 이번 건에서 절대 넘기면 안 되는 금액이나 날짜 마지노선부터 정해둘까?',
        quickReplies: [
          '최대 금액 한도부터 정할래',
          '이사·계약 마감 날짜가 급해',
          '조건 우선순위를 아직 못 정했어',
        ],
      };
    case 'relationship':
      return {
        guide:
          '사람과의 약속·소통은 ① 내가 진짜 원하는 결론 → ② 상대가 부담 느낄 포인트 → ③ 대안 선택지 순서로 정리하면 오해 없이 풀려.',
        question: '먼저 이번 상황에서 상대가 꼭 기분 상하지 않았으면 하는 핵심이 뭐야?',
        quickReplies: [
          '내 의사 분명히 전하되 배려 있게',
          '상대 취향·일정부터 맞춰주고 싶어',
          '어떻게 말 꺼낼지부터 막막해',
        ],
      };
    case 'appointment':
      return {
        guide:
          '예약·방문 건은 ① 방문 날짜·시간 확정 → ② 앞뒤 이동 버퍼 → ③ 준비물·비용 체크 순이면 당일 헛걸음 안 해.',
        question: '언제쯤 예약 잡을 생각이고, 앞뒤 일정 여유는 어때?',
        quickReplies: [
          '이번 주 평일 낮에 다녀올래',
          '토요일 오전에 예약 잡으려 해',
          '시간대부터 추천받고 싶어',
        ],
      };
    default:
      return {
        guide:
          '뭐든 막막할 땐 ① 기간·예산 같은 고정 조건 → ② 꼭 챙길 핵심 목표 → ③ 제일 큰 리스크 1개 순서로 쪼개면 바로 풀려!',
        question: '먼저 이번 일에서 언제까지 끝내야 하는지, 시기·조건부터 하나만 정해볼까?',
        quickReplies: [
          '기간·일정부터 먼저 정할래',
          '예산·조건부터 잡아야 해',
          '목표 자체를 아직 고민 중이야',
        ],
      };
  }
}

export function buildContextualQuestion(
  lens: LensType,
  topicTitle: string,
  relation: RelationTag,
  domain?: TopicDomain
): string {
  const lower = topicTitle.toLowerCase();
  const resolvedDomain = domain ?? detectTopicDomain(topicTitle);

  if (resolvedDomain === 'overseas_travel') {
    if (lens === 'variable') {
      return '먼저 시기·기간이랑 대략적인 예산 상한선부터 고정해 둘까? 이게 잡혀야 항공권·목적지가 확 좁혀지거든!';
    }
    if (lens === 'synergy') {
      return '이동 시간이 길면 체력만 깎이잖아~ 이번 여행에서 휴양·맛집·관광 중에 꼭 묶고 싶은 핵심 2가지는 뭐야?';
    }
    if (lens === 'mitigation') {
      return '해외여행은 여권 유효기간(6개월)·항공권 취소 규정·현지 비상 플랜에서 제일 많이 꼬여. 딱 하나 미리 막아둘 리스크 뭐야?';
    }
    if (lens === 'perspective') {
      return '같이 가는 사람(또는 현지 일정)이랑 체력·취향 속도 안 맞을 포인트만 미리 맞춰둘까?';
    }
    return '성수기·항공권 가격은 미룰수록 뛰잖아~ 지금 미리 예매할 것과 나중에 정해도 되는 걸 나눠볼까?';
  }

  if (lens === 'variable') {
    if (
      resolvedDomain === 'outing' &&
      /(비|날씨|야외|피크닉|한강|데이트)/.test(lower)
    ) {
      return '갑자기 비 오거나 웨이팅 길어지면 어떡할래? 바로 틀 수 있는 플랜B 하나만 정해둘까?';
    }
    if (resolvedDomain === 'outing') {
      return '날짜나 이동 동선에서 틀어질 변수 하나만 먼저 막아둘까? 이동 시간·예약 여유는 어때?';
    }
    if (resolvedDomain === 'appointment' || /(치과|병원|예약)/.test(lower)) {
      return '이동 시간이나 대기 밀릴 변수만 딱 막아둘까? 앞뒤 일정 여유 있어?';
    }
    if (/(면접|시험|자격증|수업|발표)/.test(lower)) {
      return '당일 컨디션이나 돌발 질문 변수 하나만 미리 막아둘까? 준비물·시간 버퍼 챙겼어?';
    }
    if (/(선물|기념일|생일)/.test(lower)) {
      return '배송 지연이나 품절 변수 생길 수 있는데, 대체 옵션이나 마감 기한 정해뒀어?';
    }
    if (resolvedDomain === 'finance' || /(이사|계약|이직)/.test(lower)) {
      return '여기서 절대 못 바꾸는 고정 조건이랑, 협상·조절할 수 있는 조건부터 딱 나눠볼까?';
    }
    if (/(회의|미팅|마감|연기)/.test(lower)) {
      return '여기서 못 바꾸는 고정 조건이랑, 앞뒤로 조절할 수 있는 시간·옵션만 딱 나눠볼까?';
    }
    return '이 일에서 예상치 못하게 삐끗할 돌발 변수 하나만 먼저 막아둘까?';
  }

  if (lens === 'synergy') {
    if (
      resolvedDomain === 'study_habit' ||
      /(헬스|운동|습관|루틴|공부|자격증|독서|옮길|이직)/.test(lower)
    ) {
      return '당장 좋아 보이는 장점 말고, 기존 루틴·체력이랑 시너지 날까 부딪힐까?';
    }
    if (
      resolvedDomain === 'purchase' ||
      /(할인|살까|장비|구매|질러|비싼|구독|쇼핑)/.test(lower)
    ) {
      return '싸게 사는 이득 외에 진짜 얻는 게 또 뭐가 있지? 반대로 깎이는 부분(공간·유지비)은 없어?';
    }
    if (/(선물|기념일|생일)/.test(lower)) {
      return '실용성 말고 상대 기분이나 추억 시너지까지 같이 챙기면 뭐가 제일 좋을까?';
    }
    return '장점 하나에만 꽂히면 아쉽지~ 다른 장점 하나랑 붙였을 때 시너지가 날까, 상충될까?';
  }

  if (lens === 'mitigation') {
    if (
      resolvedDomain === 'purchase' ||
      /(할인|살까|비싼|장비|질러|비용|구독|쇼핑)/.test(lower)
    ) {
      return '혹시 사놓고 안 쓰는 단점이 제일 무섭잖아… 딱 하나만 보완 대책이나 철수 기준 세워볼까?';
    }
    if (/(야근|식단|수면|컨디션|다이어트|피곤)/.test(lower)) {
      return '의지력만 믿다가 무너지기 쉽지~ 피곤한 날 바로 쓸 최소 유지 기준(플랜B) 정해둘까?';
    }
    if (resolvedDomain === 'finance' || /(이사|계약|이직)/.test(lower)) {
      return '제일 걸리는 치명적 단점 하나 골라서, 미리 확인하거나 계약 전에 막을 대책 세워보자!';
    }
    return '제일 걸리는 단점 한 가지를 고른다면, 시간·준비 조금 들여서 막을 수 있어? 대책 한 줄만 세워보자!';
  }

  if (lens === 'perspective') {
    if (/(연락|답장|사과|거절|부탁)/.test(lower)) {
      return '이 말 들었을 때 상대 머릿속에 제일 먼저 떠오를 오해나 부담 한 가지는 뭐야?';
    }
    if (relation === 'lover') {
      return '연인 입장에선 이게 설레는 배려일까, 혹시 은근 부담될 포인트가 있을까?';
    }
    if (relation === 'coworker') {
      return '상대가 이 얘기 들었을 때 제일 먼저 걱정할 오해나 부담 한 가지는 뭐야? 대안을 같이 꺼낼까?';
    }
    if (relation === 'friend') {
      return '친구 머릿속에 제일 먼저 떠오를 속마음이나 서운 포인트 하나만 짚어볼까?';
    }
    if (relation === 'family') {
      return '가족끼린 말투 하나에 오해가 생기기 쉽지~ 어떤 첫 마디로 꺼내면 덜 방어적일까?';
    }
    return '혹시 놓친 주변 사람 입장이나 분위기 변수는 없을까?';
  }

  // timeline
  if (resolvedDomain === 'purchase' || /(할인|지름|충동|오늘만|당장|쇼핑|구독)/.test(lower)) {
    return '오늘만 할인이라는 말에 끌린 건 아닐까~ 일주일 뒤 카드값 볼 내가 뭐라고 할까?';
  }
  if (/(야근|수면|식단|컨디션|미루)/.test(lower)) {
    return '오늘 당장은 편해도 일주일 뒤 체력이랑 컨디션에 부메랑으로 오진 않을까?';
  }
  return '지금 기분 말고 일주일·한 달 뒤의 내가 이 선택을 보면 뭐라고 할까?';
}

export function buildContextualQuickReplies(
  lens: LensType,
  topicTitle: string,
  relation: RelationTag,
  canWrapEarly: boolean,
  domain?: TopicDomain
): string[] {
  const lower = topicTitle.toLowerCase();
  const resolvedDomain = domain ?? detectTopicDomain(topicTitle);
  let chips: string[];

  if (resolvedDomain === 'overseas_travel') {
    if (lens === 'variable') {
      chips = [
        '연휴 끼고 3~4일, 예산 100만원 안쪽',
        '일주일 정도, 일정·예산 유연해',
        '목적지 후보부터 같이 좁혀보고 싶어',
      ];
    } else if (lens === 'synergy') {
      chips = [
        '쉬는 휴양 + 로컬 맛집 위주로 갈래',
        '핵심 명소 관광 + 쇼핑까지 알차게!',
        '이동 동선 줄여서 한 도시만 깊게 볼래',
      ];
    } else if (lens === 'mitigation') {
      chips = [
        '여권 만료일·항공권 무료취소 옵션 먼저 확인!',
        '유심·환전·여행자보험 체크리스트 챙길래',
        '체력 안 지치게 하루 1~2개 핵심 일정만 잡을게',
      ];
    } else if (lens === 'perspective') {
      chips = [
        '동행이랑 예산·기상 시간부터 합의할래',
        '혼자 여행이라 자유롭되 안전 동선만 챙길게',
      ];
    } else {
      chips = [
        '항공권·숙소만 먼저 잡고 세부 일정은 천천히',
        '이번 주 안에 나라·날짜까지 확정 지을래',
      ];
    }
    if (canWrapEarly) {
      chips.push('여기서 정리 끝내기');
    }
    return chips;
  }

  if (lens === 'variable') {
    if (
      resolvedDomain === 'outing' &&
      /(비|날씨|야외|피크닉|한강|데이트)/.test(lower)
    ) {
      chips = [
        '비 오면 근처 실내 전시+맛집으로 변경!',
        '전날 밤 날씨 보고 50% 넘으면 실내로 확정',
      ];
    } else if (resolvedDomain === 'outing') {
      chips = [
        '이동 시간 넉넉히 잡고 숙소 동선 먼저 맞출게',
        '주말 날짜랑 예산 마지노선부터 고정할게',
      ];
    } else if (resolvedDomain === 'appointment' || /(치과|병원|예약)/.test(lower)) {
      chips = [
        '출발 15분 전 알람 맞춰두고 여유 챙길게',
        '진료 대기 길어질 수 있으니 뒷일정 비워둠!',
      ];
    } else if (/(면접|시험|자격증|수업|발표)/.test(lower)) {
      chips = [
        '전날 밤에 준비물·동선 미리 체크해 둘게',
        '예상 질문 2개만 미리 입으로 굴려보고 갈래',
      ];
    } else if (/(선물|기념일|생일)/.test(lower)) {
      chips = [
        '배송 늦으면 당일 픽업 가능한 매장 백업 확보!',
        '이틀 전까지 도착 안 하면 바로 대안 선물로 전환',
      ];
    } else if (/(회의|마감|연기)/.test(lower)) {
      chips = [
        '마감일은 고정, 중간 공유 시간만 조절 가능',
        '예상보다 30분 넉넉히 버퍼 잡아둘게',
      ];
    } else {
      chips = [
        '돌발 상황 생기면 바로 쓸 플랜B 정해뒀어',
        '비용·시간 마지노선만 딱 고정하고 갈래',
      ];
    }
  } else if (lens === 'synergy') {
    if (/(헬스|운동|옮길|루틴|공부|자격증|독서|이직)/.test(lower)) {
      chips = [
        '퇴근 직후 루틴이랑 붙이면 시너지 확실해',
        '장점도 큰데 체력·비용이 조금 부딪히긴 해',
      ];
    } else if (/(할인|살까|장비|질러|구독|쇼핑)/.test(lower)) {
      chips = [
        '주 2회 이상 쓸 수 있어서 기존 취미랑 시너지!',
        '솔직히 가격 할인 말고 다른 이득은 애매하네',
      ];
    } else {
      chips = [
        '두 가지 장점이 잘 맞물려서 해볼 만해',
        '좋은 점은 큰데 시간 여유가 살짝 깎이네',
      ];
    }
  } else if (lens === 'mitigation') {
    if (/(야근|식단|수면|컨디션|다이어트)/.test(lower)) {
      chips = [
        '힘든 날엔 딱 10분 최소 루틴만 지키는 걸로!',
        '주 2회 예외 허용해서 번아웃 안 오게 조절할게',
      ];
    } else {
      chips = [
        '단점은 사전 준비 10분으로 보완 가능해',
        '안 맞으면 중고 정리·원복 기준 정해둘게',
      ];
    }
  } else if (lens === 'perspective') {
    if (relation === 'coworker' || /(거절|회의|연기|부탁)/.test(lower)) {
      chips = [
        '이유 먼저 담백히 말하고 대안 일정도 같이 제시!',
        '상대 일정 부담 안 가게 핵심만 짚어달라 해야지',
      ];
    } else if (relation === 'lover' || relation === 'friend') {
      chips = [
        '상대가 불편하지 않게 선택지 2개 편하게 줄게',
        '먼저 상대 컨디션이랑 선호부터 물어볼게',
      ];
    } else {
      chips = [
        '상대 부담 덜어줄 대안 하나 먼저 꺼내볼래',
        '감정 탓 말고 내 상황부터 차분히 설명할게',
      ];
    }
  } else {
    chips = [
      '하루만 자고 내일 아침에도 좋으면 진행!',
      '일주일 뒤의 나도 고마워할 선택이라 추진할래',
    ];
  }

  if (canWrapEarly) {
    chips.push('여기서 정리 끝내기');
  }
  return chips;
}
