const db = require("../config/database");

async function answerShoppingQuestion(message) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    const error = new Error("The AI assistant is not configured. Add OPENAI_API_KEY to the server environment.");
    error.status = 503;
    throw error;
  }
  const products = await db.query(
    `SELECT id, name, description, price, category, stock_quantity
     FROM products WHERE is_active = TRUE ORDER BY name LIMIT 40`
  );
  const catalog = products.rows.map((p) => ({
    id: p.id, name: p.name, description: p.description || "",
    price_inr: Number(p.price), category: p.category,
    in_stock: Number(p.stock_quantity) > 0
  }));
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-6-luna",
      instructions: [
        "You are Northstar Market's helpful shopping assistant.",
        "Use only the supplied catalog for products, availability, prices, and features.",
        "Never invent products, stock, discounts, shipping promises, policies, or order details.",
        "If the catalog does not answer a question, say so clearly.",
        "Never request passwords, card details, UPI PINs, or secret credentials.",
        "Do not claim to place orders, modify accounts, or process payments.",
        "Be concise, useful, and friendly. Prices are in Indian rupees."
      ].join(" "),
      input: "CURRENT PRODUCT CATALOG (authoritative data):\n" + JSON.stringify(catalog) +
        "\n\nCUSTOMER MESSAGE:\n" + message,
      max_output_tokens: 450
    })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error("OpenAI Responses API error:", result.error?.code || response.status);
    const error = new Error("The shopping assistant is temporarily unavailable.");
    error.status = 502;
    throw error;
  }
  const answer = Array.isArray(result.output)
    ? result.output.flatMap((item) => Array.isArray(item.content) ? item.content : [])
      .filter((part) => part.type === "output_text" && typeof part.text === "string")
      .map((part) => part.text).join("\\n").trim()
    : "";
  if (!answer) {
    const error = new Error("The shopping assistant returned an empty response. Please try again.");
    error.status = 502;
    throw error;
  }
  return answer;
}
module.exports = { answerShoppingQuestion };
