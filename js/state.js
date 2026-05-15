import { loadData, saveData, generateId } from './data.js';
import { auditLog } from './auditLog.js';
import { debounce } from './utils.js';

const data = loadData();

if (data.projects.length === 0) {
  const demoId1 = generateId('proj');
  const demoId2 = generateId('proj');
  const demoId3 = generateId('proj');
  data.projects = [
    {
      id: demoId1,
      name: '雨夜杀手',
      desc: '一个失忆的杀手在雨夜中醒来，发现自己被追杀，必须在天亮前找回记忆',
      genre: '悬疑',
      style: '暗黑电影感',
      duration: '60s',
      mood: '紧张压抑',
      visualStyle: '赛博朋克',
      characters: [
        { id: generateId('ch'), name: '零号', role: '主角', desc: '失忆杀手，面容冷峻，左眼有一道旧伤疤', tags: ['杀手', '失忆'], avatarColor: 'bg-gradient-to-br from-red-700 to-red-900', avatarUrl: '', assets: [{ id: generateId('as'), title: '角色立绘', prompt: 'Cinematic 4-panel character sheet, tall man in black trench coat, left eye scar, rain-soaked hair, cyberpunk neon reflections, dark gothic aesthetic, 8k', placeholderColor: '#8B0000', status: 'pending', imageUrl: '' }] },
        { id: generateId('ch'), name: '织网者', role: '反派', desc: '神秘女人，永远戴着银色面具，操控着城市的暗网', tags: ['反派', '面具'], avatarColor: 'bg-gradient-to-br from-purple-700 to-purple-900', avatarUrl: '', assets: [{ id: generateId('as'), title: '角色立绘', prompt: 'Cinematic 4-panel character sheet, woman in silver mask, elegant black dress, cyberpunk neon, dark mysterious, 8k', placeholderColor: '#6B21A8', status: 'pending', imageUrl: '' }] },
        { id: generateId('ch'), name: '老陈', role: '配角', desc: '巷口面摊老板，看似普通实则是退役情报员', tags: ['情报', '面摊'], avatarColor: 'bg-gradient-to-br from-amber-700 to-amber-900', avatarUrl: '', assets: [] },
      ],
      scripts: [{ id: generateId('sc'), title: '雨夜杀手', scenes: [
        { id: generateId('sc'), order: 1, location: '雨夜巷口', time: '凌晨2点', description: '零号在雨中醒来，浑身是血，记忆一片空白。巷口面摊的灯光是唯一的温暖。', characters: [], dialogues: [{ characterId: '', line: '我是谁……为什么身上全是血？', direction: '（低头看着自己的双手）' }, { characterId: '', line: '先吃碗面吧，外面不安全。', direction: '（老陈推过一碗热面）' }], notes: '雨夜氛围，霓虹倒影，冷色调', imageUrl: '' },
        { id: generateId('sc'), order: 2, location: '废弃仓库', time: '凌晨3点', description: '零号在仓库中发现自己的装备和一张照片，照片上的女人戴着银色面具。', characters: [], dialogues: [{ characterId: '', line: '这个女人……我好像认识她。', direction: '（紧握照片）' }], notes: '仓库内部，单灯照明，悬疑氛围', imageUrl: '' },
      ] }],
      storyboards: [],
      logline: '一个失忆的杀手在雨夜中醒来，发现自己被追杀，必须在天亮前找回记忆——而追杀他的人，是他曾经最爱的人。',
      episodes: [],
      storyBible: null,
      arcPlan: null,
      seriesConfig: null,
      characterStates: {},
      collaborationComments: [],
      versionHistory: [],
      createdAt: Date.now(),
    },
    {
      id: demoId2,
      name: '星际快递员',
      desc: '宇宙最后一个快递员，运送的不是包裹，而是人们的记忆',
      genre: '科幻',
      style: '日系动漫',
      duration: '3min',
      mood: '温馨治愈',
      visualStyle: '太空歌剧',
      characters: [
        { id: generateId('ch'), name: '星尘', role: '主角', desc: '星际快递员，背着巨大的记忆背包，永远带着微笑', tags: ['快递员', '记忆'], avatarColor: 'bg-gradient-to-br from-blue-500 to-cyan-600', avatarUrl: '', assets: [] },
      ],
      scripts: [],
      storyboards: [],
      logline: null,
      episodes: [],
      storyBible: null,
      arcPlan: null,
      seriesConfig: null,
      characterStates: {},
      createdAt: Date.now(),
    },
    {
      id: demoId3,
      name: '校园怪谈',
      desc: '每到午夜，教学楼三楼的钢琴会自己弹奏，新转学生决定一探究竟',
      genre: '惊悚',
      style: '漫画分格',
      duration: '60s',
      mood: '阴森诡异',
      visualStyle: '暗黑哥特',
      characters: [],
      scripts: [],
      storyboards: [],
      logline: null,
      episodes: [],
      storyBible: null,
      arcPlan: null,
      seriesConfig: null,
      characterStates: {},
      createdAt: Date.now(),
    },
  ];
  data.currentProjectId = demoId1;
  saveData(data);
}

