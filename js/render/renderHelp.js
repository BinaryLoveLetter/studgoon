import { $ } from './renderCommon.js';

let helpPanelVisible = false;

export function toggleHelpPanel() {
  helpPanelVisible = !helpPanelVisible;
  renderHelpPanel();
}

export function renderHelpPanel() {
  let panel = document.getElementById('helpPanel');
  if (!helpPanelVisible) {
    if (panel) panel.remove();
    return;
  }
  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'helpPanel';
    document.body.appendChild(panel);
  }
  panel.innerHTML = `
    <div class="fixed inset-0 z-50 flex items-start justify-end bg-black/40 backdrop-blur-sm" id="helpOverlay">
      <div class="w-full max-w-[520px] h-full bg-bg-800 border-l border-line overflow-y-auto shadow-2xl" style="animation: helpSlideIn 0.25s ease both;">
        <div class="sticky top-0 z-10 bg-bg-800/95 backdrop-blur border-b border-line px-5 py-4 flex items-center justify-between">
          <div class="flex items-center gap-2">
            <span class="text-lg">📖</span>
            <h2 class="text-base font-bold text-gray-100">使用说明</h2>
          </div>
          <button id="btnCloseHelp" class="p-1.5 rounded-lg hover:bg-bg-700 text-gray-400 hover:text-white transition">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div class="px-5 py-4 space-y-5 text-sm text-gray-300 leading-relaxed">
          ${renderQuickStart()}
          ${renderSection('⚡ 工作台', 'workflow', renderWorkflowHelp())}
          ${renderSection('📚 长篇叙事', 'series', renderSeriesHelp())}
          ${renderSection('🎨 资产库', 'assets', renderAssetsHelp())}
          ${renderSection('📝 剧本', 'scripts', renderScriptsHelp())}
          ${renderSection('🎬 分镜', 'storyboards', renderStoryboardsHelp())}
          ${renderSection('📋 模板', 'templates', renderTemplatesHelp())}
          ${renderSection('⚙️ 配置', 'config', renderConfigHelp())}
          ${renderSection('⌨️ 快捷键', 'shortcuts', renderShortcutsHelp())}
        </div>
      </div>
    </div>
  `;
  document.getElementById('helpOverlay')?.addEventListener('click', (e) => {
    if (e.target.id === 'helpOverlay') {
      helpPanelVisible = false;
      panel.remove();
    }
  });
  document.getElementById('btnCloseHelp')?.addEventListener('click', () => {
    helpPanelVisible = false;
    panel.remove();
  });
}

function renderQuickStart() {
  return `
    <div class="p-4 rounded-xl bg-gradient-to-br from-accent/10 to-red-900/10 border border-accent/20">
      <h3 class="text-base font-bold text-accent mb-3 flex items-center gap-2">🚀 快速上手</h3>
      <div class="space-y-2.5 text-[13px]">
        <div class="flex gap-2">
          <span class="shrink-0 w-5 h-5 rounded-full bg-accent/20 text-accent text-[11px] font-bold flex items-center justify-center">1</span>
          <div><span class="text-gray-200 font-medium">配置 AI 大模型</span> — 点击顶栏 <span class="text-accent">🔒</span> 按钮，填入 API Key。推荐 <a href="https://platform.deepseek.com/" target="_blank" class="text-accent hover:underline">DeepSeek</a>（注册送额度）</div>
        </div>
        <div class="flex gap-2">
          <span class="shrink-0 w-5 h-5 rounded-full bg-accent/20 text-accent text-[11px] font-bold flex items-center justify-center">2</span>
          <div><span class="text-gray-200 font-medium">选择创作模式</span> — 切换到「⚡ 工作台」一键创作，或「📚 长篇叙事」逐集连载</div>
        </div>
        <div class="flex gap-2">
          <span class="shrink-0 w-5 h-5 rounded-full bg-accent/20 text-accent text-[11px] font-bold flex items-center justify-center">3</span>
          <div><span class="text-gray-200 font-medium">输入故事概念</span> — 如"一个失忆的杀手在雨夜中醒来"，选择类型/风格/时长</div>
        </div>
        <div class="flex gap-2">
          <span class="shrink-0 w-5 h-5 rounded-full bg-accent/20 text-accent text-[11px] font-bold flex items-center justify-center">4</span>
          <div><span class="text-gray-200 font-medium">一键生成</span> — AI 自动生成角色、剧本、分镜，全程约 30 秒</div>
        </div>
      </div>
      <div class="mt-3 p-2.5 rounded-lg bg-amber-500/5 border border-amber-500/15 text-[11px] text-amber-400/80">
        💡 未配置 API 时可使用 Mock 模式体验完整流程，生成的是占位图片
      </div>
    </div>
  `;
}

