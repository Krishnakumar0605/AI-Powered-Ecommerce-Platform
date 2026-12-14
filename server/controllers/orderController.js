const orders = require("../models/orderModel");
const { normalizeShippingDetails } = require("../utils/checkoutValidation");

function validId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

async function checkout(req, res, next) {
  try {
    const shipping = normalizeShippingDetails(req.body);
    if (!shipping) return res.status(400).json({ message: "Provide a valid shipping name and address." });
    const order = await orders.checkout(req.user.sub, shipping.shippingName, shipping.shippingAddress);
    return res.status(201).json({ message: "Order placed successfully with Cash on Delivery.", order });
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
