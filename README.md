# AI-Powered E-commerce Platform

A full-stack project using HTML, CSS, Vanilla JavaScript, Node.js, Express, PostgreSQL and the OpenAI Responses API.

## Architecture
- client/: responsive browser storefront (no frontend build tools)
- server/: Express REST API, authentication and business logic
- database/: PostgreSQL schema and sample catalog data
- ai-service/: experimental FastAPI scaffold (not used by the running storefront; the active AI integration is in server/services/aiService.js)
- docs/: architecture and development notes

## Requirements
Node.js 20+, PostgreSQL 14+, Python 3.10+.

## Run locally
1. Create a PostgreSQL database named ai_ecommerce.
2. Copy .env.example to .env and set your database URL and a long random JWT_SECRET.
3. Run database/schema.sql, then database/seed.sql against that database.
4. Run npm install, then npm run dev.
5. Visit http://localhost:3000 and http://localhost:3000/api/health.

AI shopping assistant: configure `OPENAI_API_KEY` and `OPENAI_MODEL` in the Node server environment. The storefront calls the Express `/api/ai/assistant` endpoint. The separate `ai-service/` FastAPI folder is an experimental scaffold and is not required to run the application.

## Main endpoints
GET /api/health
GET /api/products
GET /api/products/:id
POST /api/auth/register
POST /api/auth/login
GET /api/cart
POST /api/cart/items
POST /api/orders (authenticated Cash on Delivery checkout)
GET /api/orders (authenticated order history)
POST /api/ai/assistant (authenticated AI shopping assistant)

## Checkout
The storefront uses Cash on Delivery. Customers place an order through `POST /api/orders`; the server validates stock, calculates the total from the database, creates the order and clears the cart transactionally. No payment gateway account is required. Apply `database/migrations/20261214_add_cod_payment_method.sql` to an existing Supabase database.

## Security
Never commit real secrets. Passwords are bcrypt-hashed and SQL uses parameters. Configure HTTPS, production CORS, input validation and monitoring before public deployment. The AI endpoint currently has a per-process in-memory limit of 10 requests per user per 10 minutes; use a shared store such as Redis for multi-instance deployments. AI tool calls will be allow-listed and authorized by the backend; the model must never receive arbitrary SQL access.

## Roadmap
Catalog UI/API → authentication → cart → checkout/orders → admin/inventory → AI assistant tools → tests/deployment.

MIT License.
