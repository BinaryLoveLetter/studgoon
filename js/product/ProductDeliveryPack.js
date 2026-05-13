import {
  buildProductClientDeliveryPackage,
  buildProductDeliveryManifest,
  buildProductPortfolioSelection,
  buildProductServiceOffer,
  buildProductClientQuoteSheet,
  buildProductOrderSimulation,
  buildProductFinalDeliveryChecklist,
  redactProductDeliveryPayloadSecrets,
} from './ProductDelivery.js';
import {
  evaluateProductOutputs,
  evaluateProductShotQuality,
  getProductOutputFileName,
  buildProductClientPerspectiveReport,
} from './ProductQuality.js';
import { ensureProductShowcase } from './ProductImageWorkflow.js';
import { getProductImageShotType } from './ProductImageCatalog.js';

function toText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function resolveShowcase(projectOrShowcase) {
  if (projectOrShowcase && typeof projectOrShowcase === 'object' && !projectOrShowcase.shots) {
    return ensureProductShowcase(projectOrShowcase);
  }
  return projectOrShowcase || {};
}

function safeProductName(showcase) {
  return toText(showcase.productName || '商品图').replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, '_').slice(0, 60) || '商品图';
}

function normalizeZipPath(path = '') {
  return String(path || '')
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .replace(/\/{2,}/g, '/');
}

function utf8Bytes(text = '') {
  return new TextEncoder().encode(String(text));
}

