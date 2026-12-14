const payments = require("../models/paymentModel");
const razorpay = require("../services/razorpayService");

async function createOrder(req, res, next) {
  let pending;
  let gatewayOrderCreated = false;
  try {
    const shippingName = String(req.body.shippingName || "").trim();
    const shippingAddress = String(req.body.shippingAddress || "").trim();
    if (shippingName.length < 2 || shippingName.length > 100 ||
        shippingAddress.length < 10 || shippingAddress.length > 1000) {
      return res.status(400).json({ message: "Provide a valid shipping name and address." });
    }
    pending = await payments.createPendingOrder(req.user.sub, shippingName, shippingAddress);
    const gatewayOrder = await razorpay.createGatewayOrder({
      amountPaise: Math.round(Number(pending.total_amount) * 100),
      receipt: "northstar_" + pending.id,
      notes: { internal_order_id: String(pending.id), user_id: String(req.user.sub) }
    });
    await payments.attachGatewayOrder(pending.id, req.user.sub, gatewayOrder.id);
    gatewayOrderCreated = true;
    return res.status(201).json({
      order: { id: pending.id, totalAmount: pending.total_amount, currency: "INR" },
      razorpay: { orderId: gatewayOrder.id, amount: gatewayOrder.amount, currency: gatewayOrder.currency, keyId: process.env.RAZORPAY_KEY_ID }
    });
  } catch (error) {
    if (pending && !gatewayOrderCreated) {
      try { await payments.cancelPendingOrder(pending.id, req.user.sub); }
      catch (cleanupError) { console.error("Pending order cleanup failed:", cleanupError.message); }
    }
    return next(error);
  }
}

async function verifyPayment(req, res, next) {
  try {
    const { orderId, paymentId, signature } = req.body || {};
    if (![orderId, paymentId, signature].every((v) => typeof v === "string" && v.length > 0 && v.length <= 200)) {
      return res.status(400).json({ message: "Payment verification fields are required." });
    }
    const order = await payments.findByGatewayOrder(orderId, req.user.sub);
    if (!order) return res.status(404).json({ message: "Pending order not found." });
    if (!razorpay.verifyCheckoutSignature(orderId, paymentId, signature)) {
      return res.status(400).json({ message: "Payment signature verification failed." });
    }
    const payment = await razorpay.fetchPayment(paymentId);
    const expectedPaise = Math.round(Number(order.total_amount) * 100);
    if (payment.order_id !== orderId || payment.amount !== expectedPaise || payment.currency !== "INR" || payment.status !== "captured") {
      return res.status(409).json({ message: "Razorpay has not confirmed the expected captured payment." });
    }
    const updated = await payments.markPaid(order.id, paymentId);
    return res.json({ message: "Payment verified.", order: updated });
  } catch (error) { return next(error); }
}

async function webhook(req, res) {
  const signature = req.headers["x-razorpay-signature"];
  if (!razorpay.verifyWebhookSignature(req.body, signature)) {
    return res.status(400).json({ message: "Invalid webhook signature." });
  }
  try {
    const event = JSON.parse(req.body.toString("utf8"));
    if (event.event === "payment.captured") {
      const payment = event.payload?.payment?.entity;
      if (payment?.order_id && payment?.id && payment.status === "captured" && payment.currency === "INR") {
        const order = await payments.findByGatewayOrder(payment.order_id);
        if (order && Number(payment.amount) === Math.round(Number(order.total_amount) * 100)) {
          await payments.markPaid(order.id, payment.id);
        }
      }
    } else if (event.event === "payment.failed") {
      const payment = event.payload?.payment?.entity;
      if (payment?.order_id) await payments.markFailed(payment.order_id);
    }
    return res.json({ received: true });
  } catch (error) {
    console.error("Razorpay webhook processing failed:", error.message);
    return res.status(500).json({ message: "Webhook processing failed." });
  }
}
module.exports = { createOrder, verifyPayment, webhook };