const state = {
  currentProjectId: data.projects[0]?.id || null,
  currentCharId: null,
  currentAssetId: null,
  currentView: 'assets',
  currentScriptId: null,
  currentStoryboardId: null,
  filter: '',
  sidebarOpen: false,
  promptSheetOpen: false,
  modalOpen: null,
  modalData: null,
  settingsTab: 'comfyui',
  confirmCallback: null,
  workflowStep: 0,
  loglineResult: null,
  extractedAssets: null,
  shotPrompts: null,
  scriptResult: null,
  projectConfig: {},
  autoRunning: false,
  autoStep: '',
  autoProgress: 0,
  generatingLocks: new Set(),
};

const USAGE_KEY = 'studgoon_usage';

// Phase 15: Plan names aligned with backend (free/creator/studio/platform)
const PLAN_LIMITS = {
  free:     { biblePerMonth: 3, arcPerMonth: 5, episodesPerMonth: 20, assetsPerMonth: 50, maxProjects: 3 },
  creator:  { biblePerMonth: 50, arcPerMonth: 100, episodesPerMonth: 500, assetsPerMonth: 2000, maxProjects: 20 },
  studio:   { biblePerMonth: 300, arcPerMonth: 500, episodesPerMonth: 4000, assetsPerMonth: 10000, maxProjects: 200 },
  platform: { biblePerMonth: -1, arcPerMonth: -1, episodesPerMonth: -1, assetsPerMonth: -1, maxProjects: -1 },
};

function loadUsage() {
  try {
    const raw = localStorage.getItem(USAGE_KEY);
    if (raw) {
      const u = JSON.parse(raw);
      const now = new Date();
      const saved = new Date(u.resetDate);
      if (now.getFullYear() !== saved.getFullYear() || now.getMonth() !== saved.getMonth()) {
        return resetUsage();
      }
      return u;
    }
  } catch {}
  return resetUsage();
}

function resetUsage() {
  const u = { bibleCount: 0, arcCount: 0, episodeCount: 0, assetCount: 0, resetDate: new Date().toISOString(), plan: 'free' };
  localStorage.setItem(USAGE_KEY, JSON.stringify(u));
  return u;
}

export function getUsage() {
  return loadUsage();
}

export function incrementUsage(type) {
  const u = loadUsage();
  if (type === 'bible') u.bibleCount++;
  else if (type === 'arc') u.arcCount++;
  else if (type === 'episode') u.episodeCount++;
  else if (type === 'asset') u.assetCount++;
  localStorage.setItem(USAGE_KEY, JSON.stringify(u));
  return u;
}

export function checkLimit(type) {
  const u = loadUsage();
  const plan = u.plan || 'free';
  const limits = PLAN_LIMITS[plan];
  if (!limits) return true;
  const key = type === 'bible' ? 'biblePerMonth' : type === 'arc' ? 'arcPerMonth' : type === 'episode' ? 'episodesPerMonth' : type === 'asset' ? 'assetsPerMonth' : 'maxProjects';
  const limit = limits[key];
  if (limit === -1) return true;
  const used = type === 'bible' ? u.bibleCount : type === 'arc' ? u.arcCount : type === 'episode' ? u.episodeCount : type === 'asset' ? u.assetCount : data.projects.length;
  return used < limit;
}

export function getRemainingCount(type) {
  const u = loadUsage();
  const plan = u.plan || 'free';
  const limits = PLAN_LIMITS[plan];
  if (!limits) return -1;
  const key = type === 'bible' ? 'biblePerMonth' : type === 'arc' ? 'arcPerMonth' : type === 'episode' ? 'episodesPerMonth' : type === 'asset' ? 'assetsPerMonth' : 'maxProjects';
  const limit = limits[key];
  if (limit === -1) return -1;
  const used = type === 'bible' ? u.bibleCount : type === 'arc' ? u.arcCount : type === 'episode' ? u.episodeCount : type === 'asset' ? u.assetCount : data.projects.length;
  return Math.max(0, limit - used);
}

export function getPlanInfo() {
  const u = loadUsage();
  const plan = u.plan || 'free';
  const limits = PLAN_LIMITS[plan];
  return { plan, limits, usage: u };
}

export function setPlan(plan) {
  const u = loadUsage();
  u.plan = plan;
  localStorage.setItem(USAGE_KEY, JSON.stringify(u));
}

export function getState() {
  return state;
}

export function getData() {
  return data;
}

let _projectCache = null;
let _projectCacheId = null;

function _ensureProjectArrays(proj) {
  if (!Array.isArray(proj.characters)) proj.characters = [];
  if (!Array.isArray(proj.scripts)) proj.scripts = [];
  if (!Array.isArray(proj.storyboards)) proj.storyboards = [];
  if (!Array.isArray(proj.episodes)) proj.episodes = [];
  if (!proj.characterStates) proj.characterStates = {};
  if (!Array.isArray(proj.versionHistory)) proj.versionHistory = [];
  if (!Array.isArray(proj.collaborationComments)) proj.collaborationComments = [];
  return proj;
}

