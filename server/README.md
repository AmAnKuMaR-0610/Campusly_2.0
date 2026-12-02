# Campusly API (Express 5 + Prisma 7 + PostgreSQL / Supabase)

## Setup & Run
```bash
cd server
npm install
cp .env.example .env        # fill DATABASE_URL, JWT_SECRET, and optional SUPABASE_* keys
npx prisma generate
npx prisma migrate deploy
npm run db:seed             # seeds Proctor, per-club Coordinators, Students, Events, Stalls, Activities
npm run dev                 # http://localhost:5000/api/health
```

### Seeded Logins
- **Student**: `rahul.cs22@bmsce.ac.in` / `bmsce123`
- **Coordinator** (one per club, e.g. IEEE, Protocol, Bullz Racing, Ninaad): `coord.ieee@bmsce.ac.in` / `coord123`
- **Proctor**: `proctor.cse@bmsce.ac.in` / `proctor123`

### Supabase Storage Buckets (Optional / Recommended)
Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env` and create two buckets in Supabase Storage:
1. `campusly-posters` (**Public**): stores event posters and stall images (JPG/PNG/WebP, max 2 MB).
2. `campusly-certificates` (**Private**): stores student proof documents (PDF/JPG/PNG/WebP, max 5 MB), served only via authenticated signed URLs to the owner or a `PROCTOR`.

If `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` are not set, uploads fall back to local `server/uploads/` (`certificates` remain authenticated-only via `/api/activities/:id/proof`).

## Roles
- `STUDENT`: Browse approved events & stalls, register/bookmark, export `.ics` calendar, submit off-platform activities with proof documents, apply for stalls, post squad requests.
- `COORDINATOR`: All student capabilities (can register for other clubs' events, blocked from registering for own club's events), plus Manage Events (`DRAFT -> PENDING -> APPROVED/REJECTED`, poster upload, roster, mark complete).
- `PROCTOR`: Approvals queue for `PENDING` events (can edit final activity points before approving/rejecting with reason) and `PENDING` stalls, student activity verification with proof preview, student directory, coordinator assignment/revocation, and audit logs.

## Endpoints (under `/api`, `Authorization: Bearer <token>`)
| Method | Path | Access |
|---|---|---|
| GET | `/health` | Public |
| POST | `/auth/register`, `/auth/login` | Public (`@bmsce.ac.in` only; register always creates `STUDENT`) |
| GET / PATCH | `/auth/me` | Authenticated |
| POST | `/auth/change-password` | Authenticated |
| GET | `/events` | Public (returns only `APPROVED` events, supports pagination `page`, `limit`) |
| GET | `/events/mine` | `COORDINATOR`, `PROCTOR` |
| GET | `/events/:id` | Public (non-approved visible only to owner/club coordinator/`PROCTOR`) |
| POST / PUT / DELETE | `/events`, `/events/:id` | `COORDINATOR` (own club), `PROCTOR` |
| POST | `/events/:id/submit`, `/events/:id/poster` | `COORDINATOR` (own club), `PROCTOR` |
| GET / POST | `/events/:id/registrations`, `/events/:id/complete` | `COORDINATOR` (own club), `PROCTOR` |
| POST / DELETE | `/events/:id/register`, `/events/:id/bookmark` | Authenticated (`COORDINATOR` blocked from own club's event) |
| GET | `/clubs`, `/clubs/:id` | Public |
| POST / PUT | `/clubs`, `/clubs/:id` | `PROCTOR` |
| GET | `/calendar/my`, `/calendar/export.ics` | Authenticated |
| GET / POST / DELETE | `/portfolio`, `/activities`, `/activities/:id` | Authenticated (`POST /activities` accepts multipart `proof`) |
| GET | `/activities/:id/proof` | Owner or `PROCTOR` |
| GET | `/stalls` | Public (`APPROVED` stalls with `q`, `category`, `zone`, `eventId`, pagination) |
| GET / POST / DELETE | `/stalls/mine`, `/stalls`, `/stalls/:id` | Authenticated |
| GET / PATCH | `/proctor/events/pending`, `/proctor/events/:id/decision` | `PROCTOR` |
| GET / PATCH | `/proctor/activities/pending`, `/proctor/activities/:id/status` | `PROCTOR` |
| GET / PATCH | `/proctor/stalls/pending`, `/proctor/stalls/:id/decision` | `PROCTOR` |
| GET | `/proctor/students` | `PROCTOR` |
| GET / PATCH | `/proctor/coordinators`, `/proctor/coordinators/:userId` | `PROCTOR` |
| GET | `/proctor/audit-logs` | `PROCTOR` |
| GET / POST / DELETE | `/reminders`, `/squads` | Authenticated (`GET /squads` public) |
