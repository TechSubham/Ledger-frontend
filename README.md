# AI-Ledger Dashboard

Next.js App Router frontend for the AI-Ledger Go API.

For the full project guide, architecture, setup flow, API examples, auth model, and testing notes, see the top-level README:

```text
../README.md
```

## Run Locally

Start the Go API first, then run:

```bash
npm install
npm run dev
```

Open:

```text
http://localhost:3000
```

The dashboard sends requests to `/api/*`, which are proxied to the backend at `http://localhost:8080`.

For a Vercel frontend with a hosted Go API and managed PostgreSQL, follow [DEPLOYMENT.md](./DEPLOYMENT.md). Keep provider keys on the backend host and configure the frontend's server-side `API_BASE_URL` there.

## Main Files

- `app/page.tsx`: main authenticated dashboard.
- `app/api/[...path]/route.ts`: API proxy to the Go backend.
- `lib/api.ts`: typed API client.
- `components/AuthPanel.tsx`: login/register UI.
- `components/AccountList.tsx`: account balance display.
- `components/AddTransactionForm.tsx`: double-entry transaction form.
- `components/TransactionTable.tsx`: transaction history table.

## Verification

```bash
npx tsc --noEmit
npm run build
```

