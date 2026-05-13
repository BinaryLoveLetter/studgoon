function toText(value) {
  if (value && typeof value === 'object') {
    return String(value.text || value.line || value.description || value.name || value.url || '').trim();
  }
  return String(value ?? '').trim();
}

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function percent(done, total) {
  if (!total) return 0;
  return clamp((done / total) * 100);
}

function average(values) {
  const numbers = values.filter(value => Number.isFinite(value));
  if (!numbers.length) return 0;
  return clamp(numbers.reduce((sum, value) => sum + value, 0) / numbers.length);
}

function statusFrom(score, issues = [], warnings = [], passThreshold = 82, warnThreshold = 58) {
  if (issues.length) return 'block';
  if (score >= passThreshold && !warnings.length) return 'pass';
  if (score >= warnThreshold || warnings.length) return 'warn';
  return 'block';
}

function summarize(items) {
  const first = items[0];
  const second = items[1];
  if (!first) return '';
  return second ? `${first}; ${second}` : first;
}

function buildSection({ key, label, score, issues = [], warnings = [], fixes = [], metrics = {}, passThreshold, warnThreshold }) {
  const status = statusFrom(score, issues, warnings, passThreshold, warnThreshold);
  return {
    key,
    label,
    score: clamp(score),
    status,
    issues,
    warnings,
    fixes,
    metrics,
    summary: summarize(issues) || summarize(warnings) || summarize(fixes) || '已通过',
  };
}

function collectCharacters(project) {
  return Array.isArray(project?.characters) ? project.characters : [];
}

function collectAssets(project) {
  return collectCharacters(project).flatMap(character =>
    Array.isArray(character?.assets)
      ? character.assets.map(asset => ({ ...asset, characterId: character.id, characterName: character.name }))
      : []
  );
}

function collectStoryboards(project) {
  return Array.isArray(project?.storyboards) ? project.storyboards : [];
}

function collectStoryboardPanels(project) {
  return collectStoryboards(project).flatMap(board => Array.isArray(board?.panels) ? board.panels : []);
}

function collectComicPages(project) {
  return Array.isArray(project?.comicPages) ? project.comicPages : [];
}

function collectComicPanels(project) {
  return collectComicPages(project).flatMap(page => Array.isArray(page?.panels) ? page.panels : []);
}

function findAssetById(project, assetId) {
  return collectAssets(project).find(asset => asset.id === assetId) || null;
}

function findPanelMedia(panel, project) {
  if (toText(panel?.imageUrl)) return panel.imageUrl;
  for (const assetId of panel?.assetIds || []) {
    const asset = findAssetById(project, assetId);
    if (toText(asset?.imageUrl)) return asset.imageUrl;
  }
  return '';
}

function isPlaceholderUrl(url) {
  return /placehold\.co|placeholder|mock image|data:image\/svg/i.test(toText(url));
}

function comicPanelText(panel) {
  const bubbleText = (panel?.bubbles || []).map(bubble => toText(bubble?.text)).filter(Boolean).join(' ');
  return [panel?.description, panel?.dialogue, bubbleText].map(toText).filter(Boolean).join(' ');
}

function hasVisualAnchor(character) {
  return !!(
    toText(character?.appearance)
    || toText(character?.bible?.appearance)
    || toText(character?.bible?.consistencyAnchor)
    || toText(character?.aiPrompt)
    || (Array.isArray(character?.referenceImages) && character.referenceImages.length > 0)
    || (character?.assets || []).some(asset => toText(asset?.imageUrl) || toText(asset?.referenceImageUrl))
  );
}

function isCoreCharacter(character) {
  return !/路人|群演|背景|cameo|extra/i.test(toText(character?.role));
}

