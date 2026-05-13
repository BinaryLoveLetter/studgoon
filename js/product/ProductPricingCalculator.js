import { ensureProductShowcase } from './ProductImageWorkflow.js';
import { PRODUCT_SERVICE_PACKAGES } from './ProductDelivery.js';

const PRICE_PER_SHOT = {
  basic: 15,
  commercial: 25,
  luxury: 40,
};

const URGENCY_MULTIPLIER = {
  normal: 1.0,
  urgent: 1.5,
  rush: 2.0,
};

const COMMERCIAL_USE_FEE = {
  personal: 0,
  brand_small: 0.15,
  brand_medium: 0.3,
  commercial_full: 0.5,
};

const PLATFORM_FEE = {
  single: 0,
  multi_2: 0.1,
  multi_3plus: 0.2,
};

const REVISION_PRICE = {
  included: 2,
  extra: 30,
};

const STYLE_TIERS = [
  { id: 'basic', label: '基础商业摄影', pricePerShot: PRICE_PER_SHOT.basic },
  { id: 'commercial', label: '高级商业广告', pricePerShot: PRICE_PER_SHOT.commercial },
  { id: 'luxury', label: '奢侈品牌级', pricePerShot: PRICE_PER_SHOT.luxury },
];

const URGENCY_OPTIONS = [
  { id: 'normal', label: '正常排期（3-5 天）', multiplier: URGENCY_MULTIPLIER.normal },
  { id: 'urgent', label: '加急（1-2 天）', multiplier: URGENCY_MULTIPLIER.urgent },
  { id: 'rush', label: '特急（24 小时内）', multiplier: URGENCY_MULTIPLIER.rush },
];

const USE_OPTIONS = [
  { id: 'personal', label: '个人使用/练习', feeRate: COMMERCIAL_USE_FEE.personal },
  { id: 'brand_small', label: '小品牌/自媒体', feeRate: COMMERCIAL_USE_FEE.brand_small },
  { id: 'brand_medium', label: '中型品牌', feeRate: COMMERCIAL_USE_FEE.brand_medium },
  { id: 'commercial_full', label: '大型商业品牌', feeRate: COMMERCIAL_USE_FEE.commercial_full },
];

const PLATFORM_OPTIONS = [
  { id: 'single', label: '单一平台', feeRate: PLATFORM_FEE.single },
  { id: 'multi_2', label: '2 个平台', feeRate: PLATFORM_FEE.multi_2 },
  { id: 'multi_3plus', label: '3 个及以上', feeRate: PLATFORM_FEE.multi_3plus },
];

const DISCOUNT_CODES = [
  { code: 'NEWUSER10', type: 'percent', value: 10, label: '新用户 9 折', minTotal: 0, maxUses: 3, description: '新用户首单 9 折' },
  { code: 'VIP20', type: 'percent', value: 20, label: 'VIP 8 折', minTotal: 500, maxUses: -1, description: '单笔满 ¥500 享 8 折' },
  { code: 'BULK50', type: 'fixed', value: 50, label: '批量立减 ¥50', minTotal: 300, maxUses: -1, description: '单笔满 ¥300 立减 ¥50' },
  { code: 'FESTIVAL15', type: 'percent', value: 15, label: '节日特惠 85 折', minTotal: 100, maxUses: 10, description: '节日促销 85 折' },
  { code: 'LONGTIME100', type: 'fixed', value: 100, label: '长期合作立减 ¥100', minTotal: 800, maxUses: -1, description: '单笔满 ¥800 立减 ¥100' },
];

function toText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function resolveCalculatorParams(projectOrShowcase = {}) {
  let target = projectOrShowcase;
  if (projectOrShowcase.productShowcase) {
    target = ensureProductShowcase(projectOrShowcase);
  } else if (!Array.isArray(projectOrShowcase.shots)) {
    target = ensureProductShowcase(projectOrShowcase);
  }
  const shots = target.shots || [];
  const completed = shots.filter(s => s.status === 'completed' && s.imageUrl);
  return {
    showcase: target,
    totalShots: shots.length,
    completedShots: completed.length,
    presetShots: target.orderQuoteShotCount || Math.max(4, Math.round((shots.length || 4) / 2) * 2),
  };
}

