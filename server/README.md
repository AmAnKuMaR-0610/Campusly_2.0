# Campusly API (Express + Prisma 7 + Supabase Postgres)

## Run it
```bash
cd server
npm install
cp .env.example .env        # fill DATABASE_URL (Supabase Session pooler) and JWT_SECRET
npx prisma generate
npx prisma migrate dev --name init
npm run db:seed             # loads the same events/clubs the UI mock data had + demo users
npm run dev                 # http://localhost:5000/api/health
```
Demo logins after seeding: `rahul.cs22@bmsce.ac.in / bmsce123` (student), `organizer@bmsce.ac.in / organizer123`, `admin@bmsce.ac.in / admin12345`.
Change these before deploying anywhere public.

## Endpoints (all under /api, JSON, `Authorization: Bearer <token>`)
| Method | Path | Who |
|---|---|---|
| POST | /auth/register, /auth/login | public (only @bmsce.ac.in) |
| GET / PATCH | /auth/me | logged in (PATCH = name, usn, branch, semester, emailReminders, clashWarnings) |
| POST | /auth/change-password | logged in |
| GET | /events?category=&q=&hasSeats=true&highPoints=true&saved=true&from=&to= | public (adds isRegistered/isBookmarked if token sent) |
| GET | /events/:id | public |
| POST | /events/:id/register `{usn,name,teamName,force}` | student. 409 `details.code="CLASH"` + `details.clashes` unless `force:true` |
| DELETE | /events/:id/register | student |
| PUT / DELETE | /events/:id/bookmark | student |
| POST / PUT / DELETE | /events, /events/:id | organizer (own events) / admin |
| GET | /events/:id/registrations | organizer / admin |
| POST | /events/:id/complete | organizer: gives registered students verified points |
| GET | /clubs, /clubs/:id | public |
| POST / PUT | /clubs, /clubs/:id | admin |
| GET | /calendar/my  (events + `conflicts`) | logged in |
| GET | /calendar/export.ics | logged in (fetch with header, save blob) |
| GET | /portfolio | logged in (activities, totalPoints, byCategory, pointsToGo) |
| POST | /activities | student submits, status `pending` |
| GET / PATCH | /activities/pending, /activities/:id/status | admin verifies |
| GET, POST, PATCH, DELETE | /reminders, /reminders/read-all, /reminders/:id/toggle-read, /reminders/:id | logged in |
| GET, POST, DELETE | /squads, /squads/:id | list public; post/delete logged in |

Event objects match `CampusEvent` in `client/src/types` (plus `clubId`, `isBookmarked`, `completed`). Times are stored UTC and sent as IST wall-clock strings like `2026-10-24T09:00:00`.

## Frontend wiring
`client/.env`: `VITE_API_URL=http://localhost:5000/api`, then `npm i axios` and add `src/services/api.ts`:
```ts
import axios from "axios";
export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });
api.interceptors.request.use((c) => {
  const t = localStorage.getItem("token");
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});
```
Login: `const { data } = await api.post("/auth/login", { email, password }); localStorage.setItem("token", data.token);`