function renderSection(title, id, content) {
  return `
    <div class="rounded-xl border border-line/50 overflow-hidden">
      <button class="help-section-toggle w-full px-4 py-3 flex items-center justify-between bg-bg-900/50 hover:bg-bg-900 transition text-left" data-section="${id}">
        <span class="font-semibold text-gray-100">${title}</span>
        <svg class="help-chevron w-4 h-4 text-gray-500 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
      </button>
      <div class="help-section-content px-4 pb-4 hidden" data-section-content="${id}">
        ${content}
      </div>
    </div>
  `;
}

function renderWorkflowHelp() {
  return `
    <div class="space-y-3 text-[13px] pt-2">
      <p>工作台是 <span class="text-accent">单集短片</span> 的全流程创作入口，5 步完成从概念到画布：</p>
      <div class="space-y-2">
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">💡 Step 1 · 故事概念</div>
          <p class="text-gray-400 text-[12px]">输入故事概念，AI 优化为一句话故事线（Logline）。可点击灵感卡片快速填入示例。</p>
          <div class="mt-1.5 p-2 rounded bg-bg-700/50 text-[11px] text-gray-500 font-mono">示例概念："每到午夜，教学楼三楼的钢琴会自己弹奏"</div>
        </div>
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">📝 Step 2 · 剧本生成</div>
          <p class="text-gray-400 text-[12px]">基于概念生成完整剧本，包含场景、对白、角色动作。可逐字段编辑修改。</p>
        </div>
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">👤 Step 3 · 角色场景</div>
          <p class="text-gray-400 text-[12px]">AI 提取角色和场景信息，自动生成角色立绘和场景图的提示词（Prompt）。</p>
        </div>
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">🎬 Step 4 · 分镜拆解</div>
          <p class="text-gray-400 text-[12px]">将剧本拆解为分镜面板，每个面板包含：描述、镜头角度、角色、提示词、情绪标记。</p>
        </div>
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">🎨 Step 5 · 画布预览</div>
          <p class="text-gray-400 text-[12px]">可视化预览所有资产，一键提交角色立绘/场景图到图像生成 API。点击「📋 复制」可复制提示词到外部工具使用。</p>
        </div>
      </div>
      <div class="p-2.5 rounded-lg bg-emerald-500/5 border border-emerald-500/15 text-[11px] text-emerald-400/80">
        ✅ 配置图像 API 后，画布中的「🤖 生成」按钮可直接调用 RunningHub / OpenAI / Stability AI 等平台生成图片
      </div>
    </div>
  `;
}

function renderSeriesHelp() {
  return `
    <div class="space-y-3 text-[13px] pt-2">
      <p>长篇叙事引擎适合 <span class="text-accent">连载短剧</span>，核心流程：故事圣经 → 弧线规划 → 逐集生成</p>
      <div class="space-y-2">
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">📖 故事圣经（Story Bible）</div>
          <p class="text-gray-400 text-[12px]">定义故事的核心前提、世界观、主题、基调。AI 基于概念自动生成，确保所有集数保持一致性。</p>
          <div class="mt-1.5 p-2 rounded bg-bg-700/50 text-[11px] text-gray-500">示例：核心前提 = "在一个记忆可以交易的世界，一个失忆少女发现自己的记忆是最珍贵的商品"</div>
        </div>
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">🗺️ 弧线规划（Arc Plan）</div>
          <p class="text-gray-400 text-[12px]">将故事拆解为多个叙事弧线，每个弧线包含起止集数、标题、核心冲突、转折点。支持 100 集以上不崩。</p>
        </div>
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">🎞 逐集生成</div>
          <p class="text-gray-400 text-[12px]">选择弧线后，AI 逐集生成剧本、角色、分镜。每集生成后可审阅编辑再继续下一集。</p>
        </div>
      </div>
      <div class="p-2.5 rounded-lg bg-accent/5 border border-accent/15 text-[11px] text-accent/80">
        💡 侧边栏显示叙事导航：故事圣经状态、各弧线进度、已生成集数一览
      </div>
    </div>
  `;
}

