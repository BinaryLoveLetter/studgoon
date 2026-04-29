import { getComicPages } from '../comic/comicEditor.js';
import { getPanelLayouts, getComicFonts } from '../comic/comicConfig.js';

const EXPORT_DPI = 2;
const PAGE_WIDTH = 800;
const PAGE_HEIGHT = 1200;

export async function renderComicToCanvas(page, canvas = null) {
  const width = PAGE_WIDTH * EXPORT_DPI;
  const height = PAGE_HEIGHT * EXPORT_DPI;

  if (!canvas) {
    canvas = document.createElement('canvas');
  }
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  ctx.scale(EXPORT_DPI, EXPORT_DPI);

  ctx.fillStyle = page.backgroundColor || '#11141b';
  ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);

  const layout = getPanelLayouts()[page.layoutId];
  const font = getComicFonts().find(f => f.id === page.fontId) || getComicFonts()[0];
  const padding = page.padding || 8;
  const gap = page.gap || 4;
  const borderWidth = page.borderWidth || 3;

  if (!layout) return canvas;

  const { cols, rows } = layout;
  const contentW = PAGE_WIDTH - padding * 2;
  const contentH = PAGE_HEIGHT - padding * 2;

  const isSpecial = page.layoutId.startsWith('manga-') || page.layoutId.startsWith('wide-');
  const panelRects = calculatePanelRects(page.layoutId, cols, rows, padding, gap, contentW, contentH, page.panels.length, isSpecial);

  const imagePromises = page.panels.map((panel, i) => {
    return new Promise((resolve) => {
      if (!panel.imageUrl) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = panel.imageUrl;
    });
  });

  const images = await Promise.all(imagePromises);

  for (let i = 0; i < page.panels.length; i++) {
    const panel = page.panels[i];
    const rect = panelRects[i];
    if (!rect) continue;

    ctx.save();

    ctx.fillStyle = '#1d222d';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 4);
    ctx.fill();

    if (borderWidth > 0) {
      ctx.strokeStyle = page.borderColor || '#2a2f3d';
      ctx.lineWidth = borderWidth;
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 4);
      ctx.stroke();
    }

    ctx.beginPath();
    roundRect(ctx, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 3);
    ctx.clip();

    const img = images[i];
    if (img) {
      drawImageCover(ctx, img, rect.x, rect.y, rect.w, rect.h);
    } else {
      ctx.fillStyle = '#11141b';
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      ctx.fillStyle = '#333';
      ctx.font = `12px ${font.family}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`#${panel.order}`, rect.x + rect.w / 2, rect.y + rect.h / 2);
    }

    for (const bubble of panel.bubbles) {
      drawBubble(ctx, bubble, rect, font);
    }

    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    roundRect(ctx, rect.x + 4, rect.y + rect.h - 18, 24, 14, 3);
    ctx.fill();
    ctx.fillStyle = '#ccc';
    ctx.font = `9px ${font.family}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${panel.duration || 3}s`, rect.x + 8, rect.y + rect.h - 11);

    ctx.restore();
  }

  return canvas;
}

function calculatePanelRects(layoutId, cols, rows, padding, gap, contentW, contentH, panelCount, isSpecial) {
  const rects = [];

  if (layoutId === 'manga-L') {
    const halfW = (contentW - gap) / 2;
    const halfH = (contentH - gap) / 2;
    rects.push({ x: padding, y: padding, w: contentW, h: halfH });
    rects.push({ x: padding, y: padding + halfH + gap, w: halfW, h: halfH });
    rects.push({ x: padding + halfW + gap, y: padding + halfH + gap, w: halfW, h: halfH });
    return rects.slice(0, panelCount);
  }

  if (layoutId === 'manga-T') {
    const halfW = (contentW - gap) / 2;
    const halfH = (contentH - gap) / 2;
    rects.push({ x: padding, y: padding, w: halfW, h: halfH });
    rects.push({ x: padding + halfW + gap, y: padding, w: halfW, h: halfH });
    rects.push({ x: padding, y: padding + halfH + gap, w: contentW, h: halfH });
    return rects.slice(0, panelCount);
  }

  if (layoutId === 'wide-top') {
    const topH = contentH * 0.6;
    const bottomH = contentH - topH - gap;
    rects.push({ x: padding, y: padding, w: contentW, h: topH });
    rects.push({ x: padding, y: padding + topH + gap, w: contentW, h: bottomH });
    return rects.slice(0, panelCount);
  }

  if (layoutId === 'wide-bottom') {
    const topH = contentH * 0.4;
    const bottomH = contentH - topH - gap;
    rects.push({ x: padding, y: padding, w: contentW, h: topH });
    rects.push({ x: padding, y: padding + topH + gap, w: contentW, h: bottomH });
    return rects.slice(0, panelCount);
  }

  const cellW = (contentW - gap * (cols - 1)) / cols;
  const cellH = (contentH - gap * (rows - 1)) / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (rects.length >= panelCount) break;
      rects.push({
        x: padding + c * (cellW + gap),
        y: padding + r * (cellH + gap),
        w: cellW,
        h: cellH,
      });
    }
  }

  return rects;
}

