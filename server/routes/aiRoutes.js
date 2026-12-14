const router = require("express").Router();
const controller = require("../controllers/aiController");
const { requireAuth } = require("../middleware/auth");
const { createRateLimiter } = require("../middleware/rateLimit");

router.post("/assistant", requireAuth, createRateLimiter({ limit: 10, windowMs: 10 * 60 * 1000 }), controller.assistant);
module.exports = router;
