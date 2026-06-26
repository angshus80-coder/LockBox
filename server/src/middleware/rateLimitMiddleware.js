function createRateLimit({ windowMs, max, message }) {
  const buckets = new Map();

  return (req, res, next) => {
    const key = `${req.ip || req.socket.remoteAddress || 'unknown'}:${req.path}`;
    const now = Date.now();
    const current = buckets.get(key);
    const bucket = current && current.resetAt > now ? current : { count: 0, resetAt: now + windowMs };
    bucket.count += 1;
    buckets.set(key, bucket);

    if (bucket.count > max) {
      return res.status(429).json({ success: false, error: message || 'Too many requests. Try again later.' });
    }
    return next();
  };
}

module.exports = { createRateLimit };
