import { useEffect, useRef, useState } from 'react';
import { ChatComposer } from './components/ChatComposer';
import { ChatHeader } from './components/ChatHeader';
import { ChatMessageList } from './components/ChatMessageList';
import { DrawerSheet } from './components/DrawerSheet';
import { ScheduleStrip } from './components/ScheduleStrip';
import { Toast } from './components/Toast';
import { runHybridChatTurn } from './services/chatEngine';
import {
  createInitialState,
  createWelcomeMessage,
  storage,
} from './services/storage';
import type { AppState, ChatMessage } from './types';

export function App() {
  const [state, setState] = useState<AppState>(() => storage.loadState());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  useEffect(() => {
    storage.saveState(state);
  }, [state]);

  const handleNewChat = () => {
    setState((prev) => ({
      ...prev,
      activeTopic: null,
      messages: [...prev.messages, createWelcomeMessage()],
    }));
    showToast('새 대화 시작! 편하게 말해봐.');
  };

  const handleSendMessage = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || isThinking) return;

    if (clean === '새 주제로 대화하기') {
      handleNewChat();
      return;
    }

    const userMessage: ChatMessage = {
      id: `msg-user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      text: clean,
      timestamp: new Date().toISOString(),
    };

    const historyWithUser = [...state.messages, userMessage];

    setState((prev) => ({
      ...prev,
      messages: [...prev.messages, userMessage],
    }));

    setIsThinking(true);
    try {
      const output = await runHybridChatTurn({
        userText: clean,
        history: historyWithUser,
        activeTopic: state.activeTopic,
        lensCounts: state.lensCounts,
        settings: state.settings,
      });

      setState((prev) => {
        const nextLensCounts = { ...prev.lensCounts };
        if (output.incrementedLens) {
          nextLensCounts[output.incrementedLens] =
            (nextLensCounts[output.incrementedLens] ?? 0) + 1;
        }
        return {
          ...prev,
          messages: [...prev.messages, output.assistantMessage],
          activeTopic: output.nextActiveTopic,
          schedules: output.newSchedule
            ? [output.newSchedule, ...prev.schedules]
            : prev.schedules,
          cards: output.newCard ? [output.newCard, ...prev.cards] : prev.cards,
          lensCounts: nextLensCounts,
        };
      });

      if (output.fallbackNotice) {
        showToast(output.fallbackNotice);
      } else if (output.newCard) {
        showToast('잘해씸니다! 정리 카드를 서랍에도 챙겨뒀어.');
      } else if (output.newSchedule) {
        showToast(`일정 자동 저장: ${output.newSchedule.whenLabel}`);
      }
    } finally {
      setIsThinking(false);
    }
  };

  const drawerCount =
    state.schedules.filter((s) => !s.done).length + state.cards.length;

  return (
    <div className="app-viewport">
      <div className="app-shell">
        <ChatHeader
          drawerCount={drawerCount}
          onNewChat={handleNewChat}
          onOpenDrawer={() => setDrawerOpen(true)}
        />

        <ScheduleStrip
          schedules={state.schedules}
          onOpenDrawer={() => setDrawerOpen(true)}
        />

        <Toast message={toastMessage} />

        <ChatMessageList
          messages={state.messages}
          cards={state.cards}
          isThinking={isThinking}
          onQuickReply={handleSendMessage}
          onToast={showToast}
        />

        <ChatComposer disabled={isThinking} onSend={handleSendMessage} />

        <DrawerSheet
          open={drawerOpen}
          state={state}
          onClose={() => setDrawerOpen(false)}
          onToggleScheduleDone={(id) =>
            setState((prev) => ({
              ...prev,
              schedules: prev.schedules.map((s) =>
                s.id === id ? { ...s, done: !s.done } : s
              ),
            }))
          }
          onDeleteSchedule={(id) => {
            setState((prev) => ({
              ...prev,
              schedules: prev.schedules.filter((s) => s.id !== id),
            }));
            showToast('일정 삭제했어.');
          }}
          onDeleteCard={(id) => {
            setState((prev) => ({
              ...prev,
              cards: prev.cards.filter((c) => c.id !== id),
            }));
            showToast('카드 삭제했어.');
          }}
          onResetAll={() => {
            const fresh = createInitialState();
            setState((prev) => ({
              ...fresh,
              settings: prev.settings,
            }));
            setDrawerOpen(false);
            showToast('대화랑 서랍 깔끔하게 초기화했어!');
          }}
          onToast={showToast}
        />
      </div>
    </div>
  );
}

export default App;
