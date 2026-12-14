const router = require("express").Router();
const { requireAuth } = require("../middleware/auth");
const payments = require("../controllers/paymentController");

router.use(requireAuth);
router.post("/orders/:orderId/create", payments.createOrder);
router.post("/verify", payments.verifyPayment);

module.exports = router;
