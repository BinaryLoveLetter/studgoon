import { showToast } from './utils.js';

const INDEX_KEY = 'studgoon_projects_index';
const GLOBAL_KEY = 'studgoon_global';
const PROJECT_PREFIX = 'studgoon_project_';
const LEGACY_KEY = 'studgoon_data';
const COMPRESS_THRESHOLD = 512 * 1024;
const DATA_VERSION = 2;
const VERSION_KEY = 'studgoon_data_version';
const IDB_MIGRATED_KEY = 'studgoon_idb_migrated';
const IDB_GLOBAL_ID = '__studgoon_global__';

const DEFAULT_PROMPT_TEMPLATES = [
  {
    id: 'tpl_1',
    name: '写实人像',
    category: '人物',
    suffix: ', cinematic, 8k, photorealistic, detailed skin texture, professional photography',
    negSuffix: 'blurry, lowres, bad anatomy, extra fingers, watermark, cartoon, anime',
    defaultModel: 'sdxl_realisticVision',
    defaultSize: '1024x1536',
    defaultCfg: '7',
  },
  {
    id: 'tpl_2',
    name: '动漫风格',
    category: '人物',
    suffix: ', anime style, cel shading, vibrant colors, clean lineart, manga illustration',
    negSuffix: 'photorealistic, 3d render, blurry, lowres, bad anatomy',
    defaultModel: 'animagineXL_v3',
    defaultSize: '1024x1536',
    defaultCfg: '7',
  },
  {
    id: 'tpl_3',
    name: '电影场景',
    category: '场景',
    suffix: ', cinematic wide shot, dramatic lighting, volumetric fog, depth of field, film grain, 8k',
    negSuffix: 'cartoon, anime, lowres, blurry, watermark',
    defaultModel: 'sdxl_realisticVision',
    defaultSize: '1536x1024',
    defaultCfg: '7.5',
  },
  {
    id: 'tpl_4',
    name: '特写镜头',
    category: '镜头',
    suffix: ', extreme close-up, shallow depth of field, bokeh, detailed texture, studio lighting',
    negSuffix: 'wide shot, full body, blurry, lowres',
    defaultModel: 'sdxl_animaPencil_v5',
    defaultSize: '1024x1024',
    defaultCfg: '7',
  },
  {
    id: 'tpl_5',
    name: '视频动态',
    category: '视频',
    suffix: ', smooth camera movement, cinematic motion, fluid animation, high frame rate',
    negSuffix: 'flicker, jitter, static, lowres, blurry',
    defaultModel: 'wan2.2-i2v',
    defaultSize: '1024x576',
    defaultCfg: '-',
  },
  {
    id: 'tpl_6',
    name: '夜景氛围',
    category: '场景',
    suffix: ', night scene, neon lights, rain reflections, moody atmosphere, urban noir, cinematic',
    negSuffix: 'daylight, sunny, bright, lowres, blurry',
    defaultModel: 'sdxl_realisticVision',
    defaultSize: '1024x1536',
    defaultCfg: '7.5',
  },
];

