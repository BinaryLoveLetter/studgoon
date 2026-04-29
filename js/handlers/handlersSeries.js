import { getState, getCurrentProject, setProjectConfig, getProjectConfig, setStoryBible, setArcPlan, setEpisodes, getStoryBible, getArcPlan, getEpisodes, appendEpisode, openConfirmModal, setView, addStoryboard } from '../state.js';
import { renderSeriesView, renderAll } from '../render.js';
import { showToast, escapeHtml } from '../utils.js';
import { generateStoryBible, generateArcPlan, generateEpisode, generateBatchEpisodes, generateStoryboardFromScene } from '../llm.js';
import { showLoading, hideLoading } from '../render/skeleton.js';

const GENRE_DEFAULTS = {
  '悬疑': { style: '暗黑电影感', mood: '悬疑烧脑', charCount: 4 },
  '玄幻': { style: '古风水墨', mood: '热血激昂', charCount: 5 },
  '甜宠': { style: '韩式唯美', mood: '浪漫甜蜜', charCount: 3 },
  '古装': { style: '古风水墨', mood: '黑暗沉重', charCount: 5 },
  '复仇': { style: '暗黑电影感', mood: '紧张压抑', charCount: 4 },
  '穿越': { style: '清新明亮', mood: '轻松搞笑', charCount: 4 },
  '重生': { style: '暗黑电影感', mood: '悬疑烧脑', charCount: 4 },
  '都市': { style: '韩式唯美', mood: '温馨治愈', charCount: 4 },
  '虐恋': { style: '韩式唯美', mood: '悲情催泪', charCount: 3 },
  '职场': { style: '清新明亮', mood: '紧张压抑', charCount: 5 },
  '校园': { style: '日系动漫', mood: '温馨治愈', charCount: 4 },
  '家庭': { style: '清新明亮', mood: '温馨治愈', charCount: 5 },
  '科幻': { style: '赛博朋克', mood: '悬疑烧脑', charCount: 4 },
  '恐怖': { style: '暗黑电影感', mood: '黑暗沉重', charCount: 3 },
  '喜剧': { style: '日系动漫', mood: '轻松搞笑', charCount: 4 },
};

export { GENRE_DEFAULTS };

async function handleGenBible(isRegen = false) {
  const s = getState();
  if (s.generatingLock) { showToast('⏳ 正在生成中，请稍候...', false); return; }
  const proj = getCurrentProject();
  if (!proj) { showToast('请先选择项目', false); return; }
  const cfg = getProjectConfig() || {};
  const concept = document.getElementById('seriesConcept')?.value?.trim() || cfg.concept || proj.name;
  const genre = document.getElementById('seriesGenre')?.value || cfg.genre || '悬疑';
  const totalEps = parseInt(document.getElementById('seriesTotalEps')?.value) || cfg.totalEpisodes || 100;
  const epDuration = document.getElementById('seriesEpDuration')?.value || cfg.episodeDuration || '60s';

  const defaults = GENRE_DEFAULTS[genre] || GENRE_DEFAULTS['悬疑'];
  const style = document.getElementById('seriesStyle')?.value || cfg.style || defaults.style;
  const mood = document.getElementById('seriesMood')?.value || cfg.mood || defaults.mood;
  const charCount = parseInt(document.getElementById('seriesCharCount')?.value) || cfg.characterCount || defaults.charCount;

  if (!concept) { showToast('请先填写故事概念', false); return; }

  setProjectConfig({ concept, genre, totalEpisodes: totalEps, episodeDuration: epDuration, style, mood, characterCount: charCount, visualStyle: style });

  s.generatingLock = true;
  const btn = document.getElementById('btnGenBible') || document.getElementById('btnRegenBible');
  if (btn) { btn.disabled = true; btn.dataset.origText = btn.textContent; btn.textContent = '⏳ 生成中...'; btn.classList.add('opacity-50', 'cursor-not-allowed'); }
  showToast('📖 正在生成故事圣经...');
  showLoading('📖 正在生成故事圣经…');
  try {
    const bible = await generateStoryBible(concept, {
      genre,
      style,
      mood,
      visualStyle: style,
      totalEpisodes: totalEps,
      episodeDuration: epDuration,
      characterCount: charCount,
    });

    if (bible.recommendedCharCount) {
      const curCfg = getProjectConfig();
      if (!curCfg.characterCount || curCfg.characterCount === defaults.charCount) {
        setProjectConfig({ characterCount: bible.recommendedCharCount, style: bible.recommendedStyle || style, mood: bible.recommendedMood || mood, visualStyle: bible.recommendedStyle || style });
      }
    }

    setStoryBible(bible);
    renderSeriesView();
    showToast(isRegen ? '✅ 故事圣经已重新生成！' : '✅ 故事圣经已生成！可编辑后继续');
  } catch (err) {
    console.error('Story bible error:', err);
    showToast('❌ 故事圣经生成失败: ' + err.message, false);
  } finally {
    hideLoading();
    s.generatingLock = false;
    if (btn) { btn.disabled = false; btn.textContent = btn.dataset.origText || '📖 生成故事圣经'; btn.classList.remove('opacity-50', 'cursor-not-allowed'); }
  }
}