function drawImageCover(ctx, img, x, y, w, h) {
  const imgRatio = img.width / img.height;
  const rectRatio = w / h;
  let sx, sy, sw, sh;

  if (imgRatio > rectRatio) {
    sh = img.height;
    sw = sh * rectRatio;
    sx = (img.width - sw) / 2;
    sy = 0;
  } else {
    sw = img.width;
    sh = sw / rectRatio;
    sx = 0;
    sy = (img.height - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawBubble(ctx, bubble, panelRect, font) {
  const pos = bubble.position || 'bottom';
  const type = bubble.type || 'subtitle';
  const fontSize = bubble.fontSize || (type === 'impact' ? 28 : type === 'label' ? 11 : type === 'topbar' ? 11 : 14);
  const padding = type === 'impact' ? 4 : type === 'label' ? 2 : type === 'topbar' ? 4 : 8;

  ctx.font = `${type === 'impact' ? '900 ' : type === 'label' ? 'bold ' : bubble.bold ? 'bold ' : type === 'narration' ? '' : '500 '}${fontSize}px ${font.family}`;

  const isFullWidth = pos === 'bottom' || pos === 'top';
  const maxW = isFullWidth ? panelRect.w : panelRect.w * 0.75;
  const textLines = wrapText(ctx, bubble.text, maxW - padding * 2 - 8);
  const nameTag = bubble.characterName || '';
  const nameH = nameTag ? fontSize * 0.7 + 4 : 0;
  const textH = textLines.length * (fontSize * (type === 'impact' ? 1.2 : 1.5));
  const bubbleH = nameH + textH + padding * 2;
  const bubbleW = isFullWidth
    ? panelRect.w
    : Math.min(maxW, Math.max(...textLines.map(l => ctx.measureText(l).width)) + padding * 2 + 8);

  let bx, by;
  switch (pos) {
    case 'bottom':
      bx = panelRect.x;
      by = panelRect.y + panelRect.h - bubbleH;
      break;
    case 'top':
      bx = panelRect.x;
      by = panelRect.y;
      break;
    case 'center':
      bx = panelRect.x + (panelRect.w - bubbleW) / 2;
      by = panelRect.y + (panelRect.h - bubbleH) / 2;
      break;
    case 'top-left':
      bx = panelRect.x + 8;
      by = panelRect.y + 8;
      break;
    case 'top-right':
      bx = panelRect.x + panelRect.w - bubbleW - 8;
      by = panelRect.y + 8;
      break;
    case 'bottom-left':
      bx = panelRect.x + 8;
      by = panelRect.y + panelRect.h - bubbleH - 8;
      break;
    case 'bottom-right':
      bx = panelRect.x + panelRect.w - bubbleW - 8;
      by = panelRect.y + panelRect.h - bubbleH - 8;
      break;
    default:
      bx = panelRect.x;
      by = panelRect.y + panelRect.h - bubbleH;
  }

  let bgColor, textColor, radius;
  switch (type) {
    case 'subtitle':
      bgColor = 'rgba(0,0,0,0.85)';
      textColor = '#ffffff';
      radius = 0;
      break;
    case 'narration':
      bgColor = 'rgba(0,0,0,0.65)';
      textColor = 'rgba(255,255,255,0.9)';
      radius = 4;
      break;
    case 'label':
      bgColor = 'rgba(220,38,38,0.85)';
      textColor = '#ffffff';
      radius = 3;
      break;
    case 'impact':
      bgColor = 'transparent';
      textColor = '#ffffff';
      radius = 0;
      break;
    case 'topbar':
      bgColor = 'rgba(0,0,0,0.7)';
      textColor = 'rgba(255,255,255,0.8)';
      radius = 0;
      break;
    default:
      bgColor = 'rgba(0,0,0,0.7)';
      textColor = '#ffffff';
      radius = 4;
  }

  if (bubble.bgColor) bgColor = bubble.bgColor;
  if (bubble.color) textColor = bubble.color;

  if (type === 'subtitle' && pos === 'bottom') {
    const grad = ctx.createLinearGradient(bx, by, bx, by + bubbleH);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.3, 'rgba(0,0,0,0.85)');
    grad.addColorStop(1, 'rgba(0,0,0,0.95)');
    ctx.fillStyle = grad;
    ctx.fillRect(bx, by, bubbleW, bubbleH);
  } else if (bgColor !== 'transparent') {
    ctx.fillStyle = bgColor;
    if (radius > 0) {
      roundRect(ctx, bx, by, bubbleW, bubbleH, radius);
      ctx.fill();
    } else {
      ctx.fillRect(bx, by, bubbleW, bubbleH);
    }
  }

  if (type === 'topbar') {
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx, by + bubbleH);
    ctx.lineTo(bx + bubbleW, by + bubbleH);
    ctx.stroke();
  }

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  let textY = by + padding;
  if (nameTag) {
    ctx.font = `bold ${fontSize * 0.7}px ${font.family}`;
    ctx.globalAlpha = 0.6;
    ctx.fillText(nameTag, bx + bubbleW / 2, textY);
    textY += nameH;
    ctx.globalAlpha = 1;
    ctx.font = `${type === 'impact' ? '900 ' : type === 'label' ? 'bold ' : bubble.bold ? 'bold ' : type === 'narration' ? '' : '500 '}${fontSize}px ${font.family}`;
  }

  if (type === 'impact') {
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2;
  } else if (type === 'subtitle') {
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 1;
  }

  const lineH = fontSize * (type === 'impact' ? 1.2 : 1.5);
  for (const line of textLines) {
    ctx.fillText(line, bx + bubbleW / 2, textY);
    textY += lineH;
  }

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
}

function wrapText(ctx, text, maxWidth) {
  if (!text) return [];
  const lines = [];
  const paragraphs = text.split('\n');
  for (const para of paragraphs) {
    let line = '';
    for (const char of para) {
      const testLine = line + char;
      if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
        lines.push(line);
        line = char;
      } else {
        line = testLine;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function exportComicAsImage(pageIndex = 0) {
  const pages = getComicPages();
  if (!pages.length) return null;

  const page = pages[pageIndex] || pages[0];
  const canvas = await renderComicToCanvas(page);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `comic_page_${pageIndex + 1}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      }
      resolve(blob);
    }, 'image/png');
  });
}

export async function exportAllComicPages() {
  const pages = getComicPages();
  const results = [];

  for (let i = 0; i < pages.length; i++) {
    const canvas = await renderComicToCanvas(pages[i]);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (blob) results.push({ index: i, blob, name: `comic_page_${i + 1}.png` });
  }

  return results;
}

export async function exportComicAsPDF() {
  const pages = getComicPages();
  if (!pages.length) return null;

  const canvases = [];
  for (const page of pages) {
    const canvas = await renderComicToCanvas(page);
    canvases.push(canvas);
  }

  try {
    const { default: jsPDF } = await import('jspdf');
    const orientation = PAGE_HEIGHT > PAGE_WIDTH ? 'portrait' : 'landscape';
    const pdf = new jsPDF({
      orientation,
      unit: 'px',
      format: [PAGE_WIDTH, PAGE_HEIGHT],
      hotfixes: ['px_scaling'],
    });

    for (let i = 0; i < canvases.length; i++) {
      if (i > 0) pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT], orientation);
      const imgData = canvases[i].toDataURL('image/jpeg', 0.92);
      pdf.addImage(imgData, 'JPEG', 0, 0, PAGE_WIDTH, PAGE_HEIGHT);
    }

    pdf.save('comic_export.pdf');
    return pdf;
  } catch {
    for (let i = 0; i < canvases.length; i++) {
      await exportComicAsImage(i);
    }
    return null;
  }
}