const DEFAULT_PROJECT = {
  id: 'proj_1',
  name: '示例短剧项目',
  desc: '都市霸总题材短剧',
  createdAt: Date.now(),
  characters: [
    {
      id: 'c1',
      name: '女主角 A',
      role: '女主角',
      desc: '都市霸总剧女主，温柔坚韧的设计师。',
      avatarColor: 'from-pink-400 to-rose-500',
      tags: ['现代', '都市', '设计师', '温柔'],
      assets: [
        { id: 'a1', type: 'image', title: '正面立绘 / 米色西装', placeholderColor: '#3a2f4a', prompt: '1girl, asian, mid-20s, gentle smile, beige tailored blazer, white silk blouse, soft natural lighting, modern office background, cinematic, 8k, photorealistic', neg: 'blurry, lowres, bad anatomy, extra fingers, watermark', model: 'sdxl_animaPencil_v5', size: '1024x1536', seed: '872134', cfg: '7' },
        { id: 'a2', type: 'image', title: '侧面剪影 / 落地窗', placeholderColor: '#2a3a4a', prompt: '1girl, side view silhouette by floor-to-ceiling window, sunset glow, melancholic mood, depth of field, cinematic lighting', neg: 'cartoon, bad hands', model: 'sdxl_animaPencil_v5', size: '1024x1536', seed: '990012', cfg: '6.5' },
        { id: 'a3', type: 'video', title: '转身回眸 (3s)', placeholderColor: '#4a3a3a', prompt: 'video, 1girl turns around and looks back, slow motion, hair flowing, golden hour, cinematic, smooth camera', neg: 'flicker, jitter', model: 'wan2.2-i2v', size: '1024x576', seed: '-', cfg: '-' },
        { id: 'a4', type: 'image', title: '晚礼服特写', placeholderColor: '#3a2a3a', prompt: '1girl, close-up, elegant black evening gown, diamond necklace, soft studio lighting, magazine cover style', neg: 'lowres, blurry', model: 'sdxl_animaPencil_v5', size: '1024x1024', seed: '112233', cfg: '7' },
      ]
    },
    {
      id: 'c2',
      name: '反派 B',
      role: '反派',
      desc: '商业帝国继承人，外表优雅，内心阴鸷。',
      avatarColor: 'from-zinc-500 to-slate-700',
      tags: ['反派', '商战', '冷峻', '黑色西装'],
      assets: [
        { id: 'b1', type: 'image', title: '办公室俯视', placeholderColor: '#1f1f2a', prompt: '1man, 30s, sharp jawline, slicked black hair, black three-piece suit, standing in luxurious modern office, cold expression, dramatic side lighting, cinematic, 8k', neg: 'smile, soft, cute', model: 'sdxl_realisticVision', size: '1024x1536', seed: '334455', cfg: '7.5' },
        { id: 'b2', type: 'image', title: '雨夜车前', placeholderColor: '#0f1a2a', prompt: '1man in long black coat, standing in front of luxury car at night, rain, neon reflections, moody, film noir', neg: 'bright, sunny', model: 'sdxl_realisticVision', size: '1024x1536', seed: '778899', cfg: '7' },
        { id: 'b3', type: 'video', title: '冷笑特写 (2s)', placeholderColor: '#2a1f1f', prompt: 'video, close-up of a man slowly smirking, dim lighting, subtle camera push-in, ominous mood', neg: '-', model: 'wan2.2-i2v', size: '1024x576', seed: '-', cfg: '-' },
      ]
    },
    {
      id: 'c3',
      name: '路人 C',
      role: '配角',
      desc: '咖啡店店员，戏份不多但记忆点强的小人物。',
      avatarColor: 'from-amber-400 to-orange-500',
      tags: ['配角', '日常', '咖啡店', '亲切'],
      assets: [
        { id: 'c3a1', type: 'image', title: '吧台微笑', placeholderColor: '#3a2f1f', prompt: '1woman, 20s, friendly barista, apron, warm cafe interior, espresso machine background, natural window light', neg: 'lowres', model: 'sdxl_animaPencil_v5', size: '1024x1024', seed: '445566', cfg: '6.5' },
        { id: 'c3a2', type: 'image', title: '递咖啡瞬间', placeholderColor: '#3a3a2f', prompt: '1woman handing a coffee cup to camera, shallow depth of field, cozy cafe, golden afternoon light', neg: '-', model: 'sdxl_animaPencil_v5', size: '1024x1024', seed: '556677', cfg: '7' },
      ]
    },
    {
      id: 'c4',
      name: '少年 D',
      role: '青春',
      desc: '校园漫剧主角，阳光开朗的篮球队队长。',
      avatarColor: 'from-sky-400 to-blue-500',
      tags: ['校园', '漫剧', '运动', '少年感'],
      assets: [
        { id: 'd1', type: 'image', title: '球场跃起', placeholderColor: '#1f2a3a', prompt: 'anime style, 1boy, 17yo, basketball player jumping for a dunk, dynamic pose, sweat, gym lighting, manga shading', neg: 'photorealistic', model: 'animagineXL_v3', size: '1024x1536', seed: '667788', cfg: '7' },
        { id: 'd2', type: 'image', title: '教室回头', placeholderColor: '#2a3a3a', prompt: 'anime style, 1boy in school uniform, turning back and smiling, classroom background, soft afternoon light, cherry blossoms outside window', neg: '-', model: 'animagineXL_v3', size: '1024x1536', seed: '998877', cfg: '7' },
        { id: 'd3', type: 'video', title: '投篮慢动作 (4s)', placeholderColor: '#1a2a3a', prompt: 'anime video, slow motion shot of a boy taking a basketball shot, ball spinning, light flares, cinematic', neg: '-', model: 'wan2.2-i2v', size: '1024x576', seed: '-', cfg: '-' },
      ]
    },
    {
      id: 'c5',
      name: '神秘女子 E',
      role: '关键人物',
      desc: '出场即谜团，串联整部剧关键线索。',
      avatarColor: 'from-violet-500 to-fuchsia-600',
      tags: ['神秘', '红衣', '夜景', '反转'],
      assets: [
        { id: 'e1', type: 'image', title: '红衣巷口', placeholderColor: '#3a1f2a', prompt: '1woman in long red dress, standing at the end of a dark alley, single streetlight, mysterious atmosphere, cinematic, photorealistic', neg: '-', model: 'sdxl_realisticVision', size: '1024x1536', seed: '121212', cfg: '7.5' },
        { id: 'e2', type: 'image', title: '摘下面纱', placeholderColor: '#2a1f3a', prompt: '1woman slowly removing a black lace veil, candlelight, dark velvet background, baroque oil painting style', neg: 'modern, plastic', model: 'sdxl_realisticVision', size: '1024x1024', seed: '343434', cfg: '8' },
      ]
    },
  ],
  scripts: [
    {
      id: 's1',
      title: '第一集：相遇',
      scenes: [
        { id: 'sc1', order: 1, location: '咖啡店', time: '白天', description: '女主角在咖啡店与反派意外相遇', characters: ['c1', 'c2', 'c3'], dialogues: [
          { characterId: 'c3', line: '您好，这是您的拿铁。' },
          { characterId: 'c1', line: '谢谢……啊！' },
          { characterId: 'c2', line: '小姐，没烫到吧？' },
        ], notes: '慢镜头，咖啡洒落瞬间' },
        { id: 'sc2', order: 2, location: '办公室', time: '傍晚', description: '女主角发现新老板竟是咖啡店遇到的男人', characters: ['c1', 'c2'], dialogues: [
          { characterId: 'c1', line: '是你？！' },
          { characterId: 'c2', line: '看来我们又见面了，林设计师。' },
        ], notes: '推门特写，表情变化' },
      ]
    }
  ],
  storyboards: [
    {
      id: 'sb1',
      scriptId: 's1',
      panels: [
        { id: 'p1', sceneId: 'sc1', order: 1, description: '咖啡店全景，暖色调', cameraAngle: '中景', characterIds: ['c3'], assetIds: ['c3a1'], prompt: 'wide shot, cozy cafe interior, warm lighting, barista at counter, steam from coffee machine, golden hour light through window, cinematic', neg: 'dark, cold' },
        { id: 'p2', sceneId: 'sc1', order: 2, description: '咖啡递送特写', cameraAngle: '特写', characterIds: ['c3', 'c1'], assetIds: ['c3a2'], prompt: 'close-up, woman handing coffee cup, shallow depth of field, warm cafe, steam rising, soft focus background', neg: 'blurry hands' },
        { id: 'p3', sceneId: 'sc1', order: 3, description: '碰撞瞬间慢镜头', cameraAngle: '中近景', characterIds: ['c1', 'c2'], assetIds: ['a1'], prompt: 'slow motion, coffee spilling between two people, dramatic lighting, frozen moment, cinematic, shallow depth of field', neg: 'fast motion' },
        { id: 'p4', sceneId: 'sc2', order: 4, description: '办公室推门', cameraAngle: '过肩镜头', characterIds: ['c1'], assetIds: ['a2'], prompt: 'over-shoulder shot, woman pushing open office door, sunset light from windows, silhouette, dramatic', neg: 'bright, cheerful' },
      ]
    }
  ]
};

