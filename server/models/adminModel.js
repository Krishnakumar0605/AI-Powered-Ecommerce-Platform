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
     WHERE id=$1 RETURNING id, name, description, price, image_url, category, stock_quantity, is_active`,
    [id, data.name, data.description || null, data.price, data.imageUrl || null, data.category || null, data.stockQuantity]
  );
  return result.rows[0] || null;
}
async function deactivateProduct(id) {
  const result = await db.query("UPDATE products SET is_active=FALSE, updated_at=NOW() WHERE id=$1 RETURNING id", [id]);
  return Boolean(result.rowCount);
}
async function listOrders() {
  const result = await db.query(
    `SELECT o.id, o.user_id, u.email, o.status, o.payment_method, o.payment_status, o.total_amount,
            o.shipping_name, o.shipping_address, o.created_at
     FROM orders o JOIN users u ON u.id=o.user_id ORDER BY o.created_at DESC`
  );
  return result.rows;
}
async function updateOrderStatus(id, status) {
  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");
    const current = await client.query("SELECT id, status FROM orders WHERE id=$1 FOR UPDATE", [id]);
    if (!current.rowCount) { await client.query("COMMIT"); return null; }
    const previousStatus = current.rows[0].status;
    const transitions = {
      pending: ["confirmed", "cancelled"],
      confirmed: ["processing", "cancelled"],
      processing: ["shipped", "cancelled"],
      shipped: ["delivered"],
      delivered: [],
      cancelled: []
    };
    if (previousStatus !== status && !transitions[previousStatus]?.includes(status)) {
      const error = new Error("That order status transition is not allowed."); error.status = 409; throw error;
    }
    if (status === "cancelled" && previousStatus !== "cancelled") {
      await client.query(
        `UPDATE products p SET stock_quantity = p.stock_quantity + item_totals.quantity, updated_at=NOW()
         FROM (SELECT product_id, SUM(quantity)::INTEGER AS quantity FROM order_items
               WHERE order_id=$1 AND product_id IS NOT NULL GROUP BY product_id) item_totals
         WHERE p.id=item_totals.product_id`, [id]
      );
    }
    const updated = await client.query(
      "UPDATE orders SET status=$2, updated_at=NOW() WHERE id=$1 RETURNING id, status, updated_at",
      [id, status]
    );
    await client.query("COMMIT");
    return updated.rows[0] || null;
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
}
async function markCashCollected(id) {
  const result = await db.query(
    `UPDATE orders SET payment_status='paid', updated_at=NOW()
     WHERE id=$1 AND payment_method='cash_on_delivery'
       AND payment_status='unpaid' AND status='delivered'
     RETURNING id, status, payment_method, payment_status, updated_at`, [id]
  );
  return result.rows[0] || null;
}
module.exports = { createProduct, updateProduct, deactivateProduct, listOrders, updateOrderStatus, markCashCollected };
