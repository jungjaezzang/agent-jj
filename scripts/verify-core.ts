import assert from 'node:assert/strict';
import { formatCardForKakao } from '../src/services/cardExporter';
import { runLocalChatTurn } from '../src/services/localChatEngine';
import type { LensType } from '../src/types';

const zeroCounts: Record<LensType, number> = {
  variable: 0,
  synergy: 0,
  mitigation: 0,
  perspective: 0,
  timeline: 0,
};

// 1. Light message: "오늘 3시 치과 예약" -> extracts schedule, 1 nudge -> turn 2 completes
const light1 = runLocalChatTurn({
  userText: '오늘 3시 치과 예약',
  activeTopic: null,
  lensCounts: zeroCounts,
});
assert.ok(light1.newSchedule !== undefined);
assert.equal(light1.nextActiveTopic?.weight, 'light');
assert.equal(light1.nextActiveTopic?.plannedLenses.length, 1);

const light2 = runLocalChatTurn({
  userText: '마감 30분 일찍 출발해서 여유 챙겼어여',
  activeTopic: light1.nextActiveTopic,
  lensCounts: zeroCounts,
});
assert.equal(light2.assistantMessage.lens, 'complete');
assert.equal(light2.assistantMessage.hookPhrase, '잘해씸니다!');
assert.ok(light2.newCard !== undefined);

// 2. Medium message: "토요일 연인이랑 한강 피크닉 가는데 비 올까 봐 걱정"
const med1 = runLocalChatTurn({
  userText: '토요일 연인이랑 한강 피크닉 가는데 비 올까 봐 걱정',
  activeTopic: null,
  lensCounts: zeroCounts,
});
assert.ok(med1.newSchedule !== undefined);
assert.ok(med1.newSchedule?.whenLabel.includes('토요일'));
assert.equal(med1.nextActiveTopic?.relation, 'lover');
assert.equal(med1.nextActiveTopic?.weight, 'medium');
assert.equal(med1.assistantMessage.hookPhrase, '어떡하나여!');

const med2 = runLocalChatTurn({
  userText: '비 오면 바로 근처 실내 전시+맛집으로 변경!',
  activeTopic: med1.nextActiveTopic,
  lensCounts: zeroCounts,
});
assert.equal(med2.assistantMessage.hookPhrase, '기다려보쎄요!');

const med3 = runLocalChatTurn({
  userText: '상대가 부담 갖지 않게 선택지 2개 편하게 제안할게여',
  activeTopic: med2.nextActiveTopic,
  lensCounts: zeroCounts,
});
assert.equal(med3.assistantMessage.lens, 'complete');
assert.equal(med3.assistantMessage.hookPhrase, '잘해씸니다!');
assert.ok(med3.newCard !== undefined);

const kakaoText = formatCardForKakao(med3.newCard!);
assert.ok(kakaoText.includes('정재비서'));
assert.ok(kakaoText.includes('잘해씸니다!'));

// 3. Heavy message: plans 4 lenses
const heavy1 = runLocalChatTurn({
  userText: '연봉 오르지만 야근 많은 이직 제안 진지하게 고민 중',
  activeTopic: null,
  lensCounts: zeroCounts,
});
assert.equal(heavy1.nextActiveTopic?.weight, 'heavy');
assert.equal(heavy1.nextActiveTopic?.plannedLenses.length, 4);

// 4. Early stop
const earlyStop = runLocalChatTurn({
  userText: '여기까지 정리해줘',
  activeTopic: heavy1.nextActiveTopic,
  lensCounts: zeroCounts,
});
assert.equal(earlyStop.assistantMessage.lens, 'complete');
assert.equal(earlyStop.assistantMessage.hookPhrase, '잘해씸니다!');
assert.ok(earlyStop.newCard !== undefined);

// 5. Real user bug — Overseas travel opening
const travel1 = runLocalChatTurn({
  userText: '안녕. 해외여행을 준비중인데 뭐부터하지?',
  activeTopic: null,
  lensCounts: zeroCounts,
});
assert.equal(travel1.newSchedule, undefined);
assert.ok(travel1.nextActiveTopic !== null);
assert.equal(travel1.nextActiveTopic?.domain, 'overseas_travel');
assert.ok(!travel1.nextActiveTopic!.topicTitle.startsWith('안녕'));
assert.equal(travel1.assistantMessage.hookPhrase, '어떡하나여!');
assert.ok(
  travel1.assistantMessage.text.includes('순서') &&
    travel1.assistantMessage.text.includes('시기')
);
assert.ok(
  !travel1.assistantMessage.text.includes('비 오거나') &&
    !travel1.assistantMessage.text.includes('웨이팅')
);

// 6. Real user bug — Pushback / redirect
const travelPushback = runLocalChatTurn({
  userText: '언제할지부터 정해야되는거아냐?',
  activeTopic: travel1.nextActiveTopic,
  lensCounts: zeroCounts,
});
assert.notEqual(travelPushback.assistantMessage.lens, 'complete');
assert.equal(travelPushback.newCard, undefined);
assert.equal(travelPushback.nextActiveTopic?.notes.variable, undefined);
assert.equal(travelPushback.nextActiveTopic?.askedLens, 'variable');
assert.equal(travelPushback.nextActiveTopic?.subFocus, 'when');
assert.ok(
  travelPushback.assistantMessage.text.includes('맞아') &&
    travelPushback.assistantMessage.text.includes('시기')
);

// 7. Real user bug — Frustration / meta-complaint
const travelFrustration = runLocalChatTurn({
  userText: '너 내 말을 못알아듣니?',
  activeTopic: travelPushback.nextActiveTopic,
  lensCounts: zeroCounts,
});
assert.notEqual(travelFrustration.assistantMessage.lens, 'complete');
assert.equal(travelFrustration.newCard, undefined);
assert.equal(travelFrustration.nextActiveTopic?.notes.variable, undefined);
assert.ok(travelFrustration.assistantMessage.text.includes('미안'));
assert.ok(
  !Object.values(travelFrustration.nextActiveTopic?.notes ?? {}).some((v) =>
    v?.includes('못알아듣니')
  )
);

// 7b. Continuing from steering after frustration completes cleanly with Summary Card
const travelAnswered = runLocalChatTurn({
  userText: '10월 연휴 끼고 4일 정도 일본으로 갈래',
  activeTopic: travelFrustration.nextActiveTopic,
  lensCounts: zeroCounts,
});
assert.equal(
  travelAnswered.nextActiveTopic?.notes.variable,
  '10월 연휴 끼고 4일 정도 일본으로 갈래'
);
assert.equal(travelAnswered.assistantMessage.lens, 'synergy');
assert.equal(travelAnswered.assistantMessage.hookPhrase, '그게뭐져!');

// 8. Standalone greeting should not start a topic or schedule
const greetingOnly = runLocalChatTurn({
  userText: '안녕',
  activeTopic: null,
  lensCounts: zeroCounts,
});
assert.equal(greetingOnly.nextActiveTopic, null);
assert.equal(greetingOnly.newSchedule, undefined);
assert.equal(greetingOnly.assistantMessage.lens, undefined);

// 9. No false schedule on promo-only discount question
const promoCheck = runLocalChatTurn({
  userText: '오늘만 30% 할인하는 장비 지금 질러도 될까?',
  activeTopic: null,
  lensCounts: zeroCounts,
});
assert.equal(promoCheck.newSchedule, undefined);

console.log('CORE_V2_VERIFICATION_PASSED');

