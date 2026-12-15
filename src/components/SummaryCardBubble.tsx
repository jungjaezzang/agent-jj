import { exportSummaryCardPng, formatCardForKakao } from '../services/cardExporter';
import { LENS_META, LENS_ORDER, RELATION_META } from '../types';
import type { SummaryCard } from '../types';

interface SummaryCardBubbleProps {
  card: SummaryCard;
  fullWidth?: boolean;
  onToast: (msg: string) => void;
}

export function SummaryCardBubble({
  card,
  fullWidth = false,
  onToast,
}: SummaryCardBubbleProps) {
  const handleCopyKakao = async () => {
    const text = formatCardForKakao(card);
    try {
      await navigator.clipboard.writeText(text);
      onToast('카톡에 바로 붙일 수 있게 복사했어!');
    } catch {
      onToast('복사 권한이 막혀있네. 이미지 저장을 눌러봐!');
    }
  };

  const handleSavePng = () => {
    try {
      exportSummaryCardPng(card);
      onToast('정리 카드를 이미지로 저장했어!');
    } catch {
      onToast('이미지 저장 중 오류가 났어.');
    }
  };

  const nonEmptyPoints = LENS_ORDER.filter((lens) => Boolean(card.points[lens]?.trim()));

  return (
    <div className={`summary-card${fullWidth ? ' full' : ''}`} id={`summary-card-${card.id}`}>
      <div className="summary-card-top">
        <span className="meta-pill accent">✨ 잘해씸니다! · 생각 정리 카드</span>
        <span className="meta-pill brand">
          {RELATION_META[card.relation].badge}
          {card.whenLabel ? ` · ${card.whenLabel}` : ''}
        </span>
      </div>

      <h3 className="summary-card-title">{card.title}</h3>
      <p className="summary-takeaway">{card.takeaway}</p>

      {nonEmptyPoints.length > 0 && (
        <div className="summary-point-list">
          {nonEmptyPoints.map((lens) => {
            const meta = LENS_META[lens];
            return (
              <div key={lens} className="summary-point-row">
                <span className="summary-point-label">
                  {meta.icon} {meta.label}:
                </span>
                <span>{card.points[lens]}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="summary-card-actions">
        <button
          type="button"
          id={`btn-copy-kakao-${card.id}`}
          className="card-action-btn primary"
          onClick={handleCopyKakao}
        >
          카톡용 복사
        </button>
        <button
          type="button"
          id={`btn-save-png-${card.id}`}
          className="card-action-btn"
          onClick={handleSavePng}
        >
          이미지 저장
        </button>
      </div>
    </div>
  );
}
