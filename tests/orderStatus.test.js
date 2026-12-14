const test = require("node:test");
const assert = require("node:assert/strict");
const { canTransitionOrderStatus } = require("../server/utils/orderStatus");

test("allows only forward fulfilment and eligible cancellation transitions", () => {
  assert.equal(canTransitionOrderStatus("pending", "confirmed"), true);
  assert.equal(canTransitionOrderStatus("processing", "shipped"), true);
  assert.equal(canTransitionOrderStatus("shipped", "delivered"), true);
  assert.equal(canTransitionOrderStatus("pending", "cancelled"), true);
  assert.equal(canTransitionOrderStatus("delivered", "cancelled"), false);
  assert.equal(canTransitionOrderStatus("cancelled", "pending"), false);
  assert.equal(canTransitionOrderStatus("pending", "shipped"), false);
});
