import fs from 'node:fs/promises';
import path from 'node:path';

import {
  applyProductPromptOptimization,
  createDefaultProductShowcase,
  createProductShotFromPromptTemplate,
  evaluateProductPromptQuality,
} from '../js/product/ProductImageWorkflow.js';

const RUNNINGHUB_SUBMIT_ENDPOINT = 'https://www.runninghub.ai/openapi/v2/rhart-image-g-2/text-to-image';
const RUNNINGHUB_QUERY_ENDPOINT = 'https://www.runninghub.ai/openapi/v2/query';
const DEFAULT_OUT_DIR = 'test-results/product-benchmark-imge-2';
const DEFAULT_POLL_COUNT = 50;

const CASES = [
  {
    id: 'skincare_white_main',
    categoryTemplateId: 'skincare',
    platformId: 'amazon',
    templateId: 'amazon_compliance_main',
    productName: 'Barrier Repair Serum Bottle',
    category: 'skincare serum',
    sellingPoints: 'barrier repair, lightweight hydration, clean clinical packaging',
    packageDetails: 'frosted glass bottle, silver pump, pale blue blank label area, 30ml',
    colorPalette: 'frosted glass, pale blue, silver, white',
  },
  {
    id: 'skincare_hard_shadow',
    categoryTemplateId: 'skincare',
    platformId: 'xiaohongshu',
    templateId: 'hard_shadow_social_poster',
    productName: 'Daily Sunscreen Tube',
    category: 'skincare sunscreen',
    sellingPoints: 'lightweight daily protection, fresh summer mood, clean packaging',
    packageDetails: 'white cosmetic tube, pale yellow accent, blank front label, flip cap',
    colorPalette: 'warm yellow, white, cream',
  },
  {
    id: 'fragrance_luxury_poster',
    categoryTemplateId: 'fragrance',
    platformId: 'portfolio',
    templateId: 'luxury_reflection',
    productName: 'Amber Eau de Parfum',
    category: 'luxury fragrance',
    sellingPoints: 'amber scent, sculptural glass bottle, high-end gift mood',
    packageDetails: 'clear rectangular glass bottle, metal cap, blank label plate',
    colorPalette: 'amber, black, champagne gold',
  },
  {
    id: 'food_texture_closeup',
    categoryTemplateId: 'packaged_food',
    platformId: 'xiaohongshu',
    templateId: 'food_texture_closeup',
    productName: 'Premium Butter Cookies Pouch',
    category: 'packaged food',
    sellingPoints: 'buttery texture, gift-ready pouch, appetizing handmade mood',
    packageDetails: 'matte cream pouch with blank label area, cookies visible nearby',
    colorPalette: 'cream, butter yellow, warm wood',
  },
  {
    id: 'jewelry_macro',
    categoryTemplateId: 'jewelry',
    platformId: 'portfolio',
    templateId: 'jewelry_macro_detail',
    productName: 'Silver Gemstone Ring',
    category: 'fine jewelry',
    sellingPoints: 'polished silver, clear gemstone sparkle, delicate craftsmanship',
    packageDetails: 'single slim ring, small clear gemstone, no brand engraving',
    colorPalette: 'silver, clear gemstone, black velvet',
  },
  {
    id: 'electronics_amazon_main',
    categoryTemplateId: 'electronics',
    platformId: 'amazon',
    templateId: 'amazon_compliance_main',
    productName: 'Noise Cancelling Earbuds Case',
    category: 'consumer electronics',
    sellingPoints: 'matte finish, compact charging case, precise industrial design',
    packageDetails: 'matte black case open with two earbuds visible, no logo',
    colorPalette: 'matte black, white background',
  },
  {
    id: 'home_window_light',
    categoryTemplateId: 'home_living',
    platformId: 'xiaohongshu',
    templateId: 'xiaohongshu_lifestyle',
    productName: 'Ceramic Aroma Diffuser',
    category: 'home living product',
    sellingPoints: 'calm home mood, ceramic texture, soft fragrance atmosphere',
    packageDetails: 'matte white ceramic diffuser, small wood base, no label',
    colorPalette: 'white ceramic, light wood, soft beige',
  },
  {
    id: 'apparel_bundle',
    categoryTemplateId: 'apparel',
    platformId: 'taobao',
    templateId: 'marketplace_bundle',
    productName: 'Canvas Tote Bag Set',
    category: 'fashion accessory',
    sellingPoints: 'durable canvas, clean daily style, practical set',
    packageDetails: 'natural canvas tote bag, matching pouch, no brand mark',
    colorPalette: 'natural canvas, olive green, light gray',
  },
  {
    id: 'instruction_line_detail',
    categoryTemplateId: 'skincare',
    platformId: 'portfolio',
    templateId: 'instruction_line_detail',
    productName: 'Refillable Cosmetic Pump Bottle',
    category: 'skincare packaging',
    sellingPoints: 'refillable pump structure, clean instruction visual, precise product outline',
    packageDetails: 'cylindrical pump bottle, removable cap, refill bottle, no labels',
    colorPalette: 'black line, white background',
  },
  {
    id: 'flat_vector_service',
    categoryTemplateId: 'general',
    platformId: 'portfolio',
    templateId: 'benefit_scene_detail',
    productName: 'Product Image Service Diagram',
    category: 'service explanation image',
    sellingPoints: 'main image service, poster service, detail page service, social cover service',
    packageDetails: 'four simple abstract product-image service tiles, no readable labels, no UI text',
    colorPalette: 'soft blue, white, charcoal accent',
    visualStylePresetId: 'flat_vector_illustration',
    aspectRatio: '1:1',
  },
  {
    id: 'coffee_tea_summer_refreshing',
    categoryTemplateId: 'coffee_tea',
    platformId: 'xiaohongshu',
    templateId: 'summer_refreshing',
    productName: 'Cold Brew Coffee Bottle',
    category: 'ready-to-drink coffee',
    sellingPoints: 'refreshing cold brew, clean cafe mood, chilled summer drink',
    packageDetails: 'clear plastic bottle with dark coffee liquid, blank cream label area, black cap, no brand text',
    colorPalette: 'coffee brown, cream, ice blue, white',
  },
  {
    id: 'coffee_tea_material_macro',
    categoryTemplateId: 'coffee_tea',
    platformId: 'portfolio',
    templateId: 'material_macro',
    productName: 'Premium Tea Tin',
    category: 'loose leaf tea packaging',
    sellingPoints: 'brushed metal tin, tea leaf texture, premium gift packaging',
    packageDetails: 'round matte metal tea tin, blank label plate, loose tea leaves nearby, no readable text',
    colorPalette: 'deep green, brushed silver, warm tea brown',
  },
  {
    id: 'electronics_douyin_hook_cover',
    categoryTemplateId: 'electronics',
    platformId: 'douyin',
    templateId: 'douyin_hook_cover',
    productName: 'Portable Bluetooth Speaker',
    category: 'consumer electronics',
    sellingPoints: 'compact speaker, punchy sound mood, modern tech lifestyle',
    packageDetails: 'small matte graphite cylindrical speaker, fabric mesh texture, no logo',
    colorPalette: 'graphite, electric blue, black',
  },
  {
    id: 'packaged_food_white_main',
    categoryTemplateId: 'packaged_food',
    platformId: 'amazon',
    templateId: 'white_main_clean',
    productName: 'Almond Snack Pouch',
    category: 'packaged snack',
    sellingPoints: 'clean resealable pouch, healthy snack, marketplace-ready main image',
    packageDetails: 'matte white stand-up pouch with blank label area, a few almonds beside it, no nutrition text',
    colorPalette: 'white, almond beige, light gray',
  },
  {
    id: 'home_living_bundle',
    categoryTemplateId: 'home_living',
    platformId: 'taobao',
    templateId: 'marketplace_bundle',
    productName: 'Ceramic Dinnerware Set',
    category: 'home dining set',
    sellingPoints: 'minimal ceramic set, clean tableware bundle, warm home style',
    packageDetails: 'stacked ceramic plates, bowl, mug and small saucer, matte off-white glaze, no logo',
    colorPalette: 'off-white ceramic, light wood, warm gray',
  },
  {
    id: 'apparel_material_macro',
    categoryTemplateId: 'apparel',
    platformId: 'portfolio',
    templateId: 'material_macro',
    productName: 'Waterproof Canvas Backpack',
    category: 'fashion accessory',
    sellingPoints: 'durable canvas texture, water-resistant fabric, premium zipper detail',
    packageDetails: 'olive canvas backpack corner detail with zipper pull, no brand patch or logo',
    colorPalette: 'olive canvas, brass zipper, neutral gray',
  },
  {
    id: 'fragrance_new_year_promo',
    categoryTemplateId: 'fragrance',
    platformId: 'xiaohongshu',
    templateId: 'new_year_promo',
    productName: 'Rose Fragrance Gift Box',
    category: 'fragrance gift set',
    sellingPoints: 'festival gift mood, elegant fragrance bottle, premium red gift box',
    packageDetails: 'clear perfume bottle beside red gift box, blank label plate, no Chinese characters',
    colorPalette: 'deep red, champagne gold, clear glass',
  },
  {
    id: 'skincare_premium_vertical_ad',
    categoryTemplateId: 'skincare',
    platformId: 'portfolio',
    templateId: 'premium_vertical_ad',
    productName: 'Brightening Cream Jar',
    category: 'skincare cream',
    sellingPoints: 'premium cream texture, clean beauty mood, polished hero advertising visual',
    packageDetails: 'white ceramic cream jar with silver lid, blank label area, no text',
    colorPalette: 'white, silver, soft pearl, pale blue',
  },
];

