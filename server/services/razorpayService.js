const crypto = require("crypto");

function credentials() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    const error = new Error("Razorpay is not configured. Add the server-side Razorpay test credentials.");
    error.status = 503;
    throw error;
  }
  return { keyId, keySecret };
}

function authorization(keyId, keySecret) {
  return "Basic " + Buffer.from(keyId + ":" + keySecret).toString("base64");
}

async function createGatewayOrder({ amountPaise, receipt, notes }) {
  const { keyId, keySecret } = credentials();
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: authorization(keyId, keySecret), "Content-Type": "application/json" },
    body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt, notes })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error("Razorpay order creation failed:", result.error?.code || response.status);
    const error = new Error("Unable to start payment. Please try again."); error.status = 502; throw error;
  }
  return result;
}

async function fetchPayment(paymentId) {
  const { keyId, keySecret } = credentials();
  const response = await fetch("https://api.razorpay.com/v1/payments/" + encodeURIComponent(paymentId), {
    headers: { Authorization: authorization(keyId, keySecret) }
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error("Razorpay payment lookup failed:", result.error?.code || response.status);
    const error = new Error("Could not confirm payment status with Razorpay."); error.status = 502; throw error;
  }
  return result;
}

function safeHexEqual(expected, supplied) {
  if (typeof supplied !== "string" || !/^[a-f0-9]{64}$/i.test(supplied)) return false;
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(supplied, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function verifyCheckoutSignature(orderId, paymentId, signature) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(orderId + "|" + paymentId).digest("hex");
  return safeHexEqual(expected, signature);
}
function verifyWebhookSignature(rawBody, signature) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !Buffer.isBuffer(rawBody)) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeHexEqual(expected, signature);
}
module.exports = { createGatewayOrder, fetchPayment, verifyCheckoutSignature, verifyWebhookSignature };
