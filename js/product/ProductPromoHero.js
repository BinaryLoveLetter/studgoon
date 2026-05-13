const HERO_WIDTH = 1200;
const HERO_HEIGHT = 630;
const FONT_FAMILY = '"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", "Inter", Arial, sans-serif';

export const PROMO_HERO_IDENTITIES = [
  {
    id: 'product_service',
    name: '商品图接单',
    icon: '📦',
    tagline: '电商商品图定制服务',
    offer: '我提供的服务',
    defaultTitle: 'AI 商品图定制出图',
    defaultSubtitle: '主图、海报、详情页、社媒封面一站式生成',
    deliverableHint: '白底主图, 广告海报, 小红书种草, 详情页卖点, 材质特写',
    processHint: '提供商品资料, 确认风格方向, 批量生成初稿, 精修筛选交付',
    cta: '立即咨询 →',
  },
  {
    id: 'taobao_main',
    name: '淘宝主图',
    icon: '🛒',
    tagline: '淘宝/天猫商品主图设计',
    offer: '主图设计服务',
    defaultTitle: '淘宝商品主图定制',
    defaultSubtitle: '高点击率主图、白底图、透明图、场景图一站式交付',
    deliverableHint: '800×800 白底主图, 场景展示图, 透明 PNG, 详情页头图',
    processHint: '确认商品品类, 提供产品图和卖点, 批量出图, 按平台规范交付',
    cta: '获取报价 →',
  },
  {
    id: 'xiaohongshu_cover',
    name: '小红书封面',
    icon: '📕',
    tagline: '小红书笔记封面设计',
    offer: '封面设计服务',
    defaultTitle: '小红书封面图定制',
    defaultSubtitle: '种草风、测评风、合集风封面，适配 3:4 竖版笔记',
    deliverableHint: '3:4 竖版封面, 种草首图, 合集封面, 测评对比图',
    processHint: '确认内容方向, 提供产品图和文案, 生成封面初稿, 微调交付',
    cta: '看看案例 →',
  },
  {
    id: 'poster_design',
    name: '海报设计',
    icon: '🎨',
    tagline: '商业海报/促销活动视觉设计',
    offer: '海报设计服务',
    defaultTitle: '商业海报视觉设计',
    defaultSubtitle: '促销海报、活动 banner、品牌形象图、节日营销图',
    deliverableHint: '竖版海报, 横版 banner, 方形社媒图, 品牌 KV 图',
    processHint: '确认活动主题, 提供素材和文案, 生成多版方案, 选稿精修',
    cta: '开始设计 →',
  },
  {
    id: 'ai_outsource',
    name: 'AI 出图代做',
    icon: '🤖',
    tagline: 'AI 图像生成代做服务',
    offer: '代出图服务',
    defaultTitle: 'AI 图像生成代做',
    defaultSubtitle: '文生图、图生图、风格迁移、批量出图 — 你提需求，我跑模型',
    deliverableHint: '文生图, 图生图, 风格转换, 批量出图, 模型代跑',
    processHint: '确认需求和风格, 调试 prompt, 批量生成, 筛选精品交付',
    cta: '提交需求 →',
  },
];

export const PROMO_HERO_STYLES = [
  {
    id: 'clean_business',
    name: '极简商务',
    background: '#0f172a',
    accent: '#38bdf8',
    subtitle: '#94a3b8',
    tagBg: 'rgba(56,189,248,0.12)',
    tagText: '#7dd3fc',
    gradient: ['#0f172a', '#1e293b', '#0f172a'],
  },
  {
    id: 'xianyu_freelancer',
    name: '咸鱼接单',
    background: '#1a1a2e',
    accent: '#f59e0b',
    subtitle: '#a1a1aa',
    tagBg: 'rgba(245,158,11,0.12)',
    tagText: '#fcd34d',
    gradient: ['#1a1a2e', '#16213e', '#1a1a2e'],
  },
  {
    id: 'taobao_service',
    name: '淘宝服务图',
    background: '#18181b',
    accent: '#f87171',
    subtitle: '#d4d4d8',
    tagBg: 'rgba(248,113,113,0.12)',
    tagText: '#fca5a5',
    gradient: ['#18181b', '#27272a', '#18181b'],
  },
  {
    id: 'xhs_planting',
    name: '小红书种草',
    background: '#1c1917',
    accent: '#a78bfa',
    subtitle: '#d6d3d1',
    tagBg: 'rgba(167,139,250,0.12)',
    tagText: '#c4b5fd',
    gradient: ['#1c1917', '#292524', '#1c1917'],
  },
  {
    id: 'design_studio',
    name: '设计工作室',
    background: '#0c0a09',
    accent: '#34d399',
    subtitle: '#a8a29e',
    tagBg: 'rgba(52,211,153,0.12)',
    tagText: '#6ee7b7',
    gradient: ['#0c0a09', '#1c1917', '#0c0a09'],
  },
];