function getArg(name, fallback = '') {
  const prefix = `--${name}=`;
  const hit = process.argv.find(arg => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

function getFlag(name) {
  return process.argv.includes(`--${name}`);
}

function getNumberArg(name, fallback = 0) {
  const value = Number(getArg(name, ''));
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function splitListArg(value = '') {
  return value
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
}

function getApiKey() {
  return process.env.RUNNINGHUB_API_KEY
    || process.env.STUDGOON_IMAGE_RUNNINGHUB_API_KEY
    || process.env.IMAGE_RUNNINGHUB_API_KEY
    || '';
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function pathExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

function timestampSlug(date = new Date()) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\..+$/, '').replace('T', '-');
}

function getSizeAspectRatio(size = '') {
  const map = {
    '1024x1024': '1:1',
    '1024x1536': '2:3',
    '1536x1024': '3:2',
    '1344x768': '16:9',
    '768x1024': '3:4',
  };
  return map[size] || '1:1';
}

function extractTaskId(data) {
  return data?.taskId || data?.task_id || data?.data?.taskId || data?.data?.task_id || '';
}

function normalizeStatus(data) {
  const result = data?.data || data || {};
  const status = String(result.status || result.taskStatus || data?.status || '').toUpperCase();
  const outputs = result.results || result.outputs || result.output || data?.outputs || [];
  const imageUrls = [];
  for (const item of Array.isArray(outputs) ? outputs : [outputs]) {
    if (typeof item === 'string' && /^https?:\/\//i.test(item)) imageUrls.push(item);
    if (item?.url) imageUrls.push(item.url);
    if (item?.fileUrl) imageUrls.push(item.fileUrl);
    if (item?.imageUrl) imageUrls.push(item.imageUrl);
  }
  return { status, outputs, imageUrls };
}

async function submitCase(apiKey, item) {
  const response = await fetch(RUNNINGHUB_SUBMIT_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      prompt: item.prompt,
      negativePrompt: item.negativePrompt,
      aspectRatio: item.aspectRatio,
      resolution: item.resolution || '1k',
    }),
  });
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { rawText: text };
  }
  if (!response.ok) {
    throw new Error(`submit failed ${response.status}: ${text.slice(0, 240)}`);
  }
  const taskId = extractTaskId(data);
  if (!taskId) {
    throw new Error(`submit returned no taskId: ${text.slice(0, 240)}`);
  }
  return taskId;
}

