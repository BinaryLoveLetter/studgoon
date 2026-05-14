// render.js — barrel re-export for eagerly-loaded modules only
// Lazy-loaded view renderers are fetched via renderCommon's internal _loadView cache
export { renderAll, renderProjectSelector, renderNavTabs, renderUsageBar } from './render/renderCommon.js';
export { renderAssetView, renderCharacterList, renderMainAssetContent, renderPromptPanel, renderSeriesSidebar } from './render/renderAssets.js';