export function getCurrentProject() {
  const id = state.currentProjectId;
  if (_projectCacheId === id && _projectCache) return _projectCache;
  const proj = data.projects.find(p => p.id === id) || data.projects[0];
  if (!proj) { _projectCache = null; _projectCacheId = null; return null; }
  _ensureProjectArrays(proj);
  _projectCache = proj;
  _projectCacheId = proj.id;
  return proj;
}

function _invalidateProjectCache() {
  _projectCache = null;
  _projectCacheId = null;
}

export function getCurrentCharacter() {
  const proj = getCurrentProject();
  if (!proj) return null;
  const current = proj.characters.find(c => c.id === state.currentCharId);
  if (current) return current;
  const first = proj.characters[0] || null;
  if (first) state.currentCharId = first.id;
  return first;
}

export function getCurrentAsset() {
  const char = getCurrentCharacter();
  if (!char) return null;
  const current = char.assets.find(a => a.id === state.currentAssetId);
  if (current) return current;
  const first = char.assets[0] || null;
  if (first) state.currentAssetId = first.id;
  return first;
}

export function setCurrentProject(id) {
  state.currentProjectId = id;
  _invalidateProjectCache();
  state.currentCharId = null;
  state.currentAssetId = null;
  state.loglineResult = null;
  state.scriptResult = null;
  state.extractedAssets = null;
  state.shotPrompts = null;
  state.workflowStep = 0;
  state.projectConfig = {};
  restoreWorkflowFromProject();
  persist();
}

export function setCurrentCharacter(id) {
  state.currentCharId = id;
  state.currentAssetId = null;
  persist();
}

export function setCurrentAsset(id) {
  state.currentAssetId = id;
  persist();
}

export function setView(view) {
  state.currentView = view;
}

export function setFilter(val) {
  state.filter = val;
}

export function openModal(type, modalData = null) {
  state.modalOpen = type;
  state.modalData = modalData;
}

export function closeModal() {
  state.modalOpen = null;
  state.modalData = null;
  state.confirmCallback = null;
}

export function openConfirmModal(message, onConfirm) {
  state.modalOpen = 'confirm';
  state.modalData = message;
  state.confirmCallback = onConfirm;
}

export function addCharacter(charData) {
  const proj = getCurrentProject();
  if (!proj) return;
  const newChar = {
    id: generateId('c'),
    name: charData.name || '未命名角色',
    role: charData.role || '未定义',
    desc: charData.desc || '',
    appearance: charData.appearance || '',
    clothing: charData.clothing || { daily: '', key: '', alt: [] },
    accessories: charData.accessories || [],
    avatarColor: charData.avatarColor || 'from-gray-400 to-gray-600',
    avatarUrl: charData.avatarUrl || '',
    tags: charData.tags || [],
    referenceImages: charData.referenceImages || [],
    visualLocked: charData.visualLocked || false,
    voiceId: charData.voiceId || '',
    ttsProvider: charData.ttsProvider || '',
    bible: charData.bible || null,
    consistencyAnchors: charData.consistencyAnchors || [],
    visualAnchors: charData.visualAnchors || [],
    aiPrompt: charData.aiPrompt || '',
    lockedSeed: charData.lockedSeed || null,
    viewAngleImages: charData.viewAngleImages || [],
    wardrobes: charData.wardrobes || [],
    cameoScore: charData.cameoScore || null,
    assets: [],
  };
  proj.characters.push(newChar);
  state.currentCharId = newChar.id;
  state.currentAssetId = null;
  persist();
  auditLog('添加人物', newChar.name, true);
  return newChar;
}

export function updateCharacter(charId, updates) {
  const proj = getCurrentProject();
  if (!proj) return;
  const char = proj.characters.find(c => c.id === charId);
  if (!char) return;
  Object.assign(char, updates);
  persist();
  auditLog('编辑人物', charId, true);
  return char;
}

export function setCharacterBible(charId, bible) {
  const proj = getCurrentProject();
  if (!proj) return;
  const char = proj.characters.find(c => c.id === charId);
  if (!char) return;
  char.bible = {
    name: char.name,
    role: char.role,
    appearance: bible.appearance || char.appearance || '',
    personality: bible.personality || '',
    clothingDaily: bible.clothingDaily || '',
    clothingKey: bible.clothingKey || '',
    colorPrimary: bible.colorPrimary || '',
    colorSecondary: bible.colorSecondary || '',
    colorAccent: bible.colorAccent || '',
    visualFocus: bible.visualFocus || '',
    consistencyAnchor: bible.consistencyAnchor || '',
    speechStyle: bible.speechStyle || '',
    coreDesire: bible.coreDesire || '',
    fatalWeakness: bible.fatalWeakness || '',
    arcDirection: bible.arcDirection || '',
    aiPrompt: bible.aiPrompt || '',
    updatedAt: Date.now(),
  };
  persist();
  auditLog('更新角色圣经', charId, true);
  return char.bible;
}

export function addConsistencyAnchor(charId, anchor) {
  const proj = getCurrentProject();
  if (!proj) return;
  const char = proj.characters.find(c => c.id === charId);
  if (!char) return;
  if (!Array.isArray(char.consistencyAnchors)) char.consistencyAnchors = [];
  char.consistencyAnchors.push({
    id: generateId('ca'),
    label: anchor.label || '锚点',
    type: anchor.type || 'appearance',
    description: anchor.description || '',
    imageUrl: anchor.imageUrl || '',
    weight: anchor.weight || 1.0,
    createdAt: Date.now(),
  });
  persist();
  return char.consistencyAnchors[char.consistencyAnchors.length - 1];
}

