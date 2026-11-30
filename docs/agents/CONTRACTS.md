# Contracts — ULBS-Laborator

<!-- graffino-agentic:begin v1 -->
> Promises across a boundary. **Provided:** this repo owns the contract; the text
> lives here only. **Consumed:** a link to the provider's entry plus the fields this
> repo relies on. **External:** what we rely on from a third-party service.
> Changing a provided contract is a PROPOSAL (AGENTS.md → The gate) and the plan
> lists the consumers' files too. Status: `approved` · `proposed` · `superseded-by`.
<!-- graffino-agentic:end -->

## Index
- C-003 · StudRide REST API v1 and OpenAPI 3.0 specification · provided
- C-002 · Moderation report reason enum, pending deduplication, and single-query enriched admin reports · provided
- C-001 · OpenStreetMap Nominatim usage policy and rate limiting · external

---

## Provided

### C-003 · StudRide REST API v1 and OpenAPI 3.0 specification
- **Status:** approved
- **Confirmed:** 2026-11-30
- **Interface:**
  - Machine-readable OpenAPI 3.0.3 specification served at `GET /api/openapi.json` and interactive Swagger UI at `GET /api/docs` (defined in `backend/src/openapi.js`); health probe at `GET /api/health` (`200 { status: 'ok', db: 'up' }` / `503`).
  - **Auth (`backend/src/routes/auth.js`):** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` (Bearer JWT, `D-004` university domain allowlist disclosure, `D-018` private gender).
  - **Geocoding (`backend/src/routes/geocoding.js`):** `GET /api/geocoding/search?q=...` and `GET /api/geocoding/reverse?lat=...&lng=...` backed by `geocoding_cache` and `known_places` (`D-009`, `C-001`).
  - **Rides & Stop Edits (`backend/src/routes/rides.js`):** `GET /api/rides` (spatial segment search with `1..5 km` radius per `D-017` and on-demand recurring ride materialisation per `D-006`), `POST /api/rides`, `GET /api/rides/me`, `GET /api/rides/:rideId`, `PATCH|PUT /api/rides/:rideId/stops` (`D-007` selective `pending_reconfirmation` transition), `POST /api/rides/:rideId/cancel` (`D-016`), `POST /api/rides/:rideId/complete` (`D-008`), `GET /api/rides/:rideId/bookings`, `POST /api/rides/:rideId/bookings` (`D-010` locked `price_lei`, `D-019` 1 seat), `GET|POST /api/rides/:rideId/messages` (`D-011` participant-only chat), and `POST /api/rides/:rideId/reviews` (`D-008` post-arrival mutual ratings).
  - **Recurring Rides (`backend/src/routes/recurringRides.js`):** `POST /api/recurring-rides`, `GET /api/recurring-rides/me`, `POST /api/recurring-rides/:ruleId/exceptions` (`D-006`, `D-020`).
  - **Bookings (`backend/src/routes/bookings.js`):** `GET /api/bookings/me`, `POST /api/bookings/:bookingId/accept` (`SELECT FOR UPDATE` + `D-003` selective competing auto-rejection), `POST /api/bookings/:bookingId/reject`, `POST /api/bookings/:bookingId/reconfirm` (`D-007`), `POST /api/bookings/:bookingId/cancel` (`D-016` `< 4h` late penalty & fee).
  - **Notifications, Users & Moderation (`backend/src/routes/notifications.js`, `users.js`, `reports.js`, `admin.js`):** `GET /api/notifications`, `PATCH /api/notifications/:notificationId/read`, `POST /api/notifications/read-all`, `GET /api/users/:userId`, `GET /api/users/:userId/reviews`, `POST /api/reports` (`C-002`), and `/api/admin/*` (`GET|PATCH /api/admin/reports`, `GET /api/admin/users`, `POST /api/admin/users/:userId/suspend|unsuspend`, `PATCH /api/admin/users/:userId/role`, `POST /api/admin/rides/:rideId/cancel`, `GET /api/admin/stats`).
- **Consumers:** `frontend/src/api/client.js`, all React SPA pages under `frontend/src/pages/`, and Swagger UI (`/api/docs`).
- **Evidence:** `backend/src/openapi.js`, `backend/src/app.js`, `D-002`.
- **Source:** user · confidence high

### C-002 · Moderation report reason enum, pending deduplication, and single-query enriched admin reports
- **Status:** approved
- **Confirmed:** 2026-11-25
- **Interface:**
  - `POST /api/reports` validates `reason` against the fixed enum `['spam', 'harassment', 'unsafe_driving', 'no_show', 'fake_profile', 'inappropriate_content', 'other']` (shared between `backend/src/domain/reportReasons.js` and `frontend/src/domain/reportReasons.js`), optional `details` (`<= 2000` chars), and at least one target (`reported_user_id`, `ride_id`, or `message_id`). If the authenticated reporter already has a `pending` report for the exact same `(reported_user_id, ride_id, message_id)` tuple, the server returns `409 REPORT_ALREADY_PENDING`.
  - `GET /api/admin/reports` accepts optional `status` (`pending | resolved | dismissed`) and `limit` (`1..200`, default `100`) and executes a single `LEFT JOIN` query returning each report enriched with `reporter: { id, full_name }`, `reported_user: { id, full_name, role, is_suspended }`, `ride: { id, origin_name, destination_name, departure_time, status, driver_id }`, `message: { id, ride_id, excerpt, sender_id, sender_name }` (truncated to 280 chars), and `resolved_by_name` — exposing zero emails, phones, gender, or password hashes on report rows.
- **Consumers:** `frontend/src/api/client.js`, `frontend/src/components/ReportModal.jsx`, `frontend/src/pages/AdminPage.jsx`.
- **Evidence:** Slice 8 planning gate (answers 3, 4, 6), 2026-11-25; `CONTEXT.md` ("Report").
- **Source:** user · confidence high

## Consumed

## External

### C-001 · OpenStreetMap Nominatim usage policy and rate limiting
- **Status:** approved
- **Confirmed:** 2026-11-23
- **Interface:** Outbound HTTP requests to `https://nominatim.openstreetmap.org/search` and `/reverse` (`format=jsonv2`) must send a descriptive custom `User-Agent` header identifying the StudRide ULBS coursework project, enforce an in-process rate limit of at most 1 request per second (`>= 1.1 s` gap between outbound requests), and persist results in MySQL `geocoding_cache` (`D-009`). Cache hits, `known_places` hits, and injected test `fetchFn` mocks with `throttleMs: 0` must never be throttled.
- **Evidence:** OpenStreetMap Nominatim Usage Policy (max 1 req/sec, custom User-Agent, caching); Slice 4A planning gate, 2026-11-23.
- **Source:** user · confidence high
