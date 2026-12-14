# OpenAI and Razorpay setup

## OpenAI shopping assistant
- Authenticated endpoint: `POST /api/ai/assistant`
- JSON body: `{ "message": "Help me find a travel backpack" }`
- Uses the OpenAI Responses API from the Express server.
- The model receives only a limited catalog snapshot of active products. It cannot run SQL or initiate orders/payments.
- Configure `OPENAI_API_KEY` and optionally `OPENAI_MODEL` in the backend environment. Never expose the API key in browser JavaScript.

## Razorpay checkout
1. Apply `database/migrations/20261214_add_payment_columns.sql` in the Supabase SQL Editor.
2. Configure `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` as backend environment variables. Start with Razorpay Test Mode and enable automatic payment capture in the Razorpay dashboard.
3. Configure the webhook URL as `https://YOUR_API_HOST/api/payments/webhook` and subscribe to `payment.captured`.
4. The browser calls `POST /api/payments/checkout` with `shippingName` and `shippingAddress`. The server calculates the total from the database and creates a Razorpay order.
5. Razorpay Checkout returns `razorpay_order_id`, `razorpay_payment_id`, and `razorpay_signature`. Send these to `POST /api/payments/verify` as `orderId`, `paymentId`, and `signature`.
6. The server verifies the HMAC and checks the payment directly with Razorpay before marking the order paid. The webhook handles asynchronous captured-payment events. Individual failed attempts do not release stock because Razorpay Checkout may allow another attempt against the same order.

The browser must not mark an order paid. Never accept an amount from the browser. Do not use live keys until Test Mode flows and webhook delivery are verified.

## Operational notes
- Checkout temporarily reserves/decrements inventory before payment. An individual `payment.failed` event is deliberately not treated as final because another attempt may succeed. A scheduled expiry/reconciliation job to release stock from abandoned unpaid orders is still required before production.
- Reconcile captured payments, refunds and disputes against Razorpay reports.
- Add rate limiting, idempotency, payment expiry, refund workflows, monitoring, HTTPS and production CORS before launch.
- Do not expose database connection strings, JWT secrets, OpenAI keys, or Razorpay secrets in client code or Git.
