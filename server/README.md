# Campusly 2.0 API

Express 5 and Prisma 7 use PostgreSQL for events, rosters, reminders, club membership roles and activity credits. Follow the [local setup and demo](../README.md) for installation and seeded accounts.

## Configuration and upgrades

- Set `DATABASE_URL`, `JWT_SECRET` and `CLIENT_URL` in `server/.env`. Use the [example](.env.example) as a template. The API defaults to port 5000. `npm run dev` starts the watcher.
- For an existing installation, back up the database and stop the old API. From `server`, run `npm ci`, `npm run build`, `npm run db:deploy` and then `npm start`. Deploy the matching client build. Leave existing data in place by skipping the demo seed.
- The stall and reminder migrations assign unique numbers to duplicate stall labels, retain `Club.isRecruiting` as the recruitment flag, drop the redundant `recruitmentStatus` column and link personal reminders to registrations. Older reminder records can have a null registration ID.
- The `activity_documents` migration adds a nullable submission timestamp and private PDF storage. Existing documents keep their original activity dates. New documents automatically record submission time.
- Check `GET /api/health` for process health and `GET /api/ready` for a database connection. A 503 on the latter means the database query failed.
- Campus dates use Asia/Kolkata. Event responses include the UTC offset. For reproducible sample dates, set `CAMPUSLY_DEMO_NOW` to an ISO timestamp with an offset before seeding. This only changes the sample schedule. Leave it unset for a live demo.

## Uploads

Each upload accepts one file of up to 2 MB. Event posters and stall images use multipart field `file` with JPG, PNG or WebP. Activity certificates use `proof` with PDF, JPG or PNG.

Leave `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` blank for local storage under `server/uploads/`. Persist this directory across restarts. For Supabase, configure both variables on the server and create the public `campusly-posters` and private `campusly-certificates` buckets. The proof endpoint checks ownership or proctor access.

## Workflows

- Students can save events, register, export an ICS calendar, submit certificates and apply for stalls. Calendar reminders appear in the app immediately and are removed on cancellation. There is no email delivery or background scheduler.
- Coordinators prepare drafts and submit them to proctors. To complete an approved event after it ends, send `POST /events/:id/complete` with `{"attendeeIds":["registration-id"]}`. Use one or more **registration IDs** from the roster. Completion awards verified points only to selected attendees and cannot be repeated.
- The API generates each attendee’s PDF before responding. One transaction saves the completed event, awards, PDFs and in-app notifications. An issue during generation or saving leaves the roster available for retry. The verified activity ID doubles as the unique certificate ID. Completion dates use the event end date in India.
- Generated PDFs are stored in PostgreSQL and share the same owner/proctor checks as private uploads. Existing uploads keep their original storage locations. Only new attendance confirmations issue certificates. Earlier events have no new attendance confirmation to validate.
- Proctors decide pending events, stalls and activity submissions. Only verified points count toward clearance. Coordinator access changes apply on the next authenticated API request.

## Regression tests

Run the following in PowerShell from `server` against a fresh local UTF-8 database named `campusly_test`. Replace the password. The seed step **erases the selected demo dataset**. Tests change records and create audit entries. Use a separate database for presentations.

```powershell
$env:DATABASE_URL = 'postgresql://postgres:PASSWORD@127.0.0.1:5432/campusly_test'
npm.cmd run build
npm.cmd run db:deploy
$env:CAMPUSLY_RESET_DEMO = 'yes'
npm.cmd run db:seed
Remove-Item Env:CAMPUSLY_RESET_DEMO
$env:CAMPUSLY_TEST = 'yes'
npm.cmd test
Remove-Item Env:CAMPUSLY_TEST
Remove-Item Env:DATABASE_URL
```

Use a direct local URL without query parameters. The seed requires the reset flag, a non-production environment and a local database named `campusly_demo` or `campusly_test`. The test process requires the explicit shell variables above and starts its own server on a temporary port.

## Endpoints (under `/api`, `Authorization: Bearer <token>`)
| Method | Path | Access |
|---|---|---|
| GET | `/health`, `/ready`, `/search` | Public |
| POST | `/auth/register`, `/auth/login` | Public (`@bmsce.ac.in` only, register always creates `STUDENT`) |
| GET / PATCH | `/auth/me` | Authenticated |
| POST | `/auth/change-password` | Authenticated |
| GET | `/events` | Public (active and upcoming approved events, supports `hasSeats`, `page`, `limit`) |
| GET | `/events/mine` | `COORDINATOR`, `PROCTOR` |
| GET | `/events/:id` | Public (non-approved visible only to owner/club coordinator/`PROCTOR`) |
| POST / PUT / DELETE | `/events`, `/events/:id` | `COORDINATOR` (own club), `PROCTOR` |
| POST | `/events/:id/submit`, `/events/:id/poster` | `COORDINATOR` (own club), `PROCTOR` |
| GET / POST | `/events/:id/registrations`, `/events/:id/complete` | `COORDINATOR` (own club), `PROCTOR` |
| POST / DELETE | `/events/:id/register` | Authenticated, coordinators cannot register for their own club |
| PUT / POST / DELETE | `/events/:id/bookmark` | Authenticated, save / toggle / remove |
| GET | `/clubs`, `/clubs/:id` | Public |
| POST / PUT | `/clubs`, `/clubs/:id` | `PROCTOR` |
| PATCH | `/clubs/:id/recruitment` | Own club coordinator |
| POST | `/calendar/resolve-clash`, `/calendar/:id/reminder` | Authenticated |
| GET | `/calendar`, `/calendar/my`, `/calendar/export.ics` | Authenticated |
| GET / POST / DELETE | `/portfolio`, `/activities`, `/activities/:id` | Authenticated (`POST /activities` accepts multipart `proof`) |
| POST | `/portfolio/certificates` | Alias for `/activities` |
| GET | `/activities/:id/proof` | Owner or `PROCTOR` |
| GET | `/stalls`, `/stalls/:id` | Public (`APPROVED` stalls with `q`, `category`, `zone`, `eventId`, pagination) |
| GET / POST / DELETE | `/stalls/mine`, `/stalls`, `/stalls/:id` | Authenticated |
| GET / PATCH | `/proctor/events/pending`, `/proctor/events/:id/decision` | `PROCTOR` |
| GET / PATCH | `/proctor/activities/pending`, `/proctor/activities/:id/status` | `PROCTOR` |
| GET / PATCH | `/proctor/stalls/pending`, `/proctor/stalls/:id/decision` | `PROCTOR` |
| GET | `/proctor/students/:userId/documents` | `PROCTOR` only, all retained proofs and certificates ordered by submission time. Use the proof endpoint to open a file. |
| GET / PATCH | `/proctor/students`, `/proctor/students/:userId` | `PROCTOR` |
| GET / PATCH | `/proctor/coordinators`, `/proctor/coordinators/:userId` | `PROCTOR` |
| GET | `/proctor/audit-logs` | `PROCTOR` |
| GET / POST | `/reminders`, `/reminders/read-all` | Authenticated |
| PATCH / DELETE | `/reminders/:id/toggle-read`, `/reminders/:id` | Owner |
| GET / POST | `/squads` | Public listing, authenticated creation |
| PATCH / DELETE | `/squads/:id/close`, `/squads/:id` | Authenticated |
