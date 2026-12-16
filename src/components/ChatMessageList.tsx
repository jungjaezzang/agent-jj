import { useEffect, useRef } from 'react';
import { SummaryCardBubble } from './SummaryCardBubble';
import { LENS_META } from '../types';
import type { ChatMessage, SummaryCard } from '../types';

interface ChatMessageListProps {
  messages: ChatMessage[];
  cards: SummaryCard[];
  isThinking: boolean;
  onQuickReply: (text: string) => void;
  onToast: (msg: string) => void;
}

export function ChatMessageList({
  messages,
  cards,
  isThinking,
  onQuickReply,
  onToast,
}: ChatMessageListProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isThinking]);

  const cardById = new Map(cards.map((c) => [c.id, c]));

  let lastAssistantIdx = -1;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i].role === 'assistant') {
      lastAssistantIdx = i;
      break;
    }
  }

  return (
    <main className="chat-stream" id="chat-stream" aria-label="정재비서 대화창">
      {messages.map((msg, idx) => {
        const isLatestAssistant = idx === lastAssistantIdx && !isThinking;
        const linkedCard = msg.summaryCardId ? cardById.get(msg.summaryCardId) : undefined;
        const hookLabel =
          msg.lens === 'complete'
            ? '✨ 잘해씸니다!'
            : msg.lens
              ? `${LENS_META[msg.lens].icon} ${msg.hookPhrase ?? LENS_META[msg.lens].hookPhrase}`
              : null;

        return (
          <div key={msg.id} className={`msg-row ${msg.role}`}>
            {msg.role === 'assistant' ? (
              <div className="msg-assistant-line">
                <img
                  src="./icon-192.png?v=4"
                  alt="정재비서"
                  className="msg-avatar"
                  width={28}
                  height={28}
                />
                <div className="msg-bubble assistant">
                  {hookLabel && msg.lens && (
                    <div>
                      <span className={`hook-pill ${msg.lens}`}>{hookLabel}</span>
                    </div>
                  )}

                  <div>{msg.text}</div>

                  {msg.scheduleBadge && (
                    <div className="schedule-inline-badge">{msg.scheduleBadge}</div>
                  )}
                </div>
              </div>
            ) : (
              <div className="msg-bubble user">
                <div>{msg.text}</div>

                {msg.scheduleBadge && (
                  <div className="schedule-inline-badge">{msg.scheduleBadge}</div>
                )}
              </div>
            )}

            {linkedCard && <SummaryCardBubble card={linkedCard} onToast={onToast} />}

            {isLatestAssistant && msg.quickReplies && msg.quickReplies.length > 0 && (
              <div className="quick-reply-wrap" aria-label="빠른 답장 선택지">
                {msg.quickReplies.map((reply, rIdx) => (
                  <button
                    key={`${msg.id}-reply-${rIdx}`}
                    type="button"
                    id={`btn-quick-reply-${rIdx}`}
                    className="quick-reply-chip"
                    onClick={() => onQuickReply(reply)}
                  >
                    {reply}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {isThinking && (
        <div className="msg-row assistant">
          <div className="msg-assistant-line">
            <img
              src="./icon-192.png?v=4"
              alt="정재비서"
              className="msg-avatar"
              width={28}
              height={28}
            />
            <div className="typing-bubble">정재비서가 빈틈 살펴보는 중…</div>
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </main>
  );
}
