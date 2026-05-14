import { generateId } from '../data.js';
import { evaluateShortDramaAgentQuality } from './shortDramaAgentQuality.js';
import { extractTemplateFromCharacter } from '../utils/characterTemplate.js';

const SOURCE = 'short-drama-agent';
const DEFAULT_NEGATIVE = 'blurry, lowres, bad anatomy, extra fingers, watermark, text overlay, logo';

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function text(value) {
  return String(value ?? '').trim();
}

function unique(values) {
  return [...new Set(values.map(text).filter(Boolean))];
}

function ensureProjectShape(project) {
  if (!Array.isArray(project.characters)) project.characters = [];
  if (!Array.isArray(project.scripts)) project.scripts = [];
  if (!Array.isArray(project.storyboards)) project.storyboards = [];
  if (!Array.isArray(project.versionHistory)) project.versionHistory = [];
  return project;
}

function extractStyle(result = {}) {
  const style = result.summary?.style || result.beatSheet?.style || {};
  return {
    mood: text(style.mood),
    palette: text(style.palette),
    lighting: text(style.lighting),
  };
}

function buildCharacterDescription(character = {}) {
  return unique([
    character.description,
    character.desc,
    character.archetype,
    character.personality,
    character.traits,
  ]).join('，');
}

function buildCharacterPrompt(character = {}, style = {}) {
  const parts = [
    `${text(character.name) || 'character'} character reference sheet`,
    text(character.role),
    text(character.appearance),
    text(character.traits),
    text(character.clothing),
    style.mood,
    style.palette,
    style.lighting,
    'consistent face, full body, clean background, cinematic lighting',
  ];
  return unique(parts).join(', ');
}

function findCharacterByName(project, name) {
  const target = text(name).toLowerCase();
  return project.characters.find(char => text(char.name).toLowerCase() === target);
}

function mergeTags(existingTags = [], nextTags = []) {
  return unique([...asArray(existingTags), ...asArray(nextTags)]);
}

function upsertCharacters(project, characters, style, importId) {
  const stats = { created: 0, updated: 0, assetsCreated: 0 };
  const charIdByName = new Map();
  const assetIdByCharId = new Map();
  const importedCharacterIds = [];

  for (const [index, rawChar] of characters.entries()) {
    const name = text(rawChar.name) || `Agent角色${index + 1}`;
    const role = text(rawChar.role) || '角色';
    const desc = buildCharacterDescription(rawChar);
    const appearance = text(rawChar.appearance || rawChar.basicInfo?.appearance || rawChar.traits);
    const clothing = text(rawChar.clothing || rawChar.basicInfo?.clothing);
    let character = findCharacterByName(project, name);

    if (character) {
      character.role = character.role && character.role !== '未定义' ? character.role : role;
      character.desc = character.desc || desc;
      character.appearance = character.appearance || appearance;
      character.clothing = character.clothing || { daily: clothing, key: '', alt: [] };
      character.tags = mergeTags(character.tags, [role, 'Agent导入']);
      character.aiPrompt = character.aiPrompt || buildCharacterPrompt(rawChar, style);
      if (!Array.isArray(character.assets)) character.assets = [];
      stats.updated++;
    } else {
      character = {
        id: generateId('c'),
        name,
        role,
        desc,
        appearance,
        clothing: { daily: clothing, key: '', alt: [] },
        accessories: [],
        avatarColor: 'from-gray-400 to-gray-600',
        avatarUrl: '',
        tags: mergeTags([], [role, 'Agent导入']),
        referenceImages: [],
        visualLocked: false,
        voiceId: '',
        ttsProvider: '',
        bible: {
          name,
          role,
          appearance,
          personality: text(rawChar.personality || rawChar.traits || rawChar.archetype),
          clothingDaily: clothing,
          visualFocus: text(rawChar.traits || rawChar.archetype),
          consistencyAnchor: name,
          speechStyle: text(rawChar.speechStyle),
          coreDesire: text(rawChar.coreDesire),
          fatalWeakness: text(rawChar.fatalWeakness),
          arcDirection: text(rawChar.arcDirection || rawChar.archetype),
          aiPrompt: buildCharacterPrompt(rawChar, style),
          updatedAt: Date.now(),
        },
        consistencyAnchors: [],
        visualAnchors: [],
        aiPrompt: buildCharacterPrompt(rawChar, style),
        lockedSeed: null,
        viewAngleImages: [],
        wardrobes: [],
        cameoScore: null,
        source: SOURCE,
        sourceImportId: importId,
        assets: [],
      };
      project.characters.push(character);
      stats.created++;
    }

    // Store structured characterTemplate for downstream consistency checks (Phase 9 Step 3)
    try { character.characterTemplate = extractTemplateFromCharacter(character); } catch (_) {}

    const existingAgentAsset = character.assets.find(asset => asset.source === SOURCE && (asset.imageUrl || asset.status === 'completed'));
    if (existingAgentAsset) {
      assetIdByCharId.set(character.id, existingAgentAsset.id);
    } else {
      const asset = {
        id: generateId('a'),
        type: 'image',
        title: `${name} 角色参考图`,
        placeholderColor: '#2a2f3d',
        prompt: buildCharacterPrompt(rawChar, style),
        neg: DEFAULT_NEGATIVE,
        model: '',
        size: '1024x1536',
        seed: '-',
        cfg: '7',
        imageUrl: '',
        status: 'pending',
        retryCount: 0,
        taskId: '',
        referenceImageUrl: '',
        loraId: '',
        seedLock: false,
        source: SOURCE,
        sourceImportId: importId,
      };
      character.assets.push(asset);
      assetIdByCharId.set(character.id, asset.id);
      stats.assetsCreated++;
    }

    charIdByName.set(name, character.id);
    importedCharacterIds.push(character.id);
  }

  for (const character of project.characters) {
    if (character?.name) charIdByName.set(character.name, character.id);
  }

  return {
    charIdByName,
    assetIdByCharId,
    importedCharacterIds: unique(importedCharacterIds),
    importedAssetIds: unique([...assetIdByCharId.values()]),
    stats,
  };
}