async function compressValue(value) {
  const json = JSON.stringify(value);
  if (json.length < COMPRESS_THRESHOLD) return json;
  try {
    const stream = new Blob([json]).stream();
    const cs = new CompressionStream('gzip');
    const compressed = stream.pipeThrough(cs);
    const reader = compressed.getReader();
    const chunks = [];
    let result = await reader.read();
    while (!result.done) {
      chunks.push(result.value);
      result = await reader.read();
    }
    const blob = new Blob(chunks);
    const dataUrl = await new Promise(resolve => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.readAsDataURL(blob);
    });
    return '_compressed:' + dataUrl;
  } catch {
    return json;
  }
}

async function decompressValue(raw) {
  if (!raw.startsWith('_compressed:')) return JSON.parse(raw);
  try {
    const dataUrl = raw.slice('_compressed:'.length);
    const binaryStr = atob(dataUrl.split(',')[1]);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i);
    const ds = new DecompressionStream('gzip');
    const writer = ds.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const reader = ds.readable.getReader();
    const chunks = [];
    let result = await reader.read();
    while (!result.done) {
      chunks.push(result.value);
      result = await reader.read();
    }
    const text = new TextDecoder().decode(new Uint8Array(chunks.flat()));
    return JSON.parse(text);
  } catch {
    console.warn('decompressValue: 解压失败，返回 null');
    return null;
  }
}

