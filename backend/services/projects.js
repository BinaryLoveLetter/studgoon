import { readDb, updateDb } from './store.js';

export function listProjects(userId) {
  const db = readDb();
  return Object.values(db.projects[userId] || {});
}

export async function saveProject(userId, project) {
  await updateDb(db => {
    if (!db.projects[userId]) db.projects[userId] = {};
    db.projects[userId][project.id] = { ...project, updatedAt: Date.now() };
    if (!db.versions[userId]) db.versions[userId] = [];
    db.versions[userId].push({
      id: `ver_${Date.now()}`,
      projectId: project.id,
      snapshot: project,
      createdAt: Date.now(),
    });
  });
  return project;
}

export async function addComment(userId, projectId, comment) {
  await updateDb(db => {
    if (!db.comments[projectId]) db.comments[projectId] = [];
    db.comments[projectId].push({
      id: `cmt_${Date.now()}`,
      userId,
      projectId,
      ...comment,
      createdAt: Date.now(),
    });
  });
}

export function getComments(projectId) {
  return readDb().comments[projectId] || [];
}

export function getVersions(userId, projectId) {
  return (readDb().versions[userId] || []).filter(v => v.projectId === projectId);
}
