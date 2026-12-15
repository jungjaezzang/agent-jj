import type { LensType, RelationTag } from '../types';

export const STARTER_CHIPS: string[] = [
  '토요일 연인이랑 한강 피크닉 가는데 비 올까 봐 걱정',
  '오후 2시 팀 회의에서 일정 미루자고 말해야 해',
  '회사 근처 헬스장 비싼데 옮길까 고민됨',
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

export function buildContextualQuestion(
  lens: LensType,
  topicTitle: string,
  relation: RelationTag
): string {
  const lower = topicTitle.toLowerCase();

  if (lens === 'variable') {
    if (/(비|날씨|야외|피크닉|여행|데이트)/.test(lower)) {
      return '갑자기 비 오거나 웨이팅 길어지면 어떡할래? 바로 틀 수 있는 플랜B 하나만 정해둘까?';
    }
    if (/(치과|병원|예약)/.test(lower)) {
      return '이동 시간이나 대기 밀릴 변수만 딱 막아둘까? 앞뒤 일정 여유 있어?';
    }
    if (/(면접|시험|자격증|수업|발표)/.test(lower)) {
      return '당일 컨디션이나 돌발 질문 변수 하나만 미리 막아둘까? 준비물·시간 버퍼 챙겼어?';
    }
    if (/(선물|기념일|생일)/.test(lower)) {
      return '배송 지연이나 품절 변수 생길 수 있는데, 대체 옵션이나 마감 기한 정해뒀어?';
    }
    if (/(이사|계약|이직)/.test(lower)) {
      return '여기서 절대 못 바꾸는 고정 조건이랑, 협상·조절할 수 있는 조건부터 딱 나눠볼까?';
    }
    if (/(회의|미팅|마감|연기)/.test(lower)) {
      return '여기서 못 바꾸는 고정 조건이랑, 앞뒤로 조절할 수 있는 시간·옵션만 딱 나눠볼까?';
    }
    return '이 일에서 예상치 못하게 삐끗할 돌발 변수 하나만 먼저 막아둘까?';
  }

  if (lens === 'synergy') {
    if (/(헬스|운동|습관|루틴|공부|자격증|독서|옮길|이직)/.test(lower)) {
      return '당장 좋아 보이는 장점 말고, 기존 루틴·체력이랑 시너지 날까 부딪힐까?';
    }
    if (/(할인|살까|장비|구매|질러|비싼|구독|쇼핑)/.test(lower)) {
      return '싸게 사는 이득 외에 진짜 얻는 게 또 뭐가 있지? 반대로 깎이는 부분(공간·유지비)은 없어?';
    }
    if (/(선물|기념일|생일)/.test(lower)) {
      return '실용성 말고 상대 기분이나 추억 시너지까지 같이 챙기면 뭐가 제일 좋을까?';
    }
    return '장점 하나에만 꽂히면 아쉽지~ 다른 장점 하나랑 붙였을 때 시너지가 날까, 상충될까?';
  }

  if (lens === 'mitigation') {
    if (/(할인|살까|비싼|장비|질러|비용|구독|쇼핑)/.test(lower)) {
      return '혹시 사놓고 안 쓰는 단점이 제일 무섭잖아… 딱 하나만 보완 대책이나 철수 기준 세워볼까?';
    }
    if (/(야근|식단|수면|컨디션|다이어트|피곤)/.test(lower)) {
      return '의지력만 믿다가 무너지기 쉽지~ 피곤한 날 바로 쓸 최소 유지 기준(플랜B) 정해둘까?';
    }
    if (/(이사|계약|이직)/.test(lower)) {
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
  if (/(할인|지름|충동|오늘만|당장|쇼핑|구독)/.test(lower)) {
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
  canWrapEarly: boolean
): string[] {
  const lower = topicTitle.toLowerCase();
  let chips: string[];

  if (lens === 'variable') {
    if (/(비|날씨|야외|피크닉|여행)/.test(lower)) {
      chips = [
        '비 오면 근처 실내 전시+맛집으로 변경!',
        '전날 밤 날씨 보고 50% 넘으면 실내로 확정',
      ];
    } else if (/(치과|병원|예약)/.test(lower)) {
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
