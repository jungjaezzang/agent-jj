import { useState } from 'react';

interface ChatComposerProps {
  disabled: boolean;
  onSend: (text: string) => void;
}

export function ChatComposer({ disabled, onSend }: ChatComposerProps) {
  const [draft, setDraft] = useState('');

  const submit = () => {
    const clean = draft.trim();
    if (!clean || disabled) return;
    setDraft('');
    onSend(clean);
  };

  return (
    <form
      className="composer-bar"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <textarea
        id="input-chat-composer"
        rows={1}
        className="composer-input"
        placeholder="일정·고민을 카톡처럼 편하게 말해봐"
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          e.currentTarget.style.height = 'auto';
          e.currentTarget.style.height = `${Math.min(e.currentTarget.scrollHeight, 108)}px`;
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            e.currentTarget.style.height = '42px';
            submit();
          }
        }}
        disabled={disabled}
      />
      <button
        type="submit"
        id="btn-chat-send"
        className="composer-send-btn"
        disabled={disabled || !draft.trim()}
        aria-label="메시지 보내기"
      >
        ↑
      </button>
    </form>
  );
}
