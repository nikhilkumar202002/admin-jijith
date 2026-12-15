# Admin panel ↔ Laravel API integration

How the admin panel uses the Laravel API, and what to know when changing either side.
The backend source (controllers, FormRequests, resources) is the source of truth. Where its
README differed from the code, the code was followed.

## 1. Endpoint mapping

All paths are relative to `API_BASE_URL` (`https://api.jijithrnair.com/api/v1`, in `src/config/env.ts`). Admin routes need
`Authorization: Bearer <token>`.

| Screen / action | Method & path | Client function |
| --- | --- | --- |
| Sign in | `POST /admin/login` | `authApi.login` |
| Restore session, account profile | `GET /admin/me` | `authApi.me` |
| Sign out | `POST /admin/logout` | `authApi.logout` |
| Change password | `POST /admin/change-password` | `authApi.changePassword` |
| Dashboard | `GET /admin/dashboard` | `dashboardApi.overview` |
| Services list / filter | `GET /admin/services?search=&is_active=` | `servicesApi.list` |
| Service detail | `GET /admin/services/{id}` | `servicesApi.get` |
| Create service | `POST /admin/services` | `servicesApi.create` |
| Update service | `PATCH /admin/services/{id}` (JSON) or `POST` + `_method=PATCH` (with image) | `servicesApi.update` |
| Service status | `PATCH /admin/services/{id}/status` | `servicesApi.setActive` |
| Reorder services | `PATCH /admin/services/reorder` | `servicesApi.reorder` |
| Delete service | `DELETE /admin/services/{id}` | `servicesApi.remove` |
| Portfolio list / filter | `GET /admin/portfolio?search=&category_id=&media_type=&is_published=&is_featured=` | `portfolioApi.list` |
| Item detail (fresh preview URL) | `GET /admin/portfolio/{id}` | `portfolioApi.get` |
| Single upload (one `video` + optional `thumbnail`, **or** one `image`) | `POST /admin/portfolio` (multipart) | `portfolioApi.upload` |
| Bulk upload (videos only) | `POST /admin/portfolio/bulk-upload` (`videos[n]`) | `portfolioApi.bulkUpload` |
| Edit item (`video`/`thumbnail` for videos, `image` for images) | `PATCH` (JSON) or `POST` + `_method=PATCH` (files) `/admin/portfolio/{id}` | `portfolioApi.update` |
| Featured / published | `PATCH /admin/portfolio/{id}/featured`, `/status` | `setFeatured`, `setPublished` |
| Reorder portfolio | `PATCH /admin/portfolio/reorder` | `portfolioApi.reorder` |
| Delete video | `DELETE /admin/portfolio/{id}` | `portfolioApi.remove` |
| Site settings | `GET`, `PATCH /admin/settings` | `settingsApi.get`, `updateContact` |
| CV upload / remove | `POST`, `DELETE /admin/settings/cv` | `settingsApi.uploadCv`, `removeCv` |
| CV download link | `GET /public/settings/cv/download` (attachment) | `settingsApi.cvDownloadUrl` |

Request encoding rules followed by the client:

- Envelopes are `{ success, message?, data }`. The `message` from the server is shown in
  success toasts.
- Multipart updates use `POST` with `_method=PATCH`. Booleans are sent as `"1"`/`"0"`.
- `key_points` is a real array in JSON and a JSON string in multipart, because multipart
  cannot express an empty array. Without a new image, service saves are JSON.
- `remove_image` / `remove_thumbnail` are only sent without a new file.
- `Content-Type` is never set by hand, so the browser adds the multipart boundary.
- Contact details use a partial `PATCH`: only changed fields are sent.
- Portfolio items have a fixed `media_type` (`video` or `image`). Image items use
  `image_url` (signed preview) and never have a thumbnail; the client never sends `video`
  or `thumbnail` for an image item, or `image` for a video item (the server returns 422).
  Images: JPG, PNG or WebP, at most 2 MB and 6000 px; JPG/PNG are stored as WebP, so the
  stored `file_size` differs from the uploaded file. Upload verification therefore matches
  images on title, type and creation time only.

## 2. Errors

`src/api/axios.ts` converts every failure into an `ApiError` (`src/utils/api-error.ts`):

