import {
  buildProductImagePortfolioLibrary,
  evaluateProductShotQuality,
} from './ProductQuality.js';
import {
  PRODUCT_SHOWCASE_EXAMPLES,
} from './ProductShowcaseExamples.js';
import { escapeHtml } from '../utils.js';

const COVER_WIDTH = 400;
const COVER_HEIGHT = 300;
const COVER_FONT = '"Microsoft YaHei", "PingFang SC", Arial, sans-serif';
const SNAPSHOT_WIDTH = 1080;
const SNAPSHOT_HEIGHT = 1350;

function resolveShowcase(projectOrShowcase) {
  if (projectOrShowcase && projectOrShowcase.productShowcase) return projectOrShowcase.productShowcase;
  if (projectOrShowcase && projectOrShowcase.showcase) return projectOrShowcase.showcase;
  if (projectOrShowcase && projectOrShowcase.productName !== undefined) return projectOrShowcase;
  return {};
}

export function setShowcasePortfolioCase(showcase, marked = true) {
  if (!showcase) return { marked: false, reason: 'no_showcase' };
  const already = !!showcase.portfolioCaseMarked;
  showcase.portfolioCaseMarked = !!marked;
  if (showcase.portfolioCaseMarked) {
    if (!showcase.portfolioCaseMarkedAt) showcase.portfolioCaseMarkedAt = Date.now();
    return { marked: true, wasAlreadyMarked: already };
  }
  delete showcase.portfolioCaseMarkedAt;
  return { marked: false, wasAlreadyMarked: already };
}

export function markShowcaseAsPortfolioCase(showcase) {
  if (!showcase) return { marked: false, reason: 'no_showcase' };
  return setShowcasePortfolioCase(showcase, !showcase.portfolioCaseMarked);
}

export function isShowcasePortfolioCase(showcase) {
  return !!(showcase && showcase.portfolioCaseMarked);
}

export function getPortfolioCases(project, options = {}) {
  const projects = Array.isArray(project) ? project : (project ? [project] : []);
  const cases = [];

  for (const proj of projects) {
    if (!proj) continue;
    const showcase = resolveShowcase(proj);
    if (!isShowcasePortfolioCase(showcase)) continue;
    if (!showcase.productName) continue;

    const portfolio = buildProductImagePortfolioLibrary(showcase);
    const shots = Array.isArray(showcase.shots) ? showcase.shots : [];
    const completedShots = shots.filter(s => s.status === 'completed' && s.imageUrl);

    const bestShot = completedShots.sort((a, b) => {
      const qA = evaluateProductShotQuality(a, showcase).score || 0;
      const qB = evaluateProductShotQuality(b, showcase).score || 0;
      return qB - qA;
    })[0];

    const exampleMatch = PRODUCT_SHOWCASE_EXAMPLES.find(e => e.categoryTemplateId === showcase.categoryTemplateId);

    cases.push({
      id: showcase.id || `case_${cases.length + 1}`,
      projectId: proj.id || '',
      productName: showcase.productName || '',
      category: showcase.category || exampleMatch?.category || '商品图',
      categoryTemplateId: showcase.categoryTemplateId || '',
      platformId: showcase.platformId || '',
      sellingPoints: showcase.sellingPoints || '',
      colorPalette: showcase.colorPalette || '',
      serviceTitle: showcase.serviceTitle || 'AI 商品图定制',
      serviceSubtitle: showcase.serviceSubtitle || '',
      serviceDeliverables: showcase.serviceDeliverables || '',
      serviceProcess: showcase.serviceProcess || '',
      coverImageUrl: bestShot?.imageUrl || '',
      coverPrompt: bestShot?.prompt || '',
      coverModel: bestShot?.model || showcase.imageModel || 'imge-2',
      totalShots: completedShots.length,
      totalGenerated: shots.length,
      bestQualityScore: bestShot ? evaluateProductShotQuality(bestShot, showcase).score || 0 : 0,
      commercialStatus: bestShot ? evaluateProductShotQuality(bestShot, showcase).commercialDecision?.status || '' : '',
      portfolioSummary: portfolio.summary || '',
      suggestedShowcase: portfolio.suggestedShowcaseItems || [],
      markedAt: showcase.portfolioCaseMarkedAt || Date.now(),
      updatedAt: showcase.updatedAt || Date.now(),
    });
  }

  if (options.filter) {
    return filterPortfolioCases(cases, options.filter);
  }

  cases.sort((a, b) => (b.markedAt || 0) - (a.markedAt || 0));
  return cases;
}

