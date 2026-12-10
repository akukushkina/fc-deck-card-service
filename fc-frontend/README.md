# Flashcards web app

The one browser app of the Flashcards system (React + TypeScript + Vite). It talks only to the api-gateway,
which routes each call to the service behind it.

| Page | What it does | Service |
|---|---|---|
| Sign in / Create account | Register, sign in, sign out; the token is renewed with the refresh token | user-service |
| Decks | List, create, edit, delete decks; **Study** starts a session | deck-card-service, study-service |
| Deck | Cards (add, edit, delete, show answer), deck statistics, **Study now**, **Import** (CSV or JSON), **Export** (CSV or JSON, then download) | deck-card-service, stats-service, batch-service |
| Study | One card at a time: show the answer, rate it 0 to 5 (keys: Space, 0 to 5); SM-2 sets the next review | study-service |
| Session summary | Status, average rating, every review with its next date | study-service |
| Progress | Current and longest streak, totals, reviews per day for 30 days, recent sessions | stats-service |

## Run

The system serves the built app itself: http://localhost:8080 with `flashcards/local-dev`, `http://<address>/` on the AWS demo (`Dockerfile` + `nginx.conf`: nginx serves `dist/` and forwards `/api` to the gateway).

For development with hot reload:

Start the system first: `flashcards/local-dev` (`docker compose up --build -d`) or the AWS demo
(`fc-infrastructure/environments/demo`, `./demo.ps1 start`). Then in this folder:

```bash
npm install
npm run dev                                         # gateway on http://localhost:8090
$env:VITE_API_TARGET='http://<demo address>:8090'; npm run dev   # PowerShell, gateway on the AWS demo
```

Open http://localhost:5173. Vite forwards `/api` to the gateway, so the browser sees one origin.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run typecheck` | TypeScript check without building |
| `npm run build` | Type check, then production build into `dist/` |
| `npm run preview` | Serve the production build locally |

## Notes

- Statistics are built by stats-service from study events on Kafka, so they follow a review after a moment. The Progress page has a Refresh button.
- The card list of a study session is kept in the browser (`localStorage`), because study-service returns it only when the session starts. A session can be continued after a reload in the same browser.
- Import files: CSV `front,back` (optional header row) or a JSON array of `{"front", "back"}`, up to 10 MB. Invalid rows are skipped and listed. Importing the same file into the same deck again shows the earlier import instead of adding the cards twice.
- Export files are kept for 24 hours.

## Structure

```
src/
  api/          fetch wrapper (token, refresh, upload, download), DTO types, one file per service area
  auth/         AuthContext (session state)
  components/   Layout, Modal, forms, Pagination, ErrorBanner, DeckStats, ImportDialog, ExportDialog, JobProgress
  pages/        LoginPage, DecksPage, DeckDetailPage, StudyPage, SummaryPage, ProgressPage
  session/      study session store and the hook that starts a session
```

## Environment

| Variable | Purpose | Default |
|---|---|---|
| `VITE_API_TARGET` | Gateway the dev server forwards `/api` to | `http://localhost:8090` |
| `VITE_API_BASE_URL` | Backend base URL when not using the dev proxy | empty (same origin) |
