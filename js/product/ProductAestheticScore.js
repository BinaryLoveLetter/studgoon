import { getProductImageShotType } from './ProductImageCatalog.js';
import { evaluateProductShotQuality } from './ProductQuality.js';
import { escapeHtml } from '../utils.js';

function toText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function uniqueItems(items = []) {
  return [...new Set(items.map(item => toText(item)).filter(Boolean))];
}

const SUBJECT_CLARITY_POSITIVE = [
  'centered', 'center', 'front view', 'product as the only hero',
  'sharp focus', 'sharp', 'crisp', 'well-lit', 'full product visible',
  'product clearly visible', 'isolated', 'on white', 'clean background',
  'high resolution', 'detailed', '8k', 'photorealistic',
];

const SUBJECT_CLARITY_NEGATIVE = [
  'occluded', 'cut off', 'cropped', 'partial', 'blurred',
  'out of focus', 'distant', 'small in frame', 'cluttered background',
  'too many elements', 'hand holding', 'model', 'person',
];

const COMPOSITION_QUALITY_POSITIVE = [
  'rule of thirds', 'golden ratio', 'leading lines',
  'symmetry', 'depth of field', 'bokeh', 'shallow depth',
  'framing', 'balanced composition', 'negative space',
  'dynamic angle', 'diagonal', 'layered', 'foreground',
  'magazine', 'editorial', 'professional photography',
  'studio lighting', 'commercial grade', 'premium',
  'looks like a Dior ad', 'luxury product photography',
];

const COMPOSITION_QUALITY_NEGATIVE = [
  'flat lighting', 'overhead flat', 'snapshot', 'amateur',
  'cellphone photo', 'poor composition', 'busy background',
  'distracting', 'overexposed', 'underexposed', 'harsh flash',
];

const CHEAPNESS_POSITIVE = [
  'perfume ad quality', 'magazine quality', 'editorial',
  'high-end', 'premium', 'luxury finish', 'polished',
  'refined', 'sophisticated', 'natural', 'organic',
];

const CHEAPNESS_RISK_KEYWORDS = [
  'cartoon', 'cartoonish', 'toy-like', 'plastic-looking',
  'fake 3d', 'cheap render', 'game asset', 'low poly',
  'oversaturated', 'clipart', 'stock photo style',
  'generic', 'basic', 'boring', 'uninspiring',
  'AI generated feel', 'obvious AI', 'synthetic',
  'unnatural', 'distorted', 'warped',
];

const USAGE_ROLE_KEYWORDS = {
  main_image: [
    'white background', 'isolated', 'packshot', 'centered',
    'front view', 'product as the only hero', 'clean',
    '3d render', 'hero shot', 'main product shot',
  ],
  poster: [
    'poster', 'campaign', 'advertising', 'hero',
    'dramatic', 'cinematic', 'copy space', 'headline',
    'bold', 'striking', 'eye-catching', 'banner',
    'graphic poster', 'social poster', 'printed ad',
  ],
  detail_page: [
    'close-up', 'macro', 'texture', 'material',
    'detail shot', 'product feature', 'label visible',
    'ingredients', 'specifications', 'zoom in',
    'magnified', 'extreme closeup',
  ],
  social_cover: [
    'lifestyle', 'flat lay', 'aesthetic', 'social media',
    'instagram', 'Pinterest', 'mood shot', 'trendy',
    'minimal', 'warm', 'cozy', 'viral-ready',
    'shareable', '种草', 'recommendation',
  ],
};

function countKeywordMatches(text, keywords) {
  const lower = text.toLowerCase();
  return keywords.reduce((sum, kw) => sum + (lower.includes(kw.toLowerCase()) ? 1 : 0), 0);
}

export function scoreSubjectClarity(shot = {}, showcase = {}) {
  const prompt = toText(shot.prompt);
  const existing = evaluateProductShotQuality(shot, showcase);
  const subjectCheck = existing.checks?.find(c => c.id === 'subject_complete');
  let score = 30;

  if (existing.score >= 70) score += 10;
  if (subjectCheck?.passed) score += 15;

  const posHits = countKeywordMatches(prompt, SUBJECT_CLARITY_POSITIVE);
  const negHits = countKeywordMatches(prompt, SUBJECT_CLARITY_NEGATIVE);

  score += Math.min(30, posHits * 5);
  score -= negHits * 8;

  const label = score >= 80 ? '主体清晰突出' : score >= 60 ? '主体基本清晰' : score >= 35 ? '主体识别度不足' : '主体不明确';
  const level = score >= 80 ? 'strong' : score >= 60 ? 'ready' : score >= 35 ? 'warn' : 'bad';

  return {
    score: Math.max(0, Math.min(100, score)),
    label,
    level,
    details: {
      positiveSignals: SUBJECT_CLARITY_POSITIVE.filter(k => prompt.toLowerCase().includes(k.toLowerCase())),
      riskFlags: SUBJECT_CLARITY_NEGATIVE.filter(k => prompt.toLowerCase().includes(k.toLowerCase())),
    },
  };
}

