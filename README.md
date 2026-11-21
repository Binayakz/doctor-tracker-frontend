# Doctorcare · Doctor Tracker frontend

A responsive Next.js admin workspace for managing doctors, patient records, and practice activity. It connects to the separate Express API in `../doctor-tracker-backend` and includes a clearly labeled preview mode so the interface can be explored before connecting a database.

## Run locally

Requirements: Node.js 20+ and npm.

1. Copy `.env.example` to `.env.local`.
2. Start the API by following the setup in `../doctor-tracker-backend/README.md`.
3. Keep `NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1` and `NEXT_PUBLIC_DEMO_MODE=false` to use the API. The API URL defaults to this local address if omitted; preview mode is opt-in only.
4. Install dependencies and start Next.js:

   ```sh
   npm install
   npm run dev
   ```

5. Open `http://localhost:3000` and sign in with the administrator credentials configured for the backend.

To preview without an API, set `NEXT_PUBLIC_DEMO_MODE=true`. Preview data is synthetic, and changes made in preview mode are not persisted. Do not use real patient information in preview mode.

## Features

- Responsive administrative layout with overview, doctor directory, and patient directory.
- Dashboard totals, per-doctor counts, and a 7/14/30-day activity chart powered by backend analytics.
- Doctor and patient search, date and relevant-field filters, server-side pagination, and CRUD dialogs.
- Doctor rows show patient totals; doctor details paginate through the full patient list.
- Patient creation uses a debounced, server-paginated doctor search instead of loading the full directory.
- API validation feedback, loading/empty states, protected admin session, keyboard-accessible dialogs, and sign-out.

Run `npm test` for the committed dashboard-analytics tests, `npm run typecheck` for TypeScript checks, and `npm run build` for a production build. A separate ESLint configuration is not included yet.

## Architecture

The browser UI is a Next.js App Router app. Its typed API client calls the standalone Express REST API with `credentials: 'include'`, allowing the backend’s HttpOnly authentication cookie to remain unavailable to client-side JavaScript. The frontend never connects directly to MongoDB. The backend owns validation, authorization, aggregation, and data persistence.

```text
Browser (Next.js) ── JSON + credentials ──> Express API ── Mongoose ──> MongoDB
```

## Technical decisions

1. **Next.js client with a separate API.** The project specification lists a separate Next.js client and Node/Express backend. Keeping the data layer in Express lets the browser use a stable REST contract while database credentials stay server-side.
2. **Small typed fetch client with cookie sessions.** The app uses native fetch and TypeScript types instead of a larger client cache dependency. Requests include credentials for the backend’s HttpOnly JWT cookie. Search is debounced, stale list results are ignored, and supporting filter options are cached in screen state to keep Atlas requests bounded.

## Visual evidence

The screenshots below were captured from the deployed application with the synthetic demo dataset (4 doctors and 9 patients).

### Desktop dashboard

![Doctor Tracker dashboard on desktop](screenshots/desktop-dashboard.png)

### Mobile dashboard

![Doctor Tracker dashboard on a mobile viewport](screenshots/mobile-dashboard.png)

## Deployment

Deploy the client and backend as separate services on no-cost plans where currently available. Set the client API URL to the deployed HTTPS API origin. Set backend `CLIENT_ORIGIN` to the deployed frontend origin and enable secure cookies. Free plans, usage limits, and cold starts vary by provider; review current terms during deployment. See the backend README for database and security setup.
