# Evana – Event Manager Marketplace

Evana is a full-stack MERN marketplace that connects clients with event managers
(individuals and companies). Clients discover approved managers by event type and
location, view their profile, portfolio and reviews, and send a hire request.
Managers accept or decline requests, manage their portfolio, and both sides track
the booking lifecycle with real notifications. An admin panel lets the owner
approve managers and portfolio work, monitor bookings/leads, and moderate users
and reviews.

**Live frontend:** https://evana-6v92.vercel.app/
**Backend:** deployed on Render (set `REACT_APP_API_URL` to its URL)

## Features

- **Clients:** register/login, search & filter approved managers, manager profile
  pages with portfolio + reviews, hire requests (date, location, budget, details),
  booking dashboard with cancellation, reviews after completed bookings, notifications.
- **Event managers:** multi-step registration (pending until admin approval),
  profile editing, incoming hire requests with accept/decline/complete, portfolio
  CRUD (works are published after admin approval), notifications.
- **Admin:** `/admin` panel with overview stats, manager approve/reject/suspend,
  user enable/disable, all bookings/leads with search & status filter, portfolio
  moderation, and review deletion.
- **Auth:** JWT, server-side roles (`client`, `event_manager`, `admin`).
  Nobody can self-register as admin or manager; manager role is granted by
  registering a manager profile, admin only via the seed script / database.

## Tech stack

- Frontend: React (Create React App, JavaScript), React Router, React-Bootstrap, Axios
- Backend: Node.js, Express, MongoDB + Mongoose, JWT (`jsonwebtoken`), `bcryptjs`

## Project structure

```text
evana/
├── src/                  # React frontend (components, api.js, App.js)
├── public/
├── backend/
│   ├── controllers/      # auth
│   ├── middleware/       # JWT auth + role guards
│   ├── models/           # User, EventManager, EventWork, Booking, Notification, Review
│   ├── routes/           # auth, eventManager, eventWorks, bookings, notifications, admin
│   ├── tests/            # API smoke tests (in-memory MongoDB)
│   ├── seed.js           # demo data + admin creation
│   └── index.js          # Express app
├── .env.example          # frontend env template
└── backend/.env.example  # backend env template
```

## Run locally

Prerequisites: Node.js 18+ and a MongoDB database (local or Atlas).

```bash
git clone https://github.com/Ashwani895/evana.git
cd evana

# Backend
cp backend/.env.example backend/.env   # fill in MONGO_URI, JWT_SECRET, admin creds
cd backend && npm install && npm run seed && npm run dev   # http://localhost:5001

# Frontend (new terminal, from repo root)
cp .env.example .env                   # REACT_APP_API_URL=http://localhost:5001
npm install && npm start               # http://localhost:3000
```

### Demo accounts (created by `npm run seed`)

| Role    | Email               | Password     |
|---------|---------------------|--------------|
| Admin   | `admin@evana.local` | `Admin@123`  |
| Client  | `client@evana.local`| `Client@123` |
| Manager | `dream@evana.local` | `Manager@123`|
| Manager | `meera@evana.local` | `Manager@123`|
| Manager | `karan@evana.local` | `Manager@123`|

> Change the admin email/password in `backend/.env`
> (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) before seeding any real database, and never
> use the demo passwords in production. Seeded managers are pre-approved and a
> sample pending booking is included so every dashboard has data.

### Becoming admin

There is no public admin signup. Run the seed script with your
`ADMIN_EMAIL`/`ADMIN_PASSWORD`, then log in and open `/admin`. To promote an
existing user instead, set their `role` to `admin` directly in MongoDB.

## Environment variables

Backend (`backend/.env`): `PORT`, `MONGO_URI`, `JWT_SECRET`,
`CLIENT_URL` (comma-separated CORS origins), `ADMIN_NAME`, `ADMIN_EMAIL`,
`ADMIN_PASSWORD`. Optional email: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`,
`SMTP_PASS`, `MAIL_FROM` — set all `SMTP_*` to enable password-reset and
notification emails (without them, emails are logged and skipped).

Frontend (root `.env`): `REACT_APP_API_URL` — base URL of the backend
(defaults to the Render deployment if unset). All frontend API calls go through
`src/api.js`; there are no hardcoded API URLs elsewhere.

## API overview

| Area | Endpoints |
|------|-----------|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Managers | `GET /api/event-manager` (approved only, `eventType`/`location`/`search` filters), `GET /api/event-manager/:id`, `POST /api/event-manager/register`, `GET/PUT /api/event-manager/me`, `GET /api/event-manager/status` |
| Portfolio | `GET/POST /api/eventworks`, `PUT/DELETE /api/eventworks/:id`, `GET /api/eventworks/manager/:managerId` |
| Bookings | `POST /api/bookings`, `GET /api/bookings/mine`, `GET /api/bookings/incoming`, `PATCH /api/bookings/:id/status`, `POST /api/bookings/:id/review` (`/api/hire-request` is an alias) |
| Notifications | `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`, `DELETE /api/notifications[/:id]` |
| Admin (admin only) | `GET /api/admin/stats`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/active`, `GET /api/admin/managers`, `PATCH /api/admin/managers/:id/approval`, `GET /api/admin/bookings`, `GET /api/admin/works`, `PATCH /api/admin/works/:id/status`, `DELETE /api/admin/works/:id`, `GET/DELETE /api/admin/reviews[/:id]` |

Booking lifecycle: `pending → accepted → completed`, or `declined` / `cancelled`.

## Tests

```bash
cd backend && npm test     # API smoke tests against an in-memory MongoDB
npm test -- --watchAll=false   # frontend (from repo root)
npm run build                  # production frontend build
```

## Deployment

- **Frontend (Vercel):** build command `npm run build`, output `build`,
  env `REACT_APP_API_URL=<your Render backend URL>`.
- **Backend (Render):** root directory `backend`, start command `npm start`,
  env `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL=<your Vercel URL>`, plus the
  `ADMIN_*` variables if you seed from there. Run `npm run seed` once against
  the production database to create the admin and demo data (or seed only the
  admin by editing the script).

## Security note

An earlier version of this repo accidentally committed `backend/.env` and
`backend/node_modules`. They have been removed from git tracking and are now
git-ignored, but **any secret that was in that `.env` (MongoDB URI, JWT secret)
must be rotated**, because it remains in git history and was public.

## Author

Ashwani Mishra — ashwanimishra.dev@gmail.com ·
[Portfolio](https://portfolio-six-beryl-92.vercel.app/) ·
[GitHub](https://github.com/Ashwani895)
