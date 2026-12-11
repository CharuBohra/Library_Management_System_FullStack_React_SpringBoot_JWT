# ZoshBook – Frontend

React single-page app for the ZoshBook library system. It talks to the Spring Boot API in `../Library_Backend`.

---

## Tech stack

| Concern                 | Choice                                   |
| ----------------------- | ---------------------------------------- |
| UI library              | React 19                                 |
| Build tool / dev server | Vite                                     |
| Routing                 | React Router (`react-router`)            |
| Components              | Material UI                              |
| Styling                 | Tailwind CSS                             |
| HTTP                    | Axios (shared client with interceptors)  |
| Package manager         | pnpm                                     |
| Linting                 | ESLint (including the React Hooks rules) |

---

## Getting started

```bash
pnpm install
cp .env.example .env.development
pnpm dev
```

The app runs on <http://localhost:5173>. The backend must be running on the URL set in `VITE_API_URL`.

### Environment variables

| Variable       | Example                 | Purpose                                     |
| -------------- | ----------------------- | ------------------------------------------- |
| `VITE_API_URL` | `http://localhost:8090` | Base URL of the backend (no trailing slash) |

> Everything starting with `VITE_` is bundled into the browser code, so only **public** values belong here. Restart `pnpm dev` after changing a `.env` file.

### Scripts

| Command        | What it does                         |
| -------------- | ------------------------------------ |
| `pnpm dev`     | start the dev server with hot reload |
| `pnpm build`   | production build into `dist/`        |
| `pnpm preview` | serve the production build locally   |
| `pnpm lint`    | run ESLint (must pass before a PR)   |

---

## Folder structure

```
src/
├── api/            one file per backend area (books, loans, reservations, fines, payments…)
│   └── client.js   Axios instance: adds the JWT, handles 401
├── context/        AuthContext + AuthProvider (user, login, logout, session restore)
├── hooks/          useAuth
├── routes/         RequireAuth, RequireAdmin (route guards)
├── constants/      layout constants
├── utils/          getErrorMessage, formatDate, formatMoney, getInitials
└── pages/
    ├── components/        shared UI (PageContainer, PageHeader, StatCard, BookCover…)
    ├── UserLayout/        layout, sidebar, navbar, menu items
    ├── UserAuthentication/ login / sign-up, forgot and reset password
    ├── Dashboard/  Book/  BookDetails/  MyLoans/  MyReservations/
    ├── MyFines/    Wishlist/  Subscription/  UserProfile/  Payments/  Settings/
    ├── Admin/             admin dashboard and admin menu
    └── PageNotFound/
```

---

## Routes

### Public

| Path                                  | Page             |
| ------------------------------------- | ---------------- |
| `/login`                              | log in / sign up |
| `/forgot-password`, `/reset-password` | password reset   |

### Members (logged in)

| Path                    | Page                                                         |
| ----------------------- | ------------------------------------------------------------ |
| `/`                     | dashboard                                                    |
| `/books`, `/books/:id`  | catalogue, book details (borrow, reserve, wishlist, reviews) |
| `/my-loans`             | loans: return, renew                                         |
| `/my-reservations`      | reservations: cancel, reserve again                          |
| `/my-fines`             | fines: pay                                                   |
| `/wishlist`             | wishlist: remove, reserve                                    |
| `/subscriptions`        | plans: subscribe, cancel                                     |
| `/profile`, `/settings` | account                                                      |
| `/payment/result`       | result after a Razorpay payment                              |

### Admins

| Path                                                                  | Page                             |
| --------------------------------------------------------------------- | -------------------------------- |
| `/admin`                                                              | library overview                 |
| `/admin/books`, `/admin/loans`, `/admin/reservations`, `/admin/fines` | management screens (in progress) |
| `/admin/users`, `/admin/payments`, `/admin/subscriptions`             | read-only lists (planned)        |

Admins land on `/admin` after logging in. A member opening an `/admin` URL is sent back to `/`.

> Route guards only control what the screen shows. **Real protection is on the backend**, which checks the role and ownership on every request.

---

## Patterns used across the app

### API client

`src/api/client.js` creates one Axios instance. A **request interceptor** adds `Authorization: Bearer <token>`; a **response interceptor** logs the user out on `401` (except on `/auth/` calls, where 401 means a wrong password).

### Authentication

`AuthProvider` keeps the current `user`, restores the session from the stored token on page load (`initializing`), and exposes `login` / `logout` through `useAuth()`.

### Loading data

Each page keeps one `result` object `{ key, …data, error }` and a `requestKey` built from everything the request depends on (page, filters, `reloadCount`):

- `loading = result.key !== requestKey`, so no separate loading flag can get out of sync
- an `ignore` flag in the effect cleanup prevents stale responses from overwriting newer ones
- "Try again" just increments `reloadCount`
- independent requests run together with `Promise.all`

### Actions (POST / PUT / DELETE)

`busy → clear error → await API → update state → catch → finally`. Then, depending on what changed on the server:

| Change                                                | State update                            |
| ----------------------------------------------------- | --------------------------------------- |
| an item changed                                       | `.map` and swap in the server's version |
| an item was removed                                   | `.filter`                               |
| a new item was created                                | add it to the list                      |
| items moved between lists, or there were side effects | reload                                  |

### Derive, don't store

Counts, totals and flags (`isReserved`, `hasBorrowed`, average rating…) are calculated from state on every render instead of being stored separately.

### Errors

`getErrorMessage(error)` turns any error into a readable message: the backend's `message`, a "can't reach the server" message, or a fallback.

---

## Conventions

- Feature branches and pull requests; conventional commit messages (`feat(frontend): …`)
- Strict equality (`===`), no unused variables, `pnpm lint` clean before merging
- British English in UI text; dates shown as `DD MMM YYYY`
