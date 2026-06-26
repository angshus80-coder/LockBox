const auth = require('../services/auth.service');
const config = require('../config');

function extractToken(req) {
  const header = req.get('authorization') || '';
  if (header.toLowerCase().startsWith('bearer ')) return header.slice(7);
  return req.cookies ? req.cookies[config.cookieName] : null;
}

function authMiddleware(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) return res.status(401).json({ success: false, error: 'Authentication required.' });
    req.user = auth.verifyToken(token);
    return next();
  } catch {
    return res.status(401).json({ success: false, error: 'Invalid or expired token.' });
  }
}

module.exports = authMiddleware;