export function removeConsistencyAnchor(charId, anchorId) {
  const proj = getCurrentProject();
  if (!proj) return;
  const char = proj.characters.find(c => c.id === charId);
  if (!char || !Array.isArray(char.consistencyAnchors)) return;
  const idx = char.consistencyAnchors.findIndex(a => a.id === anchorId);
  if (idx === -1) return;
  char.consistencyAnchors.splice(idx, 1);
  persist();
}

export function lockCharacterSeed(charId, seed) {
  const proj = getCurrentProject();
  if (!proj) return;
  const char = proj.characters.find(c => c.id === charId);
  if (!char) return;
  char.lockedSeed = seed;
  char.visualLocked = true;
  persist();
  auditLog('锁定角色Seed', charId, true);
}

export function unlockCharacterSeed(charId) {
  const proj = getCurrentProject();
  if (!proj) return;
  const char = proj.characters.find(c => c.id === charId);
  if (!char) return;
  char.lockedSeed = null;
  char.visualLocked = false;
  persist();
  auditLog('解锁角色Seed', charId, true);
}

export function deleteCharacter(charId) {
  const proj = getCurrentProject();
  if (!proj) return;
  const idx = proj.characters.findIndex(c => c.id === charId);
  if (idx === -1) return;
  proj.characters.splice(idx, 1);
  if (state.currentCharId === charId) {
    state.currentCharId = proj.characters[0]?.id || null;
    state.currentAssetId = null;
  }
  for (const script of proj.scripts || []) {
    for (const scene of script.scenes || []) {
      if (scene.characters) {
        scene.characters = scene.characters.filter(id => id !== charId);
      }
      if (scene.dialogues) {
        scene.dialogues = scene.dialogues.filter(d => d.characterId !== charId);
      }
    }
  }
  for (const sb of proj.storyboards || []) {
    for (const panel of sb.panels || []) {
      if (panel.characterIds) {
        panel.characterIds = panel.characterIds.filter(id => id !== charId);
      }
    }
  }
  persist();
  auditLog('删除人物', charId, true);
}

export function addAsset(charId, assetData) {
  const proj = getCurrentProject();
  if (!proj) return;
  const char = proj.characters.find(c => c.id === charId);
  if (!char) return;
  const newAsset = {
    id: generateId('a'),
    type: assetData.type || 'image',
    title: assetData.title || '未命名资产',
    placeholderColor: assetData.placeholderColor || '#2a2f3d',
    prompt: assetData.prompt || '',
    neg: assetData.neg || '',
    model: assetData.model || '',
    size: assetData.size || '1024x1024',
    seed: assetData.seed || '-',
    cfg: assetData.cfg || '-',
    imageUrl: assetData.imageUrl || '',
    status: assetData.status || 'pending',
    retryCount: assetData.retryCount || 0,
    taskId: assetData.taskId || '',
    referenceImageUrl: assetData.referenceImageUrl || '',
    loraId: assetData.loraId || '',
    seedLock: assetData.seedLock ?? false,
    source: assetData.source || '',
  };
  char.assets.push(newAsset);
  state.currentAssetId = newAsset.id;
  persist();
  auditLog('添加资产', newAsset.title, true);
  return newAsset;
}

export function updateAsset(charId, assetId, updates) {
  const proj = getCurrentProject();
  if (!proj) return;
  const char = proj.characters.find(c => c.id === charId);
  if (!char) return;
  const asset = char.assets.find(a => a.id === assetId);
  if (!asset) return;
  Object.assign(asset, updates);
  persist();
  auditLog('更新资产', assetId, true);
  return asset;
}

export function deleteAsset(charId, assetId) {
  const proj = getCurrentProject();
  if (!proj) return;
  const char = proj.characters.find(c => c.id === charId);
  if (!char) return;
  const idx = char.assets.findIndex(a => a.id === assetId);
  if (idx === -1) return;
  char.assets.splice(idx, 1);
  if (state.currentAssetId === assetId) {
    state.currentAssetId = char.assets[0]?.id || null;
  }
  persist();
  auditLog('删除资产', assetId, true);
}

export function addProject(name, desc = '', opts = {}) {
  const proj = {
    id: generateId('proj'),
    name: name || '新项目',
    desc,
    createdAt: Date.now(),
    genre: opts.genre || '',
    duration: opts.duration || '',
    style: opts.style || '',
    mood: opts.mood || '',
    targetPlatform: opts.targetPlatform || '',
    characterCount: opts.characterCount || 0,
    logline: null,
    characters: [],
    scripts: [],
    storyboards: [],
    episodes: [],
    storyBible: null,
    arcPlan: null,
    seriesConfig: null,
    characterStates: {},
    collaborationComments: [],
    versionHistory: [],
  };
  data.projects.push(proj);
  state.currentProjectId = proj.id;
  state.currentCharId = null;
  state.currentAssetId = null;
  persist();
  auditLog('添加项目', proj.name, true);
  return proj;
}

