# AI assistant and Cash on Delivery

## AI shopping assistant
- Authenticated endpoint: `POST /api/ai/assistant`
- JSON body: `{ "message": "Help me find a travel backpack" }`
- Uses the OpenAI Responses API from the Express server.
- The model receives a limited snapshot of active products. It cannot run SQL or initiate orders/payments.
- Configure `OPENAI_API_KEY` and optionally `OPENAI_MODEL` in the backend environment.
- Keep the OpenAI API key on the server; never expose it in browser JavaScript.

## Cash on Delivery
- No payment gateway or provider account is required.
- Authenticated checkout endpoint: `POST /api/orders`
- JSON body: `{ "shippingName": "Customer name", "shippingAddress": "Full delivery address" }`
- The server calculates the total from the database, validates product availability, creates the order, decreases stock and clears the cart in one database transaction.
- New orders use `payment_method = 'cash_on_delivery'` and `payment_status = 'unpaid'`.
- Customers pay the delivery amount in cash when the order arrives.
- Admins can update order fulfilment status using `PATCH /api/admin/orders/:id/status`.
- After an order is marked `delivered` and cash is physically collected, an admin can record collection using `PATCH /api/admin/orders/:id/cash-collected` with an empty JSON body. This changes the payment status to `paid`.
- The admin endpoints require an authenticated admin account.

## Supabase migration
Apply `database/migrations/20261214_add_cod_payment_method.sql` in the Supabase SQL Editor before using COD checkout on an existing database. Fresh databases should use the updated `database/schema.sql`.

## Operational notes
- Verify delivery addresses and stock before confirming fulfilment.
- A cancelled order currently requires an explicit inventory-restock workflow before production use.
- Add rate limiting, HTTPS, production CORS, monitoring, audit logging and appropriate database privileges before public launch.
- Never commit database connection strings, JWT secrets or OpenAI API keys.
