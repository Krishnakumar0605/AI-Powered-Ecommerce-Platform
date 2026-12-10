const router = require("express").Router();
const controller = require("../controllers/authController");
const { requireAuth } = require("../middleware/auth");

router.post("/register", controller.register);
router.post("/login", controller.login);

// Return the identity encoded in a valid access token.
router.get("/me", requireAuth, (req, res) => {
  return res.json({ user: { id: req.user.sub, email: req.user.email, role: req.user.role } });
});

module.exports = router;
