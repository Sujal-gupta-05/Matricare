/**
 * Tiny in-memory rate limiter (no extra dependency).
 *
 * The guest risk assessment is an open, unauthenticated endpoint that calls
 * the ML service, so it gets a per-IP cap. State lives only in this process's
 * memory — nothing is written to the database or disk.
 */
function rateLimit({ windowMs, max, message }) {
  const hits = new Map(); // ip -> [timestamps within the window]

  // Drop stale entries so the map can't grow forever.
  setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [ip, times] of hits) {
      const recent = times.filter((t) => t > cutoff);
      if (recent.length) hits.set(ip, recent);
      else hits.delete(ip);
    }
  }, windowMs).unref();

  return function limiter(req, res, next) {
    const now = Date.now();
    const recent = (hits.get(req.ip) || []).filter((t) => t > now - windowMs);

    if (recent.length >= max) {
      return res.status(429).json({ error: message || "Too many requests. Please try again shortly." });
    }

    recent.push(now);
    hits.set(req.ip, recent);
    next();
  };
}

module.exports = rateLimit;
