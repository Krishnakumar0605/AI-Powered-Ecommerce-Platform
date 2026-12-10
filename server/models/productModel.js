const db = require("../config/database");

async function findAll(filters = {}) {
  const values = [];
  const conditions = ["is_active = TRUE"];
  if (filters.search && filters.search.trim()) {
    values.push("%" + filters.search.trim() + "%");
    conditions.push("(name ILIKE $" + values.length + " OR description ILIKE $" + values.length + ")");
  }
  if (filters.category && filters.category.trim()) {
    values.push(filters.category.trim());
    conditions.push("category = $" + values.length);
  }
  const result = await db.query(
    "SELECT id, name, description, price, image_url, category, stock_quantity FROM products WHERE " +
    conditions.join(" AND ") + " ORDER BY created_at DESC", values
  );
  return result.rows;
}

async function findById(id) {
  const result = await db.query(
    "SELECT id, name, description, price, image_url, category, stock_quantity FROM products WHERE id = $1 AND is_active = TRUE",
    [id]
  );
  return result.rows[0] || null;
}
module.exports = { findAll, findById };
