import { runGeminiChatTurn, runProxyGeminiChatTurn } from './geminiChatEngine';
import { runLocalChatTurn } from './localChatEngine';
import type {
  ActiveTopicSession,
  ChatMessage,
  EngineTurnOutput,
  LensType,
  UserSettings,
} from '../types';

export async function runHybridChatTurn(params: {
  userText: string;
  history: ChatMessage[];
  activeTopic: ActiveTopicSession | null;
  lensCounts: Record<LensType, number>;
  settings: UserSettings;
}): Promise<EngineTurnOutput> {
  const { settings } = params;

  const canUseServerProxy =
    typeof window !== 'undefined' && !window.location.hostname.endsWith('github.io');

  if (canUseServerProxy) {
    try {
      return await runProxyGeminiChatTurn({
        userText: params.userText,
        history: params.history,
        activeTopic: params.activeTopic,
      });
    } catch {
      const localResult = runLocalChatTurn({
        userText: params.userText,
        activeTopic: params.activeTopic,
        lensCounts: params.lensCounts,
      });
      return {
        ...localResult,
        fallbackNotice: 'AI 연결이 잠시 불안정해서 로컬 두뇌로 바로 이어서 답했어!',
      };
    }
  }

  if (settings.brainMode === 'gemini' && settings.geminiApiKey.trim().length > 0) {
    try {
      return await runGeminiChatTurn({
        apiKey: settings.geminiApiKey,
        model: settings.geminiModel || 'gemini-3.5-flash-lite',
        userText: params.userText,
        history: params.history,
        activeTopic: params.activeTopic,
      });
    } catch {
      const localResult = runLocalChatTurn({
        userText: params.userText,
        activeTopic: params.activeTopic,
        lensCounts: params.lensCounts,
      });
      return {
        ...localResult,
        fallbackNotice: 'AI 연결이 잠깐 끊겨서 스마트 로컬로 바로 이어서 답했어!',
      };
    }
  }

  return runLocalChatTurn({
    userText: params.userText,
    activeTopic: params.activeTopic,
    lensCounts: params.lensCounts,
  });
}
