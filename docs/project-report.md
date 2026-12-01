# SteamONN Project Report

## Project information

| Field | Details |
|---|---|
| Student | Abhishek Godse |
| Student number | S00483418 |
| Project | SteamONN, a relational database game marketplace |
| Languages | JavaScript with ES modules, and SQL |
| Frameworks | React 19, Vite, Express 5 |
| Database | PostgreSQL 16; PGlite option for local demo |
| Prepared | December 1, 2026 |
| Repository | https://github.com/abhishekgodseO17/SteamONN |
| Live application | https://steamonn.vercel.app |

## 1. Project overview

SteamONN is a Steam-inspired digital game marketplace built to demonstrate how a relational database supports an interactive application. Players can browse the catalog, create an account, manage a cart and wishlist, complete a simulated checkout, and see purchased games in a personal library. Checkout writes database records but does not collect payment or issue a commercial game license.

### Main functions

- Browse the seeded catalog and search, filter, and sort games.
- Register and sign in with an account; player-specific data stays associated with the signed-in user.
- Add and remove cart or wishlist entries; view the library and order history.
- Review owned games and edit or remove a review.
- Use administrator-only controls for game and genre CRUD.
- Complete a simulated purchase that creates the order, order items, and library entitlements in one transaction.

### System flow

The React browser client sends JSON requests through Axios to the Express REST API. Express validates the request, checks JWT identity and role permissions, and uses parameterized SQL queries through pg. PostgreSQL stores the catalog, accounts, and user activity. The hosted configuration uses Vercel and Neon; local development can use embedded PGlite or PostgreSQL through Docker Compose.

## 2. Database design

The schema has 13 related tables. The complete SQL is in ../database/schema.sql; the complete ERD and relationship notes are in ../database/erd.md.

| Table | Keys and purpose |
|---|---|
| users | PK user_id; unique username and email; bcrypt password hash and account role. |
| developers | PK developer_id; unique developer names referenced by games. |
| publishers | PK publisher_id; unique publisher names referenced by games. |
| games | PK game_id; catalog information, price, discount, release date; FKs to developer and publisher. |
| genres | PK genre_id; unique genre names. |
| game_genres | Composite PK/FKs game_id and genre_id; resolves the many-to-many game/genre relationship. |
| game_media | PK media_id; FK game_id; additional image references and captions. |
| cart_items | Composite PK/FKs user_id and game_id; one cart entry per user/game. |
| orders | PK order_id; FK user_id; order total, status, and timestamp. |
| order_items | PK order_item_id; FKs to order and game; preserves the price paid at purchase. |
| user_library | PK library_id; FKs to user and game; optional link to the order item granting ownership. |
| wishlist | PK wishlist_id; FKs to user and game; unique user/game entry. |
| reviews | PK review_id; FKs to user and game; one rating and review per user/game pair. |

### Relationships and integrity

- One developer or publisher can be associated with many games. Games and genres use the game_genres junction table.
- Users can place multiple orders. Each order contains order items, which connect a purchase to catalog games. Purchase-time prices keep historical orders stable if catalog prices change.
- Cart, wishlist, library, and review records connect users to games. Keys and unique constraints prevent duplicate user/game entries.
- Foreign keys preserve referential integrity. CHECK constraints validate prices, discounts, roles, order statuses, and ratings.
- A database trigger prevents a user from reviewing a game that is not in their library. Indexes support catalog filtering and account history queries.

The schema targets Third Normal Form. Developers, publishers, and genres are stored once in dedicated tables; many-to-many relationships use junction tables. Review aggregates are computed from review rows instead of duplicating them in the game record.

## 3. Frontend and backend

The frontend is a React single-page application built with Vite, Tailwind CSS, React Router, Axios, and Lucide React. The responsive black-and-gold storefront includes a hover-expanding sidebar, store catalog, game detail page, authentication, cart, wishlist, library, profile, order history, and administrator studio.

The backend is a Node.js and Express REST API under /api. JSON Web Tokens identify signed-in users. Passwords are hashed with bcryptjs. Middleware protects account-specific and administrator operations. Request parameters are passed through parameterized SQL queries.

| Area | API operations |
|---|---|
| Accounts | Register, login, retrieve the current account. |
| Catalog | Read/search games; administrator create, read, update, and delete games and genres. |
| Player data | Read and change cart and wishlist; read library, profile, order history, and reviews. |
| Checkout | Create simulated order, order items, and library entries; clear cart transactionally. |
| Health | GET /api/health reports API and database status. |

See API.md for route details and request examples.

## Local recreation

Requirements: Node.js 20.19 or later and npm. Docker Desktop is optional if using the PostgreSQL service; the PGlite local demo option is included.

Run these commands from PowerShell or a terminal:

git clone https://github.com/abhishekgodseO17/SteamONN.git
cd SteamONN
npm install
npm run dev:local

Open http://localhost:5173. The quick-start runtime prepares the local schema and seed records. For standard PostgreSQL, copy .env.example to .env, set private credentials, start PostgreSQL with docker compose up -d postgres, initialize with npm run db:init, and launch the app with npm run dev.

## Verification and limitations

The repository contains seed data for 22 games and a manual checklist at verification-checklist.md. The code paths and routes are implemented, but the checklist marks seeded end-to-end runs for authentication, checkout, CRUD, and administrator permissions as pending in the development environment. These flows should be demonstrated on the class machine before submission. The screenshot at screenshots/steamonn-storefront.jpg captures the interface shell while the catalog showed zero games; it documents layout, not seeded catalog data.

The application is for coursework. It does not integrate real payments, DRM, or a commercial distribution service.