| Case | Kind | Shown as |
| --- | --- | --- |
| 422 | `validation` | Messages on the matching form fields (`applyServerErrors`). `key_points.N` maps to the N-th key point. Anything unmapped goes in the form's alert. Form values are kept. |
| 401 on login | `unauthorized` | “Invalid email or password.” on the login form. |
| 401 elsewhere | `unauthorized` | One “session expired” toast, then sign-out (deduplicated). |
| 403 / 404 / 409 / 413 / 429 | matching kind | Server message, or a clear fallback (413 suggests fewer or smaller files). |
| 5xx | `server` | Generic message. Laravel debug output is never shown. |
| No response | `network` | Offline or unreachable wording, based on `navigator.onLine`. |
| Timeout / aborted | `timeout` / `cancelled` | Timeout message; cancellations are silent. |

Retries: queries (GET) retry up to 2× with backoff, only for network, timeout and 5xx
errors. Mutations are never retried automatically.

## 3. Caching (TanStack Query)

Query keys live in `src/api/query-keys.ts`. After a mutation:

- Services: the detail cache is written from the response; service lists and dashboard are
  invalidated.
- Portfolio: lists, details and dashboard are invalidated; updated details are written from
  the response.
- Settings: the cache is written from the response; dashboard is invalidated.
- Reorder is optimistic on the full unfiltered list and replaced by the server's order on
  success. On 422 (“ids must include every record exactly once”, i.e. the list changed
  elsewhere) it rolls back, refetches and asks the user to try again.
- Delete is not optimistic: rows disappear after the server confirms.
- Sign-in and sign-out clear the whole cache.

## 4. Uploads

Limits mirror the backend (`src/config/limits.ts`): video ≤ 20 MB per file (MP4/WebM), thumbnail
and service image ≤ 5 MB (JPG/PNG/WebP), CV ≤ 10 MB (PDF), bulk ≤ 10 files and ≤ 200 MB.
The client checks type and size first; the server also checks file contents.

The upload queue (`src/features/portfolio/use-upload-queue.ts`) works like this:

- **Strategy.** Videos that keep their file-name title and have no thumbnail are sent
  together through the bulk endpoint. The server derives the same title (the client mirrors
  `Str::headline`). Batches stay within 10 files and 200 MB minus a 2 MB margin. Anything
  with an edited title or a thumbnail goes through the single endpoint. A file is sent by only
  one strategy per attempt.
- **Concurrency.** At most 2 requests at a time. A bulk batch counts as one.
- **Progress.** Real XHR upload progress per file, or per batch for bulk uploads (shown as
  “Batch”). Once the body is fully sent the item shows “saving on the server”. No percentages
  are simulated.
- **Partial bulk success** (HTTP 200) is mapped by request index. Stored files are marked
  uploaded and never sent again; failed files can be retried individually through the single
  endpoint.
- **Unknown outcome.** On a timeout or lost connection, a cancel after the body was sent, a
  5xx, or a 409, the client fetches the portfolio and looks for the video before reporting
  failure. It matches on title, exact byte size, creation after the attempt started, and ids
  not already claimed by another item. If that check itself fails, the item stays marked
  “needs verification” and its Retry re-checks before uploading again.
- **Cancel.** Aborts the request. For a bulk item, the whole batch is cancelled.
- **Idempotency.** Each item (and each batch) has a stable key that is reused on retries. It
  is sent as `Idempotency-Key` only when `VITE_UPLOAD_IDEMPOTENCY=true` (see §7).

Replacing a video or thumbnail from a card, and the edit sheet, show real progress in a toast
or footer. Service image and CV uploads use the same upload config: 30-minute timeout,
cancellable.

## 5. Media, preview and CV

- `video_url` / `thumbnail_url` from the admin API are temporary signed URLs (60 min). They
  carry no bearer token, so the client never appends the token or downloads videos into
  memory. If playback fails, for example because the link expired, the player fetches a
  fresh link once via `GET /admin/portfolio/{id}` and then shows an error with “Try again”.
- CV preview opens `cv_url` in a new tab (`rel="noopener noreferrer"`). Download uses the
  public endpoint, which answers with `Content-Disposition: attachment` and the configured
  file name. The client does not rely on the `download` attribute, since it is ignored
  cross-origin. The API exposes no original CV file name, so the card shows “Current CV”.