export function deleteProject(projId) {
  const idx = data.projects.findIndex(p => p.id === projId);
  if (idx === -1) return;
  data.projects.splice(idx, 1);
  if (state.currentProjectId === projId) {
    state.currentProjectId = data.projects[0]?.id || null;
    state.currentCharId = null;
    state.currentAssetId = null;
  }
  persist();
  auditLog('删除项目', projId, true);
}

export function addScript(scriptData) {
  const proj = getCurrentProject();
  if (!proj) return;
  const script = {
    id: generateId('s'),
    title: scriptData.title || '未命名剧本',
    scenes: [],
  };
  proj.scripts.push(script);
  persist();
  return script;
}

export function addScene(scriptId, sceneData) {
  const proj = getCurrentProject();
  if (!proj) return;
  const script = proj.scripts.find(s => s.id === scriptId);
  if (!script) return;
  const scene = {
    id: generateId('sc'),
    order: script.scenes.length + 1,
    location: sceneData.location || '',
    time: sceneData.time || '',
    description: sceneData.description || '',
    characters: sceneData.characters || [],
    dialogues: sceneData.dialogues || [],
    notes: sceneData.notes || '',
    imageUrl: '',
  };
  script.scenes.push(scene);
  persist();
  return scene;
}

export function addStoryboard(storyboardData) {
  const proj = getCurrentProject();
  if (!proj) return;
  const sb = {
    id: generateId('sb'),
    scriptId: storyboardData.scriptId || '',
    panels: [],
  };
  proj.storyboards.push(sb);
  persist();
  return sb;
}

export function addPanel(storyboardId, panelData) {
  const proj = getCurrentProject();
  if (!proj) return;
  const sb = proj.storyboards.find(s => s.id === storyboardId);
  if (!sb) return;
  const panel = {
    id: generateId('p'),
    sceneId: panelData.sceneId || '',
    order: sb.panels.length + 1,
    sceneType: panelData.sceneType || '环境戏',
    description: panelData.description || '',
    visualDescription: panelData.visualDescription || '',
    cameraAngle: panelData.cameraAngle || '',
    cameraParams: panelData.cameraParams || { position: '', movement: '', focalLength: '', axisLine: '' },
    characterIds: panelData.characterIds || [],
    characterBindings: panelData.characterBindings || [],
    assetIds: panelData.assetIds || [],
    prompt: panelData.prompt || '',
    neg: panelData.neg || '',
    duration: panelData.duration || 3,
    timelineSegments: panelData.timelineSegments || [],
    mustShow: panelData.mustShow || [],
    audioDesign: panelData.audioDesign || { sfx: [], bgm: null },
    negativeConstraints: panelData.negativeConstraints || '无背景音乐，仅保留环境音与人声；画面禁字幕/文字/水印/Logo；禁止可读文字；禁止超现实夸张；禁止无反作用力动作',
    transition: panelData.transition || '',
    endingShot: panelData.endingShot || '',
    audioUrl: panelData.audioUrl || '',
    imageUrl: panelData.imageUrl || '',
  };
  sb.panels.push(panel);
  persist();
  return panel;
}

export function deleteScript(scriptId) {
  const proj = getCurrentProject();
  if (!proj) return;
  const idx = proj.scripts.findIndex(s => s.id === scriptId);
  if (idx === -1) return;
  proj.scripts.splice(idx, 1);
  for (const sb of proj.storyboards || []) {
    if (sb.scriptId === scriptId) {
      sb.scriptId = '';
    }
  }
  persist();
  auditLog('删除剧本', scriptId, true);
}

export function deleteScene(scriptId, sceneId) {
  const proj = getCurrentProject();
  if (!proj) return;
  const script = proj.scripts.find(s => s.id === scriptId);
  if (!script) return;
  const idx = script.scenes.findIndex(s => s.id === sceneId);
  if (idx === -1) return;
  script.scenes.splice(idx, 1);
  script.scenes.forEach((s, i) => s.order = i + 1);
  for (const sb of proj.storyboards || []) {
    for (const panel of sb.panels || []) {
      if (panel.sceneId === sceneId) {
        panel.sceneId = '';
      }
    }
  }
  persist();
  auditLog('删除场景', sceneId, true);
}

export function addDialogue(scriptId, sceneId, dialogueData) {
  const proj = getCurrentProject();
  if (!proj) return;
  const script = proj.scripts.find(s => s.id === scriptId);
  if (!script) return;
  const scene = script.scenes.find(s => s.id === sceneId);
  if (!scene) return;
  scene.dialogues.push({
    characterId: dialogueData.characterId || '',
    line: dialogueData.line || '',
  });
  persist();
}

export function deleteDialogue(scriptId, sceneId, dlgIdx) {
  const proj = getCurrentProject();
  if (!proj) return;
  const script = proj.scripts.find(s => s.id === scriptId);
  if (!script) return;
  const scene = script.scenes.find(s => s.id === sceneId);
  if (!scene) return;
  if (dlgIdx < 0 || dlgIdx >= scene.dialogues.length) return;
  scene.dialogues.splice(dlgIdx, 1);
  persist();
}