export function scoreCompositionQuality(shot = {}, showcase = {}) {
  const prompt = toText(shot.prompt);
  const existing = evaluateProductShotQuality(shot, showcase);
  let score = 25;

  if (existing.score >= 70) score += 10;
  if (existing.checks?.find(c => c.id === 'material_lighting')?.passed) score += 8;
  if (existing.checks?.find(c => c.id === 'visual_appeal')?.passed) score += 8;

  const posHits = countKeywordMatches(prompt, COMPOSITION_QUALITY_POSITIVE);
  const negHits = countKeywordMatches(prompt, COMPOSITION_QUALITY_NEGATIVE);

  score += Math.min(35, posHits * 4);
  score -= negHits * 7;

  const label = score >= 80 ? '商业级构图' : score >= 60 ? '合格的商业图构图' : score >= 35 ? '构图需要优化' : '构图偏业余';
  const level = score >= 80 ? 'strong' : score >= 60 ? 'ready' : score >= 35 ? 'warn' : 'bad';

  return {
    score: Math.max(0, Math.min(100, score)),
    label,
    level,
    details: {
      compositionTechniques: COMPOSITION_QUALITY_POSITIVE.filter(k => prompt.toLowerCase().includes(k.toLowerCase())),
      compositionWarnings: COMPOSITION_QUALITY_NEGATIVE.filter(k => prompt.toLowerCase().includes(k.toLowerCase())),
    },
  };
}

export function scoreUsageFitness(shot = {}, showcase = {}) {
  const prompt = toText(shot.prompt);
  const shotType = getProductImageShotType(shot.typeId);
  const shotPurpose = toText(shotType.channel || shotType.description || shot.title);

  const perRole = {};
  for (const [role, keywords] of Object.entries(USAGE_ROLE_KEYWORDS)) {
    const hits = countKeywordMatches(prompt, keywords);
    const baseScore = 30 + hits * 10;
    const purposeBonus = shotPurpose.toLowerCase().includes(role.replace('_', ' ')) ? 15 : 0;
    perRole[role] = Math.max(0, Math.min(100, baseScore + purposeBonus));
  }

  const scores = Object.values(perRole);
  const maxScore = Math.max(...scores);
  const bestRole = Object.entries(perRole).reduce((best, [role, s]) => s > best.score ? { role, score: s } : best, { role: 'main_image', score: perRole.main_image });

  const roleLabels = {
    main_image: '主图', poster: '海报', detail_page: '详情页', social_cover: '社媒封面',
  };

  return {
    overall: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
    bestRole: bestRole.role,
    bestRoleLabel: roleLabels[bestRole.role] || bestRole.role,
    perRole,
    recommendation: `最适合用作${roleLabels[bestRole.role]}（${bestRole.score}分）`,
  };
}

export function detectCheapnessRisks(shot = {}, showcase = {}) {
  const prompt = toText(shot.prompt);
  const neg = toText(shot.neg);
  const combinedText = `${prompt} ${neg}`.toLowerCase();
  const existing = evaluateProductShotQuality(shot, showcase);

  const riskFlags = [];
  const positives = [];

  for (const kw of CHEAPNESS_RISK_KEYWORDS) {
    if (combinedText.includes(kw.toLowerCase())) {
      riskFlags.push(kw);
    }
  }

  for (const kw of CHEAPNESS_POSITIVE) {
    if (combinedText.includes(kw.toLowerCase())) {
      positives.push(kw);
    }
  }

  if (existing.checks?.find(c => c.id === 'visual_appeal')?.passed) {
    positives.push('有视觉吸引力约束');
  }
  if (existing.checks?.find(c => c.id === 'material_lighting')?.passed) {
    positives.push('有材质光影约束');
  }

  const severity = riskFlags.length >= 3 ? 'high' : riskFlags.length >= 1 ? 'medium' : 'low';
  const score = Math.max(0, Math.min(100, 100 - (riskFlags.length * 15) + (positives.length * 5)));

  return {
    score,
    severity,
    riskFlags,
    positiveSignals: positives,
    cheapnessScore: score,
    label: severity === 'low' ? '无明显廉价感' : severity === 'medium' ? `存在 ${riskFlags.length} 个低质信号` : `高廉价风险（${riskFlags.length}个信号）`,
  };
}

