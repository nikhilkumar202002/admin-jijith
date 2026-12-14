# Jijith Portfolio CMS — Admin

Admin panel for [jijithrnair.com](https://jijithrnair.com), planned at `admin.jijithrnair.com`.
React 19 + Vite + TypeScript (strict), Tailwind CSS v4, shadcn/ui (Radix), TanStack Query,
React Hook Form + Zod, dnd-kit, React Dropzone, Sonner.

## Scripts

```bash
pnpm dev        # dev server (mock API by default, see below)
pnpm build      # type-check + production build
pnpm lint       # ESLint
pnpm preview    # serve the production build
```

## Environment

| Variable | Purpose |
| --- | --- |
| `VITE_APP_NAME` | App name (page title, footer) |
| `VITE_API_BASE_URL` | Laravel API base, e.g. `http://127.0.0.1:8000/api/v1` |
| `VITE_WEBSITE_URL` | Public site, used by "View Website" |
| `VITE_API_MODE` | **Dev only.** `mock` = in-memory mock API + mock sign-in |

`.env.development` enables mock mode. Production builds **always** use the HTTP API:
`IS_MOCK_API` is `import.meta.env.DEV && …`, so mock modules are tree-shaken out of `dist`.
Set `VITE_API_BASE_URL` for production (for example in `.env.production.local` or CI).

### Mock mode (development)

- Sign in with `admin@example.test` / `mock-password` (shown on the login page in dev only).
- Data lives in memory and resets on reload. "Uploads" are simulated and kept as blob URLs
  in the current tab. About 1 in 8 first upload attempts fails on purpose, so you can test Retry.

## Structure

```text
src/
  api/            contracts.ts (interfaces), types.ts (mirror Laravel Resources),
                  client.ts (Axios + bearer token + 401 handling), http/* (real endpoints)
  mocks/          dev-only mock implementations of the same interfaces
  config/         env, routes, navigation, upload/field limits (mirror backend rules)
  components/
    ui/           shadcn/ui primitives (tuned to the design tokens)
    layout/       AdminLayout, AppSidebar, AppHeader, Breadcrumbs, UserMenu, ThemeToggle
    shared/       PageHeader, StatCard, EmptyState, ErrorState, LoadingState, ConfirmDialog,
                  StatusBadge, SearchInput, FormField, PasswordInput, Image/Video/PdfUploader,
                  SortableList, error boundary
  features/       auth, dashboard, services, portfolio, settings, account
  router/         route table (lazy pages, breadcrumb handles, guards)
  index.css       design tokens (light + dark CSS variables, type scale)
```

## API alignment notes

- Bearer tokens (Sanctum); `401` responses end the session ("session expired").
- Multipart updates use `POST` + `_method=PATCH`; `key_points` is sent as a JSON string.
- Portfolio uploads go one file per request to `POST /admin/portfolio`, at most 3 at a time,
  each with an `Idempotency-Key`, so per-file progress, titles, thumbnails and retries work.
- Password rules mirror `Password::min(12)->letters()->mixedCase()->numbers()->symbols()`.
- Changing the password revokes all tokens, so the UI signs out afterwards.
