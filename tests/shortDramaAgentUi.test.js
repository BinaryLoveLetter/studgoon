import { describe, expect, it } from 'vitest';
import {
  createShortDramaAgentRecord,
  readShortDramaAgentForm,
} from '../js/handlers/handlersShortDramaAgent.js';
import {
  renderShortDramaAgentPanel,
  renderShortDramaAgentResult,
} from '../js/render/renderShortDramaAgent.js';

function makeAgentResult() {
  return {
    concept: '电梯相遇',
    beatSheet: {
      beats: [
        { id: 1, type: 'setup', title: '相遇', description: '两人在电梯里第一次见面', emotion: '好奇' },
      ],
      characters: [
        { name: '林念', role: '女主' },
        { name: '顾言', role: '男主' },
      ],
      style: {
        mood: '轻松甜蜜',
        palette: '暖色调',
        lighting: '自然光',
      },
    },
    script: {
      episodes: [
        {
          episodeId: 1,
          title: '电梯相遇',
          scenes: [
            { sceneId: 's1', dialogues: [] },
          ],
        },
      ],
    },
    storyboard: {
      panels: [
        {
          order: 1,
          sceneType: '对话戏',
          prompt: 'cinematic office elevator scene',
        },
      ],
    },
    summary: {
      episodes: 1,
      characters: 2,
      panels: 1,
    },
  };
}

describe('ShortDramaAgent UI', () => {
  it('creates a persisted record from pipeline output', () => {
    const result = makeAgentResult();
    const record = createShortDramaAgentRecord('电梯相遇', {
      genre: '都市甜宠',
      episodeCount: 50,
    }, result, {
      generatedAt: '2026-05-12T00:00:00.000Z',
      stageLog: [{ stage: 'pipeline:complete' }],
    });

    expect(record.status).toBe('ready');
    expect(record.config.episodeCount).toBe(20);
    expect(record.summary).toMatchObject({
      episodes: 1,
      characters: 2,
      panels: 1,
    });
    expect(record.qualityReport).toBeDefined();
    expect(record.qualityReport.stageReports).toHaveLength(4);
    expect(record.stageLog).toHaveLength(1);
  });

  it('renders a saved agent result with stable selectors', () => {
    const result = makeAgentResult();
    const project = {
      desc: '默认创意',
      shortDramaAgent: createShortDramaAgentRecord('电梯相遇', {
        genre: '都市甜宠',
        episodeCount: 3,
      }, result),
    };

    const host = document.createElement('div');
    host.innerHTML = renderShortDramaAgentPanel(project);

    expect(host.querySelector('[data-short-drama-agent-panel="ready"]')).toBeTruthy();
    expect(host.querySelector('[data-short-drama-agent-status="ready"]')?.textContent).toContain('已生成');
    expect(host.querySelector('[data-short-drama-agent-result="ready"]')).toBeTruthy();
    expect(host.querySelector('[data-short-drama-agent-quality]')).toBeTruthy();
    expect(host.querySelectorAll('[data-short-drama-agent-beat]')).toHaveLength(1);
    expect(host.querySelectorAll('[data-short-drama-agent-character]')).toHaveLength(2);
    expect(host.querySelector('#shortDramaConceptInput')?.value).toBe('电梯相遇');
    expect(host.querySelector('#btnImportShortDramaAgentToProject')?.textContent).toContain('转入项目');
    expect(host.querySelector('[data-short-drama-agent-import="idle"]')).toBeTruthy();
  });

  it('disables project import when quality gate blocks the result', () => {
    const result = makeAgentResult();
    result.storyboard.panels = [];
    const project = {
      desc: '默认创意',
      shortDramaAgent: createShortDramaAgentRecord('电梯相遇', {
        genre: '都市甜宠',
        episodeCount: 3,
      }, result),
    };

    const host = document.createElement('div');
    host.innerHTML = renderShortDramaAgentPanel(project);

    expect(host.querySelector('[data-short-drama-agent-quality="block"]')).toBeTruthy();
    expect(host.querySelector('#btnImportShortDramaAgentToProject')?.disabled).toBe(true);
    expect(host.querySelector('#btnImportShortDramaAgentToProject')?.textContent).toContain('先处理质检');
  });

  it('renders project import summary after transfer', () => {
    const result = makeAgentResult();
    const project = {
      desc: '默认创意',
      shortDramaAgent: {
        ...createShortDramaAgentRecord('电梯相遇', {
          genre: '都市甜宠',
          episodeCount: 3,
        }, result),
        projectImport: {
          importedAt: '2026-05-12T00:00:00.000Z',
          queue: {
            queuedAt: '2026-05-12T00:00:01.000Z',
            queued: 1,
            before: {
              total: 1,
              blocked: 0,
            },
          },
          counts: {
            scenesCreated: 1,
            panelsCreated: 1,
            assetsCreated: 2,
          },
        },
      },
    };

    const host = document.createElement('div');
    host.innerHTML = renderShortDramaAgentPanel(project);

    expect(host.querySelector('[data-short-drama-agent-import="ready"]')).toBeTruthy();
    expect(host.querySelector('[data-short-drama-agent-import="ready"]')?.textContent).toContain('已转入项目数据');
    expect(host.querySelector('[data-short-drama-agent-import="ready"]')?.textContent).toContain('已入队 1/1 个分镜');
    expect(host.querySelector('#btnImportShortDramaAgentToProject')?.textContent).toContain('重新转入项目');
  });

  it('renders result HTML safely', () => {
    const result = makeAgentResult();
    result.beatSheet.beats[0].title = '<script>alert(1)</script>';
    const html = renderShortDramaAgentResult(result);

    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain('<script>alert(1)</script>');
  });

  it('reads and clamps the form config', () => {
    document.body.innerHTML = `
      <textarea id="shortDramaConceptInput">  悬疑短剧  </textarea>
      <select id="shortDramaGenre"><option value="悬疑推理" selected>悬疑推理</option></select>
      <select id="shortDramaEpCount"><option value="30" selected>30 集</option></select>
    `;

    const form = readShortDramaAgentForm();

    expect(form.concept).toBe('悬疑短剧');
    expect(form.config.genre).toBe('悬疑推理');
    expect(form.config.episodeCount).toBe(20);
  });
});