function evaluateStoryboardCoverage(project) {
  const panels = collectStoryboardPanels(project);
  const comicPanels = collectComicPanels(project);
  const represented = new Set(comicPanels.map(panel => panel.storyboardPanelId).filter(Boolean));
  const missingPanelIds = panels.map(panel => panel.id).filter(panelId => panelId && !represented.has(panelId));
  const issues = [];
  const fixes = [];

  if (!panels.length) issues.push('缺少可交付的分镜镜头。');
  if (!comicPanels.length) issues.push('交付包里还没有漫剧分格。');
  if (missingPanelIds.length) {
    issues.push(`仍有 ${missingPanelIds.length} 个分镜没有进入交付包。`);
    fixes.push('重新执行漫剧自动排版，确保每个 storyboard panel 都映射到 comic panel。');
  }

  return buildSection({
    key: 'storyboardCoverage',
    label: '分镜覆盖',
    score: panels.length ? percent(panels.length - missingPanelIds.length, panels.length) : 0,
    issues,
    fixes,
    metrics: {
      storyboardPanels: panels.length,
      comicPanels: comicPanels.length,
      representedPanels: represented.size,
      missingPanelCount: missingPanelIds.length,
      missingPanelIds,
    },
  });
}

function evaluateVisualFrames(project, options = {}) {
  const comicPanels = collectComicPanels(project);
  const renderedPanels = comicPanels.filter(panel => toText(panel?.imageUrl));
  const placeholderPanels = renderedPanels.filter(panel => isPlaceholderUrl(panel.imageUrl));
  const requirePanelMedia = options.requirePanelMedia ?? true;
  const allowMockAssets = options.allowMockAssets ?? true;
  const issues = [];
  const warnings = [];
  const fixes = [];

  if (!comicPanels.length) issues.push('交付包里还没有可检查的画面分格。');
  if (requirePanelMedia && renderedPanels.length < comicPanels.length) {
    issues.push(`仍有 ${comicPanels.length - renderedPanels.length} 个分格缺少画面。`);
    fixes.push('先完成缺失镜头出图，再重新生成交付包。');
  }
  if (placeholderPanels.length && !allowMockAssets) {
    issues.push(`仍有 ${placeholderPanels.length} 个占位图不能用于正式交付。`);
  } else if (placeholderPanels.length) {
    warnings.push(`当前包含 ${placeholderPanels.length} 个 Mock/占位图，只能说明流程通过。`);
  }

  return buildSection({
    key: 'visualFrames',
    label: '画面完整',
    score: average([
      percent(renderedPanels.length, comicPanels.length || 1),
      clamp(100 - placeholderPanels.length * 18),
    ]),
    issues,
    warnings,
    fixes,
    metrics: {
      comicPanels: comicPanels.length,
      renderedPanels: renderedPanels.length,
      placeholderPanels: placeholderPanels.length,
    },
  });
}

function evaluateTextReadability(project, options = {}) {
  const comicPanels = collectComicPanels(project);
  const textPanels = comicPanels.filter(panel => toText(comicPanelText(panel)));
  const longTextPanels = comicPanels.filter(panel => comicPanelText(panel).length > 90);
  const emptyBubblePanels = comicPanels.filter(panel =>
    Array.isArray(panel?.bubbles) && panel.bubbles.length > 0 && !panel.bubbles.some(bubble => toText(bubble?.text))
  );
  const requireText = options.requireText ?? options.requireComicText ?? true;
  const issues = [];
  const warnings = [];
  const fixes = [];

  if (!comicPanels.length) issues.push('交付包里还没有可检查的文字分格。');
  if (requireText && textPanels.length < comicPanels.length) {
    issues.push(`仍有 ${comicPanels.length - textPanels.length} 个分格缺少字幕、旁白或说明。`);
    fixes.push('为每个分格补一句可读的字幕、旁白或动作说明。');
  } else if (textPanels.length < comicPanels.length) {
    warnings.push(`${comicPanels.length - textPanels.length} 个分格缺少文字说明。`);
  }
  if (longTextPanels.length) {
    warnings.push(`${longTextPanels.length} 个分格文字过长，手机端阅读压力偏高。`);
    fixes.push('把长对白拆成短句，或分配到相邻分格。');
  }
  if (emptyBubblePanels.length) {
    warnings.push(`${emptyBubblePanels.length} 个分格存在空对白气泡。`);
  }

  return buildSection({
    key: 'textReadability',
    label: '字幕与旁白',
    score: average([
      percent(textPanels.length, comicPanels.length || 1),
      clamp(100 - longTextPanels.length * 10 - emptyBubblePanels.length * 8),
    ]),
    issues,
    warnings,
    fixes,
    metrics: {
      comicPanels: comicPanels.length,
      textPanels: textPanels.length,
      longTextPanels: longTextPanels.length,
      emptyBubblePanels: emptyBubblePanels.length,
    },
  });
}

