import { describe, expect, it, vi, beforeEach } from 'vitest';

const mockChatCompletion = vi.fn();
vi.mock('../js/llm.js', () => ({
  chatCompletion: mockChatCompletion,
}));

const { DirectorAgent } = await import('../js/agents/DirectorAgent.js');
const { WriterAgent } = await import('../js/agents/WriterAgent.js');
const { StoryboardAgent } = await import('../js/agents/StoryboardAgent.js');
const { runShortDramaPipeline } = await import('../js/agents/index.js');

function mockBeatSheet() {
  return {
    beats: [
      { id: 1, type: 'setup', title: '电梯相遇', description: '女主匆忙上班，在电梯里撞到总裁', emotion: '好奇' },
      { id: 2, type: 'conflict', title: '误会加深', description: '同事造谣女主靠关系上位', emotion: '紧张' },
      { id: 3, type: 'rising', title: '暗中相助', description: '总裁暗中调查真相，帮女主解围', emotion: '感动' },
      { id: 4, type: 'climax', title: '真相大白', description: '女主发现真相，两人关系升温', emotion: '感动' },
      { id: 5, type: 'resolution', title: '甜蜜告白', description: '在天台浪漫告白', emotion: '甜蜜' },
    ],
    style: { mood: '轻松甜蜜', palette: '暖色调', lighting: '自然光' },
    characters: [
      { name: '林念', role: '女主', archetype: '职场新人', appearance: '黑色长发，大眼睛', traits: '善良,努力,有点迷糊' },
      { name: '顾言', role: '男主', archetype: '霸道总裁', appearance: '高冷面容，西装革履', traits: '冷漠外表,内心温柔' },
    ],
    episodes: 5,
    durationPerEpisode: '60s',
  };
}

function mockScript() {
  return {
    episodes: [
      {
        episodeId: 1,
        title: '电梯相遇',
        scenes: [{
          sceneId: 's1_1', beatId: 1,
          location: '写字楼大堂', timeOfDay: '早晨', weather: '晴',
          atmosphere: '忙碌但有序',
          dialogues: [
            { character: '林念', text: '完了完了，要迟到了！', emotion: '焦急', action: '看手表' },
          ],
          duration: 15, cameraHint: '中景跟拍',
        }],
      },
    ],
    characterList: [
      { name: '林念', role: '女主', personality: '善良努力的职场新人' },
      { name: '顾言', role: '男主', personality: '外表冷漠内心温柔的总裁' },
    ],
  };
}

function mockStoryboard() {
  return {
    panels: [
      {
        order: 1,
        sceneType: '环境戏',
        episodeId: 1,
        sceneId: 's1_1',
        visualDescription: 'Office lobby morning, sunlight through glass wall, marble floor reflecting light',
        characterBindings: [{ charId: '林念', role: '@林念 as 职场新人 (black hair, white blouse, running pose)' }],
        timelineSegments: [{ endTime: 15, description: '林念从旋转门冲入', dialogue: '"完了完了！"', note: '' }],
        mustShow: ['阳光光斑', '旋转门', '奔跑姿态'],
        cameraParams: { position: '低角度仰拍', movement: '跟拍', focalLength: '广角24mm', axisLine: '180度规则' },
        audioDesign: { sfx: ['0-15s 办公楼大厅环境底噪'], bgm: null },
        negativeConstraints: 'no watermark, no text overlay',
        endingShot: '',
        prompt: 'cinematic shot, wide angle 24mm, office lobby morning, a young woman with long black hair running through revolving door, white blouse, sunlight streaming through glass, marble floor, professional lighting',
      },
    ],
  };
}

