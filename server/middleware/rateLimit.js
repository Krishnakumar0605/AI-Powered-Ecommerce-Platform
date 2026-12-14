function createRateLimiter({ limit = 10, windowMs = 10 * 60 * 1000, now = Date.now } = {}) {
  const buckets = new Map();
  return function rateLimit(req, res, next) {
    const key = String(req.user && req.user.sub || req.ip || "anonymous");
    const currentTime = now();
    let bucket = buckets.get(key);
    if (!bucket || currentTime - bucket.startedAt >= windowMs) {
      bucket = { startedAt: currentTime, count: 0 };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    if (bucket.count > limit) {
      const retryAfter = Math.max(1, Math.ceil((windowMs - (currentTime - bucket.startedAt)) / 1000));
      res.set("Retry-After", String(retryAfter));
      return res.status(429).json({ message: "Too many assistant requests. Please wait before trying again." });
    }
    return next();
  };
}
module.exports = { createRateLimiter };