function safeGetItem(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    console.error(`Failed to save ${key}:`, e);
    if (e.name === 'QuotaExceededError' || e.code === 22 || e.message?.includes('quota')) {
      setTimeout(() => {
        showToast('⚠ 存储空间不足！请导出数据备份后清理部分项目，否则新数据将无法保存。', false);
      }, 100);
    }
  }
}

function ensureProjectFields(proj) {
  if (!proj) return;
  if (!proj.episodes) proj.episodes = [];
  if (!proj.storyBible) proj.storyBible = null;
  if (!proj.arcPlan) proj.arcPlan = null;
  if (!proj.seriesConfig) proj.seriesConfig = null;
  if (!proj.characterStates) proj.characterStates = {};
  if (!proj.collaborationComments) proj.collaborationComments = [];
  if (!proj.versionHistory) proj.versionHistory = [];
  for (const ch of (proj.characters || [])) {
    if (ch.appearance === undefined) ch.appearance = '';
    if (ch.avatarUrl === undefined) ch.avatarUrl = '';
    if (ch.referenceImages === undefined) ch.referenceImages = [];
    if (ch.visualLocked === undefined) ch.visualLocked = false;
    if (ch.voiceId === undefined) ch.voiceId = '';
    if (ch.ttsProvider === undefined) ch.ttsProvider = '';
    for (const asset of (ch.assets || [])) {
      if (asset.referenceImageUrl === undefined) asset.referenceImageUrl = '';
      if (asset.loraId === undefined) asset.loraId = '';
      if (asset.seedLock === undefined) asset.seedLock = false;
    }
  }
}

const MIGRATIONS = [
  function v0toV1(proj) {
    for (const ch of (proj.characters || [])) {
      for (const asset of (ch.assets || [])) {
        if (asset.referenceImageUrl === undefined) asset.referenceImageUrl = '';
        if (asset.loraId === undefined) asset.loraId = '';
        if (asset.seedLock === undefined) asset.seedLock = false;
      }
    }
  },
  function v1toV2(proj) {
    if (!proj.genre) proj.genre = '';
    if (!proj.style) proj.style = '';
    if (!proj.mood) proj.mood = '';
    if (!proj.visualStyle) proj.visualStyle = '';
    if (!proj.duration) proj.duration = '';
    for (const ch of (proj.characters || [])) {
      if (!ch.avatarUrl) ch.avatarUrl = '';
    }
  },
];

function runMigrations(proj) {
  for (let i = 0; i < MIGRATIONS.length; i++) {
    try {
      MIGRATIONS[i](proj);
    } catch (e) {
      console.warn(`Migration v${i} to v${i + 1} failed:`, e);
    }
  }
}

function migrateLegacyData() {
  const raw = safeGetItem(LEGACY_KEY);
  if (!raw) return false;
  try {
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      const fixed = raw.replace(/[\x00-\x1f]/g, c => c === '\n' || c === '\r' || c === '\t' ? c : '');
      data = JSON.parse(fixed);
    }
    if (!data || !data.projects) return false;

    const index = data.projects.map(p => ({ id: p.id, name: p.name, desc: p.desc || '', createdAt: p.createdAt }));
    safeSetItem(INDEX_KEY, JSON.stringify(index));

    for (const proj of data.projects) {
      ensureProjectFields(proj);
      safeSetItem(PROJECT_PREFIX + proj.id, JSON.stringify(proj));
    }

    const global = { promptTemplates: data.promptTemplates || [] };
    safeSetItem(GLOBAL_KEY, JSON.stringify(global));

    localStorage.removeItem(LEGACY_KEY);
    console.warn('Migrated legacy studgoon_data to per-project keys');
    return true;
  } catch {
    return false;
  }
}

