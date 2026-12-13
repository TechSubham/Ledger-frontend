# Deploy AI-Ledger with Vercel and Render

## 1. Deploy the frontend to Vercel

Import the `Ledger-frontend` repository into Vercel. Its repository root is the Next.js project root, so leave **Root Directory** at `./`. Vercel detects Next.js; use `npm ci` and `npm run build`. You can deploy first to get the app's exact `https://…vercel.app` origin.

## 2. Create the Render API and connect Supabase

Keep using your existing Supabase project. The backend Blueprint at `Ledger-backend/render.yaml` creates only the API service; it does not provision a database. In Render, create a **Blueprint** from the `Ledger-backend` repository. See Render's [Blueprint reference](https://render.com/docs/blueprint-spec) and [environment variable and secret guide](https://render.com/docs/configure-environment-variables).

In the Render API service's **Environment** settings, set these values:

- `DATABASE_URL`: the complete PostgreSQL connection URI copied from your existing Supabase project's **Connect** dialog. Use the pooler option shown there and copy its host, port, username, and database exactly; replace the password with your database password. If the password contains reserved URL characters, URL-encode them.
- `DB_SSLMODE`: `require`.
- `ALLOWED_ORIGINS`: the exact Vercel origin from step 1 (add a custom domain as a comma-separated second origin).
- `GROQ_API_KEY`: your Groq key, if using Groq.

Render stores these as backend environment variables. `DATABASE_URL` is required; the AI provider key is optional to ledger storage, but the assistant stays disabled until a provider key is set. If you want Gemini as the provider or fallback, add `GEMINI_API_KEY` manually in the Render service's Environment settings. `GIN_MODE=release`, model names, and `PORT=10000` are wired by the Blueprint. The `/healthz` check verifies database connectivity. Render expects web services to bind to `PORT` (default `10000`); this API does so.

### Fix the `tenant/user ... not found` startup error

That PostgreSQL error indicates Supabase's pooler cannot match the supplied username and host to a tenant. In Supabase, open **Connect**, select the pooler connection you intend to use, and copy the URI again. Make sure the pooler hostname and username (usually `postgres.<project-ref>`) both belong to the same project and match the copied URI exactly. Update only Render's `DATABASE_URL`, save, and redeploy. Do not change projects or database contents to fix a host/username mismatch. If the copied connection still fails, verify the project reference and pooler host in Supabase before changing the database password.

If login shows `403`, set Render's `ALLOWED_ORIGINS` to the exact deployed frontend origin, including scheme and no trailing slash. For the URL shown in the screenshot, use `https://ledger-frontend-six.vercel.app`. If you use a custom domain, include that origin too, separated by a comma, then redeploy the API.

This keeps the same Supabase project and does not provision a new database. Be aware that the API currently runs its schema preparation on startup; that code can create tables, alter columns and constraints, and backfill missing user IDs. Review that startup behavior against your current Supabase schema before deploying if you need the database schema and rows to remain untouched.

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