function evaluateLayoutSafety(project) {
  const pages = collectComicPages(project);
  const emptyPages = pages.filter(page => !Array.isArray(page?.panels) || page.panels.length === 0);
  const densePages = pages.filter(page => (page?.panels || []).length > 9);
  const layoutPages = pages.filter(page => toText(page?.layoutId) || page?.layout);
  const invalidFitPanels = collectComicPanels(project).filter(panel =>
    !Number.isFinite(Number(panel?.zoomLevel ?? 1))
    || !Number.isFinite(Number(panel?.panX ?? 0))
    || !Number.isFinite(Number(panel?.panY ?? 0))
  );
  const issues = [];
  const warnings = [];
  const fixes = [];

  if (!pages.length) issues.push('还没有生成漫剧页。');
  if (emptyPages.length) {
    issues.push(`${emptyPages.length} 页没有分格内容。`);
    fixes.push('删除空页或重新自动排版。');
  }
  if (densePages.length) {
    warnings.push(`${densePages.length} 页分格过密，导出后阅读压力偏高。`);
    fixes.push('把过密页面拆成 4 到 6 格的阅读节奏。');
  }
  if (layoutPages.length < pages.length) {
    warnings.push(`${pages.length - layoutPages.length} 页缺少明确版式。`);
  }
  if (invalidFitPanels.length) {
    warnings.push(`${invalidFitPanels.length} 个分格裁切参数异常。`);
  }

  return buildSection({
    key: 'layoutSafety',
    label: '版式安全',
    score: average([
      percent(layoutPages.length, pages.length || 1),
      clamp(100 - emptyPages.length * 25 - densePages.length * 8 - invalidFitPanels.length * 6),
    ]),
    issues,
    warnings,
    fixes,
    metrics: {
      pages: pages.length,
      emptyPages: emptyPages.length,
      densePages: densePages.length,
      layoutPages: layoutPages.length,
      invalidFitPanels: invalidFitPanels.length,
    },
  });
}

function evaluateCharacterContinuity(project, options = {}) {
  const characters = collectCharacters(project);
  const coreCharacters = characters.filter(isCoreCharacter);
  const targets = coreCharacters.length ? coreCharacters : characters;
  const panels = collectStoryboardPanels(project);
  const panelsWithCharacters = panels.filter(panel => (panel.characterIds || []).length > 0);
  const anchoredCharacters = targets.filter(hasVisualAnchor);
  const unknownCharacterIds = [...new Set(panels.flatMap(panel => panel.characterIds || []))]
    .filter(characterId => characterId && !characters.some(character => character.id === characterId));
  const strict = options.strictCharacterConsistency ?? false;
  const issues = [];
  const warnings = [];
  const fixes = [];

  if (!targets.length) {
    issues.push('缺少核心角色，无法判断交付包角色一致性。');
  }
  if (unknownCharacterIds.length) {
    issues.push(`${unknownCharacterIds.length} 个分镜角色 ID 无法匹配角色表。`);
    fixes.push('修复分镜 characterIds，确保每个镜头能找到角色设定。');
  }
  if (anchoredCharacters.length < targets.length) {
    const message = `${targets.length - anchoredCharacters.length} 个核心角色缺少外观/参考图/一致性锚点。`;
    if (strict) issues.push(message);
    else warnings.push(message);
    fixes.push('补齐核心角色外观锚点、参考图或角色圣经后再正式交付。');
  }
  if (panels.length && panelsWithCharacters.length < panels.length) {
    warnings.push(`${panels.length - panelsWithCharacters.length} 个分镜没有明确角色绑定。`);
  }

  return buildSection({
    key: 'characterContinuity',
    label: '角色一致性',
    score: average([
      percent(anchoredCharacters.length, targets.length || 1),
      percent(panelsWithCharacters.length, panels.length || 1),
      clamp(100 - unknownCharacterIds.length * 25),
    ]),
    issues,
    warnings,
    fixes,
    metrics: {
      characters: characters.length,
      coreCharacters: targets.length,
      anchoredCharacters: anchoredCharacters.length,
      panels: panels.length,
      panelsWithCharacters: panelsWithCharacters.length,
      unknownCharacterIds,
    },
  });
}

