const Razorpay = require("razorpay");
const crypto = require("crypto");

function getClient() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    const error = new Error("Razorpay is not configured. Add the server-side Razorpay credentials.");
    error.status = 503;
    throw error;
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
  });
}

async function createGatewayOrder({ amountPaise, receipt, notes }) {
  return getClient().orders.create({
    amount: amountPaise, currency: "INR", receipt, notes
  });
}

function verifyCheckoutSignature(orderId, paymentId, signature) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  const expected = crypto.createHmac("sha256", secret)
    .update(orderId + "|" + paymentId).digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(String(signature || ""), "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function verifyWebhookSignature(rawBody, signature) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(String(signature || ""), "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

module.exports = { createGatewayOrder, verifyCheckoutSignature, verifyWebhookSignature };
