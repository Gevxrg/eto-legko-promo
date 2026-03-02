# PromoCode Manager

A fullstack application for managing promotional codes with real-time analytics. Built with a CQRS-inspired architecture: **MongoDB** handles all writes, **ClickHouse** serves all analytics reads, and **Redis** provides caching, session management, and distributed locking.

---

## Architecture

```
┌─────────────┐        ┌─────────────────────────────────────────┐
│   Frontend  │ ──────▶│              NestJS Backend              │
│  React/Vite │        │                                          │
│   Ant Design│ ◀───── │  ┌──────────┐  ┌──────────┐  ┌───────┐ │
└─────────────┘        │  │  MongoDB  │  │ClickHouse│  │ Redis │ │
                        │  │ (writes) │  │(analytics│  │(cache/│ │
                        │  │          │  │  reads)  │  │ lock) │ │
                        │  └──────────┘  └──────────┘  └───────┘ │
                        └─────────────────────────────────────────┘
```

### Key Design Decisions

| Concern | Solution |
|---|---|
| Write store | MongoDB with Mongoose (ACID-safe) |
| Analytics reads | ClickHouse (`ReplacingMergeTree`) — synced on every write |
| Session storage | Redis — refresh tokens keyed as `refresh:{userId}` |
| Analytics cache | Redis — 60 s TTL, invalidated on relevant mutations |
| Distributed lock | Redis SET NX + Lua token-verified release (`lock:{promoId}`) |
| Auth | JWT access (15 min, HttpOnly cookie) + refresh (7 d, HttpOnly cookie) |
| Rate limiting | `@nestjs/throttler` — 5 req/min on login and apply-promocode |
| API docs | Swagger UI at `/api/docs` |

---

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose v2

---

## Running with Docker Compose

### 1. Clone the repository

```bash
git clone <repo-url>
cd eto-legko
```

### 2. Configure environment variables (optional)

The compose file ships with sane defaults. To override, create a `.env` file in the project root:

```env
# ClickHouse
CLICKHOUSE_DB=default
CLICKHOUSE_USER=default
CLICKHOUSE_PASSWORD=your_secure_password

# JWT secrets — change these in production!
JWT_ACCESS_SECRET=your_super_secret_key_here
JWT_REFRESH_SECRET=your_super_refresh_secret_here
```

### 3. Start all services

```bash
docker compose up --build
```

This starts:
| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| Swagger UI | http://localhost:8000/api/docs |
| MongoDB | localhost:27017 |
| ClickHouse HTTP | http://localhost:8123 |
| Redis | localhost:6379 |

### 4. Stop services

```bash
docker compose down
```

To also remove all persistent volumes (full reset):

```bash
docker compose down -v
```

---

## Running Locally (Development)

### Backend

```bash
cd back
npm install
npm run start:dev
```

Requires the infrastructure services to be running. You can start only the databases:

```bash
docker compose up mongodb clickhouse redis
```

Copy the environment variables from `docker-compose.yml` into a `back/.env` file, replacing service hostnames with `localhost`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server starts at http://localhost:5173 and proxies `/api` requests to the backend.

---

## Running Tests

```bash
cd back
npm test          # unit tests
npm run test:cov  # with coverage report
```

---

## API Overview

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/auth/register` | Register a new user |
| `POST` | `/auth/login` | Login (rate limited: 5/min) |
| `POST` | `/auth/refresh` | Refresh JWT tokens |
| `POST` | `/auth/logout` | Clear auth cookies |
| `GET` | `/users` | List all users (admin) |
| `GET` | `/users/:id` | Get user by ID |
| `PATCH` | `/users/:id` | Update user |
| `DELETE` | `/users/:id` | Delete user |
| `GET` | `/promocodes` | List all promocodes |
| `POST` | `/promocodes` | Create a promocode |
| `PATCH` | `/promocodes/:id` | Update a promocode |
| `DELETE` | `/promocodes/:id` | Delete a promocode |
| `GET` | `/orders` | List user's orders |
| `POST` | `/orders` | Create an order |
| `POST` | `/orders/:id/apply-promocode` | Apply a promo (rate limited: 5/min) |
| `GET` | `/analytics/users` | Paginated users analytics |
| `GET` | `/analytics/promocodes` | Paginated promocodes analytics |
| `GET` | `/analytics/usages` | Paginated promo usage analytics |
| `GET` | `/health` | Health check |

Full interactive docs available at **http://localhost:8000/api/docs**.

---

## Project Structure

```
eto-legko/
├── docker-compose.yml
├── back/                        # NestJS backend
│   ├── Dockerfile
│   └── src/
│       ├── auth/                # JWT auth, login, register, refresh
│       ├── users/               # User CRUD
│       ├── promocodes/          # Promocode CRUD
│       ├── orders/              # Orders + promo application logic
│       ├── analytics/           # ClickHouse-powered analytics queries
│       ├── clickhouse/          # ClickHouse client + table init
│       └── redis/               # Redis client, cache helpers, distributed lock
└── frontend/                    # React + Vite frontend
    ├── Dockerfile
    ├── nginx.conf
    └── src/
        ├── api/                 # Axios instance + typed request helpers
        ├── components/          # Shared UI components
        ├── hooks/               # React Query hooks
        └── pages/               # Route-level page components
```
