const { Pool } = require("pg");

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing. Add your Supabase Postgres connection string to .env.");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Supabase Postgres connections use TLS. For strict certificate
  // verification in production, configure the Supabase CA certificate.
  ssl: { rejectUnauthorized: false },
  max: 10,
  connectionTimeoutMillis: 10000
});

pool.on("error", (error) => console.error("PostgreSQL pool error:", error.message));

module.exports = {
  query: (sql, params) => pool.query(sql, params),
  pool
};
