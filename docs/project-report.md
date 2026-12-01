# GameVault Project Report

**Project:** GameVault — A Steam-Inspired Digital Game Marketplace  
**Course focus:** Relational database systems and full-stack application development  
**Prepared:** November 2026

## 1. Introduction and objectives

GameVault is a teaching-scale digital game marketplace. It demonstrates how a relational database supports a real application workflow, from catalog search through purchase records and a personal game library. The objective is to connect a modern frontend to a REST API and PostgreSQL, while keeping the data model and transaction rules understandable in a classroom presentation.

## 2. System overview

The application is split into a React single-page frontend, an Express API, and PostgreSQL. The frontend requests all dynamic catalog and account data from the API. Express validates input, checks JWT identity and role, and runs parameterized SQL through `pg`. PostgreSQL owns the schema, constraints, indexes, review-ownership trigger, and purchase records. Checkout is simulated and does not contact a payment provider.

## 3. Functional requirements

1. Browse, search, filter, sort, and inspect game catalog records.
2. Register and authenticate users with hashed passwords and JWT sessions.
3. Keep each user's cart, wishlist, library, profile, reviews, and order history separate.
4. Convert cart items into an order and library entitlements atomically.
5. Allow an owner of a game to create, update, or remove a review.
6. Allow an administrator to manage games and genres and inspect users/orders.

## 4. Technology stack

| Concern | Selection |
|---|---|
| Language | JavaScript (ES modules), SQL |
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, Lucide React, Axios |
| Backend | Node.js 20+, Express 5, JWT, bcryptjs |
| Database | PostgreSQL 16 |
| Local service | Docker Compose |
| Version control | Git / GitHub |

## 5. Database design and relationships

The schema contains 13 tables: `users`, `developers`, `publishers`, `games`, `genres`, `game_genres`, `game_media`, `cart_items`, `orders`, `order_items`, `user_library`, `wishlist`, and `reviews`. Their primary and foreign keys are shown in [`erd.md`](../database/erd.md). Developers and publishers have one-to-many relationships with games. Games and genres use a many-to-many junction table. Users connect to their shopping and ownership records through explicit relation tables.

### Normalization

The schema is designed for Third Normal Form. Descriptive facts are held with their entities, and catalog names are not redundantly copied into game rows. Many-to-many relationships are resolved into junction tables. Each order item stores its purchase-time price so historical totals remain meaningful after catalog price changes. Average rating and review count are derived from reviews instead of duplicated in the game table.

### Integrity and transaction design

Foreign keys protect relationships; uniqueness constraints prevent duplicate memberships and accounts; check constraints limit rating, role, price, status, and discount values. The API uses parameterized SQL. Checkout runs in a database transaction: it locks a user's cart rows, validates ownership, inserts the order and order items, grants library access, removes matching wishlist entries, clears the cart, then commits. Any error rolls the operation back.

## 6. CRUD and API architecture

The `/api` REST layer provides account registration/login, public game and genre reads, user cart/order/library/wishlist/review/profile routes, and admin-protected catalog/genre mutations. JWT middleware authenticates the user; a second middleware checks the admin role. Review mutation checks user ownership, and a PostgreSQL trigger independently prevents reviews for unowned games. Route details and payload examples are in [`API.md`](API.md).

## 7. Frontend

The responsive interface includes a store, game detail and review view, sign-in/register forms, cart, checkout confirmation, library, wishlist, order history, profile editor, and admin studio. Shared navigation and game cards reduce repetition. A dark navy interface with cyan and purple accents supports the GameVault brand identity without copying Steam's logo or exact page layout.

## 8. Setup and demonstration

Follow the root [`README.md`](../README.md) to install dependencies, start PostgreSQL, initialize schema and seed records, then run the frontend and API on localhost. Demo player and admin credentials are provided there. A recommended class demonstration is included at the end of the README.

## 9. Screenshots

Capture the running application after database initialization and save PNG files under `docs/screenshots/`:

1. `store.png` — featured storefront and catalog cards.
2. `game-details.png` — game detail and reviews.
3. `account-library.png` — signed-in library or wishlist.
4. `admin-studio.png` — admin dashboard/catalog management.

Add those captures to this report before final submission. They are intentionally taken from the running project so they document the actual implementation rather than mockups.

## 10. Challenges and solutions

- **User-specific data:** cart, library, wishlist, orders, and reviews are keyed to the authenticated user and guarded by ownership checks.
- **Reliable checkout:** order creation and entitlements use a transaction so partial purchase records are not left behind.
- **Normalized catalog:** developers, publishers, and genres are separate entities to reduce update anomalies.
- **Database availability:** Docker Compose provides a repeatable PostgreSQL service; `.env.example` documents configuration.

## 11. Verification status and limitations

The verification checklist records what is implemented and what has been executed. In the current development environment, PostgreSQL/Docker availability must be checked before database-backed end-to-end verification. Checkout is simulated; the project has no real payment provider, external DRM, or production-grade deployment setup. The project is for educational demonstration.

## 12. Conclusion

GameVault demonstrates the path from a normalized relational schema to a working API and user-facing application. Its most useful database concepts are junction tables, foreign keys, unique/check constraints, derived aggregates, ownership validation, and a multi-step transaction. The local recreation guide and ERD make the implementation explainable and reproducible for a classroom submission.
