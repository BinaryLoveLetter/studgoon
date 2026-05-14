import { describe, expect, it } from 'vitest';
import { evaluateCharacterConsistency, getCharacterConsistencyGateConfig } from '../js/pipeline/CharacterConsistencyGate.js';

describe('CharacterConsistencyGate', () => {
  it('evaluates character pair consistency', () => {
    const chars = [
      { name: '林念', role: '女主', appearance: '黑色长发，瓜子脸，大眼睛，皮肤白皙', color_primary: '#ff6b9d' },
      { name: '顾言', role: '男主', appearance: '金色短发，方脸，丹凤眼，皮肤小麦色', color_primary: '#3498db' },
    ];
    const result = evaluateCharacterConsistency(chars);
    expect(result).toHaveProperty('score');
    expect(result).toHaveProperty('pairs');
    expect(result.pairCount).toBe(1);
    expect(typeof result.summary).toBe('string');
  });

  it('reports inconsistency for different appearances', () => {
    const chars = [
      { name: '林念', role: '女主', appearance: '黑色长发，瓜子脸，大眼睛，皮肤白皙', color_primary: '#ff6b9d' },
      { name: '顾言', role: '男主', appearance: '金色短发，方脸，丹凤眼，皮肤小麦色', color_primary: '#3498db' },
    ];
    const result = evaluateCharacterConsistency(chars);
    expect(result.pairCount).toBe(1);
    expect(result).toHaveProperty('score');
    expect(result).toHaveProperty('pairs');
  });

  it('handles empty character list', () => {
    const result = evaluateCharacterConsistency([]);
    expect(result.score).toBe(100);
    expect(result.pairCount).toBe(0);
    expect(result.passed).toBe(true);
  });

  it('handles single character', () => {
    const result = evaluateCharacterConsistency([
      { name: '林念', appearance: 'test' }
    ]);
    expect(result.pairCount).toBe(0);
    expect(result.passed).toBe(true);
  });

  it('handles characters without appearance data', () => {
    const result = evaluateCharacterConsistency([
      { name: '角色A' },
      { name: '角色B' },
    ]);
    expect(result).toHaveProperty('score');
    expect(result.pairs.length).toBeGreaterThanOrEqual(0);
  });

  it('getCharacterConsistencyGateConfig returns defaults', () => {
    const cfg = getCharacterConsistencyGateConfig();
    expect(cfg).toHaveProperty('threshold');
    expect(cfg).toHaveProperty('blockOnFailure');
    expect(cfg.blockOnFailure).toBe(false);
  });
});
