const router = require("express").Router();
const controller = require("../controllers/adminController");
const { requireAuth, requireAdmin } = require("../middleware/auth");

router.use(requireAuth, requireAdmin);
router.post("/products", controller.createProduct);
router.put("/products/:id", controller.updateProduct);
router.delete("/products/:id", controller.deactivateProduct);
router.get("/orders", controller.listOrders);
router.patch("/orders/:id/status", controller.updateOrderStatus);
router.patch("/orders/:id/cash-collected", controller.markCashCollected);

module.exports = router;