function concatBytes(chunks = []) {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function crc32(bytes) {
  let crc = -1;
  for (let i = 0; i < bytes.length; i += 1) {
    crc ^= bytes[i];
    for (let j = 0; j < 8; j += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ -1) >>> 0;
}

function writeUInt16LE(target, offset, value) {
  target[offset] = value & 0xff;
  target[offset + 1] = (value >>> 8) & 0xff;
}

function writeUInt32LE(target, offset, value) {
  target[offset] = value & 0xff;
  target[offset + 1] = (value >>> 8) & 0xff;
  target[offset + 2] = (value >>> 16) & 0xff;
  target[offset + 3] = (value >>> 24) & 0xff;
}

function toDosDateTime(date = new Date()) {
  const year = Math.max(1980, date.getFullYear());
  const dosTime = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const dosDate = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { dosTime, dosDate };
}

export function createZipBlob(entries = [], options = {}) {
  const now = options.date || new Date();
  const { dosTime, dosDate } = toDosDateTime(now);
  const localChunks = [];
  const centralChunks = [];
  let offset = 0;
  const cleanEntries = entries
    .map(entry => ({
      path: normalizeZipPath(entry.path),
      data: entry.data instanceof Uint8Array ? entry.data : utf8Bytes(entry.data || ''),
    }))
    .filter(entry => entry.path && !entry.path.endsWith('/'));

  for (const entry of cleanEntries) {
    const nameBytes = utf8Bytes(entry.path);
    const data = entry.data;
    const checksum = crc32(data);
    const localHeader = new Uint8Array(30 + nameBytes.length);
    writeUInt32LE(localHeader, 0, 0x04034b50);
    writeUInt16LE(localHeader, 4, 20);
    writeUInt16LE(localHeader, 6, 0x0800);
    writeUInt16LE(localHeader, 8, 0);
    writeUInt16LE(localHeader, 10, dosTime);
    writeUInt16LE(localHeader, 12, dosDate);
    writeUInt32LE(localHeader, 14, checksum);
    writeUInt32LE(localHeader, 18, data.length);
    writeUInt32LE(localHeader, 22, data.length);
    writeUInt16LE(localHeader, 26, nameBytes.length);
    writeUInt16LE(localHeader, 28, 0);
    localHeader.set(nameBytes, 30);
    localChunks.push(localHeader, data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    writeUInt32LE(centralHeader, 0, 0x02014b50);
    writeUInt16LE(centralHeader, 4, 20);
    writeUInt16LE(centralHeader, 6, 20);
    writeUInt16LE(centralHeader, 8, 0x0800);
    writeUInt16LE(centralHeader, 10, 0);
    writeUInt16LE(centralHeader, 12, dosTime);
    writeUInt16LE(centralHeader, 14, dosDate);
    writeUInt32LE(centralHeader, 16, checksum);
    writeUInt32LE(centralHeader, 20, data.length);
    writeUInt32LE(centralHeader, 24, data.length);
    writeUInt16LE(centralHeader, 28, nameBytes.length);
    writeUInt16LE(centralHeader, 30, 0);
    writeUInt16LE(centralHeader, 32, 0);
    writeUInt16LE(centralHeader, 34, 0);
    writeUInt16LE(centralHeader, 36, 0);
    writeUInt32LE(centralHeader, 38, 0);
    writeUInt32LE(centralHeader, 42, offset);
    centralHeader.set(nameBytes, 46);
    centralChunks.push(centralHeader);

    offset += localHeader.length + data.length;
  }

  const centralDirectory = concatBytes(centralChunks);
  const end = new Uint8Array(22);
  writeUInt32LE(end, 0, 0x06054b50);
  writeUInt16LE(end, 4, 0);
  writeUInt16LE(end, 6, 0);
  writeUInt16LE(end, 8, cleanEntries.length);
  writeUInt16LE(end, 10, cleanEntries.length);
  writeUInt32LE(end, 12, centralDirectory.length);
  writeUInt32LE(end, 16, offset);
  writeUInt16LE(end, 20, 0);

  return new Blob([...localChunks, centralDirectory, end], { type: 'application/zip' });
}

function buildDeliveryFolderStructure(showcase = {}, pack = null) {
  const name = safeProductName(showcase);
  const shots = (showcase.shots || []);
  const completed = shots.filter(s => s.status === 'completed' && s.imageUrl);
  const deliveryPack = pack || buildProductClientDeliveryPackage(showcase);

  const imageFiles = completed.map((shot, idx) => ({
    fileName: getProductOutputFileName(showcase, shot, idx),
    folderPath: `${name}_交付包/01_商品图成品/`,
    shotId: shot.id,
    title: shot.title,
    purpose: toText(getProductImageShotType(shot.typeId).channel || getProductImageShotType(shot.typeId).title),
    imageUrl: shot.archivedImageUrl || shot.imageUrl,
    originalImageUrl: shot.imageUrl,
    archiveStatus: shot.imageArchiveStatus || '',
    size: shot.size,
  }));

  const deliverableCount = imageFiles.length;

  return {
    productName: showcase.productName || '商品图',
    folderName: `${name}_交付包`,
    generatedAt: new Date().toISOString(),
    deliverableCount,
    structure: [
      {
        path: `${name}_交付包/`,
        type: 'folder',
        description: '客户交付根目录',
      },
      {
        path: `${name}_交付包/01_商品图成品/`,
        type: 'folder',
        description: '商品图成品文件夹，按用途命名排序',
        fileCount: deliverableCount,
        files: imageFiles.map(f => f.fileName),
      },
      {
        path: `${name}_交付包/02_交付说明/`,
        type: 'folder',
        description: '交付说明文档',
        files: [
          `${name}_交付说明_客户版.md`,
          `${name}_交付清单.json`,
        ],
      },
      {
        path: `${name}_交付包/03_内部复盘/`,
        type: 'folder',
        description: '仅供内部复盘使用，不发给客户',
        files: [
          `${name}_内部复盘版.md`,
          `${name}_技术数据.json`,
        ],
      },
    ],
    clientStructure: [
      {
        path: `${name}_交付包/`,
        type: 'folder',
        description: '客户交付根目录',
      },
      {
        path: `${name}_交付包/01_商品图成品/`,
        type: 'folder',
        description: '商品图成品文件夹，按用途命名排序',
        fileCount: deliverableCount,
        files: imageFiles.map(f => f.fileName),
      },
      {
        path: `${name}_交付包/02_交付说明/`,
        type: 'folder',
        description: '交付说明文档',
        files: [
          `${name}_交付说明_客户版.md`,
          `${name}_交付清单.json`,
        ],
      },
    ],
    imageFiles,
    deliveryPack,
  };
}

export function renderClientFacingDeliveryMarkdown(projectOrShowcase = {}, options = {}) {
  const showcase = resolveShowcase(projectOrShowcase);
  const pack = buildProductClientDeliveryPackage(showcase, options);
  const folder = buildDeliveryFolderStructure(showcase, pack);
  const brief = pack.deliveryBrief || {};
  const quoteSheet = pack.quoteSheet || {};
  const serviceOffer = pack.serviceOffer || {};
  const finalChecklist = pack.finalChecklist || {};

  const imageTableRows = folder.imageFiles.map((file, idx) => {
    const purposeLabel = file.purpose || '商品图';
    return `| ${idx + 1} | ${file.title || '商品图'} | ${purposeLabel} | ${file.size || '1024x1024'} | ${file.fileName} |`;
  }).join('\n') || '| - | 暂无已完成的商品图 | - | - | - |';
  const customerStructure = [
    `${folder.folderName}/`,
    '├── 01_商品图成品/    ← 按用途命名的商品图 PNG',
    '└── 02_交付说明/      ← 本说明文档 & 交付清单',
  ].join('\n');

  const deliverableSummary = (brief.clientSummary || []).filter(item =>
    !item.includes('模型') && !item.includes('API') && !item.includes('成本')
  ).join('\n  ') || `共 ${folder.deliverableCount} 张商品图成品，覆盖主图、海报、详情页、社媒等场景。`;

  const packageRows = serviceOffer.packages?.map(pkg =>
    `| ${pkg.name} | ${pkg.priceLabel} | ${pkg.deliverableCount} 张左右 | ${(pkg.includes || []).join('、')} |`
  ).join('\n') || '';

  const scopeRows = (quoteSheet.deliveryScope || []).map(item => `- ${item}`).join('\n');
  const inputRows = (quoteSheet.clientInputs || []).map(item => `- ${item}`).join('\n');
  const ruleRows = (quoteSheet.revisionRules || []).map(item => `- ${item}`).join('\n');

  const clientStatus = finalChecklist.readyToSend ? '✅ 可以发给客户' : '⏳ 建议内部复核后发送';

  return [
    `# ${pack.productName || '商品图'} 交付说明`,
    '',
    `> ${serviceOffer.headline || '商品图接单交付'} — 客户版`,
    '',
    `- 品类：${pack.category || '未填写'}`,
    `- 交付日期：${new Date().toLocaleDateString('zh-CN')}`,
    `- 交付状态：${clientStatus}`,
    `- 商品图成品：${folder.deliverableCount} 张`,
    '',
    '---',
    '',
    '## 📦 交付内容',
    '',
    deliverableSummary,
    '',
    '### 商品图清单',
    '',
    '| # | 标题 | 用途 | 尺寸 | 文件名 |',
    '|---:|---|---|---|',
    imageTableRows,
    '',
    '---',
    '',
    '## 💰 服务与报价',
    '',
    `推荐套餐：**${serviceOffer.recommendedPackage?.name || '标准套餐'}**（${serviceOffer.recommendedPackage?.priceLabel || '按实际协商'}）`,
    '',
    '### 服务套餐',
    '',
    packageRows ? `| 套餐 | 定位 | 交付数量 | 包含内容 |\n|---|---|---|---|\n${packageRows}` : '',
    '',
    '### 交付范围',
    '',
    scopeRows || '- 按客户商品需求交付主图、海报、详情页、社媒图和风格对比素材。',
    '',
    '### 客户需要提供',
    '',
    inputRows || '- 商品图、产品链接、卖点、目标平台和风格偏好。',
    '',
    '### 修改与复核规则',
    '',
    ruleRows || '- 交付后提供 2 次免费修改，超出另行协商。',
    '',
    '---',
    '',
    '## 📁 文件夹结构',
    '',
    '```',
    customerStructure,
    '```',
    '',
    '---',
    '',
    `*本文件由 StudGoon 商品图接单系统自动生成 · ${pack.generatedAt || new Date().toISOString()}*`,
  ].join('\n');
}

export function renderInternalReviewMarkdown(projectOrShowcase = {}, options = {}) {
  const showcase = resolveShowcase(projectOrShowcase);
  const pack = buildProductClientDeliveryPackage(showcase, options);
  const folder = buildDeliveryFolderStructure(showcase, pack);
  const brief = pack.deliveryBrief || {};
  const qualitySummary = brief.qualitySummary || {};
  const decisionCounts = qualitySummary.decisionCounts || {};
  const finalChecklist = pack.finalChecklist || {};
  const clientPerspective = pack.clientPerspective || {};
  const rerunPlan = pack.rerunPlan || {};
  const manifest = pack.manifest || {};

  const imageTableRows = folder.imageFiles.map((file, idx) => {
    const shot = showcase.shots?.find(s => s.id === file.shotId) || {};
    const quality = evaluateProductShotQuality(shot, showcase);
    const decision = quality.deliveryDecision || {};
    return `| ${idx + 1} | ${file.title || '商品图'} | ${file.purpose || ''} | ${quality.score} | ${quality.label} | ${decision.label || '-'} | ${file.fileName} |`;
  }).join('\n') || '| - | 暂无 | - | - | - | - | - |';

  const failedShots = (showcase.shots || []).filter(s => s.status === 'failed');
  const runningShots = (showcase.shots || []).filter(s => s.status === 'running' || s.status === 'pending');
  const draftShots = (showcase.shots || []).filter(s => s.status === 'draft' || !s.status);

  const modelInfo = showcase.imageModelCustom || showcase.imageModel || 'gpt_image_2';
  const lowCostNote = modelInfo === 'imge-2' || modelInfo === 'gpt-image-2' ? '（低价版）' : '';

  const rerunRows = rerunPlan.items?.map(item =>
    `| ${item.index} | ${item.title} | ${item.qualityScore} | ${(item.reasons || []).slice(0, 3).join('、')} |`
  ).join('\n') || '| - | 暂无 | - | 当前没有必须重跑的商品图 |';

  const finalChecklistRows = (finalChecklist.checks || []).map(item =>
    `- [${item.passed ? 'x' : ' '}] ${item.group} / ${item.label}：${item.evidence || '-'}`
  ).join('\n') || '- [ ] 待生成最终检查清单';

  return [
    `# ${pack.productName || '商品图'} 内部复盘报告`,
    '',
    `> ⚠️ 内部使用 — 包含模型、成本、评分等技术细节，不适合发给客户`,
    '',
    `- 品类：${pack.category || '未填写'}`,
    `- 出图模型：${modelInfo}${lowCostNote}`,
    `- 生成时间：${pack.generatedAt || new Date().toISOString()}`,
    `- 交付状态：${finalChecklist.statusLabel || (pack.ready ? '可发客户' : '待补齐')}`,
    '',
    '---',
    '',
    '## 📊 出图统计',
    '',
    `| 指标 | 数值 |`,
    `|---|---|`,
    `| 方案总数 | ${(showcase.shots || []).length} |`,
    `| 已完成 | ${folder.deliverableCount} |`,
    `| 失败 | ${failedShots.length} |`,
    `| 运行中/排队 | ${runningShots.length} |`,
    `| 未开始 | ${draftShots.length} |`,
    `| 输出质检率 | ${qualitySummary.outputAuditRate || 0}% |`,
    `| 平均成图分 | ${qualitySummary.averageShotScore || 0} |`,
    `| 交付检查通过率 | ${qualitySummary.qualityCheckRate || 0}% |`,
    '',
    '### 交付决策分布',
    '',
    `| 直交 | 复核 | 重跑 | 阻断 |`,
    `|---|---|---|---|`,
    `| ${decisionCounts.deliverable || 0} | ${decisionCounts.review || 0} | ${decisionCounts.rerun || 0} | ${decisionCounts.blocked || 0} |`,
    '',
    '---',
    '',
    '## 🔍 成图质量明细',
    '',
    '| # | 标题 | 用途 | 质量分 | 质量等级 | 交付决策 | 文件名 |',
    '|---:|---|---|---|---:|---|',
    imageTableRows,
    '',
    '### 高频风险',
    '',
    (qualitySummary.topRisks || []).map(item => `- ${item.label} × ${item.count}`).join('\n') || '- 暂无高频风险',
    '',
    '### 失败图分析',
    '',
    failedShots.length ? failedShots.map((s, i) =>
      `- ${i + 1}. ${s.title || '商品图'}：${s.error || '未知错误'}`
    ).join('\n') : '- 无失败成图',
    '',
    '---',
    '',
    '## 👤 客户视角评估',
    '',
    `| 指标 | 数值 |`,
    `|---|---|`,
    `| 总体等级 | ${clientPerspective.overallLabel || '待评估'} |`,
    `| 客户可接单率 | ${clientPerspective.clientReadyRate || 0}% |`,
    `| 客户视角均分 | ${clientPerspective.averageClientScore || 0} |`,
    `| 优选 | ${clientPerspective.tierCounts?.excellent || 0} 张 |`,
    `| 可接单 | ${clientPerspective.tierCounts?.good || 0} 张 |`,
    `| 需优化 | ${clientPerspective.tierCounts?.needsWork || 0} 张 |`,
    '',
    clientPerspective.summary ? `**总结**：${clientPerspective.summary}\n` : '',
    '',
    '---',
    '',
    '## 🔄 重跑计划',
    '',
    '| # | 标题 | 分数 | 原因 |',
    '|---:|---|---:|---|',
    rerunRows,
    '',
    `**重跑建议**：${rerunPlan.summary || '暂无重跑需求'}`,
    '',
    '---',
    '',
    '## ✅ 最终检查清单',
    '',
    finalChecklistRows,
    '',
    '---',
    '',
    '## 📋 交付清单概览',
    '',
    `- 商品图成品：${folder.deliverableCount} 张`,
    `- Benchmark 成功率：${manifest.benchmark?.success || 0}/${manifest.benchmark?.total || 0}`,
    `- 作品库引用：${manifest.portfolio?.shotCount || 0} 张`,
    '',
    '---',
    '',
    `*本文件由 StudGoon 商品图接单系统自动生成 · ${pack.generatedAt || new Date().toISOString()}*`,
  ].join('\n');
}

export function buildDeliveryPackExports(projectOrShowcase = {}, options = {}) {
  const showcase = resolveShowcase(projectOrShowcase);
  const pack = buildProductClientDeliveryPackage(showcase, options);
  const folder = buildDeliveryFolderStructure(showcase, pack);
  const name = safeProductName(showcase);

  const clientMarkdown = renderClientFacingDeliveryMarkdown(showcase, options);
  const internalMarkdown = renderInternalReviewMarkdown(showcase, options);
  const manifest = buildProductDeliveryManifest(showcase);

  return {
    folderName: folder.folderName,
    productName: showcase.productName || '商品图',
    deliverableCount: folder.deliverableCount,
    generatedAt: pack.generatedAt || new Date().toISOString(),
    exports: {
      client: {
        fileName: `${name}_交付说明_客户版.md`,
        folderPath: `02_交付说明/`,
        content: clientMarkdown,
        type: 'text/markdown',
        description: '客户交付说明（不含内部技术细节）',
      },
      manifest: {
        fileName: `${name}_交付清单.json`,
        folderPath: `02_交付说明/`,
        content: JSON.stringify(manifest, null, 2),
        type: 'application/json',
        description: '交付清单与 Benchmark 数据',
      },
      internal: {
        fileName: `${name}_内部复盘版.md`,
        folderPath: `03_内部复盘/`,
        content: internalMarkdown,
        type: 'text/markdown',
        description: '内部复盘报告（含模型、评分、技术数据）',
      },
      technicalData: {
        fileName: `${name}_技术数据.json`,
        folderPath: `03_内部复盘/`,
        content: JSON.stringify(redactProductDeliveryPayloadSecrets({
          model: showcase.imageModelCustom || showcase.imageModel || 'gpt_image_2',
          totalShots: (showcase.shots || []).length,
          completedShots: folder.deliverableCount,
          qualitySummary: pack.deliveryBrief?.qualitySummary || {},
          clientPerspective: pack.clientPerspective || {},
          rerunPlan: pack.rerunPlan || {},
        }), null, 2),
        type: 'application/json',
        description: '技术数据（模型、评分等内部信息）',
      },
    },
    imageFiles: folder.imageFiles,
    structure: folder.structure,
    clientStructure: folder.clientStructure,
  };
}

export function buildProductDeliveryZipPlan(projectOrShowcase = {}, options = {}) {
  const showcase = resolveShowcase(projectOrShowcase);
  const packExports = buildDeliveryPackExports(showcase, options);
  const root = `${packExports.folderName}/`;
  const files = [
    {
      path: `${root}README_先看我.md`,
      content: [
        `# ${packExports.productName} 交付包`,
        '',
        `- 生成时间：${packExports.generatedAt}`,
        `- 商品图成品：${packExports.deliverableCount} 张`,
        '- 01_商品图成品：可直接发给客户的图片',
        '- 02_交付说明：客户说明和交付清单',
        '- 03_内部复盘：仅供自己查看，不建议发给客户',
        '',
        '如果图片因为跨域或本地权限无法自动写入 ZIP，请查看 02_交付说明/图片下载清单.md。',
      ].join('\n'),
      type: 'text/markdown',
      role: 'readme',
    },
    ...Object.values(packExports.exports).map(item => ({
      path: `${root}${item.folderPath}${item.fileName}`,
      content: item.content,
      type: item.type,
      role: 'document',
    })),
  ];
  const imageEntries = packExports.imageFiles.map((file, index) => ({
    path: `${root}01_商品图成品/${file.fileName}`,
    url: file.imageUrl,
    type: 'image',
    role: 'image',
    shotId: file.shotId,
    title: file.title || `商品图 ${index + 1}`,
    fallbackLine: `- ${file.title || `商品图 ${index + 1}`}：${file.imageUrl || '暂无 URL'} → ${file.fileName}`,
  }));
  const downloadList = [
    `# ${packExports.productName} 图片下载清单`,
    '',
    '以下图片会尝试自动写入 ZIP；如果浏览器因为跨域或本地权限拦截，请按 URL 手动下载并放入 `01_商品图成品/`。',
    '',
    ...imageEntries.map(item => item.fallbackLine),
  ].join('\n');
  files.push({
    path: `${root}02_交付说明/图片下载清单.md`,
    content: downloadList,
    type: 'text/markdown',
    role: 'image-index',
  });

  return {
    version: 1,
    folderName: packExports.folderName,
    zipFileName: `${packExports.folderName}.zip`,
    productName: packExports.productName,
    generatedAt: packExports.generatedAt,
    files,
    imageEntries,
    summary: {
      documentFiles: files.length,
      imageFiles: imageEntries.length,
      totalPlannedFiles: files.length + imageEntries.length,
      deliverableCount: packExports.deliverableCount,
    },
  };
}

async function readZipEntryBytes(entry) {
  if (entry.data instanceof Uint8Array) return entry.data;
  if (entry.content !== undefined) return utf8Bytes(entry.content);
  if (!entry.url) return new Uint8Array();
  const response = await fetch(entry.url);
  if (!response.ok) throw new Error(`fetch_failed_${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

export async function buildProductDeliveryZipBlob(projectOrShowcase = {}, options = {}) {
  const plan = options.plan || buildProductDeliveryZipPlan(projectOrShowcase, options);
  const entries = [];
  const skippedImages = [];

  for (const file of plan.files) {
    entries.push({
      path: file.path,
      data: utf8Bytes(file.content || ''),
    });
  }

  for (const image of plan.imageEntries) {
    try {
      const data = await readZipEntryBytes(image);
      if (data.length) {
        entries.push({ path: image.path, data });
      } else {
        skippedImages.push({ ...image, reason: 'empty_image' });
      }
    } catch (error) {
      skippedImages.push({ ...image, reason: error.message || 'fetch_failed' });
    }
  }

  if (skippedImages.length) {
    const lines = [
      `# ${plan.productName} 未自动写入 ZIP 的图片`,
      '',
      '这些图片需要手动下载后放入 `01_商品图成品/`。',
      '',
      ...skippedImages.map(item => `- ${item.title}：${item.url || '暂无 URL'}（${item.reason}）`),
    ];
    entries.push({
      path: `${plan.folderName}/02_交付说明/未打包图片.md`,
      data: utf8Bytes(lines.join('\n')),
    });
  }

  return {
    blob: createZipBlob(entries),
    plan,
    entries,
    skippedImages,
  };
}
