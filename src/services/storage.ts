import { STARTER_CHIPS, WELCOME_MESSAGE_TEXT } from '../data/nudgeLibrary';
import type { AppState, ChatMessage } from '../types';

const STORAGE_KEY = 'agent_jj_v2';

export interface StorageAdapter {
  loadState(): AppState;
  saveState(state: AppState): void;
  clear(): void;
}

export function formatKoreanToday(): string {
  const d = new Date();
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  return `${d.getMonth() + 1}.${d.getDate()} (${days[d.getDay()]})`;
}

export function createWelcomeMessage(): ChatMessage {
  return {
    id: `msg-welcome-${Date.now()}`,
    role: 'assistant',
    text: WELCOME_MESSAGE_TEXT,
    timestamp: new Date().toISOString(),
    quickReplies: STARTER_CHIPS,
    engineSource: 'local',
  };
}

export function createInitialState(): AppState {
  return {
    version: 2,
    messages: [createWelcomeMessage()],
    activeTopic: null,
    schedules: [],
    cards: [],
    lensCounts: {
      variable: 0,
      synergy: 0,
      mitigation: 0,
      perspective: 0,
      timeline: 0,
    },
    settings: {
      brainMode: 'local',
      geminiApiKey: '',
      geminiModel: 'gemini-3.5-flash-lite',
    },
    lastUpdatedAt: new Date().toISOString(),
  };
}

function isValidAppState(raw: unknown): raw is AppState {
  if (!raw || typeof raw !== 'object') return false;
  const candidate = raw as Partial<AppState>;
  return (
    candidate.version === 2 &&
    Array.isArray(candidate.messages) &&
    Array.isArray(candidate.schedules) &&
    Array.isArray(candidate.cards) &&
    typeof candidate.settings === 'object' &&
    candidate.settings !== null
  );
}

class SafeLocalStorageAdapter implements StorageAdapter {
  private memoryFallback: AppState | null = null;

  loadState(): AppState {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = createInitialState();
        this.saveState(fresh);
        return fresh;
      }
      const parsed: unknown = JSON.parse(raw);
      if (isValidAppState(parsed)) {
        if (
          parsed.messages.length === 1 &&
          parsed.messages[0].id.startsWith('msg-welcome-')
        ) {
          return { ...parsed, messages: [createWelcomeMessage()] };
        }
        return parsed;
      }
    } catch {
      if (this.memoryFallback) {
        return this.memoryFallback;
      }
    }
    const fresh = createInitialState();
    this.saveState(fresh);
    return fresh;
  }

  saveState(state: AppState): void {
    const next: AppState = {
      ...state,
      lastUpdatedAt: new Date().toISOString(),
    };
    this.memoryFallback = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota/sandbox restrictions
    }
  }

  clear(): void {
    this.memoryFallback = null;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
}

export const storage: StorageAdapter = new SafeLocalStorageAdapter();
