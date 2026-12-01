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

### Entity relationship diagram

The diagram below shows the 13 tables in the PostgreSQL schema, their primary and foreign keys, and the main cardinalities. A user can have multiple cart, wishlist, library, review, and order records. A game can belong to multiple genres through the `game_genres` junction table. Each order item records the game and purchase-time price.

```mermaid
erDiagram
  USERS ||--o{ CART_ITEMS : has
  GAMES ||--o{ CART_ITEMS : appears_in
  USERS ||--o{ ORDERS : places
  ORDERS ||--|{ ORDER_ITEMS : contains
  GAMES ||--o{ ORDER_ITEMS : sold_as
  USERS ||--o{ USER_LIBRARY : owns
  GAMES ||--o{ USER_LIBRARY : owned_by
  ORDER_ITEMS ||--o| USER_LIBRARY : grants
  USERS ||--o{ WISHLIST : saves
  GAMES ||--o{ WISHLIST : saved_by
  USERS ||--o{ REVIEWS : writes
  GAMES ||--o{ REVIEWS : receives
  DEVELOPERS ||--o{ GAMES : develops
  PUBLISHERS ||--o{ GAMES : publishes
  GAMES ||--o{ GAME_GENRES : classified_as
  GENRES ||--o{ GAME_GENRES : classifies
  GAMES ||--o{ GAME_MEDIA : has

  USERS {
    bigint user_id PK
    varchar username UK
    varchar email UK
    varchar role
  }
  DEVELOPERS {
    bigint developer_id PK
    varchar developer_name UK
  }
  PUBLISHERS {
    bigint publisher_id PK
    varchar publisher_name UK
  }
  GAMES {
    bigint game_id PK
    varchar title
    bigint developer_id FK
    bigint publisher_id FK
    numeric price
    jsonb system_requirements
  }
  GENRES {
    bigint genre_id PK
    varchar genre_name UK
  }
  GAME_GENRES {
    bigint game_id PK, FK
    bigint genre_id PK, FK
  }
  GAME_MEDIA {
    bigint media_id PK
    bigint game_id FK
    text image_url
  }
  CART_ITEMS {
    bigint user_id PK, FK
    bigint game_id PK, FK
    timestamptz added_at
  }
  ORDERS {
    bigint order_id PK
    bigint user_id FK
    numeric total_amount
    varchar order_status
  }
  ORDER_ITEMS {
    bigint order_item_id PK
    bigint order_id FK
    bigint game_id FK
    numeric purchase_price
  }
  USER_LIBRARY {
    bigint library_id PK
    bigint user_id FK
    bigint game_id FK
    bigint order_item_id FK
  }
  WISHLIST {
    bigint wishlist_id PK
    bigint user_id FK
    bigint game_id FK
  }
  REVIEWS {
    bigint review_id PK
    bigint user_id FK
    bigint game_id FK
    smallint rating
  }
```

### Relationships and integrity

- One developer or publisher can be associated with many games. Games and genres use the game_genres junction table.
- Users can place multiple orders. Each order contains order items, which connect a purchase to catalog games. Purchase-time prices keep historical orders stable if catalog prices change.
- Cart, wishlist, library, and review records connect users to games. Keys and unique constraints prevent duplicate user/game entries.
- Foreign keys preserve referential integrity. CHECK constraints validate prices, discounts, roles, order statuses, and ratings.
- A database trigger prevents a user from reviewing a game that is not in their library. Indexes support catalog filtering and account history queries.

### Normalization

The relational tables are designed to reach Third Normal Form (3NF), which reduces duplicate facts and the insert, update, and delete anomalies that duplication can cause.

1. **First Normal Form (1NF):** Each row has a primary key, and ordinary columns hold one value for that row. Repeating genre columns are avoided: each game/genre association is a separate `game_genres` row. User collections and reviews are also represented as rows rather than lists stored on a user or game. `games.system_requirements` is a deliberate PostgreSQL JSONB exception for flexible hardware-spec keys; it is not used for core relationships or transaction data.
2. **Second Normal Form (2NF):** Non-key facts depend on the complete key. In `cart_items`, `added_at` describes a particular user/game pair; in `game_genres`, the composite key is entirely identifying, so there are no non-key attributes that could depend on only one part. Descriptive facts such as a developer's name are kept in `developers`, not repeated across games.
3. **Third Normal Form (3NF):** Non-key facts depend on the key, not on another non-key fact. A game stores `developer_id` and `publisher_id`, while their names belong to their own tables. Genre labels are stored once in `genres`. Ratings and review text belong to `reviews`, and rating averages/counts are calculated from review rows instead of copied into `games`.

`order_items.purchase_price` intentionally records the amount charged at purchase time; it must not change when the catalog price changes. `orders.total_amount` is also retained as a checkout snapshot for the completed order and should be written consistently with its order items inside the checkout transaction. These are explicit historical/transaction design choices, not catalog descriptions. The remaining schema and exact constraints are in `../database/schema.sql`.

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