describe('Mini-Agent Pipeline', () => {
  beforeEach(() => {
    mockChatCompletion.mockReset();
  });

  describe('DirectorAgent', () => {
    it('parses LLM beat sheet output and returns structured data', async () => {
      mockChatCompletion.mockResolvedValueOnce({
        content: '```json\n' + JSON.stringify(mockBeatSheet()) + '\n```',
      });

      const agent = new DirectorAgent();
      const result = await agent.execute('都市甜宠短剧，霸道总裁和职场新人电梯相遇');

      expect(result.beats).toHaveLength(5);
      expect(result.beats[0].type).toBe('setup');
      expect(result.style.mood).toBe('轻松甜蜜');
      expect(result.characters).toHaveLength(2);
      expect(result.episodes).toBe(5);
      expect(result.durationPerEpisode).toBe('60s');
    });

    it('returns fallback beat sheet when LLM parsing fails', async () => {
      mockChatCompletion.mockResolvedValueOnce({ content: 'invalid response' });

      const agent = new DirectorAgent();
      const result = await agent.execute('创意概念');

      expect(result.beats).toHaveLength(5);
      expect(result.style).toBeDefined();
      expect(result.characters).toHaveLength(2);
    });
  });

  describe('WriterAgent', () => {
    it('converts beat sheet to structured script', async () => {
      mockChatCompletion.mockResolvedValueOnce({
        content: '```json\n' + JSON.stringify(mockScript()) + '\n```',
      });

      const agent = new WriterAgent();
      const result = await agent.execute(mockBeatSheet());

      expect(result.episodes).toBeDefined();
      expect(result.episodes.length).toBeGreaterThan(0);
      expect(result.episodes[0].title).toBe('电梯相遇');
      expect(result.episodes[0].scenes[0].dialogues[0].character).toBe('林念');
    });

    it('returns fallback script when LLM fails', async () => {
      mockChatCompletion.mockResolvedValueOnce({ content: 'error' });

      const agent = new WriterAgent();
      const result = await agent.execute(mockBeatSheet());

      expect(result.episodes).toBeDefined();
      expect(result.episodes.length).toBeGreaterThan(0);
    });
  });

  describe('StoryboardAgent', () => {
    it('generates storyboard panels from script', async () => {
      mockChatCompletion.mockResolvedValueOnce({
        content: '```json\n' + JSON.stringify(mockStoryboard()) + '\n```',
      });

      const agent = new StoryboardAgent();
      const result = await agent.execute(mockScript(), mockBeatSheet().characters);

      expect(result.panels).toBeDefined();
      expect(result.panels.length).toBeGreaterThan(0);
      expect(result.panels[0].sceneType).toBe('环境戏');
      expect(result.panels[0].prompt).toContain('cinematic');
    });

    it('returns fallback storyboard on parse failure', async () => {
      mockChatCompletion.mockResolvedValueOnce({ content: 'bad json' });

      const agent = new StoryboardAgent();
      const result = await agent.execute(mockScript(), mockBeatSheet().characters);

      expect(result.panels).toBeDefined();
      expect(result.panels.length).toBeGreaterThan(0);
    });
  });

  describe('Pipeline Orchestration', () => {
    it('runs full pipeline from concept to storyboard', async () => {
      const progressLog = [];
      mockChatCompletion
        .mockResolvedValueOnce({ content: '```json\n' + JSON.stringify(mockBeatSheet()) + '\n```' })
        .mockResolvedValueOnce({ content: '```json\n' + JSON.stringify(mockScript()) + '\n```' })
        .mockResolvedValueOnce({ content: '```json\n' + JSON.stringify(mockStoryboard()) + '\n```' });

      const result = await runShortDramaPipeline(
        '霸道总裁和职场新人电梯相遇',
        {},
        (stage, data) => progressLog.push(stage),
      );

      expect(result.concept).toBe('霸道总裁和职场新人电梯相遇');
      expect(result.beatSheet.beats).toHaveLength(5);
      expect(result.script.episodes.length).toBeGreaterThan(0);
      expect(result.storyboard.panels.length).toBeGreaterThan(0);
      expect(result.summary.episodes).toBe(5);
      expect(result.summary.characters).toBe(2);
      expect(result.summary.panels).toBe(1);
      expect(progressLog.length).toBeGreaterThanOrEqual(7);
      expect(progressLog[0]).toBe('director:start');
      expect(progressLog[progressLog.length - 1]).toBe('pipeline:complete');
    });

    it('handles pipeline with fallbacks gracefully', async () => {
      mockChatCompletion
        .mockResolvedValueOnce({ content: 'invalid' })
        .mockResolvedValueOnce({ content: 'invalid' })
        .mockResolvedValueOnce({ content: 'invalid' });

      const result = await runShortDramaPipeline('任意创意');

      expect(result.beatSheet).toBeDefined();
      expect(result.script).toBeDefined();
      expect(result.storyboard).toBeDefined();
      expect(result.summary.panels).toBeGreaterThan(0);
    });
  });
});