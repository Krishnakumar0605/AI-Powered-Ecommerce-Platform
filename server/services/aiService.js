const OpenAI = require("openai");
const db = require("../config/database");

const client = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;
const model = process.env.OPENAI_MODEL || "gpt-5.5";

async function answerShoppingQuestion(message) {
  if (!client) {
    const error = new Error("The AI assistant is not configured. Add OPENAI_API_KEY to the server environment.");
    error.status = 503;
    throw error;
  }
  const products = await db.query(
    `SELECT id, name, description, price, category, stock_quantity
     FROM products WHERE is_active = TRUE ORDER BY name LIMIT 40`
  );
  const catalog = products.rows.map((p) => ({
    id: p.id, name: p.name, description: p.description,
    price_inr: p.price, category: p.category, in_stock: p.stock_quantity > 0
  }));
  const response = await client.responses.create({
    model,
    instructions: [
      "You are Northstar Market's helpful shopping assistant.",
      "Use only the supplied catalog when discussing product availability, prices, and product features.",
      "Never invent products, stock, discounts, shipping promises, policies, or order details.",
      "If the catalog does not answer a question, say so clearly.",
      "Do not request passwords, card details, UPI PINs, or secret credentials.",
      "Be concise, useful, and friendly. Prices are in Indian rupees."
    ].join(" "),
    input: "CURRENT PRODUCT CATALOG (authoritative data):\n" + JSON.stringify(catalog) +
      "\n\nCUSTOMER MESSAGE:\n" + message
  });
  return response.output_text || "I couldn't prepare an answer just now. Please try again.";
}

module.exports = { answerShoppingQuestion };