async function pollTask(apiKey, taskId, pollCount = 50) {
  for (let index = 0; index < pollCount; index += 1) {
    await sleep(index < 4 ? 3000 : 5000);
    const response = await fetch(RUNNINGHUB_QUERY_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ taskId }),
    });
    const text = await response.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = { rawText: text };
    }
    if (!response.ok) {
      throw new Error(`query failed ${response.status}: ${text.slice(0, 240)}`);
    }
    const normalized = normalizeStatus(data);
    if (normalized.status === 'SUCCESS' || normalized.imageUrls.length) return normalized;
    if (normalized.status === 'FAILED' || normalized.status === 'FAIL') return normalized;
  }
  return { status: 'TIMEOUT', outputs: [], imageUrls: [] };
}

async function downloadImage(url, filePath) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`download failed ${response.status}`);
  }
  await fs.writeFile(filePath, Buffer.from(await response.arrayBuffer()));
}

function createBenchmarkShot(caseDef) {
  const showcase = createDefaultProductShowcase();
  Object.assign(showcase, {
    productName: caseDef.productName,
    category: caseDef.category,
    categoryTemplateId: caseDef.categoryTemplateId,
    platformId: caseDef.platformId,
    sellingPoints: caseDef.sellingPoints,
    packageDetails: caseDef.packageDetails,
    colorPalette: caseDef.colorPalette,
    brandStyle: caseDef.brandStyle || 'premium, clean, accurate commercial product image',
    audience: caseDef.audience || 'ecommerce buyers and client portfolio viewers',
    visualStylePresetId: caseDef.visualStylePresetId || showcase.visualStylePresetId,
  });
  const shot = createProductShotFromPromptTemplate(showcase, caseDef.templateId, {
    visualStylePresetId: caseDef.visualStylePresetId || showcase.visualStylePresetId,
  });
  applyProductPromptOptimization(showcase, shot);
  const quality = evaluateProductPromptQuality(showcase, shot);
  return {
    showcase,
    shot,
    prompt: shot.prompt,
    negativePrompt: shot.neg,
    promptQuality: quality,
    aspectRatio: caseDef.aspectRatio || getSizeAspectRatio(shot.size),
  };
}