function loadFromLocalStorage() {
  if (!safeGetItem(INDEX_KEY)) {
    const migrated = migrateLegacyData();
    if (!migrated) {
      const proj = JSON.parse(JSON.stringify(DEFAULT_PROJECT));
      ensureProjectFields(proj);
      const index = [{ id: proj.id, name: proj.name, desc: proj.desc, createdAt: proj.createdAt }];
      safeSetItem(INDEX_KEY, JSON.stringify(index));
      safeSetItem(PROJECT_PREFIX + proj.id, JSON.stringify(proj));
      const global = { promptTemplates: JSON.parse(JSON.stringify(DEFAULT_PROMPT_TEMPLATES)) };
      safeSetItem(GLOBAL_KEY, JSON.stringify(global));
    }
  }

  const data = { projects: [], promptTemplates: [] };

  try {
    const indexRaw = safeGetItem(INDEX_KEY);
    const index = indexRaw ? JSON.parse(indexRaw) : [];

    const globalRaw = safeGetItem(GLOBAL_KEY);
    const global = globalRaw ? JSON.parse(globalRaw) : {};
    data.promptTemplates = global.promptTemplates && global.promptTemplates.length > 0
      ? global.promptTemplates
      : JSON.parse(JSON.stringify(DEFAULT_PROMPT_TEMPLATES));

    for (const entry of index) {
      const projRaw = safeGetItem(PROJECT_PREFIX + entry.id);
      if (projRaw) {
        try {
          const proj = JSON.parse(projRaw);
          ensureProjectFields(proj);
          runMigrations(proj);
          data.projects.push(proj);
        } catch {
          data.projects.push({ ...entry, characters: [], scripts: [], storyboards: [], episodes: [], storyBible: null, arcPlan: null, seriesConfig: null, characterStates: {}, collaborationComments: [], versionHistory: [] });
        }
      } else {
        data.projects.push({ ...entry, characters: [], scripts: [], storyboards: [], episodes: [], storyBible: null, arcPlan: null, seriesConfig: null, characterStates: {}, collaborationComments: [], versionHistory: [] });
      }
    }
  } catch (e) {
    console.error('Failed to load data:', e);
    setTimeout(() => {
      showToast('⚠ 项目数据加载异常，已恢复为默认数据。如需恢复，请从备份导入。', false);
    }, 500);
  }

  if (data.projects.length === 0) {
    const proj = JSON.parse(JSON.stringify(DEFAULT_PROJECT));
    ensureProjectFields(proj);
    data.projects.push(proj);
  }

  return data;
}

export function loadData() {
  return loadFromLocalStorage();
}

export async function initStorage() {
  try {
    const { dbPut, dbGetAll, dbGet } = await import('./store/indexedDB.js');
    const migrated = safeGetItem(IDB_MIGRATED_KEY);

    if (!migrated) {
      const lsData = loadFromLocalStorage();
      for (const proj of lsData.projects) {
        await dbPut('projects', proj);
      }
      await dbPut('projects', {
        id: IDB_GLOBAL_ID,
        promptTemplates: lsData.promptTemplates,
        dataVersion: DATA_VERSION,
        updatedAt: Date.now(),
      });
      safeSetItem(IDB_MIGRATED_KEY, '1');
    }
  } catch (e) {
    console.warn('IndexedDB init failed, using localStorage only:', e);
  }
}

// Dirty tracking: only re-serialize projects that have changed (Issue #7)
const _dirtyHashes = new Map();

export function saveData(data) {
  if (!data || !Array.isArray(data.projects)) return;
  try {
    const index = data.projects.map(p => ({ id: p.id, name: p.name, desc: p.desc || '', createdAt: p.createdAt }));
    safeSetItem(INDEX_KEY, JSON.stringify(index));

    for (const proj of data.projects) {
      const serialized = JSON.stringify(proj);
      const prev = _dirtyHashes.get(proj.id);
      if (prev !== serialized) {
        safeSetItem(PROJECT_PREFIX + proj.id, serialized);
        _dirtyHashes.set(proj.id, serialized);
      }
    }

    const global = { promptTemplates: data.promptTemplates || [] };
    safeSetItem(GLOBAL_KEY, JSON.stringify(global));
    safeSetItem(VERSION_KEY, String(DATA_VERSION));

    persistToIndexedDB(data).catch(e => console.warn('IndexedDB persist failed, data only in localStorage:', e?.message));
  } catch (e) {
    console.error('Failed to save data:', e);
  }
}

