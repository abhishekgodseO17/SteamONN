# SteamONN Project Documentation

## A relational database game marketplace

SteamONN is a Steam-inspired digital game marketplace built to demonstrate how a relational database supports a real application. Players can browse a catalog, create an account, manage a cart and wishlist, complete a simulated checkout, and see purchased games in a library. The system combines a React frontend, an Express REST API, and a PostgreSQL database. This report explains the data model, application layers, main workflows, local recreation steps, and the project’s limits.

## Project goals and scope

The project focuses on database design and the connection between persistent data and user-facing features. It demonstrates CRUD operations, account-specific records, relationships between catalog and transaction data, and transactional updates across several tables. It is a classroom project. Checkout creates database records but does not collect payment or issue a real game license.

### Main features

- Browse 22 seeded games and filter by text, genre, price, sale status, or sort order.
- Register and sign in with a username or email address.
- Keep carts, wishlists, libraries, reviews, and order history attached to the signed-in user.
- Create an order and grant library access through one database transaction.
- Create, edit, and delete reviews for games a user owns.
- Give administrators create, read, update, and delete controls for games and genres.

## Language and technology

| Layer | Technologies |
|---|---|
| Languages | JavaScript with ES modules; SQL |
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, Axios, Lucide React |
| Backend | Node.js 20 or later, Express 5, JSON Web Tokens, bcryptjs, node-postgres (`pg`) |
| Relational database | PostgreSQL 16 |
| Local database options | Embedded PGlite for quick local setup, or PostgreSQL through Docker Compose |
| Hosted deployment | Vercel functions and Neon PostgreSQL |
| Source control | Git and GitHub |

The frontend sends JSON requests to the `/api` routes. Express validates requests, checks authentication and role permissions, and uses parameterized SQL. PostgreSQL stores the data and enforces relationships and data rules. The browser stores the JWT for the signed-in session.

## Database design

The schema has 13 tables. Each table represents an entity or relationship. Primary keys identify rows, and foreign keys connect related records.

| Table | Purpose and important relationships |
|---|---|
| `users` | Player and administrator accounts. Username and email are unique; the stored password is a bcrypt hash. |
| `developers` | Developer names referenced by games. |
| `publishers` | Publisher names referenced by games. |
| `games` | Catalog information, prices, discounts, release dates, and image references. Each game references one developer and one publisher. |
| `genres` | Unique genre names. |
| `game_genres` | Junction table for the many-to-many relationship between games and genres. Its composite primary key prevents duplicate links. |
| `game_media` | Additional image records for games. |
| `cart_items` | Games saved in each user's cart. The user and game form a composite primary key. |
| `orders` | Simulated purchases placed by users. |
| `order_items` | Games and purchase-time prices contained in an order. |
| `user_library` | Games owned by each user, optionally linked to the order item that granted ownership. |
| `wishlist` | Games saved by each user for later. A unique constraint prevents duplicate entries. |
| `reviews` | A user's rating and review for a game. One review is allowed per user/game pair. |

### Main relationships

- One developer can be associated with many games, and one publisher can publish many games.
- Games and genres form a many-to-many relationship through `game_genres`.
- Users connect to games in their carts, wishlists, and libraries through relationship tables.
- A user can place multiple orders. Each order has order items, and each order item references one game.
- Reviews connect users and games. A PostgreSQL trigger rejects a review unless the user owns the game.

### Normalization and integrity

The design targets Third Normal Form. Developer, publisher, and genre names live in their own tables instead of being repeated in each game record. Junction tables represent repeated relationships. Order items retain the price paid at checkout so an older order stays accurate if the catalog price changes. Review averages are calculated from `reviews` rather than copied into the `games` table.

Primary and foreign keys protect identity and referential integrity. `UNIQUE` constraints prevent duplicate accounts and relationships. `CHECK` constraints limit values such as prices, discount percentages, ratings, roles, and order statuses. Indexes support catalog and account queries. The review trigger applies the ownership rule inside PostgreSQL as well as in the API.

## Application architecture

### Frontend

The React single-page application contains the store, game details, login and registration, cart, checkout confirmation, library, wishlist, profile, order history, and administrator studio. React Router handles page navigation. Axios calls the `/api` routes. The responsive interface uses a black and gold color scheme.

