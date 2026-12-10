const jwt = require("jsonwebtoken");

function requireAuth(req, res, next) {
  const parts = (req.headers.authorization || "").split(" ");
  if (parts[0] !== "Bearer" || !parts[1]) {
    return res.status(401).json({ message: "Authentication required." });
  }
  try {
    req.user = jwt.verify(parts[1], process.env.JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token." });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ message: "Administrator access required." });
  }
  return next();
}
module.exports = { requireAuth, requireAdmin };