function renderAssetsHelp() {
  return `
    <div class="space-y-3 text-[13px] pt-2">
      <p>资产库管理所有 <span class="text-accent">角色</span> 及其 <span class="text-accent">图像资产</span>（立绘、表情、动作等）</p>
      <div class="space-y-2">
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">👤 角色管理</div>
          <p class="text-gray-400 text-[12px]">左侧边栏显示角色列表。点击「+ 新建」创建角色，需填写名称、角色类型、描述、标签。</p>
          <div class="mt-1.5 p-2 rounded bg-bg-700/50 text-[11px] text-gray-500">角色类型：主角 / 配角 / 群演 / 道具人物</div>
        </div>
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">🖼️ 图像资产</div>
          <p class="text-gray-400 text-[12px]">每个角色下可添加多个图像资产（立绘、表情差分等）。每个资产包含：提示词、反向提示词、模型、尺寸、Seed、CFG。</p>
          <div class="mt-1.5 p-2 rounded bg-bg-700/50 text-[11px] text-gray-500 font-mono">示例 Prompt：1girl, 20s, long black hair, school uniform, gentle smile, cherry blossoms, soft lighting</div>
        </div>
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">📋 右侧 Prompt 面板</div>
          <p class="text-gray-400 text-[12px]">选中资产后右侧显示完整 Prompt 信息，支持一键复制和提交到图像生成 API。</p>
        </div>
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">🔍 搜索过滤</div>
          <p class="text-gray-400 text-[12px]">顶栏搜索框支持按角色名、标签、Prompt 内容过滤。</p>
        </div>
      </div>
    </div>
  `;
}

function renderScriptsHelp() {
  return `
    <div class="space-y-3 text-[13px] pt-2">
      <p>剧本管理用于 <span class="text-accent">手动编写和编辑</span> 剧本，或查看 AI 生成的剧本结果</p>
      <div class="space-y-2">
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">📝 剧本结构</div>
          <p class="text-gray-400 text-[12px]">剧本 → 场景 → 对白。每个场景包含：地点、时间、描述、出场角色、备注。每条对白关联一个角色。</p>
        </div>
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">➕ 创建方式</div>
          <p class="text-gray-400 text-[12px]">点击「新建剧本」手动创建，或通过工作台/长篇叙事 AI 自动生成。场景和对白均可手动添加。</p>
        </div>
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">🗑️ 删除注意</div>
          <p class="text-gray-400 text-[12px]">删除剧本会自动清理关联分镜板中的引用。删除场景会清理分镜面板中的场景引用。</p>
        </div>
      </div>
    </div>
  `;
}

function renderStoryboardsHelp() {
  return `
    <div class="space-y-3 text-[13px] pt-2">
      <p>分镜板将剧本拆解为 <span class="text-accent">可视化画面序列</span>，是图像生成的核心</p>
      <div class="space-y-2">
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">🎬 分镜面板字段</div>
          <ul class="text-gray-400 text-[12px] space-y-1 mt-1 list-disc list-inside">
            <li><span class="text-gray-300">描述</span> — 画面内容描述</li>
            <li><span class="text-gray-300">镜头角度</span> — 特写 / 中景 / 全景 / 过肩镜头等</li>
            <li><span class="text-gray-300">角色</span> — 出场角色列表</li>
            <li><span class="text-gray-300">Prompt</span> — 图像生成提示词</li>
            <li><span class="text-gray-300">反向提示词</span> — 需要排除的元素</li>
            <li><span class="text-gray-300">时长</span> — 该面板持续时间（秒）</li>
            <li><span class="text-gray-300">转场</span> — 与下一面板的转场方式</li>
          </ul>
        </div>
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">🔄 创建方式</div>
          <p class="text-gray-400 text-[12px]">点击「新建分镜板」选择关联剧本，或通过工作台 AI 自动生成分镜。AI 生成的分镜会自动填充 Prompt。</p>
        </div>
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">💬 协作功能</div>
          <p class="text-gray-400 text-[12px]">支持评论和版本快照，方便团队协作审阅。</p>
        </div>
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">⚠️ 提示词缺失标记</div>
          <p class="text-gray-400 text-[12px]">缺少 Prompt 的面板会显示「缺提示词」警告标签，提醒补充。</p>
        </div>
      </div>
    </div>
  `;
}

