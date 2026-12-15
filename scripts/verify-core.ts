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

console.log('CORE_V2_VERIFICATION_PASSED');