export function scoreClientShowcaseReadiness(shot = {}, showcase = {}) {
  const existing = evaluateProductShotQuality(shot, showcase);
  const subject = scoreSubjectClarity(shot, showcase);
  const composition = scoreCompositionQuality(shot, showcase);
  const cheapness = detectCheapnessRisks(shot, showcase);

  const weightedScore = Math.round(
    existing.score * 0.25
    + subject.score * 0.25
    + composition.score * 0.25
    + cheapness.score * 0.25
  );

  const allLevels = [existing.level, subject.level, composition.level, cheapness.severity === 'high' ? 'bad' : cheapness.severity === 'medium' ? 'warn' : 'ready'];
  const badCount = allLevels.filter(l => l === 'bad' || l === 'high').length;
  const warnCount = allLevels.filter(l => l === 'warn' || l === 'medium').length;

  const readinessLevel = badCount >= 2 ? 'recommend_rerun'
    : badCount >= 1 ? 'not_recommended_for_client'
    : warnCount >= 2 ? 'review_before_sending'
    : warnCount >= 1 ? 'send_with_caveat'
    : 'client_ready';

  const readinessLabels = {
    client_ready: '可以直接发给客户',
    send_with_caveat: '可以发给客户，附说明',
    review_before_sending: '建议内部复核后再发客户',
    not_recommended_for_client: '不建议作为客户样图',
    recommend_rerun: '建议重跑这张图',
  };

  return {
    score: weightedScore,
    readinessLevel,
    readinessLabel: readinessLabels[readinessLevel],
    dimensions: { base: existing.score, subject: subject.score, composition: composition.score, cheapness: cheapness.score },
    issues: [
      ...(existing.warnings || []).map(w => `质量：${w}`),
      ...(subject.details?.riskFlags || []).map(f => `主体：${f}`),
      ...(composition.details?.compositionWarnings || []).map(f => `构图：${f}`),
      ...cheapness.riskFlags.map(f => `廉价感：${f}`),
    ],
  };
}

