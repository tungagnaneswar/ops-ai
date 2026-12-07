# E-Commerce Microservices Platform

A clean, production-structured **E-Commerce Microservices Platform** (`ecommerce-microservices`) built with **Java 21**, **Spring Boot 4.1**, **Spring Cloud Gateway**, **PostgreSQL 16**, **Redis 7**, **Apache Kafka 4.0 (KRaft)**, **Docker Compose**, and **React + TypeScript**.

---

## 1. Project Overview

This repository demonstrates practical microservices architecture patterns with deliberately focused e-commerce domain logic (authentication, product catalog, inventory management, order placement, and asynchronous notifications — without payment gateway or shipping complexity).

---

## 2. Architecture Overview

Traffic enters through a single public backend entry point (`api-gateway` on port `8080`) and optional React frontend (`frontend` on port `3000`). All microservices, `redis`, and `kafka` run on an internal Docker bridge network (`ecommerce-network`), while PostgreSQL runs natively on your host machine (managed via **pgAdmin** on port `5432` and reached from containers via `host.docker.internal:5432`).

---

## 3. Technology Stack

| Technology | Purpose |
| :--- | :--- |
| **Java 21 & Spring Boot 4.1.1** | Core backend runtime and REST/JPA/validation framework across all 6 services. |
| **Spring Cloud Gateway (WebMVC 2025.1.3)** | Centralized routing, global CORS, and edge JWT verification on port `8080`. |
| **Spring Security + JJWT (`0.11.5`)** | BCrypt password hashing, HS256 JWT access tokens, and revocable 30-day refresh-token sessions. |
| **PostgreSQL 16** | ACID persistence with one isolated logical database per stateful microservice. |
| **Redis 7** | Cache-aside product reads (`product:{id}`) with configurable TTL and cache invalidation. |
| **Apache Kafka 4.0.1 (KRaft)** | Asynchronous `order-created` event streaming without ZooKeeper. |
| **Docker Compose** | Container orchestration, health checks, dependency ordering, and persistent volumes. |
| **React 19 + TypeScript + Ant Design 6** | Storefront, cart, order history, and admin product/inventory management UI. |
| **Maven Wrapper (`mvnw`)** | Reproducible multi-module backend builds (`com.ecommerce:ecommerce-microservices`). |

---

## 4. Microservices and Responsibilities

| Service | Internal Port | Database | Responsibilities |
| :--- | :---: | :--- | :--- |
| **api-gateway** | `8080` *(exposed)* | — | Routes `/api/v1/*`, enforces CORS, validates JWTs (`JwtAuthFilter`), enforces `ROLE_ADMIN` on admin routes, forwards `X-User-Id`, `X-Username`, `X-User-Roles`. |
| **auth-service** | `8081` | `ecommerce_auth` | User registration, login, JWT issuance, refresh-token sessions (`sessions` table + scheduled cleanup), user profile & password management. |
| **product-service** | `8082` | `ecommerce_product` | Product CRUD (`ROLE_ADMIN` for `POST`/`PUT`/`DELETE`), Redis cache-aside reads with TTL & eviction. |
| **order-service** | `8083` | `ecommerce_order` | Order placement & history, synchronous REST validation/reservation with compensation, ownership checks, Kafka `order-created` producer. |
| **notification-service** | `8084` | `ecommerce_notification` | Consumes `order-created` events, deduplicates by `event_id`, persists `NotificationRecord` rows. |
| **inventory-service** | `8085` | `ecommerce_inventory` | Stock management (`ROLE_ADMIN`) and transactional `PESSIMISTIC_WRITE` reserve/release operations. |

---

## 5. Repository Structure