function classifyResult(result) {
  const notes = [];
  if (result.dryRun) {
    notes.push('Dry run only: prompt and negative prompt generated without submitting to the API.');
    const status = result.promptQualityScore >= 90 ? 'prompt_ready' : 'prompt_review_required';
    return { status, score: result.promptQualityScore, notes };
  }
  let score = 60;
  if (result.success) score += 20;
  if (result.promptQualityScore >= 90) score += 8;
  if (result.status === 'TIMEOUT') {
    notes.push('API timeout: rerun this case alone with --only or increase --poll-count.');
  }
  if (result.status === 'ERROR' && result.error) {
    notes.push(`API error: ${String(result.error).slice(0, 160)}`);
  }
  if (result.templateId === 'food_texture_closeup') {
    notes.push('Manual review required: packaged food can still generate readable package text.');
  }
  if (result.templateId === 'instruction_line_detail') {
    notes.push('Check that line art remains label-free and usable as an explanation graphic.');
  }
  const status = score >= 82 ? 'deliverable_candidate' : score >= 70 ? 'review_required' : 'rerun_required';
  return { status, score, notes };
}

function selectCases(limit = CASES.length, only = '') {
  const requestedIds = splitListArg(only);
  let selected = CASES;
  if (requestedIds.length) {
    const caseById = new Map(CASES.map(item => [item.id, item]));
    const missing = requestedIds.filter(id => !caseById.has(id));
    if (missing.length) {
      throw new Error(`Unknown benchmark case id(s): ${missing.join(', ')}`);
    }
    selected = requestedIds.map(id => caseById.get(id));
  }
  const safeLimit = Math.max(1, Math.min(limit || selected.length, selected.length));
  return selected.slice(0, safeLimit);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function writeReports(outDir, report) {
  await fs.writeFile(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
  const md = [
    '# imge-2 Product Image Benchmark',
    '',
    `- Mode: ${report.mode}`,
    `- Model: ${report.model}`,
    `- Generated images: ${report.success}/${report.total}`,
    `- Prompt ready: ${report.promptReady}/${report.total}`,
    `- Generated: ${report.generatedAt}`,
    '',
    '| Case | Category | Template | Prompt score | API | Review | File |',
    '|---|---|---|---:|---|---|---|',
    ...report.results.map(item => `| ${item.id} | ${item.categoryTemplateId} | ${item.templateId} | ${item.promptQualityScore} | ${item.status} | ${item.review.status} | ${item.imageFile || '-'} |`),
    '',
    '## Notes',
    '',
    ...report.results.flatMap(item => item.review.notes.map(note => `- ${item.id}: ${note}`)),
    '',
  ].join('\n');
  await fs.writeFile(path.join(outDir, 'report.md'), md);

  const cards = report.results.map(item => `
    <article class="card">
      <h2>${escapeHtml(item.id)}</h2>
      <div class="meta">${escapeHtml(item.categoryTemplateId)} / ${escapeHtml(item.templateId)} / prompt ${item.promptQualityScore}</div>
      ${item.imageFile ? `<img src="${escapeHtml(item.imageFile)}" alt="${escapeHtml(item.id)}">` : '<div class="empty">No image</div>'}
      <p>${escapeHtml(item.review.status)}</p>
    </article>
  `).join('');
  const html = `<!doctype html>
<meta charset="utf-8">
<title>imge-2 Product Image Benchmark</title>
<style>
body{font-family:Arial,sans-serif;background:#111;color:#eee;margin:24px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}
.card{border:1px solid #333;padding:12px;border-radius:8px;background:#181818}
.meta{font-size:12px;color:#aaa;margin:6px 0 10px}
img{width:100%;aspect-ratio:1/1;object-fit:contain;border-radius:6px;background:#222}
.empty{height:220px;display:flex;align-items:center;justify-content:center;background:#222;color:#777;border-radius:6px}
</style>
<h1>imge-2 Product Image Benchmark</h1>
<p>Generated images ${report.success}/${report.total}; prompt ready ${report.promptReady}/${report.total}</p>
<div class="grid">${cards}</div>`;
  await fs.writeFile(path.join(outDir, 'contact-sheet.html'), html);
}

function buildReport({ dryRun, selectedCases, results }) {
  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    mode: dryRun ? 'dry-run' : 'live',
    model: 'imge-2',
    endpoint: '/openapi/v2/rhart-image-g-2/text-to-image',
    total: results.length,
    targetTotal: selectedCases.length,
    success: results.filter(item => item.success).length,
    promptReady: results.filter(item => item.promptQualityScore >= 90).length,
    selectedCaseIds: selectedCases.map(item => item.id),
    results,
  };
}

async function main() {
  const dryRun = getFlag('dry-run');
  const reuseExisting = getFlag('reuse-existing');
  const apiKey = getApiKey();
  if (!dryRun && !apiKey) {
    throw new Error('Missing RUNNINGHUB_API_KEY or STUDGOON_IMAGE_RUNNINGHUB_API_KEY');
  }
  const limit = getNumberArg('limit', CASES.length);
  const pollCount = getNumberArg('poll-count', DEFAULT_POLL_COUNT);
  const only = getArg('only', '');
  const outRoot = getArg('out', DEFAULT_OUT_DIR);
  const runId = getArg('run-id', '');
  const outDir = path.resolve(outRoot, runId || timestampSlug());
  await fs.mkdir(outDir, { recursive: true });

  const selectedCases = selectCases(limit, only);
  const results = [];
  for (const caseDef of selectedCases) {
    const startedAt = new Date().toISOString();
    const prepared = createBenchmarkShot(caseDef);
    const item = {
      ...caseDef,
      prompt: prepared.prompt,
      negativePrompt: prepared.negativePrompt,
      aspectRatio: prepared.aspectRatio,
      promptQualityScore: prepared.promptQuality.score,
    };
    const existingImageFile = `${caseDef.id}.png`;
    const existingImagePath = path.join(outDir, existingImageFile);
    if (!dryRun && reuseExisting && await pathExists(existingImagePath)) {
      const baseResult = {
        id: caseDef.id,
        categoryTemplateId: caseDef.categoryTemplateId,
        platformId: caseDef.platformId,
        templateId: caseDef.templateId,
        status: 'SUCCESS',
        success: true,
        reusedExisting: true,
        imageFile: existingImageFile,
        imageUrl: '',
        promptQualityScore: item.promptQualityScore,
        aspectRatio: item.aspectRatio,
        startedAt,
        completedAt: new Date().toISOString(),
        prompt: item.prompt,
        negativePrompt: item.negativePrompt,
        outputCount: 1,
      };
      results.push({ ...baseResult, review: classifyResult(baseResult) });
      await writeReports(outDir, buildReport({ dryRun, selectedCases, results }));
      console.log(`${caseDef.id}: REUSED`);
      continue;
    }
    if (dryRun) {
      const baseResult = {
        id: caseDef.id,
        categoryTemplateId: caseDef.categoryTemplateId,
        platformId: caseDef.platformId,
        templateId: caseDef.templateId,
        status: 'DRY_RUN',
        success: false,
        dryRun: true,
        imageFile: '',
        imageUrl: '',
        promptQualityScore: item.promptQualityScore,
        aspectRatio: item.aspectRatio,
        startedAt,
        completedAt: new Date().toISOString(),
        prompt: item.prompt,
        negativePrompt: item.negativePrompt,
      };
      results.push({ ...baseResult, review: classifyResult(baseResult) });
      await writeReports(outDir, buildReport({ dryRun, selectedCases, results }));
      console.log(`${caseDef.id}: DRY_RUN prompt ${item.promptQualityScore}`);
      continue;
    }
    try {
      const taskId = await submitCase(apiKey, item);
      console.log(`${caseDef.id}: submitted`);
      const status = await pollTask(apiKey, taskId, pollCount);
      const imageUrl = status.imageUrls[0] || '';
      const imageFile = imageUrl ? `${caseDef.id}.png` : '';
      if (imageUrl) {
        await downloadImage(imageUrl, path.join(outDir, imageFile));
      }
      const baseResult = {
        id: caseDef.id,
        categoryTemplateId: caseDef.categoryTemplateId,
        platformId: caseDef.platformId,
        templateId: caseDef.templateId,
        status: imageUrl ? 'SUCCESS' : status.status,
        success: !!imageUrl,
        taskId,
        imageFile,
        imageUrl,
        promptQualityScore: item.promptQualityScore,
        aspectRatio: item.aspectRatio,
        startedAt,
        completedAt: new Date().toISOString(),
        prompt: item.prompt,
        negativePrompt: item.negativePrompt,
        outputCount: status.imageUrls.length,
      };
      results.push({ ...baseResult, review: classifyResult(baseResult) });
      await writeReports(outDir, buildReport({ dryRun, selectedCases, results }));
      console.log(`${caseDef.id}: ${imageUrl ? 'SUCCESS' : status.status}`);
    } catch (error) {
      const baseResult = {
        id: caseDef.id,
        categoryTemplateId: caseDef.categoryTemplateId,
        platformId: caseDef.platformId,
        templateId: caseDef.templateId,
        status: 'ERROR',
        success: false,
        error: String(error.message || error),
        promptQualityScore: item.promptQualityScore,
        aspectRatio: item.aspectRatio,
        startedAt,
        completedAt: new Date().toISOString(),
        prompt: item.prompt,
        negativePrompt: item.negativePrompt,
      };
      results.push({ ...baseResult, review: classifyResult(baseResult) });
      await writeReports(outDir, buildReport({ dryRun, selectedCases, results }));
      console.log(`${caseDef.id}: ERROR`);
    }
  }

  const report = buildReport({ dryRun, selectedCases, results });
  await writeReports(outDir, report);
  console.log(`REPORT_DIR ${outDir}`);
  console.log(`SUCCESS ${report.success}/${report.total}`);
}

main().catch(error => {
  console.error(error.message || error);
  process.exitCode = 1;
});