export function getPromoHeroIdentity(identityId) {
  return PROMO_HERO_IDENTITIES.find(i => i.id === identityId) || PROMO_HERO_IDENTITIES[0];
}

export function getPromoHeroStyle(styleId) {
  return PROMO_HERO_STYLES.find(s => s.id === styleId) || PROMO_HERO_STYLES[0];
}

export function buildPromoHeroConfig(identityId, styleId, showcase = {}) {
  const identity = getPromoHeroIdentity(identityId);
  const style = getPromoHeroStyle(styleId);

  const title = (showcase.serviceTitle || '').trim() || identity.defaultTitle;
  const subtitle = (showcase.serviceSubtitle || '').trim() || identity.defaultSubtitle;
  const deliverables = (showcase.serviceDeliverables || identity.deliverableHint)
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
    .slice(0, 5);
  const process = (showcase.serviceProcess || identity.processHint)
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
    .slice(0, 4);
  const cta = identity.cta;
  const tagline = identity.tagline;
  const productLine = [
    showcase.category,
    showcase.productName,
  ].filter(Boolean).join(' · ') || '全品类商品图';
  const completedImage = Array.isArray(showcase.shots)
    ? showcase.shots.find(s => s.status === 'completed' && s.imageUrl && !/^https:\/\/placehold\.co\//i.test(s.imageUrl))
      || showcase.shots.find(s => s.imageUrl && !/^https:\/\/placehold\.co\//i.test(s.imageUrl))
    : null;
  const imageUrl = completedImage?.imageUrl || showcase.referenceImageUrl || '';

  return {
    identity,
    style,
    title,
    subtitle,
    deliverables,
    process,
    cta,
    tagline,
    productLine,
    backgroundImageUrl: imageUrl || '',
  };
}

export function loadPromoHeroBackgroundImage(imageUrl = '') {
  const url = String(imageUrl || '').trim();
  if (!url || typeof Image === 'undefined') return Promise.resolve(null);

  return new Promise(resolve => {
    const image = new Image();
    if (!/^data:|^blob:/i.test(url)) {
      image.crossOrigin = 'anonymous';
    }
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
  });
}

function drawRoundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function setFont(ctx, weight, size) {
  ctx.font = `${weight} ${size}px ${FONT_FAMILY}`;
}

function wrapLines(ctx, text, maxWidth, maxLines = 99) {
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

function drawPill(ctx, text, x, y, bgColor, textColor, fontSize = 20) {
  const paddingX = 16;
  const height = 36;
  setFont(ctx, '600', fontSize);
  const label = String(text || '').trim();
  if (!label) return { width: 0, height };
  const w = Math.min(340, ctx.measureText(label).width + paddingX * 2);
  drawRoundRect(ctx, x, y, w, height, 18);
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.fillStyle = textColor;
  ctx.fillText(label, x + paddingX, y + 24);
  return { width: w, height };
}

function drawHeroBackground(ctx, style) {
  const grad = ctx.createLinearGradient(0, 0, HERO_WIDTH, HERO_HEIGHT);
  grad.addColorStop(0, style.gradient[0]);
  grad.addColorStop(0.5, style.gradient[1]);
  grad.addColorStop(1, style.gradient[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, HERO_WIDTH, HERO_HEIGHT);

  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  ctx.beginPath();
  ctx.arc(HERO_WIDTH - 160, 120, 280, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(130, HERO_HEIGHT - 100, 220, 0, Math.PI * 2);
  ctx.fill();
}

export function renderPromoHeroToCanvas(config, options = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = HERO_WIDTH;
  canvas.height = HERO_HEIGHT;
  const ctx = canvas.getContext('2d');

  drawHeroBackground(ctx, config.style);

  ctx.fillStyle = config.style.accent;
  ctx.fillRect(0, 0, HERO_WIDTH, 6);

  setFont(ctx, '700', 22);
  ctx.fillStyle = config.style.accent;
  ctx.fillText(config.tagline, 72, 82);

  setFont(ctx, '900', 64);
  ctx.fillStyle = '#ffffff';
  const titleBottom = wrapLines(ctx, config.title, 780, 2).reduce((y, line, i) => {
    ctx.fillText(line, 72, 172 + i * 74);
    return 172 + (i + 1) * 74;
  }, 172);

  setFont(ctx, '500', 28);
  ctx.fillStyle = config.style.subtitle;
  const subtitleBottom = wrapLines(ctx, config.subtitle, 780, 2).reduce((y, line, i) => {
    ctx.fillText(line, 72, titleBottom + 20 + i * 36);
    return titleBottom + 20 + (i + 1) * 36;
  }, titleBottom + 20);

  drawPill(ctx, config.identity.name, 72, 94, config.style.tagBg, config.style.tagText, 22);

  const cardY = Math.max(subtitleBottom + 32, 360);
  drawRoundRect(ctx, 72, cardY, 780, 54, 14);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fill();
  setFont(ctx, '600', 18);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillText(config.offer, 96, cardY + 35);

  let px = 96;
  let py = cardY + 12;
  for (const item of config.deliverables) {
    const p = drawPill(ctx, item, px, py, 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0.78)', 18);
    px += p.width + 10;
    if (px > 720) {
      px = 96;
      py += 44;
    }
  }

  const processY = py + 52;
  setFont(ctx, '600', 18);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillText('合作流程', 96, processY);

  config.process.forEach((item, i) => {
    const ix = 96 + i * 185;
    drawRoundRect(ctx, ix, processY + 10, 28, 28, 14);
    ctx.fillStyle = config.style.accent;
    ctx.fill();
    setFont(ctx, '800', 16);
    ctx.fillStyle = '#020617';
    ctx.fillText(String(i + 1), ix + 10, processY + 30);

    setFont(ctx, '500', 17);
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.fillText(item, ix + 38, processY + 31);
  });

  drawRoundRect(ctx, 72, processY + 60, 780, 50, 14);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fill();
  setFont(ctx, '400', 17);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText('适用品类', 96, processY + 92);
  setFont(ctx, '600', 17);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(config.productLine, 200, processY + 92);

  setFont(ctx, '800', 26);
  ctx.fillStyle = config.style.accent;
  ctx.fillText(config.cta, 72, HERO_HEIGHT - 68);

  const rightX = HERO_WIDTH - 440;
  drawRoundRect(ctx, rightX, 90, 360, 440, 20);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (config.backgroundImageUrl && options.backgroundImage) {
    try {
      ctx.save();
      ctx.beginPath();
      drawRoundRect(ctx, rightX, 90, 360, 440, 20);
      ctx.clip();
      ctx.drawImage(options.backgroundImage, rightX, 90, 360, 440);
      ctx.restore();
    } catch (_) {
      setFont(ctx, '400', 20);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillText('案例图区域', rightX + 110, 320);
    }
  } else {
    setFont(ctx, '500', 28);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillText('案例图', rightX + 128, 310);
    setFont(ctx, '400', 18);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillText('可拖入成图作为展示', rightX + 92, 342);
  }

  return canvas;
}

export function downloadPromoHero(config, backgroundImage = null, options = {}) {
  const canvas = renderPromoHeroToCanvas(config, { backgroundImage });
  try {
    canvas.toBlob((blob) => {
      if (!blob) {
        options.onError?.(new Error('canvas_to_blob_failed'));
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const name = `${(config.identity.name || '首图').replace(/\s+/g, '-')}_${(config.style.name || 'style').replace(/\s+/g, '-')}.png`;
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }, 'image/png');
    return true;
  } catch (error) {
    options.onError?.(error);
    return false;
  }
}
