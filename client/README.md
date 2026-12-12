# Campusly 2.0 client

The React dashboard serves students, club coordinators and proctors. See the [local setup and walkthrough](../README.md) for demo accounts and screenshots.

## Development

Run these commands in `client` with Node.js 24 and npm 11. Create `.env` from [the example](.env.example) if needed. Set `VITE_API_URL` to the API prefix, including `/api`. Vite exposes this value to the browser, so keep all credentials on the server.

```powershell
npm.cmd ci
npm.cmd run dev
```

The default client origin is `http://localhost:5173`. Match it in the API's `CLIENT_URL`. Keep the repository layout intact when building because the client imports shared profile validation from `../server/src/utils/profileValidation.ts`.

## Release checks

- Run `npm.cmd run lint` and `npm.cmd run build`. Serve `dist/` with a fallback to `index.html` for dashboard routes. Rebuild after changing `VITE_API_URL`.
- Test both sign-in and registration at desktop and phone widths. An empty password displays instructions, and the eye button toggles visibility. Switching forms clears the password.
- From Manage Students, press Enter on a student name. Filter document history by status, preview an image or PDF and test Download. Escape returns to document history, then to the student name. Older documents without submission timestamps show the activity date.
- In the coordinator roster, confirm only actual attendees and complete the event. Confirm each selected attendee receives a portfolio notification, verified points and a downloadable PDF. The Portfolio refreshes when focused and every 20 seconds while visible. The PDF reader loads when a PDF opens.
- At desktop and phone widths, check the menu, event filters and card controls. Search by title and confirm the chosen event, club or stall opens directly.
- Use Tab and Enter to open an event. Cycle through the dialog, press Escape and check that focus returns to the opener. Check light and dark themes and the operating system’s reduced motion setting.
- Register for a session, save a Calendar reminder and check Reminders. Cancel the registration and confirm the linked reminder disappears. In Find Teammate, authors can close their own listing with **Team full**.
- Rehearse the [coordinator and proctor flows](../README.md#three-minute-walkthrough) with a fresh demo seed.

The campus image and fonts are served locally. `campus-original.png` is the source for `public/campus.webp`. Font licenses are included under `public/fonts`.
