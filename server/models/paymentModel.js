const db = require("../config/database");

async function createPendingOrder(userId, shippingName, shippingAddress) {
  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");
    const cart = await client.query("SELECT id FROM carts WHERE user_id = $1 FOR UPDATE", [userId]);
    if (!cart.rowCount) { const error = new Error("Your cart is empty."); error.status = 400; throw error; }
    const cartId = cart.rows[0].id;
    const result = await client.query(
      `SELECT ci.product_id, ci.quantity, p.name, p.price, p.stock_quantity, p.is_active
       FROM cart_items ci JOIN products p ON p.id = ci.product_id
       WHERE ci.cart_id = $1 FOR UPDATE OF p`, [cartId]);
    if (!result.rowCount) { const error = new Error("Your cart is empty."); error.status = 400; throw error; }
    for (const item of result.rows) {
      if (!item.is_active || Number(item.quantity) > Number(item.stock_quantity)) {
        const error = new Error("One or more cart items are unavailable or out of stock."); error.status = 409; throw error;
      }
    }
    const total = result.rows.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);
    if (!Number.isFinite(total) || total <= 0) { const error = new Error("The order total is invalid."); error.status = 400; throw error; }
    const orderResult = await client.query(
      `INSERT INTO orders (user_id, total_amount, shipping_name, shipping_address, payment_status)
       VALUES ($1, $2, $3, $4, 'unpaid')
       RETURNING id, status, total_amount, shipping_name, shipping_address, created_at`,
      [userId, total.toFixed(2), shippingName, shippingAddress]);
    const order = orderResult.rows[0];
    for (const item of result.rows) {
      await client.query("INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES ($1, $2, $3, $4, $5)",
        [order.id, item.product_id, item.name, item.price, item.quantity]);
      await client.query("UPDATE products SET stock_quantity = stock_quantity - $1, updated_at = NOW() WHERE id = $2",
        [item.quantity, item.product_id]);
    }
    await client.query("DELETE FROM cart_items WHERE cart_id = $1", [cartId]);
    await client.query("UPDATE carts SET updated_at = NOW() WHERE id = $1", [cartId]);
    await client.query("COMMIT");
    return order;
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
}

async function attachGatewayOrder(orderId, userId, gatewayOrderId) {
  const result = await db.query(
    "UPDATE orders SET razorpay_order_id = $1, payment_status = 'created', updated_at = NOW() WHERE id = $2 AND user_id = $3 AND payment_status = 'unpaid' RETURNING id",
    [gatewayOrderId, orderId, userId]);
  if (!result.rowCount) { const error = new Error("Could not attach the payment order."); error.status = 409; throw error; }
}

async function findByGatewayOrder(gatewayOrderId, userId) {
  const values = [gatewayOrderId];
  let sql = "SELECT id, user_id, payment_status, total_amount FROM orders WHERE razorpay_order_id = $1";
  if (userId !== undefined) { values.push(userId); sql += " AND user_id = $2"; }
  const result = await db.query(sql, values);
  return result.rows[0] || null;
}

async function markPaid(orderId, paymentId) {
  const result = await db.query(
    `UPDATE orders SET payment_status = 'paid', razorpay_payment_id = $2,
       status = 'confirmed', paid_at = NOW(), updated_at = NOW()
     WHERE id = $1 AND payment_status = 'created'
     RETURNING id, status, payment_status, total_amount`, [orderId, paymentId]);
  if (result.rowCount) return result.rows[0];
  const existing = await db.query(
    "SELECT id, status, payment_status, total_amount FROM orders WHERE id = $1 AND payment_status = 'paid' AND razorpay_payment_id = $2",
    [orderId, paymentId]);
  if (existing.rowCount) return existing.rows[0];
  const error = new Error("Order could not be marked as paid. Check payment status with support."); error.status = 409; throw error;
}

async function markFailed(gatewayOrderId) {
  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query("SELECT id, payment_status FROM orders WHERE razorpay_order_id = $1 FOR UPDATE", [gatewayOrderId]);
    if (!found.rowCount || ["paid", "failed"].includes(found.rows[0].payment_status)) { await client.query("COMMIT"); return; }
    const orderId = found.rows[0].id;
    const items = await client.query("SELECT product_id, quantity FROM order_items WHERE order_id = $1 AND product_id IS NOT NULL", [orderId]);
    for (const item of items.rows) {
      await client.query("UPDATE products SET stock_quantity = stock_quantity + $1, updated_at = NOW() WHERE id = $2", [item.quantity, item.product_id]);
    }
    await client.query("UPDATE orders SET payment_status = 'failed', status = 'cancelled', updated_at = NOW() WHERE id = $1", [orderId]);
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
}

async function cancelPendingOrder(orderId, userId) {
  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query(
      "SELECT id, payment_status, razorpay_order_id FROM orders WHERE id = $1 AND user_id = $2 FOR UPDATE",
      [orderId, userId]
    );
    if (!found.rowCount || found.rows[0].payment_status !== "unpaid" || found.rows[0].razorpay_order_id) {
      await client.query("COMMIT"); return;
    }
    const items = await client.query("SELECT product_id, quantity FROM order_items WHERE order_id = $1 AND product_id IS NOT NULL", [orderId]);
    for (const item of items.rows) {
      await client.query("UPDATE products SET stock_quantity = stock_quantity + $1, updated_at = NOW() WHERE id = $2", [item.quantity, item.product_id]);
    }
    await client.query("UPDATE orders SET payment_status = 'failed', status = 'cancelled', updated_at = NOW() WHERE id = $1", [orderId]);
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
}

module.exports = { createPendingOrder, attachGatewayOrder, findByGatewayOrder, markPaid, markFailed, cancelPendingOrder };