export function calculatePrice(params = {}) {
  const {
    shotCount = 8,
    styleTier = 'commercial',
    urgency = 'normal',
    commercialUse = 'brand_small',
    platformCount = 'single',
    revisionRounds = 2,
  } = params;

  const basePrice = (PRICE_PER_SHOT[styleTier] || PRICE_PER_SHOT.commercial) * shotCount;
  const urgencyFee = basePrice * (URGENCY_MULTIPLIER[urgency] || 1.0) - basePrice;
  const commercialFee = basePrice * (COMMERCIAL_USE_FEE[commercialUse] || 0);
  const platformFee = basePrice * (PLATFORM_FEE[platformCount] || 0);
  const includedRevisions = Math.min(2, revisionRounds);
  const extraRevisions = Math.max(0, revisionRounds - includedRevisions);
  const revisionFee = extraRevisions * REVISION_PRICE.extra * shotCount;

  const subtotal = basePrice + urgencyFee + commercialFee + platformFee;
  const total = Math.round(subtotal + revisionFee);

  const breakdown = [
    { label: `基础出图（${shotCount} 张 × ¥${PRICE_PER_SHOT[styleTier] || PRICE_PER_SHOT.commercial}）`, amount: basePrice },
  ];
  if (urgencyFee > 0) {
    breakdown.push({
      label: `${URGENCY_OPTIONS.find(o => o.id === urgency)?.label || '加急'}加价`,
      amount: Math.round(urgencyFee),
    });
  }
  if (commercialFee > 0) {
    breakdown.push({
      label: `${USE_OPTIONS.find(o => o.id === commercialUse)?.label || '商用'}授权费`,
      amount: Math.round(commercialFee),
    });
  }
  if (platformFee > 0) {
    breakdown.push({
      label: `${PLATFORM_OPTIONS.find(o => o.id === platformCount)?.label || '多平台'}附加费`,
      amount: Math.round(platformFee),
    });
  }
  if (revisionFee > 0) {
    breakdown.push({
      label: `超额修改（${extraRevisions} 轮 × ¥${REVISION_PRICE.extra} × ${shotCount} 张）`,
      amount: Math.round(revisionFee),
    });
  }
  breakdown.push({ label: '免费修改', amount: 0, note: `含 ${includedRevisions} 轮` });

  const recommendedPackage = PRODUCT_SERVICE_PACKAGES.find(pkg => shotCount <= pkg.deliverableCount)
    || PRODUCT_SERVICE_PACKAGES[PRODUCT_SERVICE_PACKAGES.length - 1];
  const styleLabels = { basic: '基础版', commercial: '标准版', luxury: '高级版' };

  return {
    total,
    breakdown,
    shotCount,
    styleTier,
    styleLabel: styleLabels[styleTier] || styleTier,
    urgency,
    urgencyLabel: URGENCY_OPTIONS.find(o => o.id === urgency)?.label || urgency,
    commercialUse,
    commercialUseLabel: USE_OPTIONS.find(o => o.id === commercialUse)?.label || commercialUse,
    platformCount,
    platformLabel: PLATFORM_OPTIONS.find(o => o.id === platformCount)?.label || platformCount,
    revisionRounds,
    recommendedPackage: recommendedPackage.name,
    recommendedPackageLabel: recommendedPackage.priceLabel,
    quoteText: generateQuoteText(total, shotCount, params),
  };
}

export function calculatePriceForShowcase(projectOrShowcase = {}) {
  const { presetShots, showcase } = resolveCalculatorParams(projectOrShowcase);

  return calculatePrice({
    shotCount: presetShots,
    styleTier: showcase.orderStyleTier || 'commercial',
    urgency: showcase.orderUrgency || 'normal',
    commercialUse: showcase.orderCommercialUse || 'brand_small',
    platformCount: showcase.orderPlatformCount || 'single',
    revisionRounds: showcase.orderRevisionRounds || 2,
  });
}

function generateQuoteText(total, shotCount, params) {
  const styleLabel = STYLE_TIERS.find(s => s.id === params.styleTier)?.label || '';
  const urgencyLabel = URGENCY_OPTIONS.find(o => o.id === params.urgency)?.label || '';
  return `${styleLabel}商品图 ${shotCount} 张，${urgencyLabel}，报价 ¥${total}`;
}

