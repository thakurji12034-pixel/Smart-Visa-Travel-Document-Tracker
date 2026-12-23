function cleanValue(val) {
  if (typeof val === 'string') {
    return val.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '').replace(/\0/g, '');
  }
  if (Array.isArray(val)) return val.map(cleanValue);
  if (val && typeof val === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(val)) {
      if (k.startsWith('$') || k.includes('.') || k === '__proto__' || k === 'constructor' || k === 'prototype') {
        continue;
      }
      clean[k] = cleanValue(v);
    }
    return clean;
  }
  return val;
}

export function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === 'object') req.body = cleanValue(req.body);
  if (req.query && typeof req.query === 'object') req.query = cleanValue(req.query);
  if (req.params && typeof req.params === 'object') req.params = cleanValue(req.params);
  next();
}