### Backend

The Express API exposes public catalog routes, account routes, protected user routes, and administrator routes. JSON Web Tokens identify the signed-in user. Middleware checks the token and administrator role before protected actions. SQL statements use parameters for request data.

### Database and hosting

The same PostgreSQL schema supports local and hosted operation. `npm run dev:local` starts an embedded PGlite database, initializes the schema and seed data, and launches the local API and frontend. A Docker Compose configuration is available for a standard PostgreSQL service. The hosted version uses Vercel for application functions and Neon for PostgreSQL.

## API operations

The API base path is `/api`. Protected routes require `Authorization: Bearer <JWT>`.

| Area | Operations |
|---|---|
| Health | `GET /health` |
| Accounts | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Catalog | `GET /games`, `GET /games/:id`, and administrator game CRUD |
| Genres | `GET /genres` and administrator genre CRUD |
| Player data | Cart, wishlist, library, profile, reviews, and order history routes |
| Checkout | `POST /orders/checkout` creates the simulated purchase |
| Administration | Dashboard counts, user inspection, and order inspection |

The full route list and example payloads are in [`API.md`](API.md). The schema is in [`../database/schema.sql`](../database/schema.sql), and relationship notes are in [`../database/erd.md`](../database/erd.md).

## Checkout workflow

The checkout endpoint uses one PostgreSQL transaction so a purchase cannot be partially recorded:

1. Lock the signed-in user's cart rows and check that the user does not already own those games.
2. Create an order and its order items, including each purchase-time price.
3. Add the games to the user's library and remove matching wishlist entries.
4. Clear the cart and commit the transaction. If a step fails, roll back the changes.

No payment provider is connected. The checkout is for demonstrating transaction handling and related database writes.

## Local setup and recreation

### Requirements

- Node.js 20.19 or later.
- npm, or the package manager indicated by the lockfile.
- Docker Desktop only if using the Docker PostgreSQL option.

### Quick start

```bash
git clone https://github.com/abhishekgodseO17/SteamONN.git
cd SteamONN
npm install
npm run dev:local
```

Open the local storefront at `http://localhost:5173`. The local demo runtime prepares the schema and seed data. To use a normal PostgreSQL server instead, start the database with `docker compose up -d postgres`, configure `.env` from `.env.example`, run `npm run db:init`, and start the app with `npm run dev`.

Local demo accounts are created only when `DEMO_PASSWORD` is configured before database initialization. Set your own value in `.env`; do not commit secrets. Hosted users register their own accounts. The hosted project has no shared demo password.

## Class demonstration outline

1. Browse the catalog and open a game's detail page.
2. Sign in with a local demo account or register a player account.
3. Add a game to the cart and complete the simulated checkout.
4. Show the order and library entry created by the transaction.
5. If time permits, use an administrator account to create or edit a game or genre.

In the explanation, connect each screen to the tables it reads or changes. For checkout, identify `orders`, `order_items`, `user_library`, `cart_items`, and `wishlist`.

## Verification and limitations

The repository seed includes 22 games. In the current hosted check, the storefront shell loaded but the catalog displayed a deployment error and zero games. The login page and auth API were checked with synthetic invalid credentials, which returned a visible validation message; this confirms routing and error display, not a valid-account login. The verification checklist at [`verification-checklist.md`](verification-checklist.md) lists further manual checks for registration, CRUD, checkout, and role permissions.

The project simulates purchases and does not integrate with payment processing, DRM, or a commercial game distribution service. A valid account login and full transaction flow should be demonstrated with the class environment's configured database and account.

## UI screenshot evidence

One supplied storefront capture is saved at [`screenshots/steamonn-storefront.jpg`](screenshots/steamonn-storefront.jpg). The hosted catalog showed zero games at capture time, so this image documents the storefront layout only. Capture game details, order confirmation, reviews, admin editing, and mobile layout from the seeded local app for the final submission.

## Project links

- Live application: https://steamonn.vercel.app
- GitHub repository: https://github.com/abhishekgodseO17/SteamONN
- Database schema: [`../database/schema.sql`](../database/schema.sql)
- ERD and relationship notes: [`../database/erd.md`](../database/erd.md)
- API reference: [`API.md`](API.md)
