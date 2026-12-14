const router = require("express").Router();
const controller = require("../controllers/orderController");
const { requireAuth } = require("../middleware/auth");

router.use(requireAuth);
router.post("/checkout", controller.checkout);
router.get("/", controller.listOrders);
router.get("/:id", controller.getOrder);

module.exports = router;
