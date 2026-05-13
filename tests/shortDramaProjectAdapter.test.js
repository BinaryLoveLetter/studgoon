import { describe, expect, it } from 'vitest';
import { importShortDramaAgentToProject } from '../js/agents/shortDramaProjectAdapter.js';
import { evaluateShortDramaAgentQuality } from '../js/agents/shortDramaAgentQuality.js';
import { preflightStoryboardGeneration } from '../js/automation.js';

function makeProject() {
  return {
    id: 'proj_test',
    name: '测试项目',
    desc: '测试概念',
    characters: [],
    scripts: [],
    storyboards: [],
    versionHistory: [],
  };
}

function makeAgentState() {
  return {
    status: 'ready',
    concept: '电梯相遇后发现总裁是甲方',
    config: {
      genre: '都市甜宠',
      episodeCount: 3,
      durationPerEpisode: '60s',
    },
    generatedAt: '2026-05-12T00:00:00.000Z',
    result: {
      concept: '电梯相遇后发现总裁是甲方',
      beatSheet: {
        style: { mood: '轻松甜蜜', palette: '暖色调', lighting: '自然光' },
        characters: [
          { name: '林念', role: '女主', archetype: '职场新人', appearance: '黑色长发，白衬衫', traits: '善良努力' },
          { name: '顾言', role: '男主', archetype: '总裁', appearance: '高冷面容，深色西装', traits: '冷静克制' },
        ],
      },
      script: {
        episodes: [
          {
            episodeId: 1,
            title: '电梯相遇',
            scenes: [
              {
                sceneId: 's1_1',
                location: '写字楼大堂',
                timeOfDay: '早晨',
                weather: '晴',
                atmosphere: '忙碌',
                cameraHint: '中景跟拍',
                dialogues: [
                  { character: '林念', text: '完了，要迟到了！', emotion: '焦急', action: '看手表' },
                  { character: '顾言', text: '这部电梯不上行。', emotion: '平静', action: '按住开门键' },
                ],
                duration: 15,
              },
            ],
          },
        ],
      },
      storyboard: {
        panels: [
          {
            order: 1,
            sceneType: '对话戏',
            episodeId: 1,
            sceneId: 's1_1',
            visualDescription: '写字楼大堂早晨，林念冲进电梯，顾言按住开门键',
            characterBindings: [{ charId: '林念', role: '@林念 as 职场新人' }],
            timelineSegments: [{ endTime: 5, description: '林念冲入电梯', dialogue: '完了，要迟到了！' }],
            mustShow: ['写字楼大堂', '林念', '顾言'],
            cameraParams: { position: '平视', movement: '跟拍', focalLength: '35mm', axisLine: '180度规则' },
            prompt: 'cinematic office lobby elevator scene, young woman running, man holding elevator door',
          },
        ],
      },
      summary: { episodes: 1, characters: 2, panels: 1 },
    },
  };
}

