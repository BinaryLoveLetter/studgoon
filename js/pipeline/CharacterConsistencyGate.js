// Character consistency check gate for ProductionPipeline (Phase 9 Step 4)
// Validates cross-character appearance consistency before batch generation

import { extractTemplateFromCharacter, checkAppearanceConsistency } from '../utils/characterTemplate.js';

const DEFAULT_THRESHOLD = 80;
const WARN_THRESHOLD = 60;

/**
 * Evaluate cross-character appearance consistency for all character pairs
 * @param {Array} characters - project characters array
 * @param {object} [opts]
 * @param {number} [opts.threshold=80] - consistency score threshold
 * @returns {object} { score, pairs, inconsistentPairs, summary, passed }
 */
export function evaluateCharacterConsistency(characters = [], opts = {}) {
  const threshold = opts.threshold || DEFAULT_THRESHOLD;
  const pairs = [];
  const inconsistentPairs = [];
  let totalScore = 0;
  let pairCount = 0;

  // Build templates for all characters
  const templates = characters.map(c => {
    try {
      return c.characterTemplate || extractTemplateFromCharacter(c);
    } catch (_) {
      return null;
    }
  });

  // Compare all character pairs
  for (let i = 0; i < characters.length; i++) {
    for (let j = i + 1; j < characters.length; j++) {
      const t1 = templates[i];
      const t2 = templates[j];
      if (!t1 || !t2) continue;

      const result = checkAppearanceConsistency(t1, t2);
      pairCount++;
      totalScore += result.score;

      const pair = {
        char1: characters[i].name || characters[i].id,
        char2: characters[j].name || characters[j].id,
        score: result.score,
        isConsistent: result.isConsistent,
        suggestion: result.suggestion,
        details: result.details || [],
      };
      pairs.push(pair);

      if (!result.isConsistent) {
        inconsistentPairs.push(pair);
      }
    }
  }

  const avgScore = pairCount > 0 ? Math.round(totalScore / pairCount) : 100;
  const passed = avgScore >= threshold && inconsistentPairs.length === 0;

  return {
    score: avgScore,
    threshold,
    pairCount,
    inconsistentCount: inconsistentPairs.length,
    pairs,
    inconsistentPairs,
    passed,
    summary: buildSummary(avgScore, inconsistentPairs, threshold),
  };
}

function buildSummary(score, inconsistentPairs, threshold) {
  if (inconsistentPairs.length === 0) {
    return score >= 90
      ? '角色外观高度一致 ✓'
      : '角色外观基本一致 ✓';
  }

  const names = inconsistentPairs.map(p => `${p.char1}↔${p.char2}`).join('、');
  if (score < WARN_THRESHOLD) {
    return `⚠️ 角色外观严重不一致 (${score}分): ${names}。建议修正后再生图。`;
  }
  return `角色外观存在差异 (${score}分): ${names}。建议优化但不阻断。`;
}

/**
 * Get configurable gate configuration
 */
export function getCharacterConsistencyGateConfig() {
  return {
    threshold: DEFAULT_THRESHOLD,
    warnThreshold: WARN_THRESHOLD,
    blockOnFailure: false, // Default: warn only, don't block
    description: '角色外观一致性检查',
  };
}
