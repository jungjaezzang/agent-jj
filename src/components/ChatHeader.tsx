import { formatKoreanToday } from '../services/storage';

interface ChatHeaderProps {
  drawerCount: number;
  onNewChat: () => void;
  onOpenDrawer: () => void;
}

export function ChatHeader({
  drawerCount,
  onNewChat,
  onOpenDrawer,
}: ChatHeaderProps) {
  return (
    <header className="chat-header">
      <div className="brand-block">
        <img
          src="./icon-192.png?v=4"
          alt="정재비서 강아지 캐릭터 로고"
          className="brand-logo"
          width={38}
          height={38}
        />
        <div className="brand-title-group">
          <h1 className="brand-title">정재비서</h1>
          <span className="brand-sub">오늘 {formatKoreanToday()}</span>
        </div>
      </div>

      <div className="header-actions">
        <button
          type="button"
          id="btn-new-chat"
          className="header-pill-btn"
          onClick={onNewChat}
        >
          + 새 대화
        </button>
        <button
          type="button"
          id="btn-open-drawer"
          className="header-pill-btn primary"
          onClick={onOpenDrawer}
        >
          <span>서랍</span>
          {drawerCount > 0 && <span className="drawer-badge">{drawerCount}</span>}
        </button>
      </div>
    </header>
  );
}
