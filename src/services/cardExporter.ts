import { LENS_META, LENS_ORDER, RELATION_META } from '../types';
import type { SummaryCard } from '../types';

export function formatCardForKakao(card: SummaryCard): string {
  const lines: string[] = [
    `[정재비서 · 잘해씸니다! 생각 정리]`,
    `• 주제: ${card.title} (${RELATION_META[card.relation].badge})`,
  ];

  if (card.whenLabel) {
    lines.push(`• 일정: ${card.whenLabel}`);
  }

  for (const lens of LENS_ORDER) {
    const val = card.points[lens]?.trim();
    if (val) {
      const meta = LENS_META[lens];
      lines.push(`• ${meta.icon} ${meta.label}(${meta.hookPhrase}): ${val}`);
    }
  }

  lines.push(`→ 한 줄 정리: ${card.takeaway}`);
  return lines.join('\n');
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    let current = '';
    for (const ch of trimmed) {
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = ch;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function exportSummaryCardPng(card: SummaryCard): void {
  const width = 760;
  const padX = 44;
  const innerW = width - padX * 2;
  const fontStack = '"Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

  const blocks = LENS_ORDER.map((lens) => {
    const body = card.points[lens]?.trim();
    if (!body) return null;
    const meta = LENS_META[lens];
    return {
      label: `${meta.icon} ${meta.hookPhrase} (${meta.label})`,
      body,
    };
  }).filter((b): b is { label: string; body: string } => b !== null);

  if (blocks.length === 0) {
    blocks.push({ label: '✨ 잘해씸니다! 핵심 정리', body: card.takeaway });
  }

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) return;

  mCtx.font = `700 30px ${fontStack}`;
  const titleLines = wrapText(mCtx, card.title, innerW);

  mCtx.font = `500 20px ${fontStack}`;
  const takeawayLines = wrapText(mCtx, card.takeaway, innerW);

  mCtx.font = `400 22px ${fontStack}`;
  const wrappedBlocks = blocks.map((b) => ({
    ...b,
    lines: wrapText(mCtx, b.body, innerW - 38),
  }));

  let totalHeight = 160 + titleLines.length * 42 + takeawayLines.length * 30 + 18;
  for (const b of wrappedBlocks) {
    totalHeight += 62 + b.lines.length * 32 + 16;
  }
  totalHeight += 72;

  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = totalHeight * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.scale(scale, scale);
  ctx.fillStyle = '#F7F5F0';
  ctx.fillRect(0, 0, width, totalHeight);

  // Header Badge
  ctx.fillStyle = '#1E3A3A';
  drawRoundedRect(ctx, padX, 36, 128, 38, 19);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 18px ${fontStack}`;
  ctx.fillText('정재비서', padX + 28, 61);

  ctx.fillStyle = '#D96B27';
  ctx.font = `700 18px ${fontStack}`;
  ctx.fillText(
    `잘해씸니다! · ${RELATION_META[card.relation].badge}${
      card.whenLabel ? ` (${card.whenLabel})` : ''
    }`,
    padX + 144,
    61
  );

  let y = 114;
  ctx.fillStyle = '#1C1917';
  ctx.font = `700 30px ${fontStack}`;
  for (const line of titleLines) {
    ctx.fillText(line, padX, y);
    y += 42;
  }

  ctx.fillStyle = '#57534E';
  ctx.font = `500 20px ${fontStack}`;
  for (const line of takeawayLines) {
    ctx.fillText(line, padX, y);
    y += 30;
  }

  y += 16;

  for (const block of wrappedBlocks) {
    const boxH = 54 + block.lines.length * 32;
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, padX, y, innerW, boxH, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(28, 25, 23, 0.08)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#1E3A3A';
    ctx.font = `700 17px ${fontStack}`;
    ctx.fillText(block.label, padX + 20, y + 32);

    ctx.fillStyle = '#1C1917';
    ctx.font = `400 22px ${fontStack}`;
    let lineY = y + 62;
    for (const l of block.lines) {
      ctx.fillText(l, padX + 20, lineY);
      lineY += 32;
    }
    y += boxH + 16;
  }

  ctx.fillStyle = '#8A847C';
  ctx.font = `500 16px ${fontStack}`;
  ctx.fillText('빈틈없이 함께 정리하는 대화 파트너 · 정재비서', padX, totalHeight - 26);

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `agent-jj-summary.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