export function getPromptTemplates() {
  return data.promptTemplates || [];
}

export function addPromptTemplate(tplData) {
  if (!data.promptTemplates) data.promptTemplates = [];
  const tpl = {
    id: generateId('tpl'),
    name: tplData.name || '未命名模板',
    category: tplData.category || '通用',
    suffix: tplData.suffix || '',
    negSuffix: tplData.negSuffix || '',
    defaultModel: tplData.defaultModel || '',
    defaultSize: tplData.defaultSize || '1024x1024',
    defaultCfg: tplData.defaultCfg || '7',
  };
  data.promptTemplates.push(tpl);
  persist();
  return tpl;
}

export function updatePromptTemplate(tplId, updates) {
  if (!data.promptTemplates) return;
  const tpl = data.promptTemplates.find(t => t.id === tplId);
  if (!tpl) return;
  Object.assign(tpl, updates);
  persist();
  return tpl;
}

export function deletePromptTemplate(tplId) {
  if (!data.promptTemplates) return;
  const idx = data.promptTemplates.findIndex(t => t.id === tplId);
  if (idx === -1) return;
  data.promptTemplates.splice(idx, 1);
  persist();
}

export function applyTemplateToPanel(sbId, panelId, tplId) {
  const proj = getCurrentProject();
  if (!proj) return;
  const sb = proj.storyboards.find(s => s.id === sbId);
  if (!sb) return;
  const panel = sb.panels.find(p => p.id === panelId);
  if (!panel) return;
  const tpl = (data.promptTemplates || []).find(t => t.id === tplId);
  if (!tpl) return;

  const basePrompt = panel.description || '';
  panel.prompt = basePrompt + tpl.suffix;
  panel.neg = tpl.negSuffix;
  if (tpl.defaultModel) panel.model = tpl.defaultModel;
  if (tpl.defaultSize) panel.size = tpl.defaultSize;
  if (tpl.defaultCfg) panel.cfg = tpl.defaultCfg;
  persist();
  return panel;
}

export function applyTemplateToAsset(charId, assetId, tplId) {
  const proj = getCurrentProject();
  if (!proj) return;
  const char = proj.characters.find(c => c.id === charId);
  if (!char) return;
  const asset = char.assets.find(a => a.id === assetId);
  if (!asset) return;
  const tpl = (data.promptTemplates || []).find(t => t.id === tplId);
  if (!tpl) return;

  const basePrompt = asset.prompt || '';
  if (!basePrompt.includes(tpl.suffix.trim())) {
    asset.prompt = basePrompt + tpl.suffix;
  }
  if (tpl.negSuffix && !asset.neg) {
    asset.neg = tpl.negSuffix;
  }
  if (tpl.defaultModel && !asset.model) asset.model = tpl.defaultModel;
  if (tpl.defaultSize && asset.size === '1024x1024') asset.size = tpl.defaultSize;
  if (tpl.defaultCfg && asset.cfg === '-') asset.cfg = tpl.defaultCfg;
  persist();
  return asset;
}

let _onChange = null;

export function setOnChange(fn) {
  _onChange = fn;
}

export function setWorkflowStep(step) {
  state.workflowStep = step;
}

export function setLoglineResult(result) {
  state.loglineResult = result;
  persistWorkflowToProject();
}

export function setExtractedAssets(assets) {
  state.extractedAssets = assets;
  persistWorkflowToProject();
}

export function setShotPrompts(prompts) {
  state.shotPrompts = prompts;
  persistWorkflowToProject();
}

export function setScriptResult(result) {
  state.scriptResult = result;
  persistWorkflowToProject();
}

