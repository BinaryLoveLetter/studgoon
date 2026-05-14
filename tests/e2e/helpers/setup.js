// Shared E2E test setup helpers (Phase 11)

/**
 * Standard beforeEach: sets localStorage mock data via addInitScript (runs before page loads)
 */
export async function standardSetup(page) {
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem('studgoon_api_config', JSON.stringify({
      provider: 'runninghub',
      apiMode: 'mock',
    }));
    localStorage.setItem('studgoon_llm_config', JSON.stringify({
      provider: 'deepseek',
      apiMode: 'mock',
      apiKey: 'test-mock-key',
    }));
    localStorage.setItem('studgoon_onboarding_done', '1');
  });
}

/**
 * Create a test project with the given name (requires page to be loaded first)
 */
export async function createTestProject(page, name = 'E2E Test Project') {
  await page.evaluate((projectName) => {
    const store = JSON.parse(localStorage.getItem('studgoon_data') || '{"projects":[],"promptTemplates":[]}');
    const proj = {
      id: 'e2e-test-' + Date.now(),
      name: projectName,
      desc: 'E2E test project',
      createdAt: Date.now(),
      genre: '都市',
      style: '电影感',
      duration: '60s',
      characters: [],
      scripts: [],
      storyboards: [],
      storyBible: null,
      arcPlan: null,
      episodes: [],
    };
    store.projects.push(proj);
    store._currentProjectId = proj.id;
    localStorage.setItem('studgoon_data', JSON.stringify(store));
    localStorage.setItem('studgoon_current_project', proj.id);
    localStorage.setItem('studgoon_project_' + proj.id, JSON.stringify(proj));
    localStorage.setItem('studgoon_index', JSON.stringify(
      store.projects.map(p => ({ id: p.id, name: p.name, desc: p.desc || '', createdAt: p.createdAt }))
    ));
    localStorage.setItem('studgoon_version', '2');
  }, name);
}

/**
 * Standard afterEach: cleanup created test data
 */
export async function standardTeardown(page) {
  try {
    await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('studgoon_data') || '{"projects":[],"promptTemplates":[]}');
    data.projects = data.projects.filter(p => !p.id.startsWith('e2e-test-'));
    data._currentProjectId = data.projects[0]?.id || null;
    localStorage.setItem('studgoon_data', JSON.stringify(data));
    localStorage.removeItem('studgoon_current_project');
    });
  } catch (_) { /* page context may have changed */ }
}
