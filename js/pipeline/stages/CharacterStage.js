import { PipelineContext } from '../PipelineContext.js';
import { getCurrentProject, addCharacter } from '../../state.js';

export class CharacterStage {
  name = 'characters';
  description = '生成角色';

  async execute(context) {
    const beatSheet = context.getStageResult('concept');
    if (!beatSheet?.characters) return { characters: [] };

    const proj = getCurrentProject();
    if (!proj) return { characters: beatSheet.characters };

    const created = [];
    for (const charData of beatSheet.characters) {
      if (proj.characters.some(c => c.name === charData.name)) continue;
      const char = addCharacter({
        name: charData.name,
        role: charData.role || charData.archetype || '未定义',
        desc: `${charData.archetype || ''} | ${charData.personality_keywords?.join(', ') || ''}`,
        appearance: charData.appearance_summary || '',
        tags: [charData.archetype, ...(charData.personality_keywords || [])],
        bible: {
          clothingDaily: charData.clothing_default || '',
          personality: charData.personality_keywords?.join(', ') || '',
          aiPrompt: charData.appearance_summary || '',
        },
      });
      created.push(char);
    }

    return { characters: beatSheet.characters, created };
  }
}
