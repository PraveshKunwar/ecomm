# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Backend: three services, three Postgres instances, Redis (needs root .env)
docker compose up --build
docker compose up -d --build orders-service   # required after code changes: source is baked into the image, no reload

# Frontend
cd frontend
npm install
npm run dev            # http://localhost:3000
npm run build
npm run lint
npx tsc --noEmit       # type check

# Demo catalog with images (services must be running). Re-runnable;
# --replace also soft-deletes every product not in the catalog.
python3 scripts/seed_products.py
```

There is no test suite or test runner for either the backend or the frontend.

To run a service outside Docker, start it from its `app/` directory (imports are flat: `from core.config import ...`) with the variables exported, e.g. `cd products-service/app && uvicorn main:app --reload --port 8002`. All three services share the root `requirements.txt` (venv in `.venv`).

## Architecture

| Service | Port | Owns | DB URL variable inside the service |
|---|---|---|---|
| `auth-service` | 8000 | users, JWT issue/refresh | `DATABASE_CONNECTION` |
| `orders-service` | 8001 | carts, orders, mock payments | `DATABASE_URL` |
| `products-service` | 8002 | products, categories, inventory, image uploads | `DATABASE_CONNECTION` |

Each is a FastAPI app laid out as `app/{main.py, core/, routers/, models.py, schemas.py, dependencies.py}`. Each has its own database, so cross-service references (`user_id`, `product_id`) are bare UUIDs with no foreign keys. Without a DB URL a service silently falls back to a local SQLite `test.db`.

`.env` uses per-service names (`ORDERS_DATABASE_CONNECTION` etc.) that `docker-compose.yml` maps to the names above. A new env var reaches a container only if it is also listed in the compose file.

**Schema.** No migrations. Tables are created with `create_all()` at startup only when `DEBUG=true`, and it does not alter existing tables. Indexes for orders and products are raw SQL in `INDEX_STATEMENTS` in each `main.py`.

**Auth across services.** All services share `JWT_SECRET` and decode tokens locally. The access token carries `sub`, `type` and `is_admin`; products and orders trust those claims, so a role change applies at the next login or refresh. Catalog writes use `require_admin`. There is no API to grant admin: set `users.is_admin` in the auth database (`docker exec postgres-auth psql -U postgres -d auth_db`). Inventory reserve/release and `GET /carts/{id}` require no auth.

**Checkout** (`orders-service/app/routers/orders.py`) is the main cross-service flow:
1. Load the cart, then release the DB connection before outbound HTTP so the pool is not exhausted under load.
2. Price items from products-service (503 if that fails).
3. Reserve stock item by item; on failure, release every attempted item (best effort, failures are logged).
4. Write the order and items and empty the cart in one commit; release reservations if it fails.

Calls go through `orders-service/app/services/http_client.py`, which retries transport errors and 5xx responses (`ENABLE_HTTP_RETRY`). Cancelling an order (`PATCH` status `cancelled`) releases its stock. Checkout does not invoke payment.

**Inventory.** Available stock is `stock_quantity - reserved_quantity`. Reserve uses a single conditional `UPDATE` to prevent overselling. Reserve/release are idempotent per `(order_id, product_id)` through the `inventory_reservations` table, so retries are safe; keep it that way.

**Testing toggles** that deliberately break behaviour, not to be "fixed" or removed:
- `ATOMIC_INVENTORY=false`: racy read-modify-write reserve path, with an intentional `sleep`
- `FAILURE_INJECTION_RATE`: random 500s on `/products/` and `/inventory/` (`products-service/app/middleware/`)
- `WEB_CONCURRENCY`: products-service uvicorn workers

## Frontend

Next.js 16 App Router, React 19, Tailwind 4, shadcn/Radix. Theme colors are CSS variables in `app/globals.css`, exposed through `@theme` (there is no `tailwind.config.ts`); use those tokens rather than fixed colors so light and dark both work. Pages are in `frontend/app/`, everything else in `frontend/src/`; the `@/` alias maps to `frontend/`, so imports look like `@/src/...`.

Data flows pages → `src/hooks/` → `src/services/*.api.ts` → one axios instance per backend (`api.client.ts`), which attaches the token from `localStorage` and redirects to `/login` on 401. The cart ID is generated client-side and kept in `localStorage`.

- Service base URLs (`src/utils/constants.ts`) are set only when `NODE_ENV` is `development`; production builds get empty strings.
- Frontend types do not always match the backend: login/register return tokens without `user`, and product list endpoints return a plain array. Check the FastAPI schema before trusting a TypeScript type.
- Product image URLs are relative (`/uploads/...`) and need the products base URL prefixed.

## Other docs

`ARCHITECTURE.md` is a detailed local audit (gitignored, like `spec.md`). Parts of its bug list are out of date, so confirm against the code. `spec.md` describes intended features, not what exists.