// Clear dirty cache when a project is deleted
export function clearDirtyHash(projId) {
  _dirtyHashes.delete(projId);
}

async function persistToIndexedDB(data) {
  try {
    const { dbPut } = await import('./store/indexedDB.js');
    for (const proj of data.projects) {
      await dbPut('projects', proj);
    }
    await dbPut('projects', {
      id: IDB_GLOBAL_ID,
      promptTemplates: data.promptTemplates,
      dataVersion: DATA_VERSION,
      updatedAt: Date.now(),
    });
  } catch (e) {
    console.error('IndexedDB persist failed:', e);
  }
}

export function saveProject(proj) {
  ensureProjectFields(proj);
  safeSetItem(PROJECT_PREFIX + proj.id, JSON.stringify(proj));
  persistProjectToIndexedDB(proj).catch(e => console.warn('IndexedDB project persist failed:', e?.message));
}

async function persistProjectToIndexedDB(proj) {
  try {
    const { dbPut } = await import('./store/indexedDB.js');
    await dbPut('projects', proj);
  } catch (e) {
    console.error('IndexedDB project persist failed:', e);
  }
}

export function updateProjectIndex(proj) {
  const indexRaw = safeGetItem(INDEX_KEY);
  const index = indexRaw ? JSON.parse(indexRaw) : [];
  const existing = index.findIndex(e => e.id === proj.id);
  const entry = { id: proj.id, name: proj.name, desc: proj.desc || '', createdAt: proj.createdAt };
  if (existing >= 0) index[existing] = entry;
  else index.push(entry);
  safeSetItem(INDEX_KEY, JSON.stringify(index));
}

export function removeProjectData(projId) {
  localStorage.removeItem(PROJECT_PREFIX + projId);
  clearDirtyHash(projId);
  const indexRaw = safeGetItem(INDEX_KEY);
  if (indexRaw) {
    const index = JSON.parse(indexRaw).filter(e => e.id !== projId);
    safeSetItem(INDEX_KEY, JSON.stringify(index));
  }
  deleteFromIndexedDB(projId).catch(e => console.warn('IndexedDB delete failed:', e?.message));
}

async function deleteFromIndexedDB(projId) {
  try {
    const { dbDelete } = await import('./store/indexedDB.js');
    await dbDelete('projects', projId);
  } catch (e) {
    console.error('IndexedDB delete failed:', e);
  }
}

export async function recoverFromIndexedDB() {
  try {
    const { dbGetAll, dbGet } = await import('./store/indexedDB.js');
    const allItems = await dbGetAll('projects');
    const projects = allItems.filter(p => p.id !== IDB_GLOBAL_ID);
    const globalItem = await dbGet('projects', IDB_GLOBAL_ID);

    if (projects.length === 0) return null;

    const data = {
      projects,
      promptTemplates: globalItem?.promptTemplates || JSON.parse(JSON.stringify(DEFAULT_PROMPT_TEMPLATES)),
    };

    const index = projects.map(p => ({ id: p.id, name: p.name, desc: p.desc || '', createdAt: p.createdAt }));
    safeSetItem(INDEX_KEY, JSON.stringify(index));
    for (const proj of projects) {
      ensureProjectFields(proj);
      safeSetItem(PROJECT_PREFIX + proj.id, JSON.stringify(proj));
    }
    safeSetItem(GLOBAL_KEY, JSON.stringify({ promptTemplates: data.promptTemplates }));

    return data;
  } catch {
    return null;
  }
}

export function getDefaultTemplates() {
  return DEFAULT_PROMPT_TEMPLATES;
}

export function exportData(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `studgoon_backup_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importData(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (data.projects && Array.isArray(data.projects)) {
          resolve(data);
        } else {
          reject(new Error('无效的数据格式'));
        }
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

export function generateId(prefix = 'id') {
  return `${prefix}_${crypto.randomUUID()}`;
}
