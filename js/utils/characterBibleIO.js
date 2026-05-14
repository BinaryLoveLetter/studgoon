// Character Bible export/import for cross-project reuse (Phase 9 Step 6)

import { createCharacterTemplate, mergeTemplatesWithPrecedence, extractTemplateFromCharacter } from './characterTemplate.js';

/**
 * Export character templates to a downloadable JSON bible file
 * @param {Array} characters - project characters
 * @param {string} [filename='character-bible'] - output filename
 */
export function downloadCharacterBible(characters = [], filename = 'character-bible') {
  const data = exportCharacterBible(characters);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.studgoon-bible.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Serialize character templates to JSON string
 */
export function exportCharacterBible(characters = []) {
  const templates = characters
    .filter(c => c?.name)
    .map(c => ({
      name: c.name,
      role: c.role || '',
      template: c.characterTemplate || extractTemplateFromCharacter(c),
    }));

  return JSON.stringify({
    version: '1.0',
    exportedAt: new Date().toISOString(),
    characterCount: templates.length,
    characters: templates,
  }, null, 2);
}

/**
 * Parse and import character bible JSON into a project
 * @param {object} project - target project
 * @param {string} jsonString - bible JSON content
 * @returns {{ imported: number, merged: number, skipped: number }}
 */
export function importCharacterBible(project, jsonString) {
  const result = { imported: 0, merged: 0, skipped: 0 };

  let data;
  try { data = JSON.parse(jsonString); } catch (e) {
    throw new Error('角色圣经文件格式无效');
  }

  if (!data?.characters?.length) {
    throw new Error('角色圣经文件中没有角色数据');
  }

  for (const entry of data.characters) {
    const name = entry.name;
    if (!name) { result.skipped++; continue; }

    // Find matching character by name
    const existing = project.characters?.find(
      c => c.name?.toLowerCase() === name.toLowerCase()
    );

    if (existing) {
      // Merge templates
      const base = existing.characterTemplate || createCharacterTemplate({ name: existing.name, role: existing.role });
      existing.characterTemplate = mergeTemplatesWithPrecedence(base, entry.template);
      result.merged++;
    } else {
      // Create new character from bible entry
      const newChar = {
        id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: entry.name,
        role: entry.role || entry.template?.basic?.role || '角色',
        characterTemplate: entry.template,
        assets: [],
        tags: ['圣经导入'],
        appearance: entry.template?.visual_identity?.consistency_anchors?.[0] || '',
        personality: entry.template?.personality?.traits?.join('、') || '',
        avatarColor: 'from-gray-400 to-gray-600',
      };
      project.characters = project.characters || [];
      project.characters.push(newChar);
      result.imported++;
    }
  }

  return result;
}

/**
 * Read a File object and import as character bible
 * @param {object} project
 * @param {File} file
 * @returns {Promise<{ imported: number, merged: number, skipped: number }>}
 */
export function uploadCharacterBible(project, file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        resolve(importCharacterBible(project, reader.result));
      } catch (e) {
        reject(e);
      }
    };
    reader.onerror = () => reject(new Error('文件读取失败'));
    reader.readAsText(file);
  });
}