function persistWorkflowToProject() {
  const proj = getCurrentProject();
  if (!proj) return;

  if (state.loglineResult) {
    proj.logline = state.loglineResult;
  }

  if (state.scriptResult && proj.scripts.length === 0 && proj.characters.length > 0) {
    const scriptId = generateId('s');
    const scriptScenes = state.scriptResult.scenes || [];
    proj.scripts.push({
      id: scriptId,
      title: state.scriptResult.title || (state.loglineResult?.concept || proj.name) + ' · 剧本',
      scenes: scriptScenes.map((s, i) => {
        const charNames = s.characters || [];
        const charIds = charNames.map(name => {
          const ch = proj.characters.find(c => c.name === name);
          return ch?.id || '';
        }).filter(Boolean);
        return {
          id: generateId('sc'),
          order: i + 1,
          location: s.location || '',
          time: s.time || '',
          description: s.description || '',
          characters: charIds,
          dialogues: (s.dialogues || []).map(d => {
            const ch = proj.characters.find(c => c.name === d.character);
            return {
              characterId: ch?.id || '',
              line: d.line || '',
              direction: d.direction || '',
            };
          }),
          notes: s.notes || '',
          imageUrl: '',
        };
      }),
    });
  }

  if (state.extractedAssets) {
    const ea = state.extractedAssets;
    if (ea.characters && ea.characters.length > 0 && proj.characters.length === 0) {
      proj.characters = ea.characters.map(c => ({
        id: generateId('c'),
        name: c.name || '未命名',
        role: c.role || '角色',
        desc: [c.appearance, c.personality].filter(Boolean).join('，'),
        avatarColor: 'from-gray-400 to-gray-600',
        tags: [c.role || '角色'],
        assets: [{
          id: generateId('a'),
          type: 'image',
          title: `${c.name} 角色立绘`,
          placeholderColor: c.color_primary || '#2a2f3d',
          prompt: c.ai_prompt || '',
          neg: 'blurry, lowres, bad anatomy, extra fingers, watermark',
          model: '',
          size: '1024x1536',
          seed: '-',
          cfg: '7',
          imageUrl: '',
          status: 'pending',
        }],
      }));
    }

    if (ea.scenes && ea.scenes.length > 0 && proj.scripts.length === 0) {
      const scriptId = generateId('s');
      const scriptData = state.scriptResult;
      const scriptScenes = scriptData?.scenes || [];
      proj.scripts.push({
        id: scriptId,
        title: scriptData?.title || (state.loglineResult?.concept || proj.name) + ' · 剧本',
        scenes: ea.scenes.map((s, i) => {
          const matchedScriptScene = scriptScenes[i] || scriptScenes.find(ss => ss.location === s.name) || {};
          const charNames = matchedScriptScene.characters || [];
          const charIds = charNames.map(name => {
            const ch = proj.characters.find(c => c.name === name);
            return ch?.id || '';
          }).filter(Boolean);
          return {
            id: generateId('sc'),
            order: i + 1,
            location: s.name,
            time: matchedScriptScene.time || '',
            description: matchedScriptScene.description || [s.description, s.lighting, s.mood].filter(Boolean).join('。'),
            characters: charIds,
            dialogues: (matchedScriptScene.dialogues || []).map(d => {
              const ch = proj.characters.find(c => c.name === d.character);
              return {
                characterId: ch?.id || '',
                line: d.line || '',
                direction: d.direction || '',
              };
            }),
            notes: matchedScriptScene.notes || s.ai_prompt || '',
            imageUrl: '',
          };
        }),
      });
    }
  }

  if (state.shotPrompts && state.shotPrompts.length > 0 && proj.storyboards.length === 0) {
    const scriptId = proj.scripts[0]?.id || generateId('s');
    proj.storyboards.push({
      id: generateId('sb'),
      scriptId,
      panels: state.shotPrompts.map((shot, i) => ({
        id: generateId('p'),
        sceneId: '',
        order: i + 1,
        description: shot.description_cn || '',
        cameraAngle: shot.camera_move || '',
        characterIds: (shot.character_tags || []).map(t => {
          const char = proj.characters.find(c => t.includes(c.name));
          return char?.id || '';
        }).filter(Boolean),
        assetIds: (shot.character_tags || []).flatMap(t => {
          const char = proj.characters.find(c => t.includes(c.name));
          if (!char?.assets?.length) return [];
          return char.assets[0]?.id ? [char.assets[0].id] : [];
        }),
        prompt: shot.prompt_en || '',
        neg: '',
        duration: parseFloat(shot.duration) || 3,
        transition: '',
        audioUrl: '',
        shotType: shot.shot_type || '',
        lighting: shot.lighting || '',
        emotion: shot.emotion || '',
        isEmotionPeak: shot.is_emotion_peak || false,
      })),
    });
  }

  persist();
}

export function setProjectConfig(config) {
  state.projectConfig = { ...state.projectConfig, ...config };
  const proj = getCurrentProject();
  if (proj) {
    proj.seriesConfig = { ...state.projectConfig };
    persist();
  }
}

export function getProjectConfig() {
  const proj = getCurrentProject();
  if (proj?.seriesConfig) {
    state.projectConfig = { ...proj.seriesConfig };
  }
  return state.projectConfig;
}

export function setAutoRunning(running, step = '', progress = 0) {
  state.autoRunning = running;
  state.autoStep = step;
  state.autoProgress = progress;
}