function getCharacterNamesFromScene(scene = {}) {
  return unique([
    ...asArray(scene.characters),
    ...asArray(scene.dialogues).map(dialogue => dialogue.character),
  ]);
}

function mapCharacterNames(names, charIdByName) {
  return unique(names).map(name => charIdByName.get(name)).filter(Boolean);
}

function buildSceneNotes(scene = {}) {
  return unique([
    scene.weather ? `天气:${scene.weather}` : '',
    scene.atmosphere ? `氛围:${scene.atmosphere}` : '',
    scene.cameraHint ? `镜头:${scene.cameraHint}` : '',
    scene.notes,
  ]).join(' | ');
}

function buildScript(project, agentState, charIdByName, importId) {
  const result = agentState.result;
  const episodes = asArray(result.script?.episodes);
  const sceneIdMap = new Map();
  const scriptId = generateId('s');
  const scenes = [];

  for (const [episodeIndex, episode] of episodes.entries()) {
    const episodeNumber = Number(episode.episodeId || episode.episodeNumber || episodeIndex + 1);
    const episodeScenes = asArray(episode.scenes);
    const normalizedScenes = episodeScenes.length ? episodeScenes : [{
      sceneId: `ep${episodeNumber}_scene1`,
      description: episode.summary || episode.title || '',
      characters: episode.characters || [],
      dialogues: [],
    }];

    for (const [sceneIndex, scene] of normalizedScenes.entries()) {
      const originalSceneId = text(scene.sceneId || scene.id || `ep${episodeNumber}_scene${sceneIndex + 1}`);
      const sceneId = generateId('sc');
      const charNames = getCharacterNamesFromScene(scene);
      const characterIds = mapCharacterNames(charNames, charIdByName);
      const description = text(scene.description || scene.summary || scene.atmosphere)
        || asArray(scene.dialogues).map(dialogue => text(dialogue.text || dialogue.line)).filter(Boolean).join(' ');

      sceneIdMap.set(originalSceneId, sceneId);
      sceneIdMap.set(`${episodeNumber}:${originalSceneId}`, sceneId);
      scenes.push({
        id: sceneId,
        order: scenes.length + 1,
        episodeNumber,
        episodeTitle: text(episode.title || `第${episodeNumber}集`),
        sourceSceneId: originalSceneId,
        location: text(scene.location),
        time: text(scene.timeOfDay || scene.time),
        description,
        characters: characterIds,
        dialogues: asArray(scene.dialogues).map(dialogue => ({
          characterId: charIdByName.get(text(dialogue.character)) || '',
          line: text(dialogue.text || dialogue.line),
          direction: unique([dialogue.direction, dialogue.action, dialogue.emotion]).join('，'),
        })),
        notes: buildSceneNotes(scene),
        imageUrl: '',
        source: SOURCE,
        sourceImportId: importId,
      });
    }
  }

  const script = {
    id: scriptId,
    title: text(result.title || agentState.concept || project.name) + ' · Agent剧本',
    scenes,
    genre: text(agentState.config?.genre || project.genre),
    hasFullScripts: true,
    totalEpisodes: episodes.length,
    source: SOURCE,
    sourceImportId: importId,
    createdAt: Date.now(),
  };

  project.scripts.push(script);
  return { script, sceneIdMap };
}

