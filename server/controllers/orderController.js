const orders = require("../models/orderModel");

function validId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

async function checkout(req, res, next) {
  try {
    const shippingName = String(req.body.shippingName || "").trim();
    const shippingAddress = String(req.body.shippingAddress || "").trim();
    if (shippingName.length < 2 || shippingName.length > 100 || shippingAddress.length < 10 || shippingAddress.length > 1000) {
      return res.status(400).json({ message: "Provide a valid shippingName and shippingAddress." });
    }
    const order = await orders.checkout(req.user.sub, shippingName, shippingAddress);
    return res.status(201).json({ message: "Order placed successfully.", order });
  } catch (error) { return next(error); }
}

async function listOrders(req, res, next) {
  try {
    return res.json({ orders: await orders.listForUser(req.user.sub) });
  } catch (error) { return next(error); }
}

async function getOrder(req, res, next) {
  try {
    const id = validId(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid order id." });
    const order = await orders.findForUser(req.user.sub, id);
    if (!order) return res.status(404).json({ message: "Order not found." });
    return res.json({ order });
  } catch (error) { return next(error); }
}

module.exports = { checkout, listOrders, getOrder };
