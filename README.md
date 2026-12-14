# Jijith Portfolio CMS — Admin

React + TypeScript admin panel for the Jijith R. Nair portfolio website. It talks to the
Laravel REST API (`/api/v1`) with a Sanctum bearer token. There is no mock mode: every
screen reads and writes real API data.

Stack: Vite, React 19, TypeScript, Tailwind CSS v4, shadcn/ui (Radix), React Router,
TanStack Query, Axios, React Hook Form + Zod, dnd-kit, react-dropzone, Sonner, date-fns.

## Scripts

```bash
pnpm install
pnpm dev        # http://localhost:5173 (the API must allow this origin in CORS)
pnpm build      # type-check + production build into dist/
pnpm preview    # serve dist/ locally
pnpm lint
```

## Environment

| Variable | Purpose |
| --- | --- |
| `VITE_APP_NAME` | Name shown in the UI and the page title. |
| `VITE_API_BASE_URL` | API base including `/api/v1`, no trailing slash. **Must be https in production builds.** |
| `VITE_WEBSITE_URL` | Public website, used by the “View Website” links. |
| `VITE_UPLOAD_IDEMPOTENCY` | Optional, default off. `true` sends `Idempotency-Key` with portfolio uploads. Turn it on only after the API's CORS config allows that header (see the integration guide). |

Files: `.env.development` (local API at `http://127.0.0.1:8000/api/v1`), `.env.production`
(`https://api.jijithrnair.com/api/v1`), `.env.example` (documented template). Put
machine-specific overrides in `.env.local`, which git ignores.

Every `VITE_*` value ends up in the public JavaScript bundle. **Never put passwords, tokens
or other secrets in them.** The administrator's credentials are entered at sign-in and are
never stored or prefilled.

`src/config/env.ts` validates the configuration at startup. A missing or invalid URL (or
plain http for the API in a production build) shows a configuration-error screen instead of
a half-working app.

## Authentication

- `POST /admin/login` returns a bearer token (default lifetime 24 h). The token is held in
  memory and mirrored to **sessionStorage**, so a refresh keeps you signed in (validated with
  `GET /admin/me`) and closing the tab signs you out. sessionStorage is readable by scripts,
  so an XSS flaw could steal the token; this is the accepted trade-off for the API's
  bearer-token design. The token is never put in localStorage, URLs, logs or error messages.
- There is no refresh token. When the token expires or is revoked, the app shows a single
  “session expired” notice and returns to the login page, then back to the page you were on
  after you sign in again.
- A wrong password is reported as a login error, not as an expired session.
- If the API is unreachable while a stored session is being restored, a retry screen is
  shown and the token is kept.
- Changing the password revokes every token on the server, so you are asked to sign in again.

## Structure

```text
src/
  api/          axios instance + interceptors, endpoints, query keys, one module per resource
  types/        API resource and payload types (mirroring the Laravel resources)
  utils/        api-error (ApiError + 422 mapping), token-storage, form-data, file-validation, formatters
  providers/    app, query (TanStack Query defaults), auth (session lifecycle)
  routes/       router, ProtectedRoute, GuestRoute, session error screen
  features/     dashboard, services, portfolio, settings, account, auth — pages, components, hooks, schemas
  components/   layout (sidebar, header), shared (forms, uploaders, dialogs), ui (shadcn)
  config/       env, routes, upload limits, navigation
  hooks/ lib/   generic hooks and helpers
```

See [docs/ADMIN_API_INTEGRATION.md](docs/ADMIN_API_INTEGRATION.md) for endpoint mapping,
upload strategy, error handling, caching, testing and known backend issues.

## Deployment checklist

1. `pnpm build` with `.env.production` (API over https).
2. Serve `dist/` as a single-page app: unknown paths must fall back to `index.html`.
3. On the API: add the admin origin to `CORS_ALLOWED_ORIGINS`; raise PHP
   `upload_max_filesize` (≥ 100M) and `post_max_size` (≥ 210M), plus any web-server body
   limit (e.g. nginx `client_max_body_size`), or video uploads will fail with 413.
4. Optional: apply the one-line CORS change for `Idempotency-Key`, then rebuild with
   `VITE_UPLOAD_IDEMPOTENCY=true`.
