# SteamONN — Discover. Play. Collect.

SteamONN is a Steam-inspired digital game marketplace built as a university relational database project. It uses a PostgreSQL database, an Express REST API, and a React storefront. The project is a classroom demo: checkout creates an order and library entitlement, but it does not charge real money.

## Live demo

[Open SteamONN on Vercel](https://steamonn.vercel.app)

## Features

- Browse a database-backed catalog, search by title/developer, filter by genre, price, or sale, and sort results.
- Register, sign in/out, and switch between demo accounts.
- Maintain a per-user cart and wishlist; simulated checkout is one PostgreSQL transaction.
- View purchased games and order history; write, edit, and delete reviews after purchase.
- Admin-only dashboard and catalog/genre CRUD, with user and order inspection.
- Responsive black-and-gold storefront, hover-expanding navigation, game details, user profile, and seed data for 22 games.

## Technology

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, Lucide React, Axios |
| Backend | Node.js 20+, Express 5, JWT, bcryptjs |
| Database | PostgreSQL 16, `pg` connection pool |
| Hosted database | Neon PostgreSQL through Vercel Marketplace |
| Local database | Docker Compose or embedded PGlite |

## Repository layout

```text
backend/src/       Express app, auth middleware, REST routes, DB init and seed
database/          PostgreSQL schema and ERD
frontend/src/      React app, reusable components, pages, auth context
docs/              Project report, API reference, verification checklist
docker-compose.yml Local PostgreSQL service
```

## Recreate the project locally

### Requirements

- Node.js 20.19+ (Node 22 LTS recommended)
- npm 10+
- Docker Desktop (optional, for PostgreSQL 16) or use the included embedded PostgreSQL demo runtime

### 1. Install and configure

```bash
git clone https://github.com/abhishekgodseO17/SteamONN.git
cd SteamONN
npm install
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`. Set a private random `JWT_SECRET` in `.env`; never commit `.env`. For Docker, also set `POSTGRES_PASSWORD` and a matching `DATABASE_URL` in `.env`. For local demo accounts, set your own `DEMO_PASSWORD` in `.env` and the same value as `VITE_DEMO_PASSWORD` in `frontend/.env.local`. Never commit either file.

### 2. Start the app with the no-install local database

This starts an embedded PostgreSQL engine with persistent files in `data/gameonn-pglite/`, initializes the schema and demo records, then starts the API and frontend:

```bash
npm run dev:local
```

The embedded database is for local coursework/demo use. For a standard PostgreSQL 16 server, use the Docker option below.

### Database name

The PostgreSQL database name for fresh Docker setups is `GameONN`. The database role remains `gamevault` so existing credentials continue to work. If you already initialized a Docker database as `gamevault`, changing `POSTGRES_DB` alone does not rename it because PostgreSQL keeps the existing volume. Stop the API and disconnect DBeaver from that database, connect DBeaver to the maintenance database named `postgres`, and run:

```sql
ALTER DATABASE gamevault RENAME TO "GameONN";
```

Then update `POSTGRES_DB=GameONN` and change the database segment at the end of `DATABASE_URL` to `/GameONN`, preserving the existing host, username, password, and query options. Reconnect DBeaver to database `GameONN`. The `data/gameonn-pglite/` directory is the persistent local demo database path.

The Vercel deployment uses Neon-provisioned `DATABASE_URL` secrets. The app continues to use that existing connection; changing local Docker defaults does not create or switch Vercel to a new database. Leave the integration-generated Vercel variables intact unless the Neon database itself is renamed and its connection URLs are regenerated.

### Standard PostgreSQL 16 setup with Docker

```bash
docker compose up -d postgres
npm run db:init
npm run dev
```

`db:init` applies `database/schema.sql`, then inserts demo accounts, genres, 22 games, a sample purchase/order, wishlist entries, and reviews. It is safe to run again for the same development database.

- Storefront: <http://localhost:5173>
- REST API: <http://localhost:4000/api>
- Health check: <http://localhost:4000/api/health>

You can also run frontend and API separately with `npm run dev:web` and `npm run dev:api`.

### Demo accounts

| Role | Username | Password |
|---|---|---|
| Player | `gamer` | Your local `DEMO_PASSWORD` |
| Administrator | `admin` | Your local `DEMO_PASSWORD` |

These local demo accounts are created only when `DEMO_PASSWORD` is set. Hosted deployments seed the catalog but do not create shared player or administrator accounts; visitors can register their own accounts.

### Administrator sign-in

The sidebar includes an **Administrator login** entry at `/admin/login`. This uses a separate API sign-in that rejects player accounts; administrator features remain protected by role checks. For the hosted Vercel deployment, configure `STEAMONN_ADMIN_USERNAME`, `STEAMONN_ADMIN_EMAIL`, and `STEAMONN_ADMIN_PASSWORD` as sensitive Production environment variables. On first API request, SteamONN creates or refreshes that administrator account in the linked PostgreSQL database. Never put production credentials in source control. After sign-in, the admin tools are at `/admin`.

## Database design

The schema is in [`database/schema.sql`](database/schema.sql); the entity relationship diagram and normalization notes are in [`database/erd.md`](database/erd.md). The design separates users, games, developers, publishers, genres, and transaction records. Many-to-many relationships use junction tables (`game_genres`, `order_items`); user-specific cart, library, wishlist, and reviews reference both the user and game. Foreign keys, uniqueness, checks, indexes, and a review-ownership trigger enforce core rules in PostgreSQL.

## API reference

See [`docs/API.md`](docs/API.md) for routes, auth requirements, and example request shapes. The API is mounted at `/api`; authenticated requests use `Authorization: Bearer <token>`.

## Report and verification

- [`docs/SteamONN_Project_Report.pdf`](docs/SteamONN_Project_Report.pdf): formatted six-page project report with ER diagram and normalization appendices.
- [`docs/project-report.md`](docs/project-report.md): editable Markdown version of the report.
- [`docs/verification-checklist.md`](docs/verification-checklist.md): feature-by-feature manual verification record.
- [`docs/presentation.html`](docs/presentation.html): a short, browser-based black-and-gold class presentation (arrow keys or on-screen controls).
- [`docs/screenshots/steamonn-storefront.jpg`](docs/screenshots/steamonn-storefront.jpg): supplied SteamONN storefront capture. It shows zero games because the hosted catalog was failing when captured; take fresh seeded local screenshots for game details, checkout, reviews, admin, and mobile views.

## Troubleshooting

- **API says database unavailable:** for the quick path run `npm run dev:local`; for Docker, ensure Docker Desktop is running, then run `docker compose up -d postgres` and `npm run db:init`.
- **Port already in use:** change `PORT` in `.env` or stop the process using port 4000/5173.
- **No catalog rows:** run `npm run db:init` after the database is available.
- **Game images fail:** cover art uses public Steam CDN artwork; the UI displays a branded fallback if a remote image cannot load.
- **Windows script policy:** use `npm.cmd` in PowerShell if `npm` is blocked by local script policy.

## Academic demonstration

Suggested 5-minute flow: explain the ERD and one-to-many/many-to-many relationships; sign in as `gamer`; search and wishlist a game; add it to cart and check out; show the generated order and library row; submit a review; then switch to `admin` and demonstrate catalog and genre CRUD. No payment is collected.
