import { buildProductServicePoster } from './ProductImageWorkflow.js';

const POSTER_WIDTH = 1080;
const POSTER_HEIGHT = 1350;
const FONT_FAMILY = '"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", Arial, sans-serif';

function drawRoundRect(ctx, x, y, width, height, radius, fillStyle, strokeStyle = '') {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function createBackground(ctx, theme) {
  const gradient = ctx.createLinearGradient(0, 0, POSTER_WIDTH, POSTER_HEIGHT);
  if (theme.id === 'premium_gold') {
    gradient.addColorStop(0, '#111827');
    gradient.addColorStop(0.52, '#1f2937');
    gradient.addColorStop(1, '#0f172a');
  } else if (theme.id === 'fresh_green') {
    gradient.addColorStop(0, '#06231b');
    gradient.addColorStop(0.5, '#12372d');
    gradient.addColorStop(1, '#0f172a');
  } else {
    gradient.addColorStop(0, '#07111f');
    gradient.addColorStop(0.48, '#101827');
    gradient.addColorStop(1, '#14202f');
  }
  return gradient;
}

function setFont(ctx, weight, size) {
  ctx.font = `${weight} ${size}px ${FONT_FAMILY}`;
}

function wrapText(ctx, text, maxWidth, maxLines = 99) {
  const source = String(text || '').trim();
  if (!source) return [];
  const lines = [];
  let line = '';
  for (const char of source) {
    const next = line + char;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = char;
      if (lines.length >= maxLines) return lines;
    } else {
      line = next;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 99) {
  const lines = wrapText(ctx, text, maxWidth, maxLines);
  lines.forEach((line, index) => ctx.fillText(line, x, y + index * lineHeight));
  return y + lines.length * lineHeight;
}

function drawPill(ctx, text, x, y, accent, options = {}) {
  const paddingX = options.paddingX || 24;
  const height = options.height || 46;
  const maxWidth = options.maxWidth || 430;
  setFont(ctx, '600', options.fontSize || 24);
  const label = String(text || '').trim();
  const width = Math.min(maxWidth, ctx.measureText(label).width + paddingX * 2);
  drawRoundRect(ctx, x, y, width, height, height / 2, options.fill || 'rgba(255,255,255,0.10)');
  ctx.fillStyle = options.color || '#f8fafc';
  ctx.fillText(label, x + paddingX, y + height / 2 + 9);
  return { width, height };
}

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function renderProductServicePosterToCanvas(showcase = {}) {
  const poster = buildProductServicePoster(showcase);
  const canvas = document.createElement('canvas');
  canvas.width = POSTER_WIDTH;
  canvas.height = POSTER_HEIGHT;
  const ctx = canvas.getContext('2d');
  const accent = poster.theme.accent || '#38bdf8';

  ctx.fillStyle = createBackground(ctx, poster.theme);
  ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);

  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, POSTER_WIDTH, 10);

  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.beginPath();
  ctx.arc(940, 130, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(110, 1160, 260, 0, Math.PI * 2);
  ctx.fill();

  setFont(ctx, '700', 26);
  ctx.fillStyle = 'rgba(255,255,255,0.58)';
  ctx.fillText(poster.offer, 72, 116);

  setFont(ctx, '900', 70);
  ctx.fillStyle = '#ffffff';
  const titleBottom = drawWrappedText(ctx, poster.title, 72, 205, 720, 80, 2);

  setFont(ctx, '500', 31);
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  const subtitleBottom = drawWrappedText(ctx, poster.subtitle, 76, titleBottom + 28, 760, 44, 3);

  drawPill(ctx, '接单展示', 792, 92, accent, {
    fill: 'rgba(255,255,255,0.10)',
    color: '#ffffff',
    fontSize: 24,
    paddingX: 28,
    height: 54,
  });

  const cardY = Math.max(430, subtitleBottom + 42);
  drawRoundRect(ctx, 72, cardY, 936, 210, 28, 'rgba(0,0,0,0.22)', 'rgba(255,255,255,0.12)');
  setFont(ctx, '600', 24);
  ctx.fillStyle = 'rgba(255,255,255,0.48)';
  ctx.fillText('服务范围', 110, cardY + 48);
  let pillX = 110;
  let pillY = cardY + 78;
  for (const item of poster.deliverables) {
    const pill = drawPill(ctx, item, pillX, pillY, accent, { maxWidth: 330, fontSize: 23, height: 44 });
    pillX += pill.width + 14;
    if (pillX > 760) {
      pillX = 110;
      pillY += 58;
    }
  }

  const leftY = cardY + 250;
  drawRoundRect(ctx, 72, leftY, 540, 300, 28, 'rgba(255,255,255,0.07)', 'rgba(255,255,255,0.12)');
  drawRoundRect(ctx, 642, leftY, 366, 300, 28, 'rgba(255,255,255,0.07)', 'rgba(255,255,255,0.12)');

  setFont(ctx, '600', 24);
  ctx.fillStyle = 'rgba(255,255,255,0.48)';
  ctx.fillText('合作流程', 110, leftY + 48);
  poster.process.forEach((item, index) => {
    const y = leftY + 92 + index * 50;
    drawRoundRect(ctx, 110, y - 25, 34, 34, 17, accent);
    setFont(ctx, '800', 19);
    ctx.fillStyle = '#020617';
    ctx.fillText(String(index + 1), 122, y - 1);
    setFont(ctx, '500', 25);
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.fillText(item, 160, y);
  });

  setFont(ctx, '600', 24);
  ctx.fillStyle = 'rgba(255,255,255,0.48)';
  ctx.fillText('适用品类', 680, leftY + 48);
  setFont(ctx, '800', 30);
  ctx.fillStyle = '#ffffff';
  drawWrappedText(ctx, poster.productLine, 680, leftY + 95, 270, 40, 3);
  setFont(ctx, '500', 22);
  ctx.fillStyle = 'rgba(255,255,255,0.66)';
  drawWrappedText(ctx, poster.proof, 680, leftY + 218, 270, 32, 2);

  const pointY = leftY + 338;
  drawRoundRect(ctx, 72, pointY, 936, 168, 28, 'rgba(0,0,0,0.18)', 'rgba(255,255,255,0.12)');
  setFont(ctx, '600', 24);
  ctx.fillStyle = 'rgba(255,255,255,0.48)';
  ctx.fillText('核心卖点', 110, pointY + 48);
  pillX = 110;
  pillY = pointY + 78;
  for (const item of poster.sellingPoints) {
    const pill = drawPill(ctx, item, pillX, pillY, accent, { maxWidth: 360, fontSize: 23, height: 44 });
    pillX += pill.width + 14;
    if (pillX > 790) {
      pillX = 110;
      pillY += 56;
    }
  }

  setFont(ctx, '500', 22);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  drawWrappedText(ctx, '商品资料 / 参考图 / 风格方向越完整，成图越稳定', 72, 1242, 470, 30, 2);
  const ctaWidth = 420;
  drawRoundRect(ctx, POSTER_WIDTH - ctaWidth - 72, 1200, ctaWidth, 80, 24, accent);
  setFont(ctx, '800', 27);
  ctx.fillStyle = '#020617';
  drawWrappedText(ctx, poster.callToAction, POSTER_WIDTH - ctaWidth - 44, 1234, ctaWidth - 56, 34, 2);

  return canvas;
}

export function downloadProductServicePoster(showcase = {}, fileName = 'ai-product-service-poster.png') {
  const canvas = renderProductServicePosterToCanvas(showcase);
  canvas.toBlob((blob) => {
    if (blob) downloadBlob(blob, fileName);
  }, 'image/png');
}
