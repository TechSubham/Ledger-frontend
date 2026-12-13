# Deploy AI-Ledger with Vercel and Render

## 1. Deploy the frontend to Vercel

Import the `Ledger-frontend` repository into Vercel. Its repository root is the Next.js project root, so leave **Root Directory** at `./`. Vercel detects Next.js; use `npm ci` and `npm run build`. You can deploy first to get the app's exact `https://…vercel.app` origin.

## 2. Create the Render API and database

In Render, create a **Blueprint** from the `Ledger-backend` repository. Render will use the `render.yaml` file at the backend repository root to create the Docker web service and PostgreSQL database in Singapore. Review Render's plan and pricing before confirming resource creation. The Blueprint links the service to Postgres through Render's private `DATABASE_URL` reference. See Render's [Blueprint reference](https://render.com/docs/blueprint-spec) and [environment variable and secret guide](https://render.com/docs/configure-environment-variables).

During Blueprint setup, enter these values when Render prompts for them:

- `ALLOWED_ORIGINS`: the exact Vercel origin from step 1 (add a custom domain as a comma-separated second origin).
- `GROQ_API_KEY`: your Groq key, if using Groq.

Render stores the Groq key as a backend environment variable. The key is optional to ledger storage, but the assistant stays disabled until a provider key is set. If you want Gemini as the provider or fallback, add `GEMINI_API_KEY` manually in the Render service's Environment settings. `DATABASE_URL`, `DB_SSLMODE=require`, `GIN_MODE=release`, model names, and `PORT=10000` are wired by the Blueprint. The `/healthz` check verifies database connectivity. Render expects web services to bind to `PORT` (default `10000`); this API does so.

The app prepares its database schema when the API starts. Enable database backups in Render before using the ledger for real financial records.

## 3. Connect Vercel to Render

After the Render service deploys, copy its HTTPS `onrender.com` URL into Vercel project settings as this server-side variable:

| Variable | Value |
| --- | --- |
| `API_BASE_URL` | The Render API URL, with no trailing slash |

Do not set `NEXT_PUBLIC_API_BASE_URL`. The browser calls the same-origin `/api` proxy, which forwards to `API_BASE_URL` from the Next.js server. Redeploy Vercel after setting it.

If you add another Vercel or custom domain later, add its exact origin to Render's `ALLOWED_ORIGINS` and redeploy the API.

## 4. Keep credentials private

- Add provider keys through Render's private environment settings; never add them to Vercel.
- Never add real values to `.env.example`, `NEXT_PUBLIC_*`, frontend source files, or a Docker build context.
- Rotate any credential that has already been committed or exposed, then update the backend host's environment settings.
- Keep local `.env` files out of Git. The example files contain placeholders only.

For local development, keep API variables in `Ledger-backend/.env` and set `Ledger-frontend/API_BASE_URL` in a local ignored env file if the Go API is not at `http://localhost:8080`.