```text
.
├── backend/
│   ├── pom.xml                  # Maven parent (com.ecommerce:ecommerce-microservices)
│   ├── api-gateway/             # com.ecommerce.gateway
│   ├── auth-service/            # com.ecommerce.auth
│   ├── product-service/         # com.ecommerce.product
│   ├── order-service/           # com.ecommerce.order
│   ├── inventory-service/       # com.ecommerce.inventory
│   └── notification-service/    # com.ecommerce.notification
├── frontend/                    # React + TypeScript + Vite + Ant Design UI
│   ├── Dockerfile
│   ├── nginx.conf
│   └── src/
├── infra/postgres/
│   └── init-databases.sql       # Creates all 5 ecommerce_* DBs and ecommerce_auth schema
├── docker-compose.yml           # Compose project: ecommerce
├── .env.example                 # Environment variable template (no real secrets)
├── DOCKER_GUIDE.md              # Docker inspection and troubleshooting commands
└── build.bat                    # Builds all 6 backend JARs via Maven Wrapper
```

---

## 6. Architecture Diagram

```mermaid
flowchart LR
    FE[React + Vite Frontend :3000 / :5173] -->|HTTP /api/v1/*| GW[API Gateway :8080\nJWT + CORS + Routing]

    GW -->|/auth/**, /users/**| AUTH[Auth Service :8081]
    GW -->|/products/**| PROD[Product Service :8082]
    GW -->|/orders/**| ORD[Order Service :8083]
    GW -->|/notifications/**| NOTIF[Notification Service :8084]
    GW -->|/inventory/**| INV[Inventory Service :8085]

    AUTH --> DB_AUTH[(PostgreSQL\necommerce_auth)]
    PROD --> DB_PROD[(PostgreSQL\necommerce_product)]
    PROD <-->|Cache-Aside + TTL| REDIS[(Redis 7 :6379)]
    INV --> DB_INV[(PostgreSQL\necommerce_inventory)]
    ORD --> DB_ORD[(PostgreSQL\necommerce_order)]
    NOTIF --> DB_NOTIF[(PostgreSQL\necommerce_notification)]

    ORD -->|Sync REST: Validate Product| PROD
    ORD -->|Sync REST: Reserve / Release Stock| INV
    ORD -->|Async Event: order-created| KAFKA{{Apache Kafka :9092}}
    KAFKA -->|Consume: notification-service-group| NOTIF
```

---

## 7. Order Placement Workflow

1. Authenticated customer sends `POST /api/v1/orders` with `{ items: [{ productId, quantity }] }`.
2. `order-service` aggregates duplicate `productId` quantities and calls `product-service` (`GET /api/v1/products/{id}`) via `RestClient` (3s connect / 5s read timeout) to verify existence, availability, and authoritative price.
3. `order-service` calls `inventory-service` (`POST /api/v1/inventory/reserve`), forwarding the caller's `Authorization` header.
4. `inventory-service` acquires a `PESSIMISTIC_WRITE` row lock (`SELECT ... FOR UPDATE`), verifies `availableQuantity >= quantity`, decrements `availableQuantity`, and increments `reservedQuantity`.
5. If any item fails (e.g., `409 Conflict` insufficient stock or timeout), `order-service` calls `POST /api/v1/inventory/release` for all previously reserved items and aborts without persisting an inconsistent order.
6. On success, `order-service` persists the `CONFIRMED` order and publishes `OrderCreatedEvent` to Kafka.

---

## 8. Kafka Event Workflow

- **Topic:** `order-created`
- **Event Schema (`OrderCreatedEvent`):** `eventId`, `orderId`, `customerId`, `totalAmount`, `createdAt`
- **Consumer Group:** `notification-service-group`
- **Idempotency:** `NotificationService` checks `notificationRepository.existsByEventId(eventId)` backed by a unique constraint on `event_id` so redelivered events never create duplicate rows.
- **Malformed Events & Retries:** `ErrorHandlingDeserializer` wraps `JacksonJsonDeserializer` and `DefaultErrorHandler` (`FixedBackOff(1000L, 2L)`) retries transient failures twice before logging and skipping unrecoverable records.
- **Scope Note:** `order-service` publishes directly after DB save rather than using a Transactional Outbox table, and skipped records are logged rather than routed to a Dead Letter Topic.

---

## 9. Redis Caching Strategy

