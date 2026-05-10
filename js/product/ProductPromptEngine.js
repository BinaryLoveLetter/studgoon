import {
  buildProductNegativePrompt,
  buildProductPromptKnowledgeBlocks,
  getProductPlatformGuide,
  getResolvedProductCategoryTemplate,
} from './ProductPromptKnowledgeBase.js';
import {
  DEFAULT_PRODUCT_VISUAL_STYLE_ID,
  getProductVisualStylePreset,
} from './ProductVisualStylePresets.js';
import {
  getProductImageShotType,
  getProductImageStyle,
} from './ProductImageCatalog.js';

export const PRODUCT_TEXT_SAFETY_PROMPT_PATCH = 'blank label area if no brand artwork is supplied, no generated package copy, no generated text, no readable label changes, no watermark, no fake logo overlay';
export const PRODUCT_TEXT_SAFETY_NEGATIVE_PATCH = 'readable text, generated package copy, fake brand name, fake slogan, misspelled label, fake logo, watermark, sticker graphics';

export const PRODUCT_PROMPT_QUALITY_CHECKS = [
  {
    id: 'subject_identity',
    label: 'Subject identity',
    weight: 12,
    test: ({ prompt }) => /product:|commercial product|accurate product|product geometry|packaging details|product shape|product identity/i.test(prompt),
    issue: 'Missing product identity, shape or packaging anchors.',
    promptPatch: 'keep the product identity, exact packaging shape, material and scale consistent',
    negativePatch: 'wrong product shape, changed packaging, inconsistent scale',
  },
  {
    id: 'product_visibility',
    label: 'Product visibility',
    weight: 12,
    test: ({ prompt }) => /full product visible|product clearly visible|product remains the hero|product as the only hero|centered|fills most of the frame/i.test(prompt),
    issue: 'Missing full-product visibility and hero-subject constraints.',
    promptPatch: 'full product visible, product remains the only hero, clear silhouette, no crop',
    negativePatch: 'cropped product, hidden product, tiny product, props covering product',
  },
  {
    id: 'material_detail',
    label: 'Material detail',
    weight: 10,
    test: ({ prompt }) => /material|texture|glass|metal|plastic|paper|fabric|leather|gemstone|surface|packaging/i.test(prompt),
    issue: 'Missing material and texture cues.',
    promptPatch: 'accurate material texture, tactile surface detail, faithful color and finish',
    negativePatch: 'unrealistic material, melted surface, dirty texture, wrong color',
  },
  {
    id: 'composition',
    label: 'Composition',
    weight: 10,
    test: ({ prompt }) => /composition|background|negative space|center focal|foreground|hierarchy|balanced spacing|clean surface|frame/i.test(prompt),
    issue: 'Missing composition and background control.',
    promptPatch: 'clean controlled composition, strong product-background separation, balanced spacing',
    negativePatch: 'chaotic layout, cluttered background, weak focal point',
  },
  {
    id: 'lighting',
    label: 'Lighting',
    weight: 10,
    test: ({ prompt }) => /lighting|light|shadow|reflection|highlight|softbox|window light|rim light|hard-shadow|side light/i.test(prompt),
    issue: 'Missing lighting direction or shadow control.',
    promptPatch: 'controlled commercial lighting, clean shadow, precise highlights, realistic reflections',
    negativePatch: 'muddy lighting, blown highlights, noisy shadows',
  },
  {
    id: 'commercial_use',
    label: 'Commercial use',
    weight: 10,
    test: ({ prompt }) => /ecommerce|commercial|advertising|detail-page|social media|marketplace|packshot|poster|catalog|portfolio-ready|campaign/i.test(prompt),
    issue: 'Missing commercial use-case language.',
    promptPatch: 'sale-ready commercial product image, suitable for ecommerce and client portfolio display',
    negativePatch: 'low-end stock photo look, amateur snapshot, template-looking layout',
  },
  {
    id: 'text_safety',
    label: 'Text safety',
    weight: 12,
    test: ({ prompt, neg }) => /no text|no readable text|do not invent readable labels|blank label area|no generated package copy|no watermark|fake logo|misspelled label|readable text|fake brand name/i.test(`${prompt}, ${neg}`),
    issue: 'Missing text, watermark and fake-logo controls.',
    promptPatch: PRODUCT_TEXT_SAFETY_PROMPT_PATCH,
    negativePatch: PRODUCT_TEXT_SAFETY_NEGATIVE_PATCH,
  },
  {
    id: 'platform_fit',
    label: 'Platform fit',
    weight: 8,
    test: ({ prompt }) => /target platform|platform guidance|marketplace|amazon|xiaohongshu|short video|portfolio-ready|social cover|detail-page/i.test(prompt),
    issue: 'Missing platform or channel fit.',
    promptPatch: 'platform-ready crop and visual hierarchy for the selected sales channel',
    negativePatch: 'wrong platform layout, non-compliant marketplace image',
  },
  {
    id: 'reference_consistency',
    label: 'Reference consistency',
    weight: 8,
    test: ({ prompt, hasReference }) => !hasReference || /reference|keep the product|consistent|accurate product|identity/i.test(prompt),
    issue: 'Reference image is present but prompt does not protect product consistency.',
    promptPatch: 'use the reference image only to preserve product identity, shape, packaging and proportions',
    negativePatch: 'ignoring reference image, changed product identity, wrong proportions',
  },
  {
    id: 'style_control',
    label: 'Style control',
    weight: 8,
    test: ({ prompt, neg, visualStyle }) => {
      const text = `${prompt}, ${neg}`;
      if (visualStyle.groupId === 'line_art') {
        return /line art|line drawing|outline|no color|no shading|photorealistic render/i.test(text);
      }
      if (visualStyle.groupId === 'illustration') {
        return /illustration|watercolor|vector|isometric|no photorealism|photorealistic product photo|3d render/i.test(text);
      }
      return /photography|studio|lighting|no illustration|cartoon|line art|commercial product/i.test(text);
    },
    issue: 'Missing style-specific constraints.',
    promptPatch: 'keep the selected visual style consistent across the whole image',
    negativePatch: 'mixed visual style, style drift, inconsistent rendering language',
  },
];

