# Architecture

The browser loads static assets from Express and calls the catalog API. Express controllers validate requests and use model modules for parameterized PostgreSQL queries. The Python FastAPI process is a separate internal AI service.

## Security boundaries
- Never expose database credentials or internal service keys in browser code.
- Never allow an AI model to execute arbitrary SQL or arbitrary functions.
- Enforce user ownership and admin authorization in the Node API.
- Do not allow public registration to choose the admin role.
- Use hosted/tokenized payment checkout; never store card numbers or CVVs.

## Planned slices
Product detail and pagination; auth UI; cart endpoints with stock checks and transactions; checkout/order snapshots; admin inventory tools; allow-listed AI tools; automated tests and deployment.