Implemented in `backend/product-service/src/main/java/com/ecommerce/product/service/ProductService.java` using `StringRedisTemplate` and Jackson:
- **Cache Hit:** `GET /api/v1/products/{id}` checks Redis key `product:{id}`. If present, returns immediately with `"cacheSource": "REDIS_HIT"`.
- **Cache Miss:** Queries PostgreSQL, stores JSON in Redis with configurable TTL (`app.cache.product-ttl-seconds`, default `300s`), and returns `"cacheSource": "DATABASE"`.
- **Invalidation:** `PUT /api/v1/products/{id}` and `DELETE /api/v1/products/{id}` delete `product:{id}` from Redis.
- **Error & 404 Safety:** Missing products (`404`) are never cached; Redis read/write/delete errors are caught and logged so reads fall back to PostgreSQL.

---

## 10. JWT Authentication and Authorization

- **Auth Service:** Hashes passwords with BCrypt, issues HS256 JWTs containing `sub` (username), `userId`, and `roles`, and persists 30-day refresh tokens in `sessions`.
- **Gateway Enforcement (`JwtAuthFilter`):** Validates JWTs on protected routes, enforces `ROLE_ADMIN` on product writes and admin inventory routes, and forwards `X-User-Id`, `X-Username`, and `X-User-Roles`.
- **Service-Level Enforcement:**
  - `product-service` (`JwtRoleFilter`) and `inventory-service` (`JwtRoleFilter`) independently verify the signed JWT and `ROLE_ADMIN` on write/admin endpoints.
  - `order-service` enforces ownership on `GET /api/v1/orders/{id}` (`403 Forbidden` if a non-admin customer requests another customer's order).
- **Granting `ROLE_ADMIN`:** Registrations default to `ROLE_USER`. To grant `ROLE_ADMIN` in `ecommerce_auth`:
  ```sql
  INSERT INTO user_roles (user_id, role_id)
  SELECT u.id, r.id FROM users u, roles r
  WHERE u.username = '<username>' AND r.name = 'ADMIN'
  ON CONFLICT DO NOTHING;
  ```

---

## 11. Database Architecture (Local PostgreSQL / pgAdmin)

Each stateful service owns an isolated database on your local PostgreSQL instance (visible in **pgAdmin** on `localhost:5432`). Initialize them once using `infra/postgres/init-databases.sql`:
- `ecommerce_auth` (`auth-service`, `ddl-auto: none`)
- `ecommerce_product` (`product-service`, `ddl-auto: update`)
- `ecommerce_inventory` (`inventory-service`, `ddl-auto: update`)
- `ecommerce_order` (`order-service`, `ddl-auto: update`)
- `ecommerce_notification` (`notification-service`, `ddl-auto: update`)

In **pgAdmin**:
1. Open Query Tool on the `postgres` database and run the 5 `CREATE DATABASE` statements from `infra/postgres/init-databases.sql`.
2. Open Query Tool on `ecommerce_auth` and run the schema + role seed statements below `\c ecommerce_auth` in `infra/postgres/init-databases.sql`.

*(Or run `psql -U postgres -f infra/postgres/init-databases.sql` from a terminal.)*

No service connects to another service's database.

---

## 12. Docker Setup

`docker-compose.yml` defines project `ecommerce`, internal network `ecommerce-network`, and persistent volumes `ecommerce-redis-data` and `ecommerce-kafka-data`. PostgreSQL runs natively on your machine (`DB_HOST=host.docker.internal`). Only `api-gateway` (`8080`) and `frontend` (`3000`) are published to the host.

```powershell
# 1. Configure .env from template (set DB_HOST=host.docker.internal, DB_PASSWORD, JWT_SECRET)
Copy-Item .env.example .env

# 2. Initialize databases in local PostgreSQL (or via pgAdmin)
psql -U postgres -f infra/postgres/init-databases.sql

# 3. Build all 6 backend executable JARs
.\build.bat

# 4. Start Redis, Kafka, 6 backend services, and Frontend
docker compose --profile all up -d --build

# Or start backend + Redis/Kafka only
docker compose --profile backend up -d --build

# Stop containers safely (preserves Redis/Kafka volumes and local Postgres data)
docker compose --profile all down
```

---

## 13. Environment Variable Configuration

See `.env.example` (never commit `.env` with real secrets):
- `DB_USER`, `DB_PASSWORD` — PostgreSQL credentials (required by Docker Compose via `:?`)
- `REDIS_HOST`, `REDIS_PORT`, `PRODUCT_CACHE_TTL_SECONDS` — Redis host/port and product TTL (`300`)
- `KAFKA_BOOTSTRAP_SERVERS` — Kafka broker address (`kafka:9092` inside Docker)
- `JWT_SECRET` — Base64-encoded 256-bit HS256 signing key (required by Docker Compose via `:?`)
- `JWT_EXPIRATION_MS` — Access token lifetime in milliseconds (`86400000`)
- `JAVA_OPTS` — Per-container JVM heap flags (`-Xms128m -Xmx256m`)

---

## 14. Local Development Instructions

1. Create `.env` from `.env.example` and populate `DB_PASSWORD` and `JWT_SECRET`.
2. If running Spring Boot services from your IDE against Dockerized Postgres/Redis/Kafka, add a local `docker-compose.override.yml` exposing ports `5432`, `6379`, and `9092`.
3. Run any backend service locally:
   ```powershell
   cd backend/product-service
   .\mvnw.cmd spring-boot:run
   ```
4. Run the React frontend dev server (`http://localhost:5173`, proxying `/api` to `http://localhost:8080`):
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

---

## 15. API Endpoint Documentation

All endpoints are served through the API Gateway at `http://localhost:8080/api/v1`.

- **Auth & Users**
  - `POST /auth/register` *(public)*
  - `POST /auth/login` *(public)*
  - `POST /auth/refresh`, `POST /auth/logout` *(public)*
  - `GET /auth/me`, `GET /auth/sessions`, `DELETE /auth/sessions/{id}`, `POST /auth/sessions/revoke-all` *(authenticated)*
  - `GET /users/me`, `PUT /users/me`, `PUT /users/me/password`, `GET /users/me/sessions` *(authenticated)*
- **Products**
  - `GET /products`, `GET /products/{id}` *(public)*
  - `POST /products`, `PUT /products/{id}`, `DELETE /products/{id}` *(`ROLE_ADMIN`)*
- **Inventory**
  - `GET /inventory`, `GET /inventory/{productId}` *(public)*
  - `POST /inventory`, `PUT /inventory/{productId}/adjust?delta=<n>` *(`ROLE_ADMIN`)*
  - `POST /inventory/reserve`, `POST /inventory/release` *(authenticated)*
- **Orders & Notifications**
  - `POST /orders`, `GET /orders`, `GET /orders/{id}` *(authenticated; non-admin users can only view their own orders)*
  - `GET /notifications` *(authenticated)*

---

## 16. Testing Instructions

```powershell
# Run all backend unit tests and build executable JARs
cd backend
.\api-gateway\mvnw.cmd clean package

# Build frontend TypeScript + Vite bundle
cd frontend
npm run build

# Validate Docker Compose configuration
docker compose config --quiet
```

---

## 17. Troubleshooting

- **`401 Unauthorized`:** Confirm `Authorization: Bearer <token>` is present and `JWT_SECRET` is identical across `api-gateway`, `auth-service`, `product-service`, and `inventory-service`.
- **`403 Forbidden`:** Creating/updating/deleting products or setting/adjusting inventory requires `ROLE_ADMIN` in `ecommerce_auth.user_roles`.
- **Order fails with `409 Conflict` or `400 Bad Request`:** Ensure the product exists, is `available: true`, and has sufficient `availableQuantity` in `inventory-service`.
- **Compose startup fails on missing variables:** Ensure `.env` exists at the repository root with `DB_PASSWORD` and `JWT_SECRET` set.
