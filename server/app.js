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

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:3000" }));
app.use(express.json({ limit: "100kb" }));
app.get("/api/health", (req, res) => res.json({ status: "ok", service: "ecommerce-api" }));
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/products", require("./routes/productRoutes"));
app.use("/api", (req, res) => res.status(404).json({ message: "API route not found." }));
app.use(express.static(path.join(__dirname, "../client")));
app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  return res.status(500).json({
    message: process.env.NODE_ENV === "production" ? "Unexpected server error." : error.message
  });
});
app.listen(port, "0.0.0.0", () => console.log("Server listening on port " + port));
module.exports = app;