function toText(value) {
  return String(value ?? '').trim();
}

function splitList(value) {
  return toText(value)
    .split(/[,\uFF0C\u3001\n]/)
    .map(item => item.trim())
    .filter(Boolean);
}

function mergeCommaList(values) {
  const seen = new Set();
  return values
    .flatMap(value => toText(value).split(','))
    .map(item => item.trim())
    .filter(Boolean)
    .filter(item => {
      const key = item.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .join(', ');
}

export function buildProductImagePrompt(showcase = {}, shot = {}) {
  const shotType = getProductImageShotType(shot.typeId);
  const style = getProductImageStyle(shot.styleId || shotType.styleId);
  const visualStyle = getProductVisualStylePreset(shot.visualStylePresetId || showcase.visualStylePresetId || DEFAULT_PRODUCT_VISUAL_STYLE_ID);
  const categoryTemplate = getResolvedProductCategoryTemplate(showcase);
  const platformGuide = getProductPlatformGuide(showcase.platformId);
  const points = splitList(showcase.sellingPoints);
  const parts = [
    `Product: ${toText(showcase.productName) || 'commercial product'}`,
    toText(showcase.category) ? `Category: ${showcase.category}` : '',
    `Category template: ${categoryTemplate.name}`,
    `Target platform: ${platformGuide.name}`,
    toText(showcase.packageDetails) ? `Packaging details: ${showcase.packageDetails}` : '',
    toText(showcase.brandStyle) ? `Brand style: ${showcase.brandStyle}` : '',
    toText(showcase.audience) ? `Target customer: ${showcase.audience}` : '',
    points.length ? `Key selling points: ${points.join(', ')}` : '',
    toText(showcase.colorPalette) ? `Color palette: ${showcase.colorPalette}` : '',
    `Shot: ${shotType.promptTemplate}`,
    `Style: ${style.tone}`,
    `Visual style preset: ${visualStyle.name}`,
    `Style instructions: ${visualStyle.prompt}`,
    toText(shot.templatePrompt) ? `Template prompt: ${shot.templatePrompt}` : '',
    ...buildProductPromptKnowledgeBlocks(showcase, { ...shot, typeId: shotType.id }),
    toText(shot.extraPrompt) ? shot.extraPrompt : '',
  ];
  return parts.filter(Boolean).join(', ');
}

export function evaluateProductPromptQuality(showcase = {}, shot = {}) {
  const visualStyle = getProductVisualStylePreset(shot.visualStylePresetId || showcase.visualStylePresetId || DEFAULT_PRODUCT_VISUAL_STYLE_ID);
  const prompt = toText(shot.prompt || buildProductImagePrompt(showcase, shot));
  const neg = toText(shot.neg || buildProductNegativePrompt(showcase, shot));
  const context = {
    showcase,
    shot,
    prompt,
    neg,
    visualStyle,
    hasReference: !!toText(showcase.referenceImageUrl),
  };
  const checks = PRODUCT_PROMPT_QUALITY_CHECKS.map(check => {
    const passed = !!check.test(context);
    return {
      id: check.id,
      label: check.label,
      passed,
      issue: passed ? '' : check.issue,
      promptPatch: passed ? '' : check.promptPatch,
      negativePatch: passed ? '' : check.negativePatch,
      weight: check.weight,
    };
  });
  const maxScore = checks.reduce((sum, check) => sum + check.weight, 0);
  const passedScore = checks.reduce((sum, check) => sum + (check.passed ? check.weight : 0), 0);
  const score = maxScore ? Math.round((passedScore / maxScore) * 100) : 0;
  const missing = checks.filter(check => !check.passed);
  const criticalIds = new Set(['subject_identity', 'product_visibility', 'text_safety', 'style_control']);
  const criticalIssues = missing.filter(check => criticalIds.has(check.id));
  return {
    score,
    ready: score >= 82 && criticalIssues.length === 0,
    level: score >= 88 ? 'strong' : score >= 76 ? 'ready' : score >= 60 ? 'warn' : 'bad',
    label: score >= 88 ? 'Prompt strong' : score >= 76 ? 'Prompt ready' : score >= 60 ? 'Needs patch' : 'Weak prompt',
    checks,
    issues: criticalIssues.map(check => check.issue),
    warnings: missing.filter(check => !criticalIds.has(check.id)).map(check => check.issue),
    promptPatch: mergeCommaList(missing.map(check => check.promptPatch)),
    negativePatch: mergeCommaList(missing.map(check => check.negativePatch)),
  };
}

export function applyProductPromptOptimization(showcase = {}, shot = {}) {
  if (!toText(shot.prompt)) {
    shot.prompt = buildProductImagePrompt(showcase, shot);
  }
  if (!toText(shot.neg)) {
    shot.neg = buildProductNegativePrompt(showcase, shot);
  }
  const quality = evaluateProductPromptQuality(showcase, shot);
  if (quality.promptPatch) {
    shot.prompt = mergeCommaList([shot.prompt, quality.promptPatch]);
  }
  if (quality.negativePatch) {
    shot.neg = mergeCommaList([shot.neg, quality.negativePatch]);
  }
  shot.prompt = mergeCommaList([shot.prompt, PRODUCT_TEXT_SAFETY_PROMPT_PATCH]);
  shot.neg = mergeCommaList([shot.neg, PRODUCT_TEXT_SAFETY_NEGATIVE_PATCH]);
  const after = evaluateProductPromptQuality(showcase, shot);
  shot.promptQuality = {
    score: after.score,
    ready: after.ready,
    optimizedAt: Date.now(),
    missingCheckIds: after.checks.filter(check => !check.passed).map(check => check.id),
  };
  shot.updatedAt = Date.now();
  return after;
}

export function optimizeProductShowcasePrompts(showcase = {}) {
  const shots = Array.isArray(showcase.shots) ? showcase.shots : [];
  const before = shots.map(shot => evaluateProductPromptQuality(showcase, shot).score);
  const reports = shots.map(shot => applyProductPromptOptimization(showcase, shot));
  showcase.promptQualityVersion = 'product-prompt-quality-v1';
  showcase.updatedAt = Date.now();
  return {
    total: shots.length,
    optimized: reports.filter(report => report.ready).length,
    averageBefore: before.length ? Math.round(before.reduce((sum, score) => sum + score, 0) / before.length) : 0,
    averageAfter: reports.length ? Math.round(reports.reduce((sum, report) => sum + report.score, 0) / reports.length) : 0,
    reports,
  };
}

export function buildProductPromptQualityReportForShowcase(showcase = {}) {
  const shotReports = (showcase.shots || []).map((shot, index) => ({
    shotId: shot.id,
    index: index + 1,
    title: shot.title || getProductImageShotType(shot.typeId).title,
    ...evaluateProductPromptQuality(showcase, shot),
  }));
  const total = shotReports.length;
  const ready = shotReports.filter(report => report.ready).length;
  const averageScore = total
    ? Math.round(shotReports.reduce((sum, report) => sum + report.score, 0) / total)
    : 0;
  const weakShots = shotReports.filter(report => !report.ready);
  const issueCounts = new Map();
  for (const report of weakShots) {
    for (const check of report.checks.filter(item => !item.passed)) {
      issueCounts.set(check.id, {
        id: check.id,
        label: check.label,
        issue: check.issue,
        count: (issueCounts.get(check.id)?.count || 0) + 1,
      });
    }
  }
  const topIssues = Array.from(issueCounts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  return {
    ready: total > 0 && ready === total,
    score: averageScore,
    total,
    readyCount: ready,
    weakCount: weakShots.length,
    topIssues,
    shotReports,
    summary: !total
      ? 'Build a product image plan before batch generation.'
      : weakShots.length
        ? `${weakShots.length} product prompts need optimization before batch generation.`
        : 'All product prompts are ready for batch generation.',
  };
}
