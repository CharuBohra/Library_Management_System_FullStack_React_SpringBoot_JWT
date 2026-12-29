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
├── Library_Backend/          Spring Boot API (Maven)
│   └── src/main/java/com/charu/library_management_system/
│       ├── config/           security, OpenAPI
│       ├── controller/       REST endpoints
│       ├── dto/              request / response objects
│       ├── enums/            statuses and types
│       ├── events/           payment events
│       ├── exception/        custom exceptions + global handler
│       ├── mapper/           MapStruct mappers
│       ├── models/           JPA entities
│       ├── repository/       Spring Data repositories
│       ├── scheduler/        scheduled jobs
│       ├── security/         JWT filter and helpers
│       └── service/          interfaces, implementations, gateway (Razorpay)
├── Library_Frontend/         React app (see its own README)
└── docs/                     project notes
```

---

## Getting started

### Prerequisites

- Java 21 and Maven (or IntelliJ IDEA)
- Node.js (LTS) and pnpm
- MySQL 8
- A Razorpay **test** account (only needed to try payments)

### 1. Clone

```bash
git clone https://github.com/CharuBohra/Library_Management_System_FullStack_React_SpringBoot_JWT.git
cd Library_Management_System_FullStack_React_SpringBoot_JWT
```

### 2. Database

Create an empty database (Hibernate creates the tables on first run):

```sql
CREATE DATABASE library_management_system;
```

### 3. Backend

Create `Library_Backend/.env` with the values referenced by the `${...}` placeholders in `application.properties`: database connection, JWT secret, Razorpay **test** key id and secret, mail account, and the initial admin account.

> ⚠️ `.env` contains secrets. It is git-ignored: never commit it or share it.

Run the application from IntelliJ, or:

```bash
cd Library_Backend
./mvnw spring-boot:run
```

Check it is up: <http://localhost:8090/actuator/health> → `{"status":"UP"}`

### 4. Frontend

```bash
cd Library_Frontend
pnpm install
cp .env.example .env.development   # VITE_API_URL=http://localhost:8090
pnpm dev
```

Open <http://localhost:5173>. Log in with the admin account from `.env` to reach the admin area (`/admin`), or sign up as a member.

---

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

## Development workflow

- One **feature branch** per change (`feat/…`, `fix/…`, `chore/…`, `docs/…`), merged into `main` through a **pull request**
- **Conventional commits**: `feat(frontend): …`, `fix(backend): …`, `refactor(…)`, `docs: …`
- `pnpm lint` must pass before a frontend PR
- Secrets stay in `.env` files that are git-ignored

---

## Roadmap

| Phase                         | Scope                                                               | Target         |
| ----------------------------- | ------------------------------------------------------------------- | -------------- |
| ✅ Member app on the live API | all member pages and actions, payments                              | done           |
| ✅ Backend hardening          | scheduled jobs, reservation holds, payment clean-up, 503 handling   | done           |
| 🚧 Admin UI                   | books, loans, fines, reservations, read-only lists                  | late Dec 2026  |
| ⏳ Tests                      | JUnit + Mockito services, controller tests, frontend tests (Vitest) | early Jan 2027 |
| ⏳ CI and deployment          | GitHub Actions (lint, build, tests), hosting, production config     | mid Jan 2027   |

---

## Known limitations

- No Razorpay **webhook** yet: if a member pays and closes the tab before the redirect, the payment is confirmed only by a later check.
- Cancelling a subscription ends it **immediately** with no refund.
- Average rating is calculated from the first page of reviews.
- The overdue job loads related rows per loan (N+1); a bulk update is planned.

---

## Author

**Charu Bohra** – learning and portfolio project.