const CATEGORY_LABEL_MAP = {
  skincare: '护肤品',
  fragrance: '香水香氛',
  jewelry: '首饰',
  electronics: '数码电子',
  home_living: '家居生活',
  apparel: '服饰穿搭',
  packaged_food: '包装食品',
  coffee_tea: '咖啡茶饮',
  general: '通用',
};

export function getPortfolioFilterOptions(cases) {
  const categories = new Map();
  const styles = new Map();
  const purposes = new Map();

  for (const item of cases) {
    const catLabel = CATEGORY_LABEL_MAP[item.categoryTemplateId] || item.category;
    categories.set(catLabel, (categories.get(catLabel) || 0) + 1);

    const styleKey = item.commercialStatus || '未评级';
    styles.set(styleKey, (styles.get(styleKey) || 0) + 1);

    const purpose = item.sellingPoints?.split(',')[0]?.trim() || '商品展示';
    purposes.set(purpose, (purposes.get(purpose) || 0) + 1);
  }

  return {
    categories: Array.from(categories.entries()).map(([label, count]) => ({ label, count })),
    styles: Array.from(styles.entries()).map(([label, count]) => ({ label, count })),
    purposes: Array.from(purposes.entries()).map(([label, count]) => ({ label, count })),
  };
}

export function filterPortfolioCases(cases, filterOptions = {}) {
  const { category, style, purpose, search } = filterOptions;
  return cases.filter(item => {
    if (category) {
      const catLabel = CATEGORY_LABEL_MAP[item.categoryTemplateId] || item.category;
      if (catLabel !== category) return false;
    }
    if (style) {
      if (item.commercialStatus !== style) return false;
    }
    if (purpose) {
      const firstPurpose = item.sellingPoints?.split(',')[0]?.trim() || '';
      if (firstPurpose !== purpose) return false;
    }
    if (search) {
      const kw = search.toLowerCase();
      const text = `${item.productName} ${item.category} ${item.sellingPoints} ${item.serviceTitle}`.toLowerCase();
      if (!text.includes(kw)) return false;
    }
    return true;
  });
}

function drawCaseCoverCanvas(item, bestShotImage = null) {
  const canvas = document.createElement('canvas');
  canvas.width = COVER_WIDTH;
  canvas.height = COVER_HEIGHT;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, COVER_HEIGHT);
  grad.addColorStop(0, '#1e293b');
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, COVER_WIDTH, COVER_HEIGHT);

  if (bestShotImage) {
    try {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.drawImage(bestShotImage, 0, 0, COVER_WIDTH, COVER_HEIGHT);
      ctx.restore();
    } catch (_) { /* ignore draw failure */ }
  }

  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 0, COVER_WIDTH, COVER_HEIGHT);

  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, 0, COVER_WIDTH, 4);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = `bold 28px ${COVER_FONT}`;
  const name = item.productName || '商品图案例';
  ctx.fillText(name.length > 14 ? name.slice(0, 13) + '...' : name, 24, COVER_HEIGHT - 110);

  ctx.font = `500 15px ${COVER_FONT}`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`${item.category || ''} · ${item.totalShots || 0} 张成图`, 24, COVER_HEIGHT - 78);

  ctx.fillStyle = 'rgba(56,189,248,0.15)';
  const tagW = ctx.measureText(item.commercialStatus || 'portfolio').width + 24;
  ctx.beginPath();
  const tagX = 24, tagY = COVER_HEIGHT - 176;
  if (item.commercialStatus) {
    ctx.roundRect(tagX, tagY, tagW, 28, 14);
    ctx.fill();
    ctx.fillStyle = '#7dd3fc';
    ctx.font = `600 13px ${COVER_FONT}`;
    ctx.fillText(item.commercialStatus, tagX + 12, tagY + 19);
  }

  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.font = `400 12px ${COVER_FONT}`;
  const serviceLine = item.serviceTitle || '';
  if (serviceLine.length > 36) {
    const lines = [serviceLine.slice(0, 36), serviceLine.slice(36, 72)].filter(Boolean);
    ctx.fillText(lines[0], 24, COVER_HEIGHT - 44);
    if (lines[1]) ctx.fillText(lines[1], 24, COVER_HEIGHT - 26);
  } else {
    ctx.fillText(serviceLine, 24, COVER_HEIGHT - 44);
  }

  return canvas;
}