async function handleGenArcPlan(isRegen = false) {
  const s = getState();
  if (s.generatingLock) { showToast('⏳ 正在生成中，请稍候...', false); return; }
  const bible = getStoryBible();
  if (!bible) { showToast('请先生成故事圣经', false); return; }
  const cfg = getProjectConfig() || {};
  const totalEps = parseInt(document.getElementById('seriesTotalEps')?.value) || cfg.totalEpisodes || 100;
  const genre = document.getElementById('seriesGenre')?.value || cfg.genre || '悬疑';

  s.generatingLock = true;
  const btn = document.getElementById('btnGenArcPlan') || document.getElementById('btnRegenArcPlan');
  if (btn) { btn.disabled = true; btn.dataset.origText = btn.textContent; btn.textContent = '⏳ 规划中...'; btn.classList.add('opacity-50', 'cursor-not-allowed'); }
  showToast('🗺️ 正在规划剧情弧线...');
  showLoading('🗺️ 正在规划剧情弧线…');
  try {
    const plan = await generateArcPlan(bible, { totalEpisodes: totalEps, genre });
    setArcPlan(plan);
    renderSeriesView();
    showToast(isRegen ? '✅ 弧线已重新规划！' : '✅ 弧线规划完成！');
  } catch (err) {
    console.error('Arc plan error:', err);
    showToast('❌ 弧线规划失败: ' + err.message, false);
  } finally {
    hideLoading();
    s.generatingLock = false;
    if (btn) { btn.disabled = false; btn.textContent = btn.dataset.origText || '🗺️ 规划弧线'; btn.classList.remove('opacity-50', 'cursor-not-allowed'); }
  }
}

