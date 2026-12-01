# GameVault database design

## Entity relationship diagram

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
    text password_hash
    varchar role
    varchar display_name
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
    smallint discount_percentage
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
    timestamptz purchase_date
  }
  WISHLIST {
    bigint wishlist_id PK
    bigint user_id FK
    bigint game_id FK
    timestamptz added_at
  }
  REVIEWS {
    bigint review_id PK
    bigint user_id FK
    bigint game_id FK
    smallint rating
    text review_text
  }
```

## Relationship notes

- One developer and one publisher may be associated with many games. Their names are stored once in dedicated tables.
- Games and genres have a many-to-many relationship, resolved by `game_genres` with a composite primary key.
- A user may place many orders; each order has one or more order items, each tied to a catalog game. `purchase_price` records the amount paid at order time even if the catalog price later changes.
- A completed simulated checkout creates an order, order items, and `user_library` entitlements together in one transaction. Each library row refers to the order item that granted it.
- Cart, wishlist, and library are per-user relations with composite keys preventing duplicate games for one user.
- A review is unique per user/game pair and is permitted only when that user owns the game. Both the API and database trigger enforce this rule.

## Normalization

The design targets Third Normal Form (3NF): each table stores facts about one entity or relationship; non-key columns depend on the whole key and not on other non-key columns. Developer, publisher, and genre names are not repeated in every game row. Repeating genre memberships are represented as rows in a junction table. Order line prices are intentional historical facts, not copied catalog values. Ratings and review text live in `reviews`; the store computes average rating and review count with aggregate queries instead of maintaining duplicated summary values.

## Integrity and indexes

Primary/foreign keys maintain identity and referential integrity. `CHECK` constraints limit prices, discount percentages, ratings, roles, and order statuses. `UNIQUE` constraints prevent duplicate accounts, genres, catalog game/developer pairs, and duplicate user/game relationships. Indexes support search, filtering, and user collection/order queries. See the SQL schema for exact definitions and delete behavior.
