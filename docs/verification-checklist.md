# Verification checklist

Record the execution date and mark each row after running the seeded local application. “Implemented” describes the code path; it is not a claim that it has been exercised in this environment.

| Check | Status | How to verify |
|---|---|---|
| PostgreSQL connects | Implemented; environment dependent | `GET /api/health` returns `database: connected` |
| Tables and foreign keys create | Implemented; environment dependent | Run `npm run db:init`, inspect schema and relationships |
| Registration/login and password hashing | Implemented; manual run pending | Register, sign out, sign in; verify passwords are not stored as plain text |
| Database-backed catalog/search/filter | Implemented; manual run pending | Store requests `/api/games`; use search, genre, price, and sale filters |
| Game create/update/delete | Implemented; manual run pending | Admin > Games; confirm records persist after reload |
| Cart operations | Implemented; manual run pending | Add/remove items; confirm cart is isolated by account |
| Checkout/order transaction | Implemented; manual run pending | Checkout non-empty cart; confirm order and library rows and empty cart |
| Library/wishlist operations | Implemented; manual run pending | Switch accounts; inspect and remove wishlist entries |
| Review ownership and CRUD | Implemented; manual run pending | Non-owner is blocked; owner creates, edits, and removes their review |
| Admin authorization | Implemented; manual run pending | Admin routes succeed for admin and reject player JWT |
| Responsive frontend | Implemented; visual run pending | Inspect store, details, account, and admin views at desktop and narrow widths |
| Repository recreation | Documented; clean-clone run pending | Follow README on a machine with Node and Docker/PostgreSQL |

**Execution record:** Not yet run against a PostgreSQL server in the implementation environment; Docker and `psql` were unavailable during development. Update the status after the class-demo machine executes the listed steps.
