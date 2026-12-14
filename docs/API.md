# API guide

Base URL: `http://localhost:3000`

All request bodies use JSON. Protected endpoints require
`Authorization: Bearer <access-token>`. Obtain a token from registration or login.
Never commit `.env`, share access tokens, or expose the Supabase database password.

## Authentication

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | No | Create a customer account |
| POST | `/api/auth/login` | No | Sign in and receive a JWT |
| GET | `/api/auth/me` | Yes | Read token identity |

Register body: `{ "name": "A Customer", "email": "customer@example.com", "password": "at-least-8-characters" }`

Login body: `{ "email": "customer@example.com", "password": "..." }`

## Products

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/api/products` | No | List active products |
| GET | `/api/products/:id` | No | Read one active product |

Optional list filters: `?search=journal&category=Stationery`.

## Cart

All cart endpoints require customer authentication. The cart belongs to the token's user; clients cannot supply another user ID.

| Method | Endpoint | Body | Purpose |
|---|---|---|---|
| GET | `/api/cart` | — | Read current cart |
| POST | `/api/cart/items` | `{ "productId": 1, "quantity": 1 }` | Add quantity |
| PUT | `/api/cart/items/:productId` | `{ "quantity": 2 }` | Set quantity; zero removes |
| DELETE | `/api/cart/items/:productId` | — | Remove item |
| DELETE | `/api/cart` | — | Clear cart |

Quantities are limited to 1–99 and checked against current stock.

## Orders

All order endpoints require customer authentication.

| Method | Endpoint | Body | Purpose |
|---|---|---|---|
| POST | `/api/orders/checkout` | `{ "shippingName": "A Customer", "shippingAddress": "Full delivery address..." }` | Place order from current cart |
| GET | `/api/orders` | — | List own orders |
| GET | `/api/orders/:id` | — | Read one own order |

Checkout rechecks stock in a database transaction, records item-name and price snapshots,
decrements inventory and empties the cart. This project does not yet integrate a payment
gateway; an order is created without collecting payment.

## Admin

Admin endpoints require a valid JWT whose role is `admin`.

| Method | Endpoint | Body | Purpose |
|---|---|---|---|
| POST | `/api/admin/products` | Product JSON | Create product |
| PUT | `/api/admin/products/:id` | Product JSON | Replace editable product fields |
| DELETE | `/api/admin/products/:id` | — | Deactivate product (soft delete) |
| GET | `/api/admin/orders` | — | List all orders |
| PATCH | `/api/admin/orders/:id/status` | `{ "status": "processing" }` | Change order status |

Product JSON: `{ "name": "Desk Tray", "description": "A useful tray", "price": 549, "imageUrl": "https://example.com/image.jpg", "category": "Home", "stockQuantity": 12 }`

Allowed order statuses: `pending`, `confirmed`, `processing`, `shipped`, `delivered`, `cancelled`.

Do not add a public endpoint that lets a user promote themselves to admin. Assign the role
through a trusted database administrator process only.

## Health

`GET /api/health` returns the API health status.

## Important deployment work still required

- Configure and test Supabase RLS policies and least-privilege database access.
- Add payment-provider integration and verified payment webhooks before accepting real payments.
- Add automated integration tests, rate limiting, production secrets management and monitoring.
- Connect a real LLM provider for generative assistant responses. The current Python AI service
  is only a scaffold and does not call a model.
- Configure deployment URLs, HTTPS, CORS and production database TLS verification.
