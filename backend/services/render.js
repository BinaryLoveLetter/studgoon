export async function enqueueRenderJob(userId, payload) {
  const job = {
    id: `render_${Date.now()}`,
    userId,
    status: 'coming_soon',
    progress: 0,
    payload,
    message: '云端渲染功能即将推出，敬请期待',
    createdAt: Date.now(),
  };
  return job;
}

export function getRenderJob(jobId) {
  return null;
}
