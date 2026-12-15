export type LensType =
  | 'variable'
  | 'synergy'
  | 'mitigation'
  | 'perspective'
  | 'timeline';

export type RelationTag = 'self' | 'friend' | 'lover' | 'family' | 'coworker';
export type TopicWeight = 'light' | 'medium' | 'heavy';
export type BrainMode = 'local' | 'gemini';

export interface SummaryPoints {
  variable?: string;
  synergy?: string;
  mitigation?: string;
  perspective?: string;
  timeline?: string;
}

export interface SummaryCard {
  id: string;
  title: string;
  relation: RelationTag;
  weight: TopicWeight;
  whenLabel?: string;
  points: SummaryPoints;
  takeaway: string;
  createdAt: string;
}

export interface ScheduleEntry {
  id: string;
  title: string;
  whenLabel: string;
  note?: string;
  relation: RelationTag;
  done: boolean;
  linkedCardId?: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  lens?: LensType | 'complete';
  hookPhrase?: string;
  quickReplies?: string[];
  scheduleBadge?: string;
  summaryCardId?: string;
  engineSource?: BrainMode;
}

export type TopicDomain =
  | 'overseas_travel'
  | 'outing'
  | 'career'
  | 'purchase'
  | 'study_habit'
  | 'relationship'
  | 'finance'
  | 'appointment'
  | 'general';

export type SubFocusAngle = 'when' | 'budget' | 'where' | 'who' | 'general';

export interface ActiveTopicSession {
  id: string;
  topicTitle: string;
  relation: RelationTag;
  weight: TopicWeight;
  whenLabel?: string;
  domain?: TopicDomain;
  subFocus?: SubFocusAngle;
  helpCount?: number;
  plannedLenses: LensType[];
  currentStepIndex: number;
  askedLens: LensType | null;
  notes: SummaryPoints;
  completed: boolean;
  turnCount: number;
}

export interface UserSettings {
  brainMode: BrainMode;
  geminiApiKey: string;
  geminiModel: string;
}

export interface AppState {
  version: 2;
  messages: ChatMessage[];
  activeTopic: ActiveTopicSession | null;
  schedules: ScheduleEntry[];
  cards: SummaryCard[];
  lensCounts: Record<LensType, number>;
  settings: UserSettings;
  lastUpdatedAt: string;
}

export interface EngineTurnOutput {
  assistantMessage: ChatMessage;
  nextActiveTopic: ActiveTopicSession | null;
  newSchedule?: ScheduleEntry;
  newCard?: SummaryCard;
  incrementedLens?: LensType;
  fallbackNotice?: string;
}

export interface LensMeta {
  type: LensType;
  label: string;
  shortLabel: string;
  hookPhrase: string;
  icon: string;
}

export const LENS_ORDER: LensType[] = [
  'variable',
  'synergy',
  'mitigation',
  'perspective',
  'timeline',
];

export const LENS_META: Record<LensType, LensMeta> = {
  variable: {
    type: 'variable',
    label: '변수 통제',
    shortLabel: '변수',
    hookPhrase: '어떡하나여!',
    icon: '🧭',
  },
  synergy: {
    type: 'synergy',
    label: '복합 장점',
    shortLabel: '시너지',
    hookPhrase: '그게뭐져!',
    icon: '⚖️',
  },
  mitigation: {
    type: 'mitigation',
    label: '단점 대책',
    shortLabel: '대책',
    hookPhrase: '그게 맞나여!',
    icon: '🛡️',
  },
  perspective: {
    type: 'perspective',
    label: '상대 시점',
    shortLabel: '상대',
    hookPhrase: '기다려보쎄요!',
    icon: '🗣️',
  },
  timeline: {
    type: 'timeline',
    label: '시간축 여파',
    shortLabel: '시간축',
    hookPhrase: '나중엔여?',
    icon: '⏳',
  },
};

export const RELATION_META: Record<RelationTag, { label: string; badge: string }> = {
  self: { label: '나', badge: '나 혼자' },
  friend: { label: '친구', badge: '친구' },
  lover: { label: '연인', badge: '연인' },
  family: { label: '가족', badge: '가족' },
  coworker: { label: '동료', badge: '동료' },
};
