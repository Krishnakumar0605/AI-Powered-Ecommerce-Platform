const db = require("../config/database");

async function getOrCreateCart(userId) {
  const result = await db.query(
    "INSERT INTO carts (user_id) VALUES ($1) ON CONFLICT (user_id) DO UPDATE SET updated_at = NOW() RETURNING id",
    [userId]
  );
  return result.rows[0].id;
}

async function getCart(userId) {
  const cartId = await getOrCreateCart(userId);
  const result = await db.query(
    `SELECT ci.product_id, ci.quantity, p.name, p.description, p.price,
            p.image_url, p.category, p.stock_quantity,
            (p.price * ci.quantity)::NUMERIC(12,2) AS line_total
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     WHERE ci.cart_id = $1
     ORDER BY ci.id`,
    [cartId]
  );
  const items = result.rows;
  const total = items.reduce((sum, item) => sum + Number(item.line_total), 0);
  return { items, itemCount: items.reduce((sum, item) => sum + item.quantity, 0), subtotal: total.toFixed(2) };
}

async function addItem(userId, productId, quantity) {
  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");
    const productResult = await client.query(
      "SELECT id, stock_quantity, is_active FROM products WHERE id = $1 FOR UPDATE",
      [productId]
    );
    const product = productResult.rows[0];
    if (!product || !product.is_active) {
      const error = new Error("Product not found.");
      error.status = 404;
      throw error;
    }
    const cartId = await getOrCreateCartWithClient(client, userId);
    const existingResult = await client.query(
      "SELECT quantity FROM cart_items WHERE cart_id = $1 AND product_id = $2",
      [cartId, productId]
    );
    const nextQuantity = (existingResult.rows[0]?.quantity || 0) + quantity;
    if (nextQuantity > product.stock_quantity) {
      const error = new Error("Requested quantity exceeds available stock.");
      error.status = 409;
      throw error;
    }
    await client.query(
      `INSERT INTO cart_items (cart_id, product_id, quantity)
       VALUES ($1, $2, $3)
       ON CONFLICT (cart_id, product_id) DO UPDATE SET quantity = EXCLUDED.quantity`,
      [cartId, productId, nextQuantity]
    );
    await client.query("UPDATE carts SET updated_at = NOW() WHERE id = $1", [cartId]);
    await client.query("COMMIT");
    return getCart(userId);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function getOrCreateCartWithClient(client, userId) {
  const result = await client.query(
    "INSERT INTO carts (user_id) VALUES ($1) ON CONFLICT (user_id) DO UPDATE SET updated_at = NOW() RETURNING id",
    [userId]
  );
  return result.rows[0].id;
}

async function updateItem(userId, productId, quantity) {
  const cartId = await getOrCreateCart(userId);
  if (quantity === 0) {
    await db.query("DELETE FROM cart_items WHERE cart_id = $1 AND product_id = $2", [cartId, productId]);
    return getCart(userId);
  }
  const productResult = await db.query(
    "SELECT stock_quantity, is_active FROM products WHERE id = $1",
    [productId]
  );
  const product = productResult.rows[0];
  if (!product || !product.is_active) {
    const error = new Error("Product not found.");
    error.status = 404;
    throw error;
  }
  if (quantity > product.stock_quantity) {
    const error = new Error("Requested quantity exceeds available stock.");
    error.status = 409;
    throw error;
  }
  const result = await db.query(
    "UPDATE cart_items SET quantity = $3 WHERE cart_id = $1 AND product_id = $2 RETURNING id",
    [cartId, productId, quantity]
  );
  if (!result.rowCount) {
    const error = new Error("Cart item not found.");
    error.status = 404;
    throw error;
  }
  await db.query("UPDATE carts SET updated_at = NOW() WHERE id = $1", [cartId]);
  return getCart(userId);
}

async function removeItem(userId, productId) {
  const cartId = await getOrCreateCart(userId);
  const result = await db.query(
    "DELETE FROM cart_items WHERE cart_id = $1 AND product_id = $2",
    [cartId, productId]
  );
  if (!result.rowCount) {
    const error = new Error("Cart item not found.");
    error.status = 404;
    throw error;
  }
  await db.query("UPDATE carts SET updated_at = NOW() WHERE id = $1", [cartId]);
  return getCart(userId);
}

async function clearCart(userId) {
  const cartId = await getOrCreateCart(userId);
  await db.query("DELETE FROM cart_items WHERE cart_id = $1", [cartId]);
  await db.query("UPDATE carts SET updated_at = NOW() WHERE id = $1", [cartId]);
  return getCart(userId);
}

module.exports = { getCart, addItem, updateItem, removeItem, clearCart };
