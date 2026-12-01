# SteamONN REST API

Base URL: `http://localhost:4000/api`. JSON request/response bodies. Protected routes require `Authorization: Bearer <JWT>`.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/health` | No | API and database status |
| POST | `/auth/register` | No | Create account (`username`, `email`, `password`, optional `display_name`) |
| POST | `/auth/login` | No | Sign in with `username` or `email` and `password` |
| GET | `/auth/me` | User | Current account |
| GET | `/games` | No | Catalog; supports `search`, `genre`, `maxPrice`, `sale`, `sort` |
| GET | `/games/:id` | No | Game details and media |
| POST/PUT/DELETE | `/games[/ :id]` | Admin | Create, update, delete games |
| GET | `/genres` | No | Genre list |
| POST/PUT/DELETE | `/genres[/ :id]` | Admin | Genre CRUD |
| GET/POST | `/cart` | User | Read cart / add `{ "game_id": 1 }` |
| DELETE | `/cart/:gameId` | User | Remove cart item |
| POST | `/orders/checkout` | User | Simulated atomic checkout |
| GET | `/orders` | User | Current user's order history |
| GET | `/orders/:id` | User | One order belonging to current user |
| GET | `/library` | User | Owned games; optional `search` |
| GET/POST | `/wishlist` | User | Read wishlist / add `{ "game_id": 1 }` |
| DELETE | `/wishlist/:gameId` | User | Remove wishlist item |
| GET | `/games/:id/reviews` | No | Public game reviews |
| POST | `/games/:id/reviews` | Owner | Create/update review (`rating`, `review_text`) |
| PUT/DELETE | `/reviews/:id` | Owner | Update or delete own review |
| PUT | `/users/me` | User | Update own `display_name`, `profile_bio` |
| GET | `/admin/dashboard` | Admin | Aggregate overview |
| GET | `/admin/users` | Admin | Inspect accounts |
| GET | `/admin/orders` | Admin | Inspect orders |

## Example: login and checkout

```http
POST /api/auth/login
Content-Type: application/json

{"username":"gamer","password":"<your-local-demo-password>"}
```

Use the returned `token` as a Bearer token for protected routes. Add a game with `POST /api/cart`, then call `POST /api/orders/checkout` with an empty JSON body. Checkout returns the order and purchased items; an empty cart returns `400`.

## Admin CRUD notes

Create/update game fields: `title`, `description`, `developer`, `publisher`, optional `release_date`, `price`, `discount_percentage`, `cover_image`, `banner_image`, `genres` (array of names), and `is_featured`. Admin routes require a JWT whose account role is `admin`. The admin UI supports game create/read/update/delete and genre create/read/delete; user and order views are read-only inspection panels.