export function restoreWorkflowFromProject() {
  const proj = getCurrentProject();
  if (!proj) return;
  if (proj.logline) {
    state.loglineResult = proj.logline;
  }
  if (proj.scripts.length > 0) {
    const firstScript = proj.scripts[0];
    state.scriptResult = {
      title: firstScript.title,
      scenes: firstScript.scenes.map(sc => ({
        location: sc.location,
        time: sc.time,
        description: sc.description,
        characters: sc.characters.map(cid => {
          const ch = proj.characters.find(c => c.id === cid);
          return ch?.name || '';
        }).filter(Boolean),
        dialogues: (sc.dialogues || []).map(d => {
          const ch = proj.characters.find(c => c.id === d.characterId);
          return { character: ch?.name || '', line: d.line || '', direction: d.direction || '' };
        }),
        notes: sc.notes || '',
      })),
    };
  }
  if (proj.characters.length > 0 || proj.scripts.length > 0) {
    const chars = proj.characters.map(c => {
      const asset = c.assets?.[0];
      return {
        name: c.name,
        role: c.role,
        appearance: c.desc,
        personality: '',
        clothing_daily: '',
        clothing_key: '',
        color_primary: asset?.placeholderColor || '#8B0000',
        ai_prompt: asset?.prompt || '',
        character_tag: `@character:${c.name}`,
      };
    });
    const scenes = proj.scripts.flatMap(s => s.scenes.map(sc => ({
      name: sc.location,
      description: sc.description,
      lighting: '',
      mood: '',
      ai_prompt: sc.notes || '',
    })));
    state.extractedAssets = { characters: chars, scenes, props: [] };
  }
  if (proj.storyboards.length > 0) {
    const panels = proj.storyboards.flatMap(sb => sb.panels.map(p => ({
      shot_number: p.order,
      duration: p.duration + 's',
      shot_type: p.shotType || '镜头',
      description_cn: p.description,
      prompt_en: p.prompt,
      camera_move: p.cameraAngle,
      lighting: p.lighting || '',
      emotion: p.emotion || '',
      character_tags: (p.characterIds || []).map(cid => {
        const ch = proj.characters.find(c => c.id === cid);
        return ch ? `@character:${ch.name}` : '';
      }).filter(Boolean),
      is_emotion_peak: p.isEmotionPeak || false,
    })));
    state.shotPrompts = panels;
  }
  if (proj.logline && proj.storyboards.length > 0) {
    state.workflowStep = 4;
  } else if (proj.logline && proj.characters.length > 0) {
    state.workflowStep = 3;
  } else if (proj.logline && proj.scripts.length > 0) {
    state.workflowStep = 2;
  } else if (proj.logline) {
    state.workflowStep = 1;
  }
}

function persist() {
  _invalidateProjectCache();
  _debouncedPersist();
  if (_onChange) _onChange();
}

const _debouncedPersist = debounce(() => {
  const proj = getCurrentProject();
  if (proj) {
    if (!Array.isArray(proj.versionHistory)) proj.versionHistory = [];
    proj.versionHistory.push({
      id: generateId('ver'),
      savedAt: Date.now(),
      stats: {
        characters: proj.characters.length,
        scripts: proj.scripts.length,
        storyboards: proj.storyboards.length,
      },
    });
    if (proj.versionHistory.length > 30) proj.versionHistory = proj.versionHistory.slice(-30);
  }
  saveData(data);
}, 300);

export function forcePersist() {
  const proj = getCurrentProject();
  if (proj) {
    if (!Array.isArray(proj.versionHistory)) proj.versionHistory = [];
    proj.versionHistory.push({
      id: generateId('ver'),
      savedAt: Date.now(),
      stats: {
        characters: proj.characters.length,
        scripts: proj.scripts.length,
        storyboards: proj.storyboards.length,
      },
    });
    if (proj.versionHistory.length > 30) proj.versionHistory = proj.versionHistory.slice(-30);
  }
  saveData(data);
  if (_onChange) _onChange();
}

export function addProjectComment(comment) {
  const proj = getCurrentProject();
  if (!proj) return;
  if (!Array.isArray(proj.collaborationComments)) proj.collaborationComments = [];
  proj.collaborationComments.push({
    id: generateId('cmt'),
    text: comment.text || '',
    author: comment.author || 'Owner',
    createdAt: Date.now(),
  });
  persist();
}

export function getProjectComments() {
  return getCurrentProject()?.collaborationComments || [];
}

export function getProjectVersions() {
  return getCurrentProject()?.versionHistory || [];
}

export function getStoryBible() {
  const proj = getCurrentProject();
  return proj?.storyBible || null;
}

export function setStoryBible(bible) {
  const proj = getCurrentProject();
  if (!proj) return;
  proj.storyBible = bible;
  persist();
}

export function getArcPlan() {
  const proj = getCurrentProject();
  return proj?.arcPlan || null;
}

export function setArcPlan(plan) {
  const proj = getCurrentProject();
  if (!proj) return;
  proj.arcPlan = plan;
  persist();
}

export function getEpisodes() {
  const proj = getCurrentProject();
  return proj?.episodes || [];
}

export function setEpisode(episodeIndex, episodeData) {
  const proj = getCurrentProject();
  if (!proj) return;
  if (!proj.episodes) proj.episodes = [];
  proj.episodes[episodeIndex] = episodeData;
  persist();
}

export function appendEpisode(episodeData) {
  const proj = getCurrentProject();
  if (!proj) return;
  if (!proj.episodes) proj.episodes = [];
  proj.episodes.push(episodeData);
  persist();
  return proj.episodes.length - 1;
}

export function setEpisodes(episodes) {
  const proj = getCurrentProject();
  if (!proj) return;
  proj.episodes = episodes;
  persist();
}

export function getCharacterStates() {
  const proj = getCurrentProject();
  return proj?.characterStates || {};
}

export function setCharacterStates(states) {
  const proj = getCurrentProject();
  if (!proj) return;
  proj.characterStates = states;
  persist();
}

export function updateCharacterState(charName, stateUpdate) {
  const proj = getCurrentProject();
  if (!proj) return;
  if (!proj.characterStates) proj.characterStates = {};
  proj.characterStates[charName] = {
    ...(proj.characterStates[charName] || {}),
    ...stateUpdate,
    updatedAt: Date.now(),
  };
  persist();
}
