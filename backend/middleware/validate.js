const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegistration(req, res, next) {
  const { email, password } = req.body || {};
  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email)) {
    return res.status(400).json({ error: 'valid email is required' });
  }
  if (!password || typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'password must be at least 8 characters' });
  }
  next();
}

export function validateProjectSave(req, res, next) {
  const project = req.body?.project;
  if (!project || typeof project !== 'object') {
    return res.status(400).json({ error: 'project object is required' });
  }
  if (!project.id || typeof project.id !== 'string') {
    return res.status(400).json({ error: 'project.id is required' });
  }
  if (!project.name || typeof project.name !== 'string' || project.name.trim().length === 0) {
    return res.status(400).json({ error: 'project.name is required' });
  }
  if (project.name.length > 200) {
    return res.status(400).json({ error: 'project.name must be under 200 characters' });
  }
  next();
}

export function validateMarketplaceItem(req, res, next) {
  const { title, type, price } = req.body || {};
  if (!title || typeof title !== 'string' || title.trim().length === 0) {
    return res.status(400).json({ error: 'title is required' });
  }
  if (title.length > 200) {
    return res.status(400).json({ error: 'title must be under 200 characters' });
  }
  const validTypes = ['template', 'asset', 'script'];
  if (type && !validTypes.includes(type)) {
    return res.status(400).json({ error: `type must be one of: ${validTypes.join(', ')}` });
  }
  if (price !== undefined && (typeof price !== 'number' || price < 0)) {
    return res.status(400).json({ error: 'price must be a non-negative number' });
  }
  next();
}

export function validateRenderJob(req, res, next) {
  if (!req.body || typeof req.body !== 'object') {
    return res.status(400).json({ error: 'request body is required' });
  }
  next();
}

export function sanitizeStrings(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  for (const key of Object.keys(obj)) {
    if (typeof obj[key] === 'string') {
      obj[key] = obj[key].trim().replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    } else if (typeof obj[key] === 'object' && obj[key] !== null) {
      sanitizeStrings(obj[key]);
    }
  }
  return obj;
}