async function handleGenSingleEpisode() {
  const s = getState();
  if (s.generatingLock) { showToast('⏳ 正在生成中，请稍候...', false); return; }
  const bible = getStoryBible();
  const arcPlan = getArcPlan();
  if (!bible || !arcPlan) { showToast('请先生成故事圣经和弧线规划', false); return; }
  const eps = getEpisodes();
  const epNum = eps.length + 1;
  const cfg = getProjectConfig() || {};
  const totalEps = parseInt(document.getElementById('seriesTotalEps')?.value) || cfg.totalEpisodes || 100;
  const epDuration = document.getElementById('seriesEpDuration')?.value || cfg.episodeDuration || '60s';

  s.generatingLock = true;
  const btn = document.getElementById('btnGenSingleEp');
  if (btn) { btn.disabled = true; btn.dataset.origText = btn.textContent; btn.textContent = '⏳ 生成中...'; btn.classList.add('opacity-50', 'cursor-not-allowed'); }
  showToast(`🎬 正在生成第 ${epNum} 集...`);
  showLoading(`🎬 正在生成第 ${epNum} 集…`);
  try {
    const episode = await generateEpisode(bible, arcPlan, eps, epNum, {
      ...cfg,
      totalEpisodes: totalEps,
      episodeDuration: epDuration,
    });
    appendEpisode(episode);
    renderSeriesView();
    showToast(`✅ 第 ${epNum} 集已生成！请审查后通过或重新生成`);
    setTimeout(() => {
      const cards = document.querySelectorAll('.episode-card');
      const lastCard = cards[cards.length - 1];
      if (lastCard) {
        const detail = lastCard.querySelector('.ep-detail');
        const toggleBtn = lastCard.querySelector('.btn-toggle-ep-detail');
        if (detail) { detail.classList.remove('hidden'); }
        if (toggleBtn) { toggleBtn.textContent = '收起详情 ▴'; }
        lastCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  } catch (err) {
    console.error('Episode gen error:', err);
    showToast('❌ 生成失败: ' + err.message, false);
  } finally {
    hideLoading();
    s.generatingLock = false;
    if (btn) { btn.disabled = false; btn.textContent = btn.dataset.origText || '🎬 生成一集'; btn.classList.remove('opacity-50', 'cursor-not-allowed'); }
  }
}

async function handleBatchGenEpisodes() {
  const s = getState();
  if (s.generatingLock) { showToast('⏳ 正在生成中，请稍候...', false); return; }
  const bible = getStoryBible();
  const arcPlan = getArcPlan();
  if (!bible || !arcPlan) { showToast('请先生成故事圣经和弧线规划', false); return; }
  const eps = getEpisodes();
  const startEp = parseInt(document.getElementById('batchStartEp')?.value) || (eps.length + 1);
  const count = parseInt(document.getElementById('batchCount')?.value) || 5;
  const cfg = getProjectConfig() || {};
  const totalEps = parseInt(document.getElementById('seriesTotalEps')?.value) || cfg.totalEpisodes || 100;
  const epDuration = document.getElementById('seriesEpDuration')?.value || cfg.episodeDuration || '60s';

  s.generatingLock = true;
  const btn = document.getElementById('btnBatchGenEps');
  if (btn) { btn.disabled = true; btn.dataset.origText = btn.textContent; btn.textContent = '⏳ 批量生成中...'; btn.classList.add('opacity-50', 'cursor-not-allowed'); }
  showToast(`⚡ 开始批量生成第 ${startEp}-${startEp + count - 1} 集...`);
  try {
    const newEps = await generateBatchEpisodes(bible, arcPlan, eps, startEp, count, {
      ...cfg,
      totalEpisodes: totalEps,
      episodeDuration: epDuration,
    }, (epNum, total, idx) => {
      showToast(`🎬 正在生成第 ${epNum} 集 (${idx + 1}/${total})...`);
    });
    for (const ep of newEps) {
      appendEpisode(ep);
    }
    renderSeriesView();
    showToast(`✅ 已批量生成 ${newEps.length} 集！`);
  } catch (err) {
    console.error('Batch gen error:', err);
    showToast('❌ 批量生成失败: ' + err.message, false);
  } finally {
    s.generatingLock = false;
    if (btn) { btn.disabled = false; btn.textContent = btn.dataset.origText || '⚡ 批量生成'; btn.classList.remove('opacity-50', 'cursor-not-allowed'); }
  }
}

async function handleOneClickCreate() {
  const s = getState();
  if (s.generatingLock) { showToast('⏳ 正在生成中，请稍候...', false); return; }

  const proj = getCurrentProject();
  if (!proj) { showToast('请先选择项目', false); return; }
  const cfg = getProjectConfig() || {};
  const concept = document.getElementById('seriesConcept')?.value?.trim() || cfg.concept;
  if (!concept) { showToast('请先填写故事概念', false); return; }

  const genre = document.getElementById('seriesGenre')?.value || cfg.genre || '悬疑';
  const totalEps = parseInt(document.getElementById('seriesTotalEps')?.value) || cfg.totalEpisodes || 100;
  const epDuration = document.getElementById('seriesEpDuration')?.value || cfg.episodeDuration || '60s';
  const defaults = GENRE_DEFAULTS[genre] || GENRE_DEFAULTS['悬疑'];
  const style = document.getElementById('seriesStyle')?.value || cfg.style || defaults.style;
  const mood = document.getElementById('seriesMood')?.value || cfg.mood || defaults.mood;
  const charCount = parseInt(document.getElementById('seriesCharCount')?.value) || cfg.characterCount || defaults.charCount;

  setProjectConfig({ concept, genre, totalEpisodes: totalEps, episodeDuration: epDuration, style, mood, characterCount: charCount, visualStyle: style });

  s.generatingLock = true;
  const btn = document.getElementById('btnOneClickCreate');
  if (btn) { btn.disabled = true; btn.dataset.origText = btn.textContent; btn.textContent = '⏳ 创作中...'; btn.classList.add('opacity-50', 'cursor-not-allowed'); }

  const config = { genre, style, mood, visualStyle: style, totalEpisodes: totalEps, episodeDuration: epDuration, characterCount: charCount };

  try {
    const bible = getStoryBible();
    const arcPlan = getArcPlan();
    const episodes = getEpisodes();

    if (!bible) {
      showToast('📖 [1/3] 正在生成故事圣经...');
      const newBible = await generateStoryBible(concept, config);
      setStoryBible(newBible);
      if (newBible.recommendedCharCount) {
        const curCfg = getProjectConfig();
        if (!curCfg.characterCount || curCfg.characterCount === defaults.charCount) {
          setProjectConfig({ characterCount: newBible.recommendedCharCount, style: newBible.recommendedStyle || style, mood: newBible.recommendedMood || mood, visualStyle: newBible.recommendedStyle || style });
          config.characterCount = newBible.recommendedCharCount;
          config.style = newBible.recommendedStyle || style;
          config.mood = newBible.recommendedMood || mood;
        }
      }
      renderSeriesView();
    }

    const currentBible = getStoryBible();
    if (!arcPlan) {
      showToast('🗺️ [2/3] 正在规划剧情弧线...');
      const newPlan = await generateArcPlan(currentBible, { totalEpisodes: totalEps, genre });
      setArcPlan(newPlan);
      renderSeriesView();
    }

    const currentArcPlan = getArcPlan();
    const currentEps = getEpisodes();
    if (currentEps.length < totalEps) {
      const startEp = currentEps.length + 1;
      const remaining = totalEps - currentEps.length;
      const batchCount = Math.min(remaining, 10);
      showToast(`🎬 [3/3] 正在生成第 ${startEp}-${startEp + batchCount - 1} 集...`);
      const newEps = await generateBatchEpisodes(currentBible, currentArcPlan, currentEps, startEp, batchCount, { ...config, totalEpisodes: totalEps, episodeDuration: epDuration }, (epNum, total, idx) => {
        showToast(`🎬 生成第 ${epNum} 集 (${idx + 1}/${total})...`);
      });
      for (const ep of newEps) {
        appendEpisode(ep);
      }
      renderSeriesView();
    }

    const finalEps = getEpisodes();
    if (finalEps.length >= totalEps) {
      showToast('🎉 全部集数已生成完毕！');
    } else {
      showToast(`✅ 已生成 ${finalEps.length}/${totalEps} 集，可继续点击「一键创作」或手动生成`);
    }
  } catch (err) {
    console.error('One-click create error:', err);
    showToast('❌ 一键创作失败: ' + err.message, false);
  } finally {
    s.generatingLock = false;
    if (btn) { btn.disabled = false; btn.textContent = btn.dataset.origText || '🚀 一键创作'; btn.classList.remove('opacity-50', 'cursor-not-allowed'); }
  }
}

function handleSaveSeriesConfig() {
  const concept = document.getElementById('seriesConcept')?.value?.trim() || '';
  const genre = document.getElementById('seriesGenre')?.value || '悬疑';
  const totalEpisodes = parseInt(document.getElementById('seriesTotalEps')?.value) || 100;
  const episodeDuration = document.getElementById('seriesEpDuration')?.value || '60s';

  const defaults = GENRE_DEFAULTS[genre] || GENRE_DEFAULTS['悬疑'];
  const style = document.getElementById('seriesStyle')?.value || defaults.style;
  const mood = document.getElementById('seriesMood')?.value || defaults.mood;
  const characterCount = parseInt(document.getElementById('seriesCharCount')?.value) || defaults.charCount;

  setProjectConfig({
    concept,
    genre,
    totalEpisodes,
    episodeDuration,
    style,
    mood,
    characterCount,
    visualStyle: style,
  });
  showToast('✅ 项目设定已保存');
}

async function handleSaveAndRegenBible() {
  const concept = document.getElementById('seriesConcept')?.value?.trim() || '';
  const genre = document.getElementById('seriesGenre')?.value || '悬疑';
  const totalEpisodes = parseInt(document.getElementById('seriesTotalEps')?.value) || 100;
  const episodeDuration = document.getElementById('seriesEpDuration')?.value || '60s';

  const defaults = GENRE_DEFAULTS[genre] || GENRE_DEFAULTS['悬疑'];
  const style = document.getElementById('seriesStyle')?.value || defaults.style;
  const mood = document.getElementById('seriesMood')?.value || defaults.mood;
  const characterCount = parseInt(document.getElementById('seriesCharCount')?.value) || defaults.charCount;

  setProjectConfig({
    concept,
    genre,
    totalEpisodes,
    episodeDuration,
    style,
    mood,
    characterCount,
    visualStyle: style,
  });

  if (!concept) { showToast('请先填写故事概念', false); return; }

  showToast('📖 根据新设定重新生成故事圣经...');
  try {
    const bible = await generateStoryBible(concept, {
      genre,
      style,
      mood,
      visualStyle: style,
      totalEpisodes,
      episodeDuration,
      characterCount,
    });
    setStoryBible(bible);
    setArcPlan(null);
    renderSeriesView();
    showToast('✅ 故事圣经已重新生成！弧线规划已清空，请重新规划');
  } catch (err) {
    console.error('Regen bible error:', err);
    showToast('❌ 重新生成失败: ' + err.message, false);
  }
}

function collectBibleFromEditor() {
  const bible = getStoryBible();
  if (!bible) return null;

  const editor = document.getElementById('bibleEditor');
  if (!editor) return bible;

  editor.querySelectorAll('.bible-edit').forEach(el => {
    const path = el.dataset.path;
    if (!path) return;
    const val = el.value ?? el.textContent ?? '';

    if (path === 'corePremise') {
      bible.corePremise = val.trim();
    } else if (path === 'themesStr') {
      bible.themes = val.trim().split('\n').map(s => s.trim()).filter(Boolean);
    } else if (path === 'taboosStr') {
      bible.taboos = val.trim().split('\n').map(s => s.trim()).filter(Boolean);
    } else if (path.startsWith('rules.')) {
      const idx = parseInt(path.split('.')[1]);
      if (!isNaN(idx) && bible.rules) bible.rules[idx] = val.trim();
    } else if (path.startsWith('characters.')) {
      const parts = path.split('.');
      const idx = parseInt(parts[1]);
      const field = parts[2];
      if (!isNaN(idx) && bible.characters && bible.characters[idx]) {
        if (field === 'forbiddenBehaviorStr') {
          bible.characters[idx].forbiddenBehavior = val.trim().split(/[、,，]/).map(s => s.trim()).filter(Boolean);
        } else {
          bible.characters[idx][field] = val.trim();
        }
      }
    } else if (path.startsWith('relationships.')) {
      const parts = path.split('.');
      const idx = parseInt(parts[1]);
      const field = parts[2];
      if (!isNaN(idx) && bible.relationships && bible.relationships[idx]) {
        bible.relationships[idx][field] = val.trim();
      }
    } else if (path.startsWith('foreshadowing.')) {
      const parts = path.split('.');
      const idx = parseInt(parts[1]);
      const field = parts[2];
      if (!isNaN(idx) && bible.foreshadowing && bible.foreshadowing[idx]) {
        bible.foreshadowing[idx][field] = val.trim();
      }
    }
  });

  return bible;
}

function handleSaveBible() {
  const bible = collectBibleFromEditor();
  if (!bible) { showToast('没有可保存的故事圣经', false); return; }
  setStoryBible(bible);
  showToast('✅ 故事圣经已保存');
}

function handleBibleDelItem(path) {
  const bible = getStoryBible();
  if (!bible) return;

  const parts = path.split('.');
  const collection = parts[0];
  const idx = parseInt(parts[1]);

  if (collection === 'rules' && bible.rules) {
    bible.rules.splice(idx, 1);
  } else if (collection === 'characters' && bible.characters) {
    bible.characters.splice(idx, 1);
  } else if (collection === 'relationships' && bible.relationships) {
    bible.relationships.splice(idx, 1);
  } else if (collection === 'foreshadowing' && bible.foreshadowing) {
    bible.foreshadowing.splice(idx, 1);
  }

  setStoryBible(bible);
  renderSeriesView();
  showToast('已删除');
}

function handleBibleAddItem(collection) {
  const bible = getStoryBible();
  if (!bible) return;

  if (collection === 'rules') {
    if (!bible.rules) bible.rules = [];
    bible.rules.push('新规则');
  } else if (collection === 'characters') {
    if (!bible.characters) bible.characters = [];
    bible.characters.push({ name: '新角色', coreTrait: '待设定', speechPattern: '待设定', growthArc: '待设定', forbiddenBehavior: [] });
  } else if (collection === 'relationships') {
    if (!bible.relationships) bible.relationships = [];
    bible.relationships.push({ from: '角色A', to: '角色B', initial: '初始关系', direction: '发展方向', turningPoint: '' });
  } else if (collection === 'foreshadowing') {
    if (!bible.foreshadowing) bible.foreshadowing = [];
    bible.foreshadowing.push({ hint: '新伏笔', plantRange: '第X-Y集', payoffRange: '第X-Y集', description: '' });
  }

  setStoryBible(bible);
  renderSeriesView();
  showToast('已添加');
}

// Click handler wrappers for dispatch table
export function handleBtnGenBible(e, target) { handleGenBible(false); }
export function handleBtnRegenBible(e, target) { handleGenBible(true); }
export function handleBtnGenArcPlan(e, target) { handleGenArcPlan(false); }
export function handleBtnRegenArcPlan(e, target) { handleGenArcPlan(true); }
export function handleBtnGenSingleEp(e, target) { handleGenSingleEpisode(); }
export function handleBtnBatchGenEps(e, target) { handleBatchGenEpisodes(); }
export function handleBtnOneClickCreate(e, target) { handleOneClickCreate(); }

export function handleToggleEpDetail(e, target) {
  const idx = parseInt(target.dataset.epIdx);
  const card = target.closest('.episode-card');
  const detail = card?.querySelector('.ep-detail');
  if (detail) {
    detail.classList.toggle('hidden');
    target.textContent = detail.classList.contains('hidden') ? '展开详情 ▾' : '收起详情 ▴';
  }
}

export function handleDelEpisode(e, target) {
  const idx = parseInt(target.dataset.epIdx);
  openConfirmModal('确定删除这一集？', () => {
    const eps = getEpisodes();
    eps.splice(idx, 1);
    eps.forEach((ep, i) => { ep.episodeNumber = i + 1; });
    setEpisodes(eps);
    renderSeriesView();
    showToast('已删除，集号已重新排列');
  });
  renderAll();
}

export function handleEpToStoryboard(e, target) {
  const idx = parseInt(target.dataset.epIdx);
  const eps = getEpisodes();
  const ep = eps[idx];
  if (!ep) return;
  const proj = getCurrentProject();
  if (!proj) return;
  const sb = addStoryboard({ scriptId: null, episodeIndex: idx });
  if (ep.scenes && ep.scenes.length > 0) {
    sb.panels = ep.scenes.map((sc, si) => ({
      id: `panel-${Date.now()}-${si}`,
      order: si + 1,
      shotType: '中景',
      description: sc.description || '',
      dialogues: (sc.dialogues || []).map(d => `${d.character}: "${d.line}"${d.direction ? ` ${d.direction}` : ''}`).join('\n'),
      location: sc.location || '',
      time: sc.time || '',
      notes: sc.notes || '',
      prompt: '',
      assetUrl: '',
      duration: 3,
    }));
  }
  setView('storyboards');
  renderAll();
  showToast(`🎬 第${ep.episodeNumber}集已生成${sb.panels.length}个分镜，已跳转到分镜板`);
}

export function handleEpCopyScript(e, target) {
  const idx = parseInt(target.dataset.epIdx);
  const eps = getEpisodes();
  const ep = eps[idx];
  if (!ep) return;
  const lines = [`【第${ep.episodeNumber}集 ${ep.title || ''}】`, '', ep.summary || '', ''];
  if (ep.scenes) {
    ep.scenes.forEach((sc, si) => {
      lines.push(`--- 场景${si + 1}: ${sc.location || ''} ${sc.time ? '· ' + sc.time : ''} ---`);
      lines.push(sc.description || '');
      if (sc.dialogues) {
        sc.dialogues.forEach(d => {
          lines.push(`${d.character}: "${d.line}"${d.direction ? ' ' + d.direction : ''}`);
        });
      }
      lines.push('');
    });
  }
  if (ep.hook) lines.push(`🪝 钩子: ${ep.hook}`);
  if (ep.foreshadowingPlanted?.length) lines.push(`📌 伏笔: ${ep.foreshadowingPlanted.join(', ')}`);
  const text = lines.join('\n');
  navigator.clipboard.writeText(text).then(() => {
    showToast('📋 剧本已复制到剪贴板');
  }).catch(() => {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast('📋 剧本已复制到剪贴板');
  });
}

export function handleEpApprove(e, target) {
  const idx = parseInt(target.dataset.epIdx);
  const eps = getEpisodes();
  if (eps[idx]) {
    eps[idx]._approved = true;
    setEpisodes(eps);
    renderSeriesView();
    showToast(`✅ 第${eps[idx].episodeNumber}集审查通过`);
  }
}

export function handleEpRegen(e, target) {
  const idx = parseInt(target.dataset.epIdx);
  const eps = getEpisodes();
  const ep = eps[idx];
  if (!ep) return;
  const bible = getStoryBible();
  const arcPlan = getArcPlan();
  if (!bible || !arcPlan) { showToast('请先生成故事圣经和弧线规划', false); return; }
  const s = getState();
  if (s.generatingLock) { showToast('⏳ 正在生成中，请稍候...', false); return; }
  const cfg = getProjectConfig() || {};
  const totalEps = cfg.totalEpisodes || 100;
  const epDuration = cfg.episodeDuration || '60s';

  s.generatingLock = true;
  showToast(`🔄 正在重新生成第 ${ep.episodeNumber} 集...`);
  (async () => {
    try {
      const prevEps = eps.slice(0, idx);
      const newEp = await generateEpisode(bible, arcPlan, prevEps, ep.episodeNumber, {
        ...cfg,
        totalEpisodes: totalEps,
        episodeDuration: epDuration,
      });
      eps[idx] = { ...newEp, _approved: false };
      setEpisodes(eps);
      renderSeriesView();
      showToast(`✅ 第 ${ep.episodeNumber} 集已重新生成！`);
    } catch (err) {
      console.error('Regen error:', err);
      showToast('❌ 重新生成失败: ' + err.message, false);
    } finally {
      s.generatingLock = false;
    }
  })();
}

export function handleBtnSaveSeriesConfig(e, target) { handleSaveSeriesConfig(); }
export function handleBtnSaveBible(e, target) { handleSaveBible(); }
export function handleBibleDelItemClick(e, target) { handleBibleDelItem(target.dataset.path); }
export function handleBibleAddItemClick(e, target) { handleBibleAddItem(target.dataset.path); }
