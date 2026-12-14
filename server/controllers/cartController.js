const cart = require("../models/cartModel");

function validId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

async function getCart(req, res, next) {
  try {
    return res.json({ cart: await cart.getCart(req.user.sub) });
  } catch (error) { return next(error); }
}

async function addItem(req, res, next) {
  try {
    const productId = validId(req.body.productId);
    const quantity = Number(req.body.quantity ?? 1);
    if (!productId || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99) {
      return res.status(400).json({ message: "Provide a valid productId and quantity (1–99)." });
    }
    return res.status(200).json({ message: "Item added to cart.", cart: await cart.addItem(req.user.sub, productId, quantity) });
  } catch (error) { return next(error); }
}

async function updateItem(req, res, next) {
  try {
    const productId = validId(req.params.productId);
    const quantity = Number(req.body.quantity);
    if (!productId || !Number.isSafeInteger(quantity) || quantity < 0 || quantity > 99) {
      return res.status(400).json({ message: "Provide a valid productId and quantity (0–99)." });
    }
    return res.json({ message: quantity === 0 ? "Item removed from cart." : "Cart quantity updated.", cart: await cart.updateItem(req.user.sub, productId, quantity) });
  } catch (error) { return next(error); }
}

async function removeItem(req, res, next) {
  try {
    const productId = validId(req.params.productId);
    if (!productId) return res.status(400).json({ message: "Invalid product id." });
    return res.json({ message: "Item removed from cart.", cart: await cart.removeItem(req.user.sub, productId) });
  } catch (error) { return next(error); }
}

async function clearCart(req, res, next) {
  try {
    return res.json({ message: "Cart cleared.", cart: await cart.clearCart(req.user.sub) });
  } catch (error) { return next(error); }
}

module.exports = { getCart, addItem, updateItem, removeItem, clearCart };