export function buildPricingCalculatorHtml(projectOrShowcase = {}) {
  const { showcase, totalShots, completedShots } = resolveCalculatorParams(projectOrShowcase);
  const price = calculatePriceForShowcase(showcase);
  const productName = toText(showcase.productName) || '商品图';

  const breakdownRows = price.breakdown.filter(b => b.amount > 0 || b.note).map(b => `
    <div class="flex justify-between text-[10px] ${b.amount > 0 ? 'text-gray-300' : 'text-gray-500'}">
      <span>${b.label}${b.note ? `（${b.note}）` : ''}</span>
      <span class="font-semibold">${b.amount > 0 ? '¥' + b.amount : '免费'}</span>
    </div>
  `).join('');

  return `
    <div class="rounded-lg border border-line/60 bg-bg-900/35 p-3 text-[11px] space-y-3">
      <div class="flex items-center justify-between">
        <div class="font-semibold text-gray-200">报价计算器</div>
        <span class="text-[10px] text-gray-500">估算，以协商为准</span>
      </div>

      <div class="space-y-2">
        <div class="flex items-center justify-between">
          <label class="text-[10px] text-gray-400">出图张数</label>
          <div class="flex items-center gap-1.5">
            <button class="product-pricing-dec w-6 h-6 rounded bg-bg-800 border border-line text-xs text-gray-300 hover:text-gray-100">−</button>
            <span id="product-pricing-shot-count" class="text-xs font-semibold text-gray-200 w-8 text-center">${price.shotCount}</span>
            <button class="product-pricing-inc w-6 h-6 rounded bg-bg-800 border border-line text-xs text-gray-300 hover:text-gray-100">+</button>
          </div>
        </div>

        <div class="flex items-center justify-between">
          <label class="text-[10px] text-gray-400">风格档次</label>
          <select id="product-pricing-style-tier" class="bg-bg-800 border border-line rounded px-2 py-0.5 text-[10px] text-gray-200">
            ${STYLE_TIERS.map(t => `<option value="${t.id}" ${price.styleTier === t.id ? 'selected' : ''}>${t.label}</option>`).join('')}
          </select>
        </div>

        <div class="flex items-center justify-between">
          <label class="text-[10px] text-gray-400">排期</label>
          <select id="product-pricing-urgency" class="bg-bg-800 border border-line rounded px-2 py-0.5 text-[10px] text-gray-200">
            ${URGENCY_OPTIONS.map(o => `<option value="${o.id}" ${price.urgency === o.id ? 'selected' : ''}>${o.label}</option>`).join('')}
          </select>
        </div>

        <div class="flex items-center justify-between">
          <label class="text-[10px] text-gray-400">用途</label>
          <select id="product-pricing-commercial-use" class="bg-bg-800 border border-line rounded px-2 py-0.5 text-[10px] text-gray-200">
            ${USE_OPTIONS.map(o => `<option value="${o.id}" ${price.commercialUse === o.id ? 'selected' : ''}>${o.label}</option>`).join('')}
          </select>
        </div>

        <div class="flex items-center justify-between">
          <label class="text-[10px] text-gray-400">平台数</label>
          <select id="product-pricing-platform-count" class="bg-bg-800 border border-line rounded px-2 py-0.5 text-[10px] text-gray-200">
            ${PLATFORM_OPTIONS.map(o => `<option value="${o.id}" ${price.platformCount === o.id ? 'selected' : ''}>${o.label}</option>`).join('')}
          </select>
        </div>

        <div class="flex items-center justify-between">
          <label class="text-[10px] text-gray-400">修改轮数</label>
          <select id="product-pricing-revisions" class="bg-bg-800 border border-line rounded px-2 py-0.5 text-[10px] text-gray-200">
            ${[0, 1, 2, 3, 4, 5].map(n => `<option value="${n}" ${price.revisionRounds === n ? 'selected' : ''}>${n} 轮</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="border-t border-line/40 pt-2 space-y-1">
        ${breakdownRows}
        <div class="flex justify-between text-xs font-bold text-accent pt-1 border-t border-line/30 mt-1">
          <span>预估总价</span>
          <span>¥${price.total}</span>
        </div>
      </div>

      <div class="text-[10px] text-gray-500 leading-relaxed">
        推荐套餐：<span class="text-gray-300">${price.recommendedPackage}</span>（${price.recommendedPackageLabel}）
        ${totalShots ? ` · 当前方案 ${totalShots} 张` : ''}${completedShots ? ` · 已成 ${completedShots} 张` : ''}
      </div>

      <div class="flex gap-1.5">
        <button id="btnProductCopyQuote" class="flex-1 px-2.5 py-1.5 rounded bg-accent/15 hover:bg-accent/25 border border-accent/30 text-[10px] text-accent transition">复制报价文案</button>
        <button id="btnProductApplyQuoteToOrder" class="px-2.5 py-1.5 rounded bg-bg-800 hover:bg-bg-700 border border-line text-[10px] text-gray-300 transition">写入订单</button>
        <button id="btnProductSaveQuote" class="px-2.5 py-1.5 rounded bg-bg-800 hover:bg-bg-700 border border-line text-[10px] text-gray-300 transition">保存报价</button>
      </div>

      <div data-product-discount-section class="space-y-2">
        <div class="flex items-center gap-1.5">
          <input id="product-discount-code-input" type="text" placeholder="输入折扣码" class="flex-1 bg-bg-800 border border-line rounded px-2 py-1 text-[10px] text-gray-200 placeholder-gray-600" value="${toText(showcase.discountCode || '')}">
          <button id="btnProductApplyDiscount" class="px-2.5 py-1 rounded bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-[10px] text-emerald-300 transition">应用</button>
          <button id="btnProductClearDiscount" class="px-2 py-1 rounded bg-bg-800 hover:bg-bg-700 border border-line text-[10px] text-gray-400 transition">清除</button>
        </div>
        <div class="text-[9px] text-gray-600 leading-relaxed">
          可用折扣码：${getAllDiscountCodes().map(dc => `<span class="text-gray-500 hover:text-gray-300 cursor-pointer product-discount-hint" data-code="${dc.code}" title="${dc.description}">${dc.code}</span>`).join(' · ')}
        </div>
      </div>

      ${(() => {
        const comparison = compareQuoteWithHistory(showcase);
        if (!comparison.previous) return '';
        const trendIcon = comparison.trend === 'up' ? '📈' : comparison.trend === 'down' ? '📉' : '➡️';
        const trendColor = comparison.trend === 'up' ? 'text-rose-300' : comparison.trend === 'down' ? 'text-emerald-300' : 'text-gray-400';
        return `
          <div data-product-quote-history class="rounded-lg border border-line/40 bg-bg-900/45 p-2.5 space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-semibold text-gray-300">报价历史对比</span>
              <span class="text-[10px] ${trendColor}">${trendIcon} ${comparison.diff > 0 ? '+' : ''}¥${comparison.diff}（${comparison.diffPercent > 0 ? '+' : ''}${comparison.diffPercent}%）</span>
            </div>
            <div class="flex items-center gap-3 text-[10px]">
              <div class="flex-1">
                <div class="text-gray-500">上次报价</div>
                <div class="text-gray-200 font-semibold">¥${comparison.previous.total}</div>
                <div class="text-gray-500">${comparison.previous.shotCount}张 · ${comparison.previous.styleLabel}</div>
              </div>
              <div class="text-gray-600">→</div>
              <div class="flex-1">
                <div class="text-gray-500">当前报价</div>
                <div class="text-accent font-semibold">¥${comparison.current.total}</div>
                <div class="text-gray-500">${comparison.current.shotCount}张 · ${comparison.current.styleLabel}</div>
              </div>
            </div>
            ${comparison.history.length > 1 ? `
              <div class="text-[9px] text-gray-600">共 ${comparison.history.length} 条历史记录</div>
            ` : ''}
          </div>
        `;
      })()}
    </div>
  `;
}

export function buildQuoteText(projectOrShowcase = {}) {
  const { showcase } = resolveCalculatorParams(projectOrShowcase);
  const price = calculatePriceForShowcase(showcase);
  const productName = toText(showcase.productName) || '商品图';

  return [
    `【${productName} 商品图报价】`,
    `出图张数：${price.shotCount} 张`,
    `风格档次：${price.styleLabel}`,
    `排期：${price.urgencyLabel}`,
    `用途：${price.commercialUseLabel}`,
    `平台：${price.platformLabel}`,
    `修改：含 ${Math.min(2, price.revisionRounds)} 轮免费修改`,
    `预估总价：¥${price.total}`,
    `以上为 AI 商品图出图预估报价，最终价格以实际协商为准。`,
  ].join('\n');
}

const MAX_QUOTE_HISTORY = 20;

export function saveQuoteToHistory(projectOrShowcase = {}) {
  const { showcase } = resolveCalculatorParams(projectOrShowcase);
  const price = calculatePriceForShowcase(showcase);
  if (!Array.isArray(showcase.quoteHistory)) showcase.quoteHistory = [];

  showcase.quoteHistory.push({
    timestamp: Date.now(),
    total: price.total,
    shotCount: price.shotCount,
    styleTier: price.styleTier,
    styleLabel: price.styleLabel,
    urgency: price.urgency,
    urgencyLabel: price.urgencyLabel,
    commercialUse: price.commercialUse,
    commercialUseLabel: price.commercialUseLabel,
    platformCount: price.platformCount,
    platformLabel: price.platformLabel,
    revisionRounds: price.revisionRounds,
  });

  if (showcase.quoteHistory.length > MAX_QUOTE_HISTORY) {
    showcase.quoteHistory = showcase.quoteHistory.slice(-MAX_QUOTE_HISTORY);
  }
  return showcase.quoteHistory;
}

export function getQuoteHistory(projectOrShowcase = {}) {
  const { showcase } = resolveCalculatorParams(projectOrShowcase);
  return Array.isArray(showcase.quoteHistory) ? [...showcase.quoteHistory] : [];
}

export function compareQuoteWithHistory(projectOrShowcase = {}) {
  const history = getQuoteHistory(projectOrShowcase);
  const { showcase } = resolveCalculatorParams(projectOrShowcase);
  const currentPrice = calculatePriceForShowcase(showcase);

  if (history.length === 0) {
    return { current: currentPrice, previous: null, diff: null, diffPercent: null, trend: 'first', history };
  }

  const previous = history[history.length - 1];
  const diff = currentPrice.total - previous.total;
  const diffPercent = previous.total > 0 ? Math.round((diff / previous.total) * 100) : 0;
  const trend = diff > 0 ? 'up' : diff < 0 ? 'down' : 'same';

  return { current: currentPrice, previous, diff, diffPercent, trend, history };
}

export function getDiscountCodeInfo(code = '') {
  const normalized = (code || '').trim().toUpperCase();
  return DISCOUNT_CODES.find(dc => dc.code === normalized) || null;
}

export function getAllDiscountCodes() {
  return [...DISCOUNT_CODES];
}

export function applyDiscountCode(projectOrShowcase = {}, code = '') {
  const discount = getDiscountCodeInfo(code);
  if (!discount) return { valid: false, error: '无效折扣码' };

  const { showcase } = resolveCalculatorParams(projectOrShowcase);
  const price = calculatePriceForShowcase(showcase);

  if (price.total < discount.minTotal) {
    return { valid: false, error: `不满足最低消费 ¥${discount.minTotal}（当前 ¥${price.total}）`, currentTotal: price.total };
  }

  let discountAmount = 0;
  if (discount.type === 'percent') {
    discountAmount = Math.round(price.total * discount.value / 100);
  } else if (discount.type === 'fixed') {
    discountAmount = discount.value;
  }

  const finalTotal = Math.max(0, price.total - discountAmount);

  if (!Array.isArray(showcase.appliedDiscounts)) showcase.appliedDiscounts = [];
  const alreadyUsed = showcase.appliedDiscounts.filter(d => d.code === discount.code).length;
  if (discount.maxUses > 0 && alreadyUsed >= discount.maxUses) {
    return { valid: false, error: `折扣码 ${code} 已达使用上限（${discount.maxUses} 次）`, currentTotal: price.total };
  }

  showcase.appliedDiscounts.push({ code: discount.code, timestamp: Date.now(), discountAmount });

  return {
    valid: true,
    code: discount.code,
    label: discount.label,
    type: discount.type,
    value: discount.value,
    originalTotal: price.total,
    discountAmount,
    finalTotal,
    description: discount.description,
  };
}
