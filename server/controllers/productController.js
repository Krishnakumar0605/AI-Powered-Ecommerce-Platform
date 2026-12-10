const products = require("../models/productModel");

async function listProducts(req, res, next) {
  try {
    const rows = await products.findAll({
      search: String(req.query.search || ""),
      category: String(req.query.category || "")
    });
    return res.json({ products: rows });
  } catch (error) { return next(error); }
}

async function getProduct(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: "Invalid product id." });
    const product = await products.findById(id);
    if (!product) return res.status(404).json({ message: "Product not found." });
    return res.json({ product });
  } catch (error) { return next(error); }
}
module.exports = { listProducts, getProduct };
