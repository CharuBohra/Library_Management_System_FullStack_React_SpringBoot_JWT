# ZoshBook – Library Management System

A full-stack library management system built as a learning and portfolio project, treated like a production application: clean layering, validation, global error handling, role-based security, background jobs, test-mode payments, automated tests, CI, Docker and a live deployment.

**Status:** feature-complete and deployed.

## Live demo

**➡️ https://zoshbook-green.vercel.app**

- Sign up as a member to browse the catalogue, manage a wishlist and view plans.
- The backend runs on a free hosting tier that **sleeps when idle**: the first request after a quiet period can take up to a minute while it wakes up.
- Payments run in **Razorpay test mode** (no real money). See [Known limitations](#known-limitations) for the current state of the live demo.

---

## Contents

- [Live demo](#live-demo)
- [Screenshots](#screenshots)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Repository structure](#repository-structure)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Testing](#testing)
- [CI/CD and deployment](#cicd-and-deployment)
- [Background jobs](#background-jobs)
- [Payments (test mode)](#payments-test-mode)
- [API documentation](#api-documentation)
- [Key decisions](#key-decisions)
- [Development workflow](#development-workflow)
- [Roadmap](#roadmap)
- [Known limitations](#known-limitations)

---

## Screenshots

### Member app

| Browse the catalogue                                                                                                                  | Book details                                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| <img src="docs/screenshots/member-catalogue.png" alt="Catalogue with genre and availability filters, search and sorting" width="420"> | <img src="docs/screenshots/member-book-details.png" alt="Book details with availability, borrowing options and reviews" width="420"> |

| Subscription plans                                                                                                              | Wishlist                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| <img src="docs/screenshots/member-subscriptions.png" alt="Basic, Standard and Premium plans with borrowing limits" width="420"> | <img src="docs/screenshots/member-wishlist.png" alt="Wishlist with a saved book and a borrow button" width="420"> |

### Admin area

| Books management                                                                                                                         | Add a book                                                                                              |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| <img src="docs/screenshots/admin-books.png" alt="Admin books table with search, genre filter, status chips and row actions" width="420"> | <img src="docs/screenshots/admin-book-form.png" alt="Add book dialog with required fields" width="420"> |

---

## Features

### Members

| Area          | What a member can do                                                                                              |
| ------------- | ----------------------------------------------------------------------------------------------------------------- |
| Account       | Sign up, log in (JWT), forgot / reset password by email, profile, log out                                         |
| Catalogue     | Browse and search books, filter by genre (including sub-genres) and availability, sort, paginate                  |
| Book details  | Cover, details, availability, reviews with rating breakdown, wishlist toggle                                      |
| Borrowing     | Borrow (limits come from the active plan), choose loan length, return, renew (max 2, not when others are waiting) |
| Reservations  | Join a queue when no copies are free, see queue position, collect a held copy, cancel, reserve again              |
| Wishlist      | Save books, reserve unavailable ones from the wishlist                                                            |
| Fines         | See overdue / damage / loss fines with totals and filters, pay online                                             |
| Subscriptions | Compare plans, subscribe and pay online, see usage, cancel (with clear confirmation)                              |
| Reviews       | Write, edit and delete one review per book (only after returning it)                                              |
| Dashboard     | Current loans, reservations, books read, outstanding fines, reading goal                                          |

### Administrators

Every admin list uses the same pattern: server-side search, filters, sorting, pagination, and clear loading, error and empty states.

| Area          | What an admin can do                                                               |
| ------------- | ---------------------------------------------------------------------------------- |
| Dashboard     | Library overview: active books, available now, active reservations                 |
| Books         | Add, edit, deactivate / restore, repair or write off damaged copies                |
| Loans         | Search all loans, check out a book for a member, process returns with condition    |
| Fines         | Search fines, create, waive (a reason is required)                                 |
| Reservations  | Search the queue, fulfil a held reservation (creates the loan), cancel             |
| Users         | Search by name or email, filter by role                                            |
| Subscriptions | List with active / ended filter                                                    |
| Payments      | List with status and type filters, failure reasons, stale pending payments flagged |

### Business rules worth knowing

- **Reservation holds:** when a copy is returned, the first person in the queue is promoted to _available_ and the copy is **held** for them for 48 hours. Only they can borrow it. Uncollected holds expire and pass to the next person.
- **Borrowing is blocked** without an active plan, with an overdue loan, or with unpaid fines.
- **Late returns** create an overdue fine (per-day rate, capped at the book price). Damaged or lost returns create their own fines.
- **One fine per loan and type**, enforced by a database unique constraint.

---

## Tech stack

| Layer                 | Technology                                                                                      |
| --------------------- | ----------------------------------------------------------------------------------------------- |
| Frontend              | React 19, Vite, React Router, Material UI, Tailwind CSS, Axios, pnpm                            |
| Backend               | Java 21, Spring Boot 4.1, Spring Security (JWT), Spring Data JPA / Hibernate 7, Bean Validation |
| Mapping & boilerplate | MapStruct, Lombok                                                                               |
| Database              | MySQL (8.4 locally via Docker, managed MySQL on Railway); H2 in-memory for tests                |
| Payments              | Razorpay (test mode, payment links)                                                             |
| Email                 | Spring Mail (password reset)                                                                    |
| API docs & ops        | springdoc OpenAPI (Swagger UI, local only), Spring Boot Actuator (health)                       |
| Scheduling            | Spring `@Scheduled`                                                                             |
| Testing               | JUnit 5, Mockito, AssertJ, Spring MockMvc (`@WebMvcTest`), `@DataJpaTest`, Vitest               |
| Containers            | Docker (multi-stage images, non-root runtime user), Docker Compose (MySQL + API + nginx)        |
| CI/CD                 | GitHub Actions (backend tests; frontend lint, tests and build) gating deployments               |
| Hosting               | Vercel (frontend), Railway (API + MySQL)                                                        |

---

## Architecture

### Application

```mermaid
flowchart LR
    U["Browser<br/>React SPA"] -- "REST + JWT" --> C[Controllers]
    subgraph API["Spring Boot API"]
      C --> S["Services<br/>business rules, @Transactional, @PreAuthorize"]
      S --> R["Repositories<br/>Spring Data JPA"]
      J[Scheduled jobs] --> S
      S --> G[RazorpayService]
      S --> M[EmailService]
    end
    R --> DB[(MySQL)]
    G -- "payment links / verify" --> RZ[Razorpay]
    RZ -- "redirect after payment" --> C
```

- **Thin controllers, business logic in services**, data access in repositories.
- **Security in layers:** URL rules in `SecurityConfig`, `@PreAuthorize` on services, and ownership checks (members can only see or change their own data). Both admin layers are covered by automated tests. The frontend route guards are for user experience only.
- **Global exception handler** turns domain exceptions into consistent JSON (`message`, `status`) with the right HTTP status (400, 403, 404, 409, 503…).
- **DTOs everywhere**: entities are never returned directly.

### Deployment

```mermaid
flowchart LR
    B["Visitor's browser"] -- "HTTPS" --> V["Vercel CDN<br/>React build"]
    B -- "HTTPS + JWT" --> API
    subgraph Railway["Railway project"]
      API["backend<br/>Spring Boot in Docker<br/>prod profile"] -- "private network" --> DB[("MySQL<br/>persistent volume")]
    end
    GH["GitHub: main"] -- "every push / PR" --> CI["GitHub Actions<br/>tests · lint · build"]
    CI -- "checks pass" --> API
    GH -- "auto-deploy" --> V
    API -- "payment links" --> RZ["Razorpay<br/>test mode"]
```

- The **frontend** is a static build served from Vercel's CDN; the API address is set at build time (`VITE_API_URL`).
- The **API** runs from the same Dockerfile used locally, with the `prod` profile; Railway deploys a commit on `main` only after the GitHub Actions checks pass, and switches traffic only once `/actuator/health` reports `UP`.
- **MySQL** is reachable only on Railway's private network, not from the internet.
- **Secrets** live only in the hosting platforms' environment variables, never in the repository or images.

---

## Repository structure

```
Library_Management_System_FullStack_React_SpringBoot_JWT/
├── .github/workflows/ci.yml   CI: backend tests, frontend lint/tests/build
├── docker-compose.yml         MySQL + API + frontend for local runs
├── .env.example               credentials for the Compose MySQL (template)
├── Library_Backend/           Spring Boot API (Maven)
│   ├── Dockerfile             multi-stage build, non-root runtime
│   ├── .env.example           app settings template
│   └── src/
│       ├── main/java/com/charu/library_management_system/
│       │   ├── config/        OpenAPI, start-up seeding (admin, genres, plans)
│       │   ├── controller/    REST endpoints
│       │   ├── dto/           request / response objects
│       │   ├── enums/         statuses and types
│       │   ├── events/        payment events
│       │   ├── exception/     custom exceptions + global handler
│       │   ├── mapper/        MapStruct mappers
│       │   ├── models/        JPA entities
│       │   ├── repository/    Spring Data repositories
│       │   ├── scheduler/     scheduled jobs
│       │   ├── security/      security config, JWT filter and helpers
│       │   └── service/       interfaces, implementations, gateway (Razorpay)
│       ├── main/resources/    application.properties, application-prod.properties
│       └── test/              unit, security, validation and repository tests (+ H2 test profile)
├── Library_Frontend/          React app
│   ├── Dockerfile, nginx.conf multi-stage build served by nginx
│   └── vercel.json            SPA rewrite for Vercel
└── docs/                      project notes and screenshots
```

---

## Getting started

```bash
git clone https://github.com/CharuBohra/Library_Management_System_FullStack_React_SpringBoot_JWT.git
cd Library_Management_System_FullStack_React_SpringBoot_JWT
```

### Option A: Docker Compose (recommended)

Runs MySQL, the API and the frontend together. You only need **Docker**.

```bash
cp .env.example .env                                   # credentials for the MySQL container
cp Library_Backend/.env.example Library_Backend/.env   # app settings: JWT secret, admin account, Razorpay test keys
docker compose up --build
```

> On Windows PowerShell, use `Copy-Item` instead of `cp`.

Fill in both `.env` files before the first start (see [Configuration](#configuration)). Then open:

| What   | URL                                     |
| ------ | --------------------------------------- |
| App    | <http://localhost:5173>                 |
| API    | <http://localhost:8090>                 |
| Health | <http://localhost:8090/actuator/health> |

On first start the API creates the **admin account** (from `ADMIN_EMAIL` / `ADMIN_PASSWORD`), three **genres** and three **subscription plans**, so the app is usable straight away. Data lives in a Docker volume and survives restarts.

| Command                  | Effect                                          |
| ------------------------ | ----------------------------------------------- |
| `docker compose up`      | start again without rebuilding                  |
| `docker compose down`    | stop and remove containers (data is kept)       |
| `docker compose down -v` | also delete the database volume (a fresh start) |

> Compose runs the API with the `prod` profile, so Swagger UI is off. Use Option B for API exploration.

### Option B: run each part yourself

**Prerequisites:** Java 21, Node.js 22 with pnpm, MySQL 8, and optionally a Razorpay **test** account.

**1. Database:** create an empty database (Hibernate creates the tables on first run):

```sql
CREATE DATABASE library_management_system;
```

**2. Backend:**

```bash
cd Library_Backend
cp .env.example .env      # fill in your local MySQL user and the other values
./mvnw spring-boot:run    # Windows: .\mvnw.cmd spring-boot:run
```

Check: <http://localhost:8090/actuator/health> → `{"status":"UP"}`. Swagger UI: <http://localhost:8090/swagger-ui.html>

**3. Frontend:**

```bash
cd Library_Frontend
pnpm install
cp .env.example .env.development   # VITE_API_URL=http://localhost:8090
pnpm dev
```

Open <http://localhost:5173>. Log in with the admin account to reach `/admin`, or sign up as a member.

> ⚠️ `.env` files contain secrets. They are git-ignored: never commit or share them. Only the `.env.example` templates (placeholder values) are in the repository.

---

## Configuration

All settings come from environment variables, with safe local defaults where possible. **Format:** `KEY=value`, no spaces around `=`, no quotes (Docker's env-file rules).

### Application settings (`Library_Backend/.env`)

| Variable                                 | Purpose                                                                 |
| ---------------------------------------- | ----------------------------------------------------------------------- |
| `SQL_USERNAME`, `SQL_PASSWORD`           | local MySQL login (Compose overrides these with its own database user)  |
| `JWT_SECRET`                             | Base64 key (at least 32 random bytes) used to sign login tokens         |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`          | admin account created on first start (only if that email doesn't exist) |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay **test** keys (`rzp_test_…`) for payments                      |
| `MAIL_USERNAME`, `MAIL_PASSWORD`         | SMTP account for password-reset emails                                  |

### Docker Compose database (`.env` in the repository root)

| Variable                       | Purpose                                                 |
| ------------------------------ | ------------------------------------------------------- |
| `MYSQL_ROOT_PASSWORD`          | root password of the MySQL container                    |
| `MYSQL_USER`, `MYSQL_PASSWORD` | the app's own database user, created on the first start |

### Deployment settings (set in the hosting platform)

| Variable                 | Purpose                                                           |
| ------------------------ | ----------------------------------------------------------------- |
| `SPRING_PROFILES_ACTIVE` | `prod` enables the production profile                             |
| `SPRING_DATASOURCE_URL`  | JDBC URL of the database                                          |
| `CORS_ALLOWED_ORIGINS`   | the frontend's exact URL, allowed to call the API                 |
| `FRONTEND_URL`           | where users return after payment, and the base of reset links     |
| `BACKEND_PUBLIC_URL`     | the API's public URL, used for Razorpay's callback                |
| `DDL_AUTO`               | defaults to `validate` in prod; set to `update` only deliberately |
| `PORT`                   | injected by most hosts; the API listens on it (defaults to 8090)  |

The frontend needs one variable at **build time**: `VITE_API_URL`, the API's base URL (no trailing slash). Anything prefixed `VITE_` is visible in the browser, so it must never hold a secret.

### Profiles

| Profile   | Used for                        | What changes                                                                                                                                    |
| --------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| (default) | local development               | `localhost` defaults, SQL logging, Swagger UI on                                                                                                |
| `test`    | automated tests                 | H2 in-memory database, dummy secrets, scheduled jobs off                                                                                        |
| `prod`    | Compose and the live deployment | required URLs with no defaults (start-up **fails fast** if one is missing), `ddl-auto=validate`, Swagger off, quiet logs, health details hidden |

---

## Testing

**126 automated backend tests**, all running on every pull request.

| Layer                 | Tool                                    | Tests | What they prove                                                                                                 |
| --------------------- | --------------------------------------- | ----: | --------------------------------------------------------------------------------------------------------------- |
| Service unit tests    | JUnit 5, Mockito, AssertJ               |    62 | business rules: borrowing limits, fines, reservation holds, payments, search paging and sort whitelists         |
| Security access rules | `@WebMvcTest`, MockMvc, `@WithMockUser` |    31 | every admin endpoint: anonymous → 401, member → 403, admin → 200; members keep access to their own pages        |
| Request validation    | `@WebMvcTest`, MockMvc                  |    15 | bad input → 400 with the field named, malformed JSON → 400, and the service is never called                     |
| Repository queries    | `@DataJpaTest` on H2                    |    11 | the real JPQL runs: optional filters, case-insensitive search, filters through relationships, AND/OR precedence |
| Start-up seeding      | JUnit 5, Mockito                        |     6 | admin, genres and plans are created only when missing, with defaults intact                                     |
| Application context   | `@SpringBootTest` on H2                 |     1 | the whole application starts with the test profile                                                              |

The frontend has **Vitest** unit tests for form validation logic.

Tests use the `test` profile: an **H2 in-memory database** and dummy secrets, so they need **no MySQL and no `.env`** and run the same on any machine.

```bash
cd Library_Backend && ./mvnw test        # Windows: .\mvnw.cmd test
cd Library_Frontend && pnpm test:run
```

**Found by the tests:** the security tests exposed an admin action missing its URL-level rule (book restore; it was still protected by method security), and a validation test showed the API accepted a blank fine-waive reason that the frontend blocked. Both were fixed, test-first.

---

## CI/CD and deployment

### Continuous integration

GitHub Actions (`.github/workflows/ci.yml`) runs on every pull request and every push to `main`:

| Job      | Steps                                                                                                 |
| -------- | ----------------------------------------------------------------------------------------------------- |
| Backend  | Java 21 (Temurin) → `./mvnw -B test` (all 126 tests on H2)                                            |
| Frontend | pnpm (version pinned in `package.json`) → `install --frozen-lockfile` → `lint` → `test:run` → `build` |

The jobs run in parallel on fresh machines, with dependency caching, read-only permissions, and cancellation of superseded runs. Branch protection requires both to pass before merging.

### Continuous deployment

```
pull request → CI green → merge to main ─┬─► Railway: waits for CI, builds

```

## Background jobs

| Job                 | Schedule     | What it does                                                                                      |
| ------------------- | ------------ | ------------------------------------------------------------------------------------------------- |
| Overdue loans       | daily 00:05  | `CHECKED_OUT` loans past their due date → `OVERDUE`                                               |
| Subscription expiry | daily 00:10  | active plans past their end date → inactive                                                       |
| Reservation holds   | hourly       | expired holds → `EXPIRED`, copy passed to the next person in the queue                            |
| Stale payments      | hourly (:30) | payments not completed within 24 hours → failed; unpaid subscription attempts marked as cancelled |

All schedules and limits are in `application.properties` (`app.jobs.*`, `app.reservation.hold-hours`, `app.payments.stale-after-hours`). Every job is idempotent: running it twice changes nothing the second time.

---

## Payments (test mode)

1. The member clicks **Pay** (fine) or **Choose plan** (subscription).
2. The backend creates a payment record and a Razorpay payment link.
3. The browser goes to Razorpay's test checkout.
4. Razorpay redirects to the backend, which **verifies the payment with Razorpay** before updating anything.
5. The backend redirects to `/payment/result`, which shows the **server's** status (not the URL's).

Gateway failures return **503** with a friendly message. Only `rzp_test_` keys are used in this project.

---

## API documentation

- Swagger UI: <http://localhost:8090/swagger-ui.html>
- A Postman collection with an environment (`LBS Local`) is used for manual testing. Tokens are kept in the local environment only and are not committed.

---

## Key decisions

| Decision                                                          | Why                                                                                                                                                    | Trade-off                                                                    |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| **H2 in-memory database for tests** (a `test` profile)            | tests need no MySQL or secrets, so they run identically on a laptop and in CI, and fast                                                                | H2 isn't MySQL; Testcontainers would be more faithful but needs Docker in CI |
| **Production profile that fails fast**                            | deployment URLs have no defaults in `prod`, so a missing setting stops start-up with a clear error instead of silently pointing at `localhost`         | every environment must set them explicitly                                   |
| **Two layers of authorisation** (URL rules + `@PreAuthorize`)     | defence in depth: one forgotten rule doesn't expose an admin action; both are tested                                                                   | rules live in two places and must be kept in step                            |
| **`ddl-auto=validate` in production**                             | Hibernate checks the schema but never changes a live database                                                                                          | schema changes need a migration tool (Flyway is next on the roadmap)         |
| **`open-in-view` kept on, deliberately**                          | several read paths map lazy relations outside a transaction; turning it off safely needs read-only transactions first                                  | an open session per request (slightly less efficient)                        |
| **Seed data only into empty tables**                              | a fresh environment is usable at once (admin, genres, plans), and an admin's later changes are never overwritten                                       | defaults must be maintained in code                                          |
| **Sort-field whitelist and page-size limits**                     | arbitrary `sortBy` values or huge pages can't be used to probe or overload the API; invalid input gets a 400                                           | new sortable fields must be added deliberately                               |
| **MySQL kept rather than switching to Postgres for hosting**      | the code is portable (no native queries or MySQL-only functions), but the free MySQL hosting met the need, so migrating would add risk without benefit | tied to hosts that offer MySQL                                               |
| **Multi-stage Docker images, non-root user, no secrets baked in** | small images, less attack surface, and secrets arrive only at run time                                                                                 | slightly more complex Dockerfiles                                            |
| **Railway (API + MySQL) and Vercel (frontend)**                   | free tiers that fit the stack: Railway runs the Dockerfile and MySQL together; Vercel serves the SPA from a CDN                                        | free services sleep when idle and block SMTP                                 |

---

## Development workflow

- One **feature branch** per change (`feat/…`, `fix/…`, `chore/…`, `docs/…`), merged into `main` through a **pull request**
- **Conventional commits**: `feat(frontend): …`, `fix(backend): …`, `refactor(…)`, `docs: …`
- **CI must be green** (backend tests; frontend lint, tests and build) before a PR can merge
- Secrets stay in `.env` files that are git-ignored

---

## Roadmap

**Done**

| Area                 | Highlights                                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------------------- |
| ✅ Member app        | all member pages and actions on the live API                                                            |
| ✅ Backend hardening | scheduled jobs, reservation holds, payment clean-up, 503 handling                                       |
| ✅ Admin area        | books, loans, fines, reservations, users, subscriptions, payments                                       |
| ✅ Testing           | 126 backend tests: service, security, validation, repository, seeding                                   |
| ✅ Delivery          | GitHub Actions CI, Docker and Docker Compose, production profile, live deployment on Vercel and Railway |

**Next**

| Item                                                                      | Why                                                  |
| ------------------------------------------------------------------------- | ---------------------------------------------------- |
| Flyway database migrations                                                | safe, reviewed schema changes in production          |
| Reuse pending payment links; evaluate Razorpay Orders + Standard Checkout | fewer gateway calls, and signature-verified payments |
| Email through an HTTPS email API                                          | password reset on hosts that block SMTP              |
| Read-only transactions, then `open-in-view=false`                         | fewer hidden queries, clearer data-access boundaries |
| Frontend component tests (React Testing Library)                          | cover dialogs, forms and table pages                 |
| Admin pages for genres and subscription plans                             | manage reference data without the API directly       |
| Repository tests for subscription and reservation searches                | complete the query test coverage                     |

---

## Known limitations

**Live demo**

- **Payments:** the Razorpay test account has reached Razorpay's test-mode limit for payment links, so the live demo can't complete new payments at the moment (and so can't start a plan or borrow). Planned: reuse pending payment links, and evaluate Orders + Standard Checkout.
- **Email:** the free hosting tier blocks outbound SMTP, so password-reset emails can't be sent from the live site. The mail health check is disabled in production for this reason.
- **Cold starts:** the free backend sleeps when idle; the first request can take up to a minute.
- **Scheduled jobs** (overdue loans, expiring holds and plans, stale payments) only run while the backend is awake.
- Vercel **preview** deployments can't call the API (their URLs aren't in the CORS allow-list); only production is wired up.

**Application**

- No Razorpay **webhook** yet: if a member pays and closes the tab before the redirect, the payment is confirmed only by a later check.
- Cancelling a subscription ends it **immediately**, with no refund.
- The average rating is calculated from the first page of reviews.
- The overdue job loads related rows per loan (N+1); a bulk update is planned.
- No database migration tool yet: production uses `ddl-auto=validate`, so schema changes need care until Flyway is added.

---

## Author

**Charu Bohra** – learning and portfolio project.
