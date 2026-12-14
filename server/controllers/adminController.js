const admin = require("../models/adminModel");

function validId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function productInput(body) {
  const name = String(body.name || "").trim();
  const description = String(body.description || "").trim();
  const category = String(body.category || "").trim();
  const imageUrl = String(body.imageUrl || "").trim();
  const price = Number(body.price);
  const stockQuantity = Number(body.stockQuantity);
  if (name.length < 2 || name.length > 180 ||
      !Number.isFinite(price) || price < 0 ||
      !Number.isSafeInteger(stockQuantity) || stockQuantity < 0 ||
      description.length > 5000 || category.length > 100 ||
      imageUrl.length > 2000) return null;
  if (imageUrl && !/^https:\/\//i.test(imageUrl)) return null;
  return { name, description, category, imageUrl, price, stockQuantity };
}

async function createProduct(req, res, next) {
  try {
    const data = productInput(req.body);
    if (!data) return res.status(400).json({ message: "Invalid product fields. Provide name, non-negative price and stockQuantity; imageUrl must use HTTPS." });
    return res.status(201).json({ product: await admin.createProduct(data) });
  } catch (error) { return next(error); }
}

async function updateProduct(req, res, next) {
  try {
    const id = validId(req.params.id);
    const data = productInput(req.body);
    if (!id || !data) return res.status(400).json({ message: "Invalid product id or product fields." });
    const product = await admin.updateProduct(id, data);
    if (!product) return res.status(404).json({ message: "Product not found." });
    return res.json({ product });
  } catch (error) { return next(error); }
}

async function deactivateProduct(req, res, next) {
  try {
    const id = validId(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid product id." });
    if (!await admin.deactivateProduct(id)) return res.status(404).json({ message: "Product not found." });
    return res.json({ message: "Product deactivated." });
  } catch (error) { return next(error); }
}

async function listOrders(req, res, next) {
  try { return res.json({ orders: await admin.listOrders() }); }
  catch (error) { return next(error); }
}

async function updateOrderStatus(req, res, next) {
  try {
    const id = validId(req.params.id);
    const allowed = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];
    const status = String(req.body.status || "");
    if (!id || !allowed.includes(status)) return res.status(400).json({ message: "Invalid order id or status." });
    const order = await admin.updateOrderStatus(id, status);
    if (!order) return res.status(404).json({ message: "Order not found." });
    return res.json({ order });
  } catch (error) { return next(error); }
}

async function markCashCollected(req, res, next) {
  try {
    const id = validId(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid order id." });
    const order = await admin.markCashCollected(id);
    if (!order) return res.status(409).json({ message: "Cash can be marked as collected only for an unpaid COD order that has been delivered." });
    return res.json({ message: "Cash collection recorded.", order });
  } catch (error) { return next(error); }
}

module.exports = { createProduct, updateProduct, deactivateProduct, listOrders, updateOrderStatus, markCashCollected };
