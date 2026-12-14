const router = require("express").Router();
const controller = require("../controllers/aiController");
const { requireAuth } = require("../middleware/auth");
router.post("/assistant", requireAuth, controller.assistant);
module.exports = router;
