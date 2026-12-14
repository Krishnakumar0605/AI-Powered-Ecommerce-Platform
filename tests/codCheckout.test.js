const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeShippingDetails } = require("../server/utils/checkoutValidation");

test("normalizes valid COD delivery details", () => {
  assert.deepEqual(
    normalizeShippingDetails({ shippingName: "  Alex Customer ", shippingAddress: "  12 Market Road, Chennai  " }),
    { shippingName: "Alex Customer", shippingAddress: "12 Market Road, Chennai" }
  );
});

test("rejects missing or too-short delivery details", () => {
  assert.equal(normalizeShippingDetails({ shippingName: "A", shippingAddress: "Road" }), null);
  assert.equal(normalizeShippingDetails({ shippingName: "Alex", shippingAddress: "" }), null);
});

test("rejects oversized delivery details", () => {
  assert.equal(normalizeShippingDetails({ shippingName: "A".repeat(101), shippingAddress: "A".repeat(20) }), null);
  assert.equal(normalizeShippingDetails({ shippingName: "Alex", shippingAddress: "A".repeat(1001) }), null);
});
