import { readDb, updateDb } from './store.js';

function getCommentBucketKey(userId, projectId) {
  return `${userId}:${projectId}`;
}

function requireProject(db, userId, projectId) {
  const project = db.projects[userId]?.[projectId];
  if (!project) {
    const err = new Error('project not found');
    err.statusCode = 404;
    throw err;
  }
  return project;
}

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
    requireProject(db, userId, projectId);
    const bucketKey = getCommentBucketKey(userId, projectId);
    if (!db.comments[bucketKey]) db.comments[bucketKey] = [];
    db.comments[bucketKey].push({
      id: `cmt_${Date.now()}`,
      userId,
      projectId,
      ...comment,
      createdAt: Date.now(),
    });
  });
}

export function getComments(userId, projectId) {
  const db = readDb();
  requireProject(db, userId, projectId);
  const bucketKey = getCommentBucketKey(userId, projectId);
  const scoped = db.comments[bucketKey] || [];
  const legacy = (db.comments[projectId] || []).filter(comment => comment.userId === userId);
  return [...legacy, ...scoped];
}

export function getVersions(userId, projectId) {
  return (readDb().versions[userId] || []).filter(v => v.projectId === projectId);
}