function renderTemplatesHelp() {
  return `
    <div class="space-y-3 text-[13px] pt-2">
      <p>提示词模板用于 <span class="text-accent">统一风格和质量参数</span>，追加到基础提示词后面</p>
      <div class="space-y-2">
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">📋 模板结构</div>
          <p class="text-gray-400 text-[12px]">每个模板包含：名称、类型（角色/场景/通用）、提示词后缀、反向提示词后缀。</p>
          <div class="mt-1.5 p-2 rounded bg-bg-700/50 text-[11px] text-gray-500 font-mono">示例后缀：masterpiece, best quality, highly detailed, cinematic lighting, 8k</div>
        </div>
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">🔗 使用方式</div>
          <p class="text-gray-400 text-[12px]">生成 Prompt 时，模板内容会自动追加到基础提示词末尾，确保所有图像保持统一风格。</p>
        </div>
      </div>
    </div>
  `;
}

function renderConfigHelp() {
  return `
    <div class="space-y-3 text-[13px] pt-2">
      <div class="space-y-2">
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">⚙️ 统一设置</div>
          <p class="text-gray-400 text-[12px]">点击顶栏 <span class="text-accent">⚙️</span> 按钮打开设置面板，包含以下分组：</p>
          <div class="mt-1.5 space-y-1">
            <div class="p-2 rounded bg-bg-700/50 text-[11px]"><span class="text-emerald-400">🖥️ ComfyUI/SD</span> — RunningHub、本地 ComfyUI、自建 SD 服务统一配置</div>
            <div class="p-2 rounded bg-bg-700/50 text-[11px]"><span class="text-blue-400">🧠 LLM 大模型</span> — DeepSeek、OpenAI、GLM、Qwen 等大模型 API 配置</div>
            <div class="p-2 rounded bg-bg-700/50 text-[11px]"><span class="text-purple-400">🖼️ 生图 API</span> — 图像生成供应商状态查看（使用 ComfyUI/SD 标签页配置）</div>
            <div class="p-2 rounded bg-bg-700/50 text-[11px]"><span class="text-orange-400">🎬 视频 API</span> — Runway、可灵、Seedance、Pika(实验性) 等视频生成 API 配置</div>
            <div class="p-2 rounded bg-bg-700/50 text-[11px]"><span class="text-pink-400">🎙️ 配音 API</span> — ElevenLabs、Fish Audio、讯飞、Azure、CosyVoice 等语音合成配置</div>
          </div>
        </div>
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">📁 项目管理</div>
          <p class="text-gray-400 text-[12px]">顶栏下拉框切换项目。「新建」创建空项目，「导入」从 JSON 文件恢复，「导出」备份为 JSON 文件。</p>
        </div>
        <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30">
          <div class="font-medium text-gray-200 mb-1">🔍 审计模式</div>
          <p class="text-gray-400 text-[12px]">按 <kbd class="px-1.5 py-0.5 rounded bg-bg-700 text-[11px] border border-line">F2</kbd> 开启审计面板，检测数据一致性和悬空引用。</p>
        </div>
      </div>
    </div>
  `;
}

function renderShortcutsHelp() {
  return `
    <div class="space-y-2 text-[13px] pt-2">
      <div class="grid grid-cols-2 gap-2">
        <div class="p-2 rounded-lg bg-bg-900/60 border border-line/30 flex items-center gap-2">
          <kbd class="px-1.5 py-0.5 rounded bg-bg-700 text-[11px] border border-line font-mono">F2</kbd>
          <span class="text-gray-400">切换审计模式</span>
        </div>
        <div class="p-2 rounded-lg bg-bg-900/60 border border-line/30 flex items-center gap-2">
          <kbd class="px-1.5 py-0.5 rounded bg-bg-700 text-[11px] border border-line font-mono">Ctrl+S</kbd>
          <span class="text-gray-400">手动保存数据</span>
        </div>
      </div>
      <div class="p-2.5 rounded-lg bg-bg-900/60 border border-line/30 mt-2">
        <div class="font-medium text-gray-200 mb-1">📱 移动端</div>
        <p class="text-gray-400 text-[12px]">左上角 ☰ 打开角色侧边栏。右下角 💬 查看当前 Prompt。所有功能在移动端均可使用。</p>
      </div>
    </div>
  `;
}
