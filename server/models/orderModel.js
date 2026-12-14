const db = require("../config/database");

async function checkout(userId, shippingName, shippingAddress) {
  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");
    const cartResult = await client.query(
      "SELECT id FROM carts WHERE user_id = $1 FOR UPDATE",
      [userId]
    );
    if (!cartResult.rowCount) {
      const error = new Error("Your cart is empty.");
      error.status = 400;
      throw error;
    }
    const cartId = cartResult.rows[0].id;
    const itemsResult = await client.query(
      `SELECT ci.product_id, ci.quantity, p.name, p.price, p.stock_quantity, p.is_active
       FROM cart_items ci JOIN products p ON p.id = ci.product_id
       WHERE ci.cart_id = $1 FOR UPDATE OF p`,
      [cartId]
    );
    const items = itemsResult.rows;
    if (!items.length) {
      const error = new Error("Your cart is empty.");
      error.status = 400;
      throw error;
    }
    for (const item of items) {
      if (!item.is_active || item.quantity > item.stock_quantity) {
        const error = new Error("One or more cart items are unavailable or no longer in stock.");
        error.status = 409;
        throw error;
      }
    }
    const total = items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
    const orderResult = await client.query(
      "INSERT INTO orders (user_id, total_amount, shipping_name, shipping_address, payment_method, payment_status) VALUES ($1, $2, $3, $4, 'cash_on_delivery', 'unpaid') RETURNING id, status, total_amount, shipping_name, shipping_address, payment_method, payment_status, created_at",
      [userId, total.toFixed(2), shippingName, shippingAddress]
    );
    const order = orderResult.rows[0];
    for (const item of items) {
      await client.query(
        "INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES ($1, $2, $3, $4, $5)",
        [order.id, item.product_id, item.name, item.price, item.quantity]
      );
      await client.query(
        "UPDATE products SET stock_quantity = stock_quantity - $1, updated_at = NOW() WHERE id = $2",
        [item.quantity, item.product_id]
      );
    }
    await client.query("DELETE FROM cart_items WHERE cart_id = $1", [cartId]);
    await client.query("UPDATE carts SET updated_at = NOW() WHERE id = $1", [cartId]);
    await client.query("COMMIT");
    return { ...order, items };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function listForUser(userId) {
  const result = await db.query(
    "SELECT id, status, payment_method, payment_status, total_amount, shipping_name, shipping_address, created_at FROM orders WHERE user_id = $1 ORDER BY created_at DESC",
    [userId]
  );
  return result.rows;
}

async function findForUser(userId, orderId) {
  const orderResult = await db.query(
    "SELECT id, status, payment_method, payment_status, total_amount, shipping_name, shipping_address, created_at FROM orders WHERE user_id = $1 AND id = $2",
    [userId, orderId]
  );
  if (!orderResult.rowCount) return null;
  const itemsResult = await db.query(
    "SELECT product_id, product_name, unit_price, quantity FROM order_items WHERE order_id = $1 ORDER BY id",
    [orderId]
  );
  return { ...orderResult.rows[0], items: itemsResult.rows };
}

module.exports = { checkout, listForUser, findForUser };