export function selectBestHeroImage(shots = [], showcase = {}) {
  const completed = shots.filter(s => s.status === 'completed' && toText(s.imageUrl) && !/^https:\/\/placehold\.co\//i.test(toText(s.imageUrl)) && !/^data:image\/svg\+xml/i.test(toText(s.imageUrl)));

  if (!completed.length) {
    return { hasCandidate: false, reason: '没有已完成的有效成图' };
  }

  const scored = completed.map(shot => {
    const readiness = scoreClientShowcaseReadiness(shot, showcase);
    const usage = scoreUsageFitness(shot, showcase);
    const usageBonus = usage.bestRole === 'main_image' ? 10 : usage.bestRole === 'poster' ? 7 : usage.bestRole === 'social_cover' ? 5 : 3;
    const total = readiness.score + usageBonus;

    return {
      shotId: shot.id,
      title: shot.title,
      imageUrl: shot.imageUrl,
      readinessScore: readiness.score,
      readinessLevel: readiness.readinessLevel,
      usageScore: usage.overall,
      bestUsageRole: usage.bestRole,
      totalScore: Math.min(100, total),
      issues: readiness.issues.slice(0, 3),
    };
  });

  scored.sort((a, b) => b.totalScore - a.totalScore);
  const best = scored[0];

  return {
    hasCandidate: true,
    totalCandidates: scored.length,
    bestShot: best,
    ranking: scored.slice(0, 5),
    recommendation: best.totalScore >= 80
      ? `推荐「${best.title}」作为首图（综合${best.totalScore}分）`
      : best.totalScore >= 60
        ? `暂时推荐「${best.title}」作为首图，建议优化后使用`
        : '所有成图尚未达到首图标准，建议继续优化',
  };
}

export function buildAestheticScoreHtml(shotId, shot = {}, showcase = {}) {
  const existing = evaluateProductShotQuality(shot, showcase);
  const subject = scoreSubjectClarity(shot, showcase);
  const composition = scoreCompositionQuality(shot, showcase);
  const cheapness = detectCheapnessRisks(shot, showcase);
  const readiness = scoreClientShowcaseReadiness(shot, showcase);

  const scoreBar = (score, label, colorClass = 'bg-accent') => {
    const pct = Math.max(2, score);
    return `<div class="flex items-center gap-1.5"><span class="w-12 text-[10px] text-gray-500 shrink-0">${label}</span><div class="flex-1 h-1.5 rounded-full bg-bg-800"><div class="h-full rounded-full ${colorClass}" style="width:${pct}%"></div></div><span class="w-7 text-right text-[10px] ${score >= 70 ? 'text-emerald-400' : score >= 50 ? 'text-amber-400' : 'text-rose-400'} font-semibold">${score}</span></div>`;
  };

  const dimBadge = (name, score) => {
    const color = score >= 70 ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
      : score >= 50 ? 'text-amber-400 bg-amber-500/10 border-amber-500/20'
      : 'text-rose-400 bg-rose-500/10 border-rose-500/20';
    return `<span class="rounded-full border px-2 py-0.5 text-[10px] font-medium ${color}">${name}: ${score}</span>`;
  };

  return `
    <div class="rounded-lg border border-line/60 bg-bg-900/35 p-3 text-[11px] space-y-2">
      <div class="flex items-center justify-between">
        <div class="font-semibold text-gray-200">审美增强评分</div>
        <span class="text-[10px] text-gray-500">规则评分第一版 · 不含视觉理解 API</span>
      </div>

      ${scoreBar(subject.score, '主体清晰', subject.score >= 80 ? 'bg-emerald-500' : subject.score >= 60 ? 'bg-amber-500' : 'bg-rose-500')}
      ${scoreBar(composition.score, '商业构图', composition.score >= 80 ? 'bg-emerald-500' : composition.score >= 60 ? 'bg-amber-500' : 'bg-rose-500')}
      ${scoreBar(cheapness.score, '品质感', cheapness.score >= 80 ? 'bg-emerald-500' : cheapness.score >= 60 ? 'bg-amber-500' : 'bg-rose-500')}
      ${scoreBar(readiness.score, '客户就绪', readiness.score >= 80 ? 'bg-emerald-500' : readiness.score >= 60 ? 'bg-accent' : readiness.score >= 45 ? 'bg-amber-500' : 'bg-rose-500')}

      <div class="flex flex-wrap gap-1 mt-1">
        ${dimBadge('主体', subject.score)}
        ${dimBadge('构图', composition.score)}
        ${dimBadge('品质', cheapness.score)}
        ${dimBadge('就绪', readiness.score)}
      </div>

      <div class="text-[10px] leading-relaxed">
        <span class="text-gray-600">客户建议：</span>
        <span class="${readiness.readinessLevel === 'client_ready' ? 'text-emerald-300' : readiness.readinessLevel === 'send_with_caveat' ? 'text-accent/80' : 'text-amber-300'}">${readiness.readinessLabel}</span>
      </div>

      ${cheapness.riskFlags.length ? `
        <div class="rounded border border-rose-500/20 bg-rose-500/5 px-2 py-1.5 text-[10px] text-rose-300/80">
          ⚠️ 廉价感风险：${cheapness.riskFlags.map(f => escapeHtml(f)).join('、')}
        </div>
      ` : ''}
    </div>
  `;
}

export function buildBestHeroImageHtml(shots = [], showcase = {}) {
  const result = selectBestHeroImage(shots, showcase);

  if (!result.hasCandidate) {
    return `
      <div class="rounded-lg border border-line/60 bg-bg-900/35 p-3 text-center text-[11px] text-gray-500">
        <span class="text-lg">🏆</span>
        <p>${result.reason || '暂无首图候选'}</p>
      </div>
    `;
  }

  const top3 = result.ranking.slice(0, 3).map((item, i) => {
    const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉';
    return `
      <div class="flex items-center gap-2 p-2 rounded ${i === 0 ? 'bg-accent/5 border border-accent/15' : 'bg-bg-800/30 border border-line/30'}">
        <span class="text-sm">${medal}</span>
        <div class="flex-1 min-w-0">
          <div class="text-[10px] font-semibold text-gray-200 truncate">${escapeHtml(item.title)}</div>
          <div class="text-[9px] text-gray-500">${item.totalScore}分 · 适合作${escapeHtml(item.bestUsageRole)}</div>
        </div>
        <span class="text-[9px] px-1.5 py-0.5 rounded-full ${i === 0 ? 'bg-accent/20 text-accent' : 'bg-bg-700 text-gray-400'}">#${i + 1}</span>
      </div>
    `;
  }).join('');

  return `
    <div class="rounded-lg border border-accent/20 bg-accent/5 p-3 space-y-2">
      <div class="flex items-center justify-between">
        <div class="text-[11px] font-semibold text-gray-100 flex items-center gap-1">
          <span>🏆</span> 最佳首图推荐
        </div>
        <span class="text-[10px] text-accent/70">${result.totalCandidates} 张候选</span>
      </div>
      <p class="text-[10px] text-gray-400">${result.recommendation}</p>
      <div class="space-y-1.5 mt-1">${top3}</div>
    </div>
  `;
}