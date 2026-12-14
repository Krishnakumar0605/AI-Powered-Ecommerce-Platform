const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const razorpay = require("../server/services/razorpayService");

test("Razorpay checkout signature accepts the correct HMAC", () => {
  const previous = process.env.RAZORPAY_KEY_SECRET;
  process.env.RAZORPAY_KEY_SECRET = "test-only-secret";
  try {
    const orderId = "order_test123";
    const paymentId = "pay_test456";
    const signature = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(orderId + "|" + paymentId).digest("hex");
    assert.equal(razorpay.verifyCheckoutSignature(orderId, paymentId, signature), true);
    assert.equal(razorpay.verifyCheckoutSignature(orderId, paymentId, "0".repeat(64)), false);
  } finally {
    if (previous === undefined) delete process.env.RAZORPAY_KEY_SECRET;
    else process.env.RAZORPAY_KEY_SECRET = previous;
  }
});

test("Razorpay webhook signature validates the exact raw request body", () => {
  const previous = process.env.RAZORPAY_WEBHOOK_SECRET;
  process.env.RAZORPAY_WEBHOOK_SECRET = "test-webhook-secret";
  try {
    const body = Buffer.from('{"event":"payment.captured"}');
    const signature = crypto.createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET).update(body).digest("hex");
    assert.equal(razorpay.verifyWebhookSignature(body, signature), true);
    assert.equal(razorpay.verifyWebhookSignature(Buffer.from("{}"), signature), false);
    assert.equal(razorpay.verifyWebhookSignature(body, "invalid"), false);
  } finally {
    if (previous === undefined) delete process.env.RAZORPAY_WEBHOOK_SECRET;
    else process.env.RAZORPAY_WEBHOOK_SECRET = previous;
  }
});