- If a CV replacement fails, the current CV stays on the site, and the card says so.

## 6. Security notes

- The token lives in memory plus sessionStorage (see README → Authentication), never in
  localStorage, URLs or logs. Production builds contain no mock data, mock auth or test
  credentials, and the admin email and password are never hardcoded.
- No `dangerouslySetInnerHTML` is used for API content, and external links use
  `noopener noreferrer`.
- The post-login redirect only accepts same-app paths (`/…`, not `//…`).

## 7. Backend issues found and proposed fixes

1. **CORS blocks `Idempotency-Key` (blocker for idempotent uploads).**
   `config/cors.php` → `allowed_headers` lacks it, so a browser upload that sends the header
   fails preflight. Smallest fix:
   ```php
   'allowed_headers' => ['Authorization', 'Content-Type', 'Accept', 'X-Requested-With', 'Idempotency-Key'],
   ```
   Verified on an isolated copy: the preflight then allows the header, and the full test
   suite passes with `VITE_UPLOAD_IDEMPOTENCY=true`. Until this ships, keep the flag off. The
   verify-before-retry logic in §4 still prevents duplicates from retries.
2. **SQLite + concurrent writes.** `lockForUpdate()` is a no-op on SQLite, so two
   simultaneous uploads can fail with “database is locked” (HTTP 500). Production uses MySQL,
   where this does not apply. If SQLite is ever used for real traffic, set
   `'transaction_mode' => 'IMMEDIATE'` and a `busy_timeout` for the sqlite connection. The
   client already recovers: the item is checked and offered for retry.
3. **PHP and web-server upload limits.** The default PHP limits (2 MB / 8 MB) reject video
   uploads with 413. Raise `upload_max_filesize`, `post_max_size` and any proxy body limit
   (see the README deployment checklist).
4. **Docs drift.** `docs/API_DOCUMENTATION.md`, `FRONTEND_INTEGRATION.md` and `TEST_REPORT.md`
   referenced by the brief do not exist in the backend. The backend README's multipart
   example encodes `key_points` as a JSON string; the client follows that, as the
   FormRequest does.

## 8. Testing

Automated checks:

- `pnpm lint`, `tsc -b` and `pnpm build` must pass.

End-to-end runs were done against an **isolated copy** of the backend: its own SQLite
database, its own storage and a throwaway administrator account. No production or
development data, and no real password, was touched. A headless-Chrome script drove the real
UI and checked server state through the API. 33 scenarios passed:

- **Auth:** unauthenticated redirects; wrong credentials (no false “session expired”);
  sign-in; token present only in sessionStorage; session restored after reload; API
  unreachable during restore (retry screen, token kept); revoked token (one toast, redirect);
  wrong current password (field error); password change (forced re-login, return to the
  previous page); logout (token revoked on the server); login rate limit (429 message shown).
- **Services:** create; edit with image (multipart); server 422 on the image field shown on
  the form with values kept; unsaved-changes prompt; status toggle; keyboard reorder; stale
  reorder (422, rollback, refetch); delete.
- **Portfolio:**
  - Uploads: 5 files sent as 1 bulk + 2 single requests; fake MP4 rejected by the server
    (422 per item); large upload cancelled mid-way with real progress and nothing stored;
    response dropped after upload leading to verification, exactly one stored copy and no
    re-send.
  - Preview and editing: signed-URL preview with no token in the URL; expired preview URL
    leading to one refetch and recovery; featured/published toggles with visibility notes;
    edit sheet with title and thumbnail; replace video.
  - Order and removal: keyboard reorder; delete.
- **Settings:** partial contact update; unsaved-changes guard; email validation; CV upload,
  preview/download links (download returns an attachment); CV removal.
- **Security:** no token in any request URL.

To repeat the end-to-end run, start a backend copy with its own `.env`, database and storage,
add the admin dev origin to its `CORS_ALLOWED_ORIGINS`, and run the admin with
`API_BASE_URL` in `src/config/env.ts` temporarily pointing at it. Never run destructive tests against production content
or with the real administrator account.
