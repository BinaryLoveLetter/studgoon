import { randomUUID } from 'crypto';
import { readDb, updateDb } from './store.js';

export async function enqueueRenderJob(userId, payload) {
  const job = {
    id: `render_${Date.now()}_${randomUUID()}`,
    userId,
    status: 'coming_soon',
    progress: 0,
    payload,
    message: '云端渲染功能即将推出，敬请期待',
    createdAt: Date.now(),
  };
  await updateDb(db => {
    db.renderJobs.push(job);
  });
  return job;
}

export function getRenderJob(jobId) {
  return readDb().renderJobs.find(j => j.id === jobId) || null;
}
