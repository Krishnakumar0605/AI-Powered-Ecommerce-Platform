require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const path = require("path");

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("Set JWT_SECRET to a random value of at least 32 characters.");
}
const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: {
    directives: {
      scriptSrc: ["'self'", "https://checkout.razorpay.com"],
      frameSrc: ["'self'", "https://api.razorpay.com", "https://checkout.razorpay.com"],
      connectSrc: ["'self'", "https://api.razorpay.com", "https://checkout.razorpay.com"]
    }
  }
}));
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:3000" }));
// Razorpay sends a signed raw JSON payload. Keep this route before express.json().
app.post("/api/payments/webhook", express.raw({ type: "application/json", limit: "256kb" }),
  require("./controllers/paymentController").webhook);
app.use(express.json({ limit: "100kb" }));
app.get("/api/health", (req, res) => res.json({ status: "ok", service: "ecommerce-api" }));
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/products", require("./routes/productRoutes"));
app.use("/api/cart", require("./routes/cartRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));
app.use("/api/payments", require("./routes/paymentRoutes"));
app.use("/api/ai", require("./routes/aiRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api", (req, res) => res.status(404).json({ message: "API route not found." }));
app.use(express.static(path.join(__dirname, "../client")));
app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500 ? error.status : 500;
  return res.status(status).json({
    message: process.env.NODE_ENV === "production" && status === 500
      ? "Unexpected server error."
      : error.message
  });
});
app.listen(port, "0.0.0.0", () => console.log("Server listening on port " + port));
module.exports = app;
