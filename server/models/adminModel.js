const db = require("../config/database");

async function createProduct(data) {
  const result = await db.query(
    `INSERT INTO products (name, description, price, image_url, category, stock_quantity)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, name, description, price, image_url, category, stock_quantity, is_active`,
    [data.name, data.description || null, data.price, data.imageUrl || null, data.category || null, data.stockQuantity]
  );
  return result.rows[0];
}

async function updateProduct(id, data) {
  const result = await db.query(
    `UPDATE products SET name=$2, description=$3, price=$4, image_url=$5,
       category=$6, stock_quantity=$7, updated_at=NOW()
     WHERE id=$1
     RETURNING id, name, description, price, image_url, category, stock_quantity, is_active`,
    [id, data.name, data.description || null, data.price, data.imageUrl || null, data.category || null, data.stockQuantity]
  );
  return result.rows[0] || null;
}

async function deactivateProduct(id) {
  const result = await db.query(
    "UPDATE products SET is_active=FALSE, updated_at=NOW() WHERE id=$1 RETURNING id",
    [id]
  );
  return Boolean(result.rowCount);
}

async function listOrders() {
  const result = await db.query(
    `SELECT o.id, o.user_id, u.email, o.status, o.payment_method, o.payment_status, o.total_amount,
            o.shipping_name, o.shipping_address, o.created_at
     FROM orders o JOIN users u ON u.id=o.user_id
     ORDER BY o.created_at DESC`
  );
  return result.rows;
}

async function updateOrderStatus(id, status) {
  const result = await db.query(
    "UPDATE orders SET status=$2, updated_at=NOW() WHERE id=$1 RETURNING id, status, updated_at",
    [id, status]
  );
  return result.rows[0] || null;
}

async function markCashCollected(id) {
  const result = await db.query(
    `UPDATE orders
     SET payment_status='paid', updated_at=NOW()
     WHERE id=$1 AND payment_method='cash_on_delivery'
       AND payment_status='unpaid' AND status='delivered'
     RETURNING id, status, payment_method, payment_status, updated_at`,
    [id]
  );
  return result.rows[0] || null;
}

module.exports = { createProduct, updateProduct, deactivateProduct, listOrders, updateOrderStatus, markCashCollected };
