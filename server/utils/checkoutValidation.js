function normalizeShippingDetails(body = {}) {
  const shippingName = String(body.shippingName || "").trim();
  const shippingAddress = String(body.shippingAddress || "").trim();
  if (shippingName.length < 2 || shippingName.length > 100 ||
      shippingAddress.length < 10 || shippingAddress.length > 1000) return null;
  return { shippingName, shippingAddress };
}

module.exports = { normalizeShippingDetails };