function inferPanelCharacterNames(panel = {}, knownNames = []) {
  const explicit = [
    ...asArray(panel.characterTags),
    ...asArray(panel.characterNames),
    ...asArray(panel.characterBindings).flatMap(binding => [binding.charId, binding.name]),
  ];
  const haystack = JSON.stringify(panel);
  const inferred = knownNames.filter(name => name && haystack.includes(name));
  return unique([...explicit, ...inferred]);
}

function panelDuration(panel = {}, fallback = 3) {
  const direct = Number(panel.duration);
  if (Number.isFinite(direct) && direct > 0) return direct;
  const segmentEnds = asArray(panel.timelineSegments)
    .map(segment => Number(segment.endTime))
    .filter(value => Number.isFinite(value) && value > 0);
  return segmentEnds.length ? Math.max(...segmentEnds) : fallback;
}

function createFallbackPanel(scene, index, charIdByName, assetIdByCharId) {
  const characterIds = asArray(scene.characters);
  return {
    id: generateId('p'),
    sceneId: scene.id,
    order: index + 1,
    sceneType: '对话戏',
    description: scene.description,
    visualDescription: scene.description,
    cameraAngle: '中景',
    cameraParams: { position: '平视', movement: '固定机位', focalLength: '标准50mm', axisLine: '180度规则' },
    characterIds,
    characterBindings: characterIds.map(id => ({ charId: id, role: '' })),
    assetIds: characterIds.map(id => assetIdByCharId.get(id)).filter(Boolean),
    prompt: unique([scene.location, scene.time, scene.description, 'cinematic shot, professional lighting']).join(', '),
    neg: DEFAULT_NEGATIVE,
    duration: 3,
    timelineSegments: [],
    mustShow: unique([scene.location]),
    audioDesign: { sfx: [], bgm: null },
    negativeConstraints: 'no watermark, no text overlay, no logo, no low quality',
    transition: '',
    endingShot: '',
    audioUrl: '',
    imageUrl: '',
    source: SOURCE,
    sourceImportId: scene.sourceImportId,
  };
}

function buildStoryboard(project, agentState, script, sceneIdMap, charIdByName, assetIdByCharId, importId) {
  const result = agentState.result;
  const rawPanels = asArray(result.storyboard?.panels);
  const knownNames = [...charIdByName.keys()];
  const panels = rawPanels.length
    ? rawPanels.map((panel, index) => {
      const episodeNumber = panel.episodeId || panel.episodeNumber || '';
      const sourceSceneId = text(panel.sceneId);
      const sceneId = sceneIdMap.get(`${episodeNumber}:${sourceSceneId}`) || sceneIdMap.get(sourceSceneId) || '';
      const charNames = inferPanelCharacterNames(panel, knownNames);
      const characterIds = mapCharacterNames(charNames, charIdByName);
      const visualDescription = text(panel.visualDescription || panel.description);
      return {
        id: generateId('p'),
        sceneId,
        order: index + 1,
        episodeNumber,
        sourceSceneId,
        sceneType: text(panel.sceneType || panel.shotType) || '对话戏',
        description: visualDescription,
        visualDescription,
        cameraAngle: text(panel.cameraAngle || panel.cameraParams?.position || panel.shotType),
        cameraParams: panel.cameraParams || { position: '', movement: text(panel.cameraMove), focalLength: '', axisLine: '' },
        characterIds,
        characterBindings: asArray(panel.characterBindings).map(binding => {
          const rawName = text(binding.charId || binding.name);
          return { ...binding, charId: charIdByName.get(rawName) || binding.charId || '' };
        }),
        assetIds: characterIds.map(id => assetIdByCharId.get(id)).filter(Boolean),
        prompt: text(panel.prompt) || visualDescription,
        neg: text(panel.neg) || DEFAULT_NEGATIVE,
        duration: panelDuration(panel, 3),
        timelineSegments: asArray(panel.timelineSegments),
        mustShow: asArray(panel.mustShow),
        audioDesign: panel.audioDesign || { sfx: [], bgm: null },
        negativeConstraints: text(panel.negativeConstraints) || 'no watermark, no text overlay, no logo, no low quality',
        transition: text(panel.transition),
        endingShot: text(panel.endingShot),
        audioUrl: '',
        imageUrl: '',
        source: SOURCE,
        sourceImportId: importId,
      };
    })
    : script.scenes.map((scene, index) => createFallbackPanel(scene, index, charIdByName, assetIdByCharId));

  const storyboard = {
    id: generateId('sb'),
    scriptId: script.id,
    title: `${script.title.replace(/ · Agent剧本$/, '')} · Agent分镜`,
    panels,
    characterAnchors: result.storyboard?.characterAnchors || {},
    source: SOURCE,
    sourceImportId: importId,
    createdAt: Date.now(),
  };

  project.storyboards.push(storyboard);
  return storyboard;
}

