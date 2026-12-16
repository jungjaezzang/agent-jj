import { useState } from 'react';
import { SummaryCardBubble } from './SummaryCardBubble';
import { LENS_META, LENS_ORDER, RELATION_META } from '../types';
import type { AppState } from '../types';

interface DrawerSheetProps {
  open: boolean;
  state: AppState;
  onClose: () => void;
  onToggleScheduleDone: (id: string) => void;
  onDeleteSchedule: (id: string) => void;
  onDeleteCard: (id: string) => void;
  onResetAll: () => void;
  onToast: (msg: string) => void;
}

export function DrawerSheet({
  open,
  state,
  onClose,
  onToggleScheduleDone,
  onDeleteSchedule,
  onDeleteCard,
  onResetAll,
  onToast,
}: DrawerSheetProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);

  if (!open) return null;

  const handleClose = () => {
    setConfirmingReset(false);
    onClose();
  };

  const totalLensChecks = LENS_ORDER.reduce(
    (sum, l) => sum + (state.lensCounts[l] ?? 0),
    0
  );
  const sortedLenses = [...LENS_ORDER].sort(
    (a, b) => (state.lensCounts[b] ?? 0) - (state.lensCounts[a] ?? 0)
  );
  const topLens = LENS_META[sortedLenses[0]];
  const lowLens = LENS_META[sortedLenses[sortedLenses.length - 1]];

  const handleShareKakao = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}`;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: '정재비서',
          text: '일상 고민이랑 일정, 정재비서랑 수다 떨듯 정리해봐!',
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      onToast('링크 복사했어! 카톡방에 바로 붙여넣어 봐.');
    } catch {
      onToast(`요 주소 복사해 줘: ${shareUrl}`);
    }
  };

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-heading"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="drawer-panel">
        <div className="drawer-header">
          <h2 id="drawer-heading" className="drawer-title">
            정재비서 서랍
          </h2>
          <button
            type="button"
            id="btn-drawer-close"
            className="close-btn"
            onClick={handleClose}
            aria-label="서랍 닫기"
          >
            ✕
          </button>
        </div>

        <div className="drawer-body" style={{ paddingTop: 14 }}>
          <section className="section-card">
            <h3 className="section-heading">
              📅 챙긴 일정 ({state.schedules.length})
            </h3>
            {state.schedules.length === 0 ? (
              <p className="section-sub">
                아직 없어. 대화창에 일정 말하면 여기 자동 저장돼!
              </p>
            ) : (
              state.schedules.map((sch) => (
                <div
                  key={sch.id}
                  className={`schedule-item${sch.done ? ' done' : ''}`}
                >
                  <button
                    type="button"
                    id={`btn-sch-check-${sch.id}`}
                    className={`check-btn${sch.done ? ' checked' : ''}`}
                    onClick={() => onToggleScheduleDone(sch.id)}
                    aria-label={sch.done ? '일정 완료 해제' : '일정 완료'}
                  >
                    {sch.done && '✓'}
                  </button>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 3 }}>
                      <span className="meta-pill accent">{sch.whenLabel}</span>
                      <span className="meta-pill">{RELATION_META[sch.relation].badge}</span>
                    </div>
                    <div
                      style={{
                        fontSize: 13.5,
                        fontWeight: 600,
                        textDecoration: sch.done ? 'line-through' : 'none',
                      }}
                    >
                      {sch.title}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="text-action-btn"
                    onClick={() => onDeleteSchedule(sch.id)}
                  >
                    삭제
                  </button>
                </div>
              ))
            )}
          </section>

          <section className="section-card">
            <h3 className="section-heading">
              🗂️ 생각 정리 카드 ({state.cards.length})
            </h3>
            {state.cards.length === 0 ? (
              <p className="section-sub">
                대화 끝나면 ‘잘해씸니다!’ 카드가 여기 모여.
              </p>
            ) : (
              state.cards.map((card) => (
                <div key={card.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <SummaryCardBubble card={card} fullWidth onToast={onToast} />
                  <button
                    type="button"
                    className="text-action-btn"
                    style={{ alignSelf: 'flex-end' }}
                    onClick={() => onDeleteCard(card.id)}
                  >
                    카드 삭제
                  </button>
                </div>
              ))
            )}
          </section>

          <div className="coach-note">
            {totalLensChecks === 0 ? (
              <>💡 대화창에 고민 하나만 툭 던져봐!</>
            ) : (
              <>
                💡 최근 시야: <strong>{topLens.label}</strong> 쪽 잘 챙겼네! 다음엔{' '}
                <strong>{lowLens.label}({lowLens.hookPhrase})</strong>도 가볍게 봐봐.
              </>
            )}
          </div>

          <button
            type="button"
            id="btn-share-kakao"
            className="btn-primary"
            onClick={handleShareKakao}
          >
            💬 카카오톡으로 공유하기
          </button>

          {!confirmingReset ? (
            <button
              type="button"
              id="btn-reset-all"
              className="text-action-btn"
              style={{ alignSelf: 'center', color: 'var(--danger)', padding: '6px 10px' }}
              onClick={() => setConfirmingReset(true)}
            >
              대화 기록 초기화
            </button>
          ) : (
            <div className="reset-confirm-box" role="alert">
              <p className="reset-confirm-text">대화·일정·정리 카드를 전부 지울까?</p>
              <div className="reset-confirm-actions">
                <button
                  type="button"
                  id="btn-reset-cancel"
                  className="reset-cancel-btn"
                  onClick={() => setConfirmingReset(false)}
                >
                  취소
                </button>
                <button
                  type="button"
                  id="btn-reset-confirm"
                  className="reset-confirm-btn"
                  onClick={() => {
                    setConfirmingReset(false);
                    onResetAll();
                  }}
                >
                  전부 삭제
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