function evaluateExportContract(project, options = {}) {
  const requireDeliveredRecord = options.requireDeliveredRecord ?? true;
  const lastComicDelivery = project?.lastComicDelivery || null;
  const hasDeliveredRecord = !!lastComicDelivery?.createdAt;
  const issues = [];
  const warnings = [];
  const fixes = [];

  if (requireDeliveredRecord && !hasDeliveredRecord) {
    issues.push('尚未记录交付包生成结果。');
    fixes.push('执行自动漫剧排版并写入 lastComicDelivery。');
  }
  if (lastComicDelivery?.status === 'blocked') {
    issues.push('最近一次交付包生成状态为 blocked。');
  }
  if (lastComicDelivery?.qualityGateReady === false) {
    issues.push('最近一次交付包质量门未通过。');
  }
  if (hasDeliveredRecord && !lastComicDelivery.fileName && options.requireFileName) {
    warnings.push('交付记录里缺少导出文件名。');
  }

  return buildSection({
    key: 'exportContract',
    label: '交付记录',
    score: hasDeliveredRecord ? (lastComicDelivery?.status === 'blocked' ? 45 : 100) : 0,
    issues,
    warnings,
    fixes,
    metrics: {
      hasDeliveredRecord,
      status: lastComicDelivery?.status || '',
      createdAt: lastComicDelivery?.createdAt || null,
      fileName: lastComicDelivery?.fileName || '',
    },
  });
}

export function evaluateProductionDeliveryQualityGate(project, options = {}) {
  const sections = [
    evaluateStoryboardCoverage(project, options),
    evaluateVisualFrames(project, options),
    evaluateTextReadability(project, options),
    evaluateLayoutSafety(project, options),
    evaluateCharacterContinuity(project, options),
    evaluateExportContract(project, options),
  ];
  const score = average(sections.map(section => section.score));
  const blockingIssues = sections.flatMap(section =>
    section.status === 'block'
      ? section.issues.map(issue => ({ section: section.key, label: section.label, issue }))
      : []
  );
  const warnings = sections.flatMap(section =>
    section.warnings.map(warning => ({ section: section.key, label: section.label, warning }))
  );
  const recommendations = sections.flatMap(section =>
    section.fixes.map(fix => ({ section: section.key, label: section.label, fix }))
  );
  const ready = blockingIssues.length === 0 && score >= (options.readyThreshold ?? 78);

  return {
    timestamp: Date.now(),
    projectId: project?.id || null,
    ready,
    status: ready ? 'pass' : (blockingIssues.length ? 'block' : 'warn'),
    score,
    sections,
    blockingIssues,
    warnings,
    recommendations,
    metrics: {
      storyboardPanels: collectStoryboardPanels(project).length,
      comicPages: collectComicPages(project).length,
      comicPanels: collectComicPanels(project).length,
    },
    summary: ready
      ? (warnings.length ? `交付包可发出，但有 ${warnings.length} 个复核提醒。` : '交付包质量门已通过，可发出 PNG/PDF。')
      : (summarize(blockingIssues.map(item => `${item.label}: ${item.issue}`)) || '交付包质量门未通过。'),
  };
}

export function formatProductionDeliveryQualityGate(report) {
  if (!report) return '';
  const sections = (report.sections || [])
    .map(section => `${section.label}:${section.score}/${section.status}`)
    .join(' | ');
  return `${report.ready ? 'READY' : 'NEEDS WORK'} ${report.score}/100 - ${sections}`;
}