function removePreviousManagedOutput(project) {
  const removed = { scripts: 0, storyboards: 0, pendingAssets: 0 };
  const beforeScripts = project.scripts.length;
  const beforeStoryboards = project.storyboards.length;
  project.scripts = project.scripts.filter(script => script.source !== SOURCE);
  project.storyboards = project.storyboards.filter(storyboard => storyboard.source !== SOURCE);
  removed.scripts = beforeScripts - project.scripts.length;
  removed.storyboards = beforeStoryboards - project.storyboards.length;

  for (const character of project.characters) {
    if (!Array.isArray(character.assets)) character.assets = [];
    const beforeAssets = character.assets.length;
    character.assets = character.assets.filter(asset => (
      asset.source !== SOURCE || asset.imageUrl || asset.status === 'completed'
    ));
    removed.pendingAssets += beforeAssets - character.assets.length;
  }

  return removed;
}

export function importShortDramaAgentToProject(project, agentState, options = {}) {
  if (!project) throw new Error('缺少当前项目');
  if (!agentState?.result) throw new Error('没有可转入的 Agent 结果');

  ensureProjectShape(project);
  const qualityReport = options.qualityReport || agentState.qualityReport || evaluateShortDramaAgentQuality(agentState.result);
  if (options.enforceQualityGate !== false && qualityReport?.importGate && !qualityReport.importGate.allowed) {
    const err = new Error(qualityReport.importGate.message || 'Agent 产物未通过转入闸门');
    err.qualityReport = qualityReport;
    throw err;
  }
  const importId = generateId('sd_import');
  const removed = options.replaceExisting === false ? { scripts: 0, storyboards: 0, pendingAssets: 0 } : removePreviousManagedOutput(project);
  const result = agentState.result;
  const style = extractStyle(result);
  const characters = asArray(result.beatSheet?.characters).length
    ? asArray(result.beatSheet.characters)
    : asArray(result.script?.characterList);
  const {
    charIdByName,
    assetIdByCharId,
    importedCharacterIds,
    importedAssetIds,
    stats: characterStats,
  } = upsertCharacters(project, characters, style, importId);
  const { script, sceneIdMap } = buildScript(project, agentState, charIdByName, importId);
  const storyboard = buildStoryboard(project, agentState, script, sceneIdMap, charIdByName, assetIdByCharId, importId);

  if (!project.logline && text(agentState.concept || result.concept)) {
    project.logline = text(agentState.concept || result.concept);
  }
  if (!project.genre && agentState.config?.genre) project.genre = agentState.config.genre;
  if (!project.mood && style.mood) project.mood = style.mood;
  if (!project.visualStyle && style.palette) project.visualStyle = style.palette;
  if (!project.style && style.lighting) project.style = style.lighting;

  const summary = {
    importId,
    importedAt: new Date().toISOString(),
    scriptId: script.id,
    storyboardId: storyboard.id,
    characterIds: importedCharacterIds,
    assetIds: importedAssetIds,
    counts: {
      charactersCreated: characterStats.created,
      charactersUpdated: characterStats.updated,
      assetsCreated: characterStats.assetsCreated,
      scriptsCreated: 1,
      scenesCreated: script.scenes.length,
      storyboardsCreated: 1,
      panelsCreated: storyboard.panels.length,
      replacedScripts: removed.scripts,
      replacedStoryboards: removed.storyboards,
      removedPendingAssets: removed.pendingAssets,
    },
    qualityReport,
  };

  if (!project.shortDramaAgent) project.shortDramaAgent = {};
  project.shortDramaAgent.projectImport = summary;
  project.shortDramaAgent.qualityReport = qualityReport;
  return summary;
}

export { SOURCE as SHORT_DRAMA_AGENT_SOURCE };
