# Campusly 2.0

Campusly helps BMSCE students find events, coordinate teams and track verified activity points. Club coordinators manage attendance and proctors review submissions.

![Campusly event feed with campus events and registration controls](docs/screenshots/events.webp)

[Sign in](docs/screenshots/signin.webp) · [Mobile feed](docs/screenshots/mobile.webp) · [Dark theme](docs/screenshots/dark.webp) · [Attendance](docs/screenshots/attendance.webp) · [Certificate](docs/screenshots/certificate.webp) · [Student documents](docs/screenshots/student-documents.webp) · [Approvals](docs/screenshots/approvals.webp) · [Portfolio](docs/screenshots/portfolio.webp)

## Run a local demo

Use Node.js 24, npm 11 and a dedicated UTF-8 PostgreSQL database named `campusly_demo`. The commands below use PowerShell from the project root. Keep any existing environment files and review their values before running migrations.

1. Create `server/.env` from [the server example](server/.env.example) if needed. Set `DATABASE_URL` to your local database, for example `postgresql://postgres:PASSWORD@127.0.0.1:5432/campusly_demo`. Replace the password and set a random `JWT_SECRET` of at least 32 characters. Leave both Supabase credentials empty to use local uploads.
2. Install and build the API, then apply the migrations in a terminal.

   ```powershell
   Set-Location server
   npm.cmd ci
   npm.cmd run build
   npm.cmd run db:deploy
   ```

3. **The next step deletes and replaces all Campusly records in the selected demo database.** Use it only for a disposable local demo. Skip the seed commands when keeping existing data.

   ```powershell
   $env:CAMPUSLY_RESET_DEMO = 'yes'
   npm.cmd run db:seed
   Remove-Item Env:CAMPUSLY_RESET_DEMO
   npm.cmd start
   ```

4. Confirm [API readiness](http://localhost:5000/api/ready) returns `ready`. In a second terminal, use [the client example](client/.env.example) for `client/.env` and start the UI.

   ```powershell
   Set-Location client
   npm.cmd ci
   npm.cmd run dev
   ```

Open [Campusly](http://localhost:5173). Allow browser storage and use separate browser profiles to keep different roles signed in.

## Three-minute walkthrough

| Role | Local demo email | Password | What to show |
| --- | --- | --- | --- |
| Student | rahul.cs22@bmsce.ac.in | `bmsce123` | Find **Chassis & Powertrain Induction**, register, open Calendar and save a reminder. Cancel the registration to remove it from Calendar and Reminders. |
| Coordinator | coord.ieee@bmsce.ac.in | `coord123` | Open the **IEEE Circuit Design Lab** roster. Select **Attended** for Rahul and choose **Mark Complete**. Open Rahul’s Portfolio to see five new verified points. Select the new certificate in **Certificates & Scans** to preview, zoom or download the PDF. |
| Proctor | proctor.cse@bmsce.ac.in | `proctor123` | Open **Manage Students**, select **Rahul S.**, then filter by status and preview his event certificate. In Approvals, review **Edge AI & TinyML Bootcamp** and check the audit log. |

Attendance awards and review decisions persist. Seed again before the next rehearsal if you need the original queue. Demo dates follow the seed time in India. In-app reminders appear immediately. Email and scheduled notifications are unavailable.

## Project structure

- The [React and TypeScript client](client/README.md) uses Vite and loads dashboard pages on demand.
- The [Express API](server/README.md) checks current roles, handles uploads and uses Prisma with PostgreSQL. See the API guide for upgrade steps, tests and storage options.