describe('short drama project adapter', () => {
  it('evaluates agent output before import and builds a rerun plan', () => {
    const report = evaluateShortDramaAgentQuality(makeAgentState().result);

    expect(report.readyForImport).toBe(true);
    expect(report.importGate.allowed).toBe(true);
    expect(report.stageReports.map(stage => stage.key)).toEqual(['beatSheet', 'script', 'storyboard', 'continuity']);
    expect(report.score).toBeGreaterThan(0);
    expect(report.rerunPlan).toBeDefined();
  });

  it('imports agent output into project characters, script scenes and storyboard panels', () => {
    const project = makeProject();
    const agentState = makeAgentState();

    const summary = importShortDramaAgentToProject(project, agentState);

    expect(summary.counts).toMatchObject({
      charactersCreated: 2,
      assetsCreated: 2,
      scriptsCreated: 1,
      scenesCreated: 1,
      storyboardsCreated: 1,
      panelsCreated: 1,
    });
    expect(project.characters).toHaveLength(2);
    expect(project.characters[0].assets[0]).toMatchObject({
      status: 'pending',
      source: 'short-drama-agent',
    });
    expect(project.scripts).toHaveLength(1);
    expect(project.scripts[0].scenes).toHaveLength(1);
    expect(project.scripts[0].scenes[0].dialogues[0].characterId).toBe(project.characters[0].id);
    expect(project.storyboards).toHaveLength(1);
    expect(project.storyboards[0].panels).toHaveLength(1);
    expect(project.storyboards[0].panels[0].sceneId).toBe(project.scripts[0].scenes[0].id);
    expect(project.storyboards[0].panels[0].characterIds).toContain(project.characters[0].id);
    expect(project.storyboards[0].panels[0].assetIds).toContain(project.characters[0].assets[0].id);
    expect(project.shortDramaAgent.projectImport).toBe(summary);
    expect(summary.qualityReport.readyForImport).toBe(true);
    expect(project.shortDramaAgent.qualityReport).toBe(summary.qualityReport);

    const preflight = preflightStoryboardGeneration(project, { sourceImportId: summary.importId });
    expect(preflight).toMatchObject({
      total: 1,
      ready: 1,
      queuedOrDone: 0,
      missingPrompt: 0,
      missingCharacter: 0,
      blocked: 0,
    });
  });

  it('reports blocked storyboard panels before queueing', () => {
    const project = makeProject();
    const summary = importShortDramaAgentToProject(project, makeAgentState());
    project.storyboards[0].panels[0].prompt = '';
    project.storyboards[0].panels[0].characterIds = [];
    project.characters = [];

    const preflight = preflightStoryboardGeneration(project, { sourceImportId: summary.importId });

    expect(preflight.ready).toBe(0);
    expect(preflight.blocked).toBe(1);
    expect(preflight.missingPrompt).toBe(1);
    expect(preflight.blockedPanelIds).toEqual([project.storyboards[0].panels[0].id]);
  });

  it('blocks import when agent output has no storyboard panels', () => {
    const project = makeProject();
    const agentState = makeAgentState();
    agentState.result.storyboard.panels = [];

    expect(() => importShortDramaAgentToProject(project, agentState)).toThrow(/分镜|转入|Agent/);
    expect(project.storyboards).toHaveLength(0);
  });

  it('can bypass the quality gate for manual recovery imports', () => {
    const project = makeProject();
    const agentState = makeAgentState();
    agentState.result.storyboard.panels = [];

    const summary = importShortDramaAgentToProject(project, agentState, { enforceQualityGate: false });

    expect(summary.qualityReport.readyForImport).toBe(false);
    expect(project.storyboards).toHaveLength(1);
  });

  it('replaces previous managed script and storyboard on repeated import', () => {
    const project = makeProject();
    const agentState = makeAgentState();

    const first = importShortDramaAgentToProject(project, agentState);
    const firstScriptId = first.scriptId;
    const firstStoryboardId = first.storyboardId;
    const firstAssetIds = project.characters.flatMap(char => char.assets.map(asset => asset.id));
    const second = importShortDramaAgentToProject(project, {
      ...agentState,
      projectImport: first,
    });

    expect(project.scripts).toHaveLength(1);
    expect(project.storyboards).toHaveLength(1);
    expect(project.characters).toHaveLength(2);
    expect(project.scripts[0].id).not.toBe(firstScriptId);
    expect(project.storyboards[0].id).not.toBe(firstStoryboardId);
    expect(project.characters.flatMap(char => char.assets)).toHaveLength(2);
    expect(project.characters.flatMap(char => char.assets.map(asset => asset.id))).not.toEqual(firstAssetIds);
    expect(second.counts.replacedScripts).toBe(1);
    expect(second.counts.replacedStoryboards).toBe(1);
    expect(second.counts.removedPendingAssets).toBe(2);
  });
});
