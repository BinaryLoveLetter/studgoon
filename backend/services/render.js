import { updateDb, readDb } from './store.js';

export async function enqueueRenderJob(userId, payload) {
  const job = {
    id: `render_${Date.now()}`,
    userId,
    status: 'queued',
    progress: 0,
    payload,
    createdAt: Date.now(),
  };
  await updateDb(db => db.renderJobs.push(job));
  setTimeout(() => processJob(job.id), 100);
  return job;
}

async function processJob(jobId) {
  await updateDb(db => {
    const j = db.renderJobs.find(x => x.id === jobId);
    if (!j) return;
    j.status = 'running';
    j.progress = 20;
  });
  setTimeout(async () => {
    await updateDb(db => {
      const j = db.renderJobs.find(x => x.id === jobId);
      if (!j) return;
      j.status = 'completed';
      j.progress = 100;
      j.outputUrl = `/api/render/jobs/${jobId}/output.mp4`;
      j.updatedAt = Date.now();
    });
  }, 1000);
}

export function getRenderJob(jobId) {
  return readDb().renderJobs.find(x => x.id === jobId) || null;
}
