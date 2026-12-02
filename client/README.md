# Frontend <-> backend wiring (step 1: login + events)

Copy the contents of this folder into `Campusly/client` (same paths, replace when asked), then:

```bash
cd client
npm install axios
copy .env.example .env      # Windows (use cp on Mac/Linux)
npm run dev
```
Keep the backend running in `server` (`npm run dev`). Open http://localhost:5173.

New files: `.env.example`, `src/services/api.ts`, `src/context/AuthContext.tsx`, `src/components/ProtectedRoute.tsx`
Changed: `App.tsx`, `types/index.ts`, `LoginPage.tsx`, `EventsPage.tsx`, `DashboardLayout.tsx`, `EventDetailModal.tsx`

Not yet connected (still mock data): Calendar, Portfolio, Reminders, Clubs, Find Teammate, Account Settings.