export function generatePortfolioCaseCover(item, existingImage = null) {
  return drawCaseCoverCanvas(item, existingImage);
}

function splitCaseText(value, separator = /[,，、\n]/) {
  return String(value || '')
    .split(separator)
    .map(item => item.trim())
    .filter(Boolean);
}

function wrapCanvasText(ctx, text, maxWidth, maxLines = 99) {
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

function drawCanvasRoundRect(ctx, x, y, width, height, radius, fillStyle, strokeStyle = '') {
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

function drawCaseSnapshotPill(ctx, label, x, y, options = {}) {
  const text = String(label || '').trim();
  if (!text) return { width: 0, height: 0 };
  ctx.font = `${options.weight || 700} ${options.fontSize || 24}px ${COVER_FONT}`;
  const width = Math.min(options.maxWidth || 390, ctx.measureText(text).width + (options.paddingX || 28) * 2);
  const height = options.height || 50;
  drawCanvasRoundRect(ctx, x, y, width, height, height / 2, options.fill || 'rgba(255,255,255,0.10)', options.stroke || '');
  ctx.fillStyle = options.color || '#f8fafc';
  ctx.fillText(text.length > 16 ? `${text.slice(0, 15)}...` : text, x + (options.paddingX || 28), y + height / 2 + 9);
  return { width, height };
}

export function buildPortfolioCaseSnapshot(caseItem = {}) {
  const sellingPoints = splitCaseText(caseItem.sellingPoints).slice(0, 6);
  const deliverables = splitCaseText(caseItem.serviceDeliverables || '白底主图, 海报, 详情页, 社媒图').slice(0, 6);
  const suggested = Array.isArray(caseItem.suggestedShowcase) ? caseItem.suggestedShowcase.slice(0, 6) : [];
  const displayShots = suggested.map(item => ({
    title: item.title || '精选成图',
    categoryLabel: item.categoryLabel || item.categoryId || '商品图',
    imageUrl: item.imageUrl || '',
    qualityScore: item.qualityScore || 0,
  }));

  return {
    version: 1,
    caseId: caseItem.id || '',
    productName: caseItem.productName || '商品图案例',
    title: caseItem.serviceTitle || `${caseItem.productName || '商品'} AI 商品图案例`,
    subtitle: caseItem.serviceSubtitle || '主图、海报、详情页、社媒封面一站式展示',
    category: caseItem.category || '商品图',
    platformId: caseItem.platformId || '',
    coverImageUrl: caseItem.coverImageUrl || '',
    sellingPoints,
    deliverables,
    displayShots,
    stats: [
      { label: '成图数', value: String(caseItem.totalShots || 0) },
      { label: '质量分', value: String(caseItem.bestQualityScore || 0) },
      { label: '模型', value: caseItem.coverModel || 'imge-2' },
      { label: '状态', value: caseItem.commercialStatus || 'portfolio' },
    ],
    customerPitch: [
      caseItem.portfolioSummary || '',
      caseItem.serviceDeliverables ? `可交付：${caseItem.serviceDeliverables}` : '',
      caseItem.serviceProcess ? `流程：${caseItem.serviceProcess}` : '',
    ].filter(Boolean),
    markdownFileName: `${(caseItem.productName || '商品图案例').replace(/[\\/:*?"<>|]/g, '-')}_案例截图说明.md`,
    imageFileName: `${(caseItem.productName || '商品图案例').replace(/[\\/:*?"<>|]/g, '-')}_案例首图.png`,
  };
}

export function renderPortfolioCaseSnapshotMarkdown(caseItem = {}) {
  const snapshot = buildPortfolioCaseSnapshot(caseItem);
  const lines = [
    `# ${snapshot.productName}｜案例截图说明`,
    '',
    `服务标题：${snapshot.title}`,
    `品类：${snapshot.category}`,
    `平台：${snapshot.platformId || '通用'}`,
    `模型：${snapshot.stats.find(item => item.label === '模型')?.value || 'imge-2'}`,
    `成图数：${snapshot.stats.find(item => item.label === '成图数')?.value || 0}`,
    `质量分：${snapshot.stats.find(item => item.label === '质量分')?.value || 0}`,
    '',
    '## 卖点',
    ...(snapshot.sellingPoints.length ? snapshot.sellingPoints.map(item => `- ${item}`) : ['- 待补充商品卖点']),
    '',
    '## 交付内容',
    ...(snapshot.deliverables.length ? snapshot.deliverables.map(item => `- ${item}`) : ['- 白底主图', '- 海报', '- 详情页', '- 社媒图']),
    '',
    '## 精选成图',
    ...(snapshot.displayShots.length ? snapshot.displayShots.map(item => `- ${item.title}｜${item.categoryLabel}｜${item.qualityScore} 分`) : ['- 暂无可展示成图']),
    '',
    '## 客户说明',
    ...(snapshot.customerPitch.length ? snapshot.customerPitch.map(item => `- ${item}`) : ['- 适合作为接单案例、店铺首图或客户沟通展示。']),
  ];
  return lines.join('\n');
}

export function renderPortfolioCaseSnapshotCanvas(caseItem = {}, options = {}) {
  const snapshot = buildPortfolioCaseSnapshot(caseItem);
  const canvas = document.createElement('canvas');
  canvas.width = SNAPSHOT_WIDTH;
  canvas.height = SNAPSHOT_HEIGHT;
  const ctx = canvas.getContext('2d');
  const accent = options.accent || '#38bdf8';

  const bg = ctx.createLinearGradient(0, 0, SNAPSHOT_WIDTH, SNAPSHOT_HEIGHT);
  bg.addColorStop(0, '#07111f');
  bg.addColorStop(0.5, '#101827');
  bg.addColorStop(1, '#14202f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, SNAPSHOT_WIDTH, SNAPSHOT_HEIGHT);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, SNAPSHOT_WIDTH, 10);

  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.beginPath();
  ctx.arc(920, 148, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(120, 1190, 280, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = `700 26px ${COVER_FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.fillText('AI 商品图案例展示', 72, 112);

  ctx.font = `900 70px ${COVER_FONT}`;
  ctx.fillStyle = '#ffffff';
  wrapCanvasText(ctx, snapshot.productName, 760, 2).forEach((line, index) => {
    ctx.fillText(line, 72, 205 + index * 78);
  });

  ctx.font = `500 30px ${COVER_FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  wrapCanvasText(ctx, snapshot.subtitle, 760, 2).forEach((line, index) => {
    ctx.fillText(line, 76, 355 + index * 42);
  });

  const image = options.coverImage || null;
  drawCanvasRoundRect(ctx, 650, 88, 358, 358, 34, 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0.13)');
  if (image) {
    try {
      ctx.save();
      ctx.beginPath();
      ctx.rect(650, 88, 358, 358);
      ctx.clip();
      ctx.drawImage(image, 650, 88, 358, 358);
      ctx.restore();
    } catch (_) {
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.font = `600 30px ${COVER_FONT}`;
      ctx.fillText('案例图', 786, 280);
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.font = `600 30px ${COVER_FONT}`;
    ctx.fillText('案例图', 786, 280);
  }

  const statY = 500;
  snapshot.stats.forEach((item, index) => {
    const x = 72 + index * 238;
    drawCanvasRoundRect(ctx, x, statY, 214, 128, 26, 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0.12)');
    ctx.font = `700 32px ${COVER_FONT}`;
    ctx.fillStyle = index === 2 ? '#f8fafc' : accent;
    ctx.fillText(String(item.value).slice(0, 9), x + 24, statY + 58);
    ctx.font = `500 21px ${COVER_FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    ctx.fillText(item.label, x + 24, statY + 94);
  });

  drawCanvasRoundRect(ctx, 72, 680, 936, 214, 30, 'rgba(0,0,0,0.20)', 'rgba(255,255,255,0.12)');
  ctx.font = `700 25px ${COVER_FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText('核心卖点', 112, 732);
  let pillX = 112;
  let pillY = 762;
  for (const item of snapshot.sellingPoints.length ? snapshot.sellingPoints : ['接单展示', '商品图定制']) {
    const pill = drawCaseSnapshotPill(ctx, item, pillX, pillY, { fill: 'rgba(56,189,248,0.14)', color: '#dff6ff', maxWidth: 390 });
    pillX += pill.width + 14;
    if (pillX > 780) {
      pillX = 112;
      pillY += 62;
    }
  }

  drawCanvasRoundRect(ctx, 72, 934, 444, 262, 30, 'rgba(255,255,255,0.07)', 'rgba(255,255,255,0.12)');
  drawCanvasRoundRect(ctx, 564, 934, 444, 262, 30, 'rgba(255,255,255,0.07)', 'rgba(255,255,255,0.12)');
  ctx.font = `700 25px ${COVER_FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText('交付内容', 112, 990);
  ctx.fillText('客户说明', 604, 990);

  ctx.font = `500 27px ${COVER_FONT}`;
  ctx.fillStyle = '#f8fafc';
  snapshot.deliverables.slice(0, 4).forEach((item, index) => {
    ctx.fillText(`${index + 1}. ${item}`.slice(0, 18), 112, 1044 + index * 43);
  });

  ctx.font = `500 24px ${COVER_FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  wrapCanvasText(ctx, snapshot.customerPitch.join('；') || '适合作为接单案例、店铺首图或客户沟通展示。', 344, 4)
    .forEach((line, index) => ctx.fillText(line, 604, 1044 + index * 38));

  ctx.font = `500 22px ${COVER_FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.46)';
  ctx.fillText('适合发布到闲鱼 / 淘宝 / 小红书 / 朋友圈接单展示', 72, 1268);
  drawCanvasRoundRect(ctx, 710, 1232, 298, 74, 22, accent);
  ctx.font = `800 27px ${COVER_FONT}`;
  ctx.fillStyle = '#020617';
  ctx.fillText('可按需定制出图', 756, 1278);

  return canvas;
}

export function buildPortfolioCaseGalleryHtml(cases = [], options = {}) {
  const filters = options.filters || getPortfolioFilterOptions(cases);
  const activeCategory = options.activeCategory || options.category || '';
  const activeStyle = options.activeStyle || options.style || '';
  const activePurpose = options.activePurpose || options.purpose || '';
  const search = options.search || '';
  const visibleCases = filterPortfolioCases(cases, {
    category: activeCategory,
    style: activeStyle,
    purpose: activePurpose,
    search,
  });

  const filterBar = `
    <div class="flex flex-wrap gap-2 mb-4">
      <div class="text-[11px] text-gray-500 self-center mr-1">筛选：</div>
      <select id="portfolioFilterCategory" class="bg-bg-800 border border-line rounded px-2 py-1 text-xs text-gray-300 focus:outline-none">
        <option value="">全部品类 (${cases.length})</option>
        ${filters.categories.map(c =>
          `<option value="${escapeHtml(c.label)}" ${c.label === activeCategory ? 'selected' : ''}>${escapeHtml(c.label)} (${c.count})</option>`
        ).join('')}
      </select>
      <select id="portfolioFilterStyle" class="bg-bg-800 border border-line rounded px-2 py-1 text-xs text-gray-300 focus:outline-none">
        <option value="">全部状态</option>
        ${filters.styles.map(s =>
          `<option value="${escapeHtml(s.label)}" ${s.label === activeStyle ? 'selected' : ''}>${escapeHtml(s.label)} (${s.count})</option>`
        ).join('')}
      </select>
      <select id="portfolioFilterPurpose" class="bg-bg-800 border border-line rounded px-2 py-1 text-xs text-gray-300 focus:outline-none">
        <option value="">全部用途</option>
        ${filters.purposes.map(p =>
          `<option value="${escapeHtml(p.label)}" ${p.label === activePurpose ? 'selected' : ''}>${escapeHtml(p.label)} (${p.count})</option>`
        ).join('')}
      </select>
      <input id="portfolioFilterSearch" type="text" value="${escapeHtml(search)}" placeholder="搜索案例..." class="bg-bg-800 border border-line rounded px-2 py-1 text-xs text-gray-300 w-36 focus:outline-none" />
      <button id="btnPortfolioExportHtml" class="ml-auto px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-xs text-emerald-300 transition">导出案例页 HTML</button>
      <button id="btnPortfolioExportSnapshotPack" class="px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-xs text-sky-300 transition">导出截图说明</button>
      <button id="btnPortfolioDownloadSnapshotPng" class="px-3 py-1.5 rounded-lg bg-accent/15 hover:bg-accent/25 border border-accent/30 text-xs text-accent transition">导出首图 PNG</button>
    </div>
  `;

  if (!cases.length) {
    return `
      <div class="rounded-xl border border-line bg-bg-900/40 p-4" data-product-section="portfolio-case-gallery">
        <h2 class="text-sm font-semibold text-gray-100 flex items-center gap-2"><span>📂</span> 精选案例主页</h2>
        <p class="text-[11px] text-gray-500 mt-0.5">一键标记“接单案例”后，自动生成封面、筛选和客户案例页。</p>
        ${filterBar}
        <div class="text-center py-12 text-gray-500">
          <p class="text-2xl mb-2">📭</p>
          <p class="text-xs">还没有标记任何案例。跑完商品图后，点击「标记为接单案例」即可收录。</p>
        </div>
      </div>
    `;
  }

  const gridCards = visibleCases.map((item, index) => `
    <div class="rounded-lg border border-line/60 bg-bg-900/50 overflow-hidden group hover:border-accent/30 transition" data-portfolio-case-id="${escapeHtml(item.id)}" data-portfolio-case-category="${escapeHtml(CATEGORY_LABEL_MAP[item.categoryTemplateId] || item.category)}" data-portfolio-case-style="${escapeHtml(item.commercialStatus || '')}" data-portfolio-case-purpose="${escapeHtml(item.sellingPoints?.split(',')[0]?.trim() || '商品展示')}">
      <div class="relative h-36 bg-bg-800 flex items-center justify-center overflow-hidden">
        ${item.coverImageUrl
          ? `<img src="${escapeHtml(item.coverImageUrl)}" alt="${escapeHtml(item.productName)}" class="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition" loading="lazy" onerror="this.style.display='none'" />`
          : `<span class="text-3xl text-gray-700">📦</span>`}
        <div class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2">
          <span class="text-[10px] text-gray-300">${escapeHtml(item.category)} · ${item.totalShots} 张</span>
        </div>
      </div>
      <div class="p-3">
        <div class="text-xs font-semibold text-gray-100 truncate">${escapeHtml(item.productName)}</div>
        <div class="text-[10px] text-gray-500 mt-0.5 line-clamp-2">${escapeHtml(item.sellingPoints || item.serviceTitle)}</div>
        <div class="flex items-center justify-between mt-2">
          <span class="text-[10px] text-gray-600">质量分 ${item.bestQualityScore}</span>
          <button class="portfolio-case-unmark-btn text-[10px] text-red-400/70 hover:text-red-400 transition" data-case-id="${escapeHtml(item.id)}">取消标记</button>
        </div>
      </div>
    </div>
  `).join('');

  return `
    <div class="rounded-xl border border-line bg-bg-900/40 p-4" data-product-section="portfolio-case-gallery">
      <div class="flex items-start justify-between mb-3">
        <div>
          <h2 class="text-sm font-semibold text-gray-100 flex items-center gap-2"><span>📂</span> 精选案例主页</h2>
          <p class="text-[11px] text-gray-500 mt-0.5">已收录 <strong class="text-accent">${cases.length}</strong> 个接单案例，支持按品类/状态/关键词筛选</p>
        </div>
      </div>
      ${filterBar}
      ${visibleCases.length ? `
        <div class="mb-2 text-[10px] text-gray-500">当前显示 ${visibleCases.length}/${cases.length} 个案例</div>
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          ${gridCards}
        </div>
      ` : `
        <div class="rounded-lg border border-line/50 bg-bg-900/35 py-10 text-center text-xs text-gray-500">
          没有符合当前筛选条件的案例。
        </div>
      `}
    </div>
  `;
}

export function buildPortfolioCaseExportHtml(cases = []) {
  const dateStr = new Date().toLocaleDateString('zh-CN');
  const cards = cases.map(item => `
    <div class="card">
      ${item.coverImageUrl ? `<img src="${escapeHtml(item.coverImageUrl)}" alt="${escapeHtml(item.productName)}" class="card-image" />` : ''}
      <div class="card-body">
        <div class="card-category">${escapeHtml(item.category)} · ${item.totalShots} 张成图</div>
        <h3>${escapeHtml(item.productName)}</h3>
        <p class="selling">${escapeHtml(item.sellingPoints)}</p>
        <div class="meta">
          <span>🌟 质量分 ${item.bestQualityScore}</span>
          <span>🖼️ ${escapeHtml(item.commercialStatus || 'portfolio')}</span>
          <span>📐 ${escapeHtml(item.platformId || '商品图')}</span>
        </div>
        <div class="prompt-section">
          <div class="label">参考 Prompt</div>
          <code>${escapeHtml(item.coverPrompt || '暂无 prompt 记录')}</code>
        </div>
        <div class="prompt-section" style="margin-top:8px">
          <div class="label">模型</div>
          <code>${escapeHtml(item.coverModel || 'imge-2')}</code>
        </div>
        <div class="service-info">
          <strong>${escapeHtml(item.serviceTitle)}</strong><br />
          ${escapeHtml(item.serviceSubtitle)}<br /><br />
          <strong>交付内容：</strong>${escapeHtml(item.serviceDeliverables || '白底主图, 海报, 详情页, 社媒图')}
        </div>
      </div>
    </div>
  `).join('');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>我的商品图案例作品集 - ${dateStr}</title>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: "Microsoft YaHei", "PingFang SC", Arial, sans-serif; background: #0f172a; color: #e2e8f0; padding: 40px 20px; }
.header { max-width: 1200px; margin: 0 auto 32px; text-align: center; }
.header h1 { font-size: 32px; font-weight: 800; background: linear-gradient(135deg, #38bdf8, #818cf8); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
.header p { color: #94a3b8; margin-top: 8px; font-size: 14px; }
.stats { display: flex; justify-content: center; gap: 24px; margin-top: 16px; }
.stat { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 12px 20px; text-align: center; }
.stat-value { font-size: 24px; font-weight: 700; color: #38bdf8; }
.stat-label { font-size: 11px; color: #94a3b8; margin-top: 2px; }
.grid { max-width: 1200px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 20px; }
.card { background: #1e293b; border: 1px solid #334155; border-radius: 16px; overflow: hidden; }
.card-image { width: 100%; height: 220px; object-fit: cover; }
.card-body { padding: 20px; }
.card-category { font-size: 11px; color: #38bdf8; font-weight: 600; margin-bottom: 6px; }
.card-body h3 { font-size: 18px; font-weight: 700; margin-bottom: 8px; }
.selling { font-size: 12px; color: #94a3b8; margin-bottom: 12px; line-height: 1.6; }
.meta { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; font-size: 11px; color: #64748b; }
.prompt-section { margin-top: 12px; }
.label { font-size: 10px; text-transform: uppercase; color: #475569; margin-bottom: 4px; font-weight: 600; }
code { display: block; background: #0f172a; border-radius: 8px; padding: 10px 12px; font-size: 11px; color: #cbd5e1; white-space: pre-wrap; word-break: break-all; line-height: 1.5; }
.service-info { margin-top: 16px; padding-top: 12px; border-top: 1px solid #334155; font-size: 12px; color: #94a3b8; line-height: 1.7; }
.service-info strong { color: #e2e8f0; }
.footer { text-align: center; margin-top: 40px; color: #475569; font-size: 11px; }
</style>
</head>
<body>
<div class="header">
  <h1>我的商品图案例作品集</h1>
  <p>AI 商品图定制接单 · 精选案例展示 · ${dateStr}</p>
  <div class="stats">
    <div class="stat"><div class="stat-value">${cases.length}</div><div class="stat-label">精选案例</div></div>
    <div class="stat"><div class="stat-value">${new Set(cases.map(c => c.category)).size}</div><div class="stat-label">覆盖品类</div></div>
    <div class="stat"><div class="stat-value">${cases.reduce((sum, c) => sum + c.totalShots, 0)}</div><div class="stat-label">总成图数</div></div>
    <div class="stat"><div class="stat-value">${Math.round(cases.reduce((sum, c) => sum + c.bestQualityScore, 0) / Math.max(1, cases.length))}</div><div class="stat-label">均质量分</div></div>
  </div>
</div>
<div class="grid">${cards}</div>
<div class="footer">由 StudGoon AI 商品图工作台自动生成 · 仅供客户参考 · ${dateStr}</div>
</body>
</html>`;
}

export function exportPortfolioCaseHtml(cases = []) {
  const html = buildPortfolioCaseExportHtml(cases);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `商品图案例作品集_${new Date().toISOString().slice(0, 10)}.html`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
