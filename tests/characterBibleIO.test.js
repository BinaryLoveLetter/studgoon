import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

// Mock DOM APIs for downloadCharacterBible (only the download-triggering parts)
const mockAnchor = { href: '', download: '', click: vi.fn() };
globalThis.document = {
  createElement: vi.fn(() => mockAnchor),
  body: { appendChild: vi.fn(), removeChild: vi.fn() },
};
const _origCreateObjectURL = URL.createObjectURL;
const _origRevokeObjectURL = URL.revokeObjectURL;
URL.createObjectURL = vi.fn(() => 'blob:test');
URL.revokeObjectURL = vi.fn();
globalThis.Blob = vi.fn(function(content, opts) { this.content = content; this.type = opts?.type; });

const { exportCharacterBible, importCharacterBible } = await import('../js/utils/characterBibleIO.js');

describe('characterBibleIO', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.clearAllMocks());

  describe('exportCharacterBible', () => {
    it('serializes characters to JSON', () => {
      const chars = [
        { name: '林念', role: '女主', appearance: '黑色长发，大眼睛' },
        { name: '顾言', role: '男主', appearance: '金色短发，方脸' },
      ];
      const json = exportCharacterBible(chars);
      expect(typeof json).toBe('string');
      const parsed = JSON.parse(json);
      expect(parsed.version).toBe('1.0');
      expect(parsed.characterCount).toBe(2);
      expect(parsed.characters).toHaveLength(2);
    });

    it('exports characterTemplate when available', () => {
      const template = {
        basic: { name: '林念', role: '女主' },
        appearance: { hair_color: '黑色', face_shape: '瓜子脸' },
        _version: '2.0',
      };
      const chars = [{ name: '林念', role: '女主', characterTemplate: template }];
      const json = exportCharacterBible(chars);
      const parsed = JSON.parse(json);
      expect(parsed.characters[0].template).toEqual(template);
    });

    it('skips characters without names', () => {
      const chars = [{}, { name: '有效角色' }];
      const json = exportCharacterBible(chars);
      const parsed = JSON.parse(json);
      expect(parsed.characterCount).toBe(1);
    });
  });

  describe('importCharacterBible', () => {
    it('imports new characters into empty project', () => {
      const project = { characters: [] };
      const json = JSON.stringify({
        version: '1.0',
        characters: [
          { name: '林念', role: '女主', template: { basic: { name: '林念', role: '女主' } } },
          { name: '顾言', role: '男主', template: { basic: { name: '顾言', role: '男主' } } },
        ],
      });
      const result = importCharacterBible(project, json);
      expect(result.imported).toBe(2);
      expect(result.merged).toBe(0);
      expect(project.characters).toHaveLength(2);
    });

    it('merges with existing characters by name', () => {
      const project = {
        characters: [
          { name: '林念', role: '女主', characterTemplate: { basic: { name: '林念', role: '女主' } } },
        ],
      };
      const json = JSON.stringify({
        version: '1.0',
        characters: [
          { name: '林念', role: '女主', template: { basic: { name: '林念', role: '女主' }, appearance: { hair_color: '黑色' } } },
        ],
      });
      const result = importCharacterBible(project, json);
      expect(result.merged).toBe(1);
      expect(result.imported).toBe(0);
    });

    it('throws on invalid JSON', () => {
      expect(() => importCharacterBible({ characters: [] }, 'not json'))
        .toThrow('无效');
    });

    it('throws on empty bible', () => {
      expect(() => importCharacterBible({ characters: [] }, '{"version":"1.0","characters":[]}'))
        .toThrow('没有角色数据');
    });
  });
});
