# AI_LOG.md — P18 Student Carpooling

Log of AI-assisted sessions: what was asked, what was generated, and what was approved.

---

## Session 2026-11-19 — Scope interview and ledger bootstrap

### What was asked
The user asked the AI to interview them one question at a time (no code yet) until the full project scope could be written. Topics covered: tech stack, variables (routes, cancellation policy, search radius, segment pricing), roles, database, authentication, real-time, testing, deployment, screens (8 total), geocoding, recurring rides, stop-modification reconfirmation, out-of-scope items, seed data strategy, and the report system.

After the interview, the user asked for:
- `README.md` — scope, stack, variables from SURVEY.md
- `CONTEXT.md` — domain vocabulary with definitions
- `docs/agents/OPEN-QUESTIONS.md` — Q- entries for open points
- 11 PROPOSAL blocks (one per technical decision), then approval before writing to `DECISIONS.md`
- `AI_LOG.md` — this file
- `python3 docs/agents/tools/ledger-lint.py --fix` at the end

### What was generated
| File | Action | Contents |
|---|---|---|
| `README.md` | Created | Project scope, stack table, 10 survey routes + stops, cancellation policy, search radius, pricing rule, reconfirmation deadline rule, out-of-scope list, definition of done |
| `CONTEXT.md` | Replaced | 15 domain terms with definitions and _Avoid_ synonyms (platform domain + legacy lab terms) |
| `docs/agents/OPEN-QUESTIONS.md` | Updated | Q-001 closed (answered: P18); Q-002 added (university domain allowlist); Q-003 added (driver notification on deadline lapse) |
| `docs/agents/DECISIONS.md` | Replaced | D-001 (kept) + D-002 through D-012 added (11 new approved decisions) |
| `AI_LOG.md` | Created | This file |

### Q- answers provided in this session
| ID | Question | Answer |
|---|---|---|
| Q-1 (interview) | Reconfirmation deadline rule when stop modified | If > 2 h before departure: `min(now+6h, departure−2h)`. If ≤ 2 h: `min(now+30min, departure)`. -> Became D-007. |
| Q-2 (interview) | Can driver manually release pending_reconfirmation seat? | No — passenger must accept/decline or deadline lapses. -> Became D-007. |

### Decisions approved (2026-11-19)
| ID | Title |
|---|---|
| D-002 | Express REST API + OpenAPI documentation + React SPA |
| D-003 | MySQL 8 with mysql2 raw SQL and SELECT FOR UPDATE |
| D-004 | JWT authentication with university email domain allowlist |
| D-005 | Segment availability as a pure function tested with Vitest |
| D-006 | Recurring rides stored as rule + exceptions, materialised on demand |
| D-007 | Stop-edit triggers pending_reconfirmation with lazy deadline enforcement |
| D-008 | Ratings locked behind post-arrival server-side authorisation |
| D-009 | Nominatim/Photon geocoding with MySQL geocoding_cache |
| D-010 | Proportional segment pricing with declared trip cost cap |
| D-011 | MySQL-backed REST polling for chat and notifications |
| D-012 | Docker Compose full stack plus live URL deployment |

---

## Session 2026-11-19 (Part 2) — Technical decisions refinement and gap closure

### What was asked
The user requested an audit of 6 specific items across `README.md`, `PATTERNS.md`, `CONTEXT.md`, and `DECISIONS.md`, followed by proposals and approvals:
1. Realign D-001 with React + Vite and semantic HTML.
2. Amend D-003 to require versioned SQL migrations and an idempotent seed script running both locally and on live deployment.
3. Amend D-004 to explicitly state that university email verification is format/domain check only without inbox verification.
4. Amend D-005 to separate the pure function unit tests (8+ cases) from database integration tests for concurrency / `SELECT FOR UPDATE`.
5. Add decisions for:
   - D-013: Password hashing with bcrypt (salt factor >= 10) and server-side RBAC checks.
   - D-014: Server-side validation using Zod and React XSS prevention (no `dangerouslySetInnerHTML`).
   - D-015: GitHub Actions CI with MySQL service container.
   - D-016: Dual reputation model with seriousness score as a percentage (0%–100%, start 100%) computed on read from infraction events (−5 pp driver, −3 pp passenger, +1 pp per 7 clean days recovery), late cancellation penalties, and penalty fees outside the D-010 fare cap.
   - D-017: Search radius default 1 km up to 5 km.
6. Add Q-004 (live hosting platform) and Q-005 (unverified guesses for Timișoara and Bucharest student email domains).

### Changes recorded
- `docs/agents/DECISIONS.md`: updated D-001, D-003, D-004, D-005; added D-013 through D-017 (with D-016 recording the offline settlement and seat-refill known limitation).
- `docs/agents/OPEN-QUESTIONS.md`: added Q-004, Q-005, and answered Q-006 (passenger cancellation fee offline settlement and trip cost cap limitation).
- Run `python3 docs/agents/tools/ledger-lint.py --fix` (passed, 0 errors).

---

## Session 2026-11-19 (Part 3) — Booking lifecycle, pricing formula, women-only rule, and chat privacy

### What was asked & corrected by the user
The user audited the operational mechanics across all decisions and documentation, correcting several specific oversights:
1. **D-003 (Booking concurrency & selective auto-rejection):** Corrected the overbooking rule so that upon driver acceptance inside an InnoDB `SELECT FOR UPDATE` transaction, only competing pending requests traversing a leg whose capacity dropped to 0 are auto-rejected; competing requests on non-exhausted legs remain pending. Added passenger notifications for auto-rejection and expiration. Unanswered pending requests transition to `expired` at departure time (evaluated lazily on read, no cron).
2. **D-004 & D-018 (Registration & Women-Only segregation):** Removed all wording regarding "evaluation" or "grading" in favor of "so testers without a university address can still use the app". Split the women-only rule into its own decision (`D-018`) based on self-declared private gender (`female` required), marked explicitly as lowest priority and first to cut if schedule tightens.
3. **D-005 (Capacity counting):** Added `expired` to the list of non-capacity-consuming statuses and mandated tests for partial-overlap legs.
4. **D-007 (Driver notification idempotency):** Recorded that drivers receive an in-app notification when a passenger's reconfirmation deadline lapses, with lazy on-read creation being idempotent (created once per lapse). Marked Q-003 answered.
5. **D-010 (Cost splitting & pricing formula):** Established equal cost-sharing (`seat_full_price = declared_trip_cost / (available_seats + 1)`) and exact cumulative distance rounding (`segment_price(A, B) = round_half_up(cum(B)) - round_half_up(cum(A))` in integer lei, avoiding LaTeX syntax). Locked booking prices (`price_lei`) immutably upon creation.
6. **D-011 (Chat privacy):** Confined chat membership strictly to driver and passengers with `confirmed` or `pending_reconfirmation` bookings, immediately cutting access (403) upon cancellation, rejection, expiration, or lapse.
7. **Q-002 & Q-005:** Kept separate IDs to preserve references, narrowed allowlist to the 7 survey clusters (`@ulbsibiu.ro`, `@stud.ubbcluj.ro`, `@student.utcluj.ro`, `@student.upt.ro`, `@e-uvt.ro`, `@stud.acs.upb.ro`, `@unibuc.ro`).
8. **CONTEXT.md:** Defined `available_seats` (excluding driver) and added `expired` to booking statuses.

### Changes recorded
- `docs/agents/DECISIONS.md`: updated D-003, D-004, D-005, D-007, D-010, D-011; added D-018.
- `docs/agents/OPEN-QUESTIONS.md`: answered Q-003; refined Q-002 and Q-005.
- `CONTEXT.md`: added `available_seats` and `Women-only ride`; updated `Booking status` (`expired` added) and `University badge`.
- `README.md`: updated booking lifecycle, capacity/auto-rejection rules, pricing formula, chat privacy, and registration policies.
- Run `python3 docs/agents/tools/ledger-lint.py --fix` and verification check (passed, 0 errors).

---

## Session 2026-11-19 (Part 4) — DB schema, migrations and seed (/build, branch feat/db-schema-and-migrations)

### What the user corrected (three seed conditions)
1. Seed only places that appear in SURVEY.md (dropped Campus Hasdeu, Iulius Mall, Piata Romana, Politehnica, Calea Dumbravii from the plan). Coordinates only from a real Nominatim query, recorded with query + date; otherwise NULL with a marker.
2. System accounts use neutral addresses (admin@studride.local, moderator@studride.local), not a university domain.
3. No password or hash is committed: seed.js reads ADMIN_PASSWORD / MODERATOR_PASSWORD from .env and hashes them with bcrypt at runtime.

### What was done and what is NOT verified
- Tests written first; red run: 5 failed / 1 passed (files missing). After implementation: 6 static tests pass, 0 assertions changed (one code fix in seed.js to satisfy an existing assertion).
- Nominatim is not reachable from the sandbox, so ALL known_places coordinates are NULL (source = 'TODO-fill-from-Nominatim') for the owner to fill. Nothing was written from memory.
- Docker and MySQL are not installed here: the 10 integration tests (migration, 15 tables, seed idempotency, stop order 15, removed_at, UNIQUE instance_date) were SKIPPED, not passed. The SQL has never been executed against MySQL.

### Deviations from the approved plan (to confirm)
- known_places: latitude/longitude nullable; added source_query and queried_on columns.
- geocoding_cache is not pre-seeded (no coordinates to put in it).
- System accounts are inserted by seed.js (needs runtime bcrypt), not by the .sql seed file.
- bcryptjs (pure JS) instead of native bcrypt; same algorithm and hash format.
- MySQL DDL auto-commits, so migrations are not transactional; a version is recorded only after the file fully ran (files use IF NOT EXISTS).
- .env added to .gitignore (it was not ignored).

### Follow-up: Nominatim coordinates (same session)
- Added backend/database/fetch-nominatim.js (custom User-Agent, 1 req/s). Ran it outside the sandbox with the user's approval on 2026-11-19: 36/36 places found.
- Output goes to seeds/002_seed_known_place_coordinates.sql (UPDATE rows with source_query + queried_on), NOT into 001: the existing static test forbids coordinate literals in 001 and assertions may not be changed. 001 keeps the NULL/TODO marker.
- Review found one wrong match: plain query 'Boița, Romania' returned a Hunedoara hamlet; the survey route (Valea Oltului) needs the Sibiu county commune. Fixed with a query override ('Boița, Sibiu, Romania') and re-ran. Other ambiguous names (Vulcan, Zimbor, Vinga, Sântana, Câineni, Voiteg) match the survey routes' counties; each SQL row keeps Nominatim's display_name as a comment for review.
- NOT done: starting MySQL and running the 10 integration tests. No docker/podman/mysqld exists in this environment and I did not install one. A local untracked .env was created from .env.example (git-ignored).

---

## Session 2026-11-22 — PR #1 review fixes (branch feat/db-schema-and-migrations)

### Changes applied from parallel review (Performance, Security, SEO/GEO)
1. `docker-compose.yml`: bound MySQL port to `127.0.0.1` loopback only; moved healthcheck root password from CLI `-p` flag to `MYSQL_PWD` env var.
2. `backend/database/migrations/001_initial_schema.sql`:
   - Switched `ON DELETE CASCADE` to `ON DELETE RESTRICT` on `rides.driver_id`, `bookings.*`, `chat_messages.*`, `reviews.*`, and `user_infractions.user_id`; made `reports.reporter_id` nullable with `ON DELETE SET NULL`.
   - Added `CHECK` constraints (`available_seats >= 1`, `declared_trip_cost >= 0` on `rides` and `recurring_ride_rules`; `pickup_stop_id <> dropoff_stop_id`, `price_lei >= 0`, `cancellation_fee_lei IS NULL OR cancellation_fee_lei >= 0` on `bookings`; `reviewer_id <> reviewed_user_id` on `reviews`).
   - Promoted `(ride_id, stop_order)` on `ride_stops` and `(rule_id, stop_order)` on `recurring_rule_stops` to `UNIQUE KEY`.
   - Dropped redundant `idx_users_email` and `idx_known_places_city`; replaced separate ride status/departure indexes with composite `idx_rides_status_departure (status, departure_time)`; replaced `idx_bookings_status` with composite `idx_bookings_ride_status (ride_id, status)` and `idx_bookings_status_deadline (status, reconfirm_deadline)`.
3. `backend/src/db.js` & `backend/database/seed.js`: added `timezone: 'Z'`, `queueLimit: 50`, `enableKeepAlive: true`, `keepAliveInitialDelay: 10000` in `db.js`; wrapped `seed()` in a transaction and skipped `bcrypt.hash` when the system account already exists.
4. `backend/database/fetch-nominatim.js`: stripped newlines from `display_name` comments, escaped `\` before `'` in `sql()`, and validated coordinate bounds with `Number.isFinite`.
5. `docs/design/mocks/DS-004-search-results.html`: removed duplicate `display: flex;` on `#state-loading`; changed the Women-only ride driver to `Elena M.` (`EM`) to match `README.md`.
6. `docs/plans/db-schema-and-migrations.md`: replaced local `file:///` links with repo-relative links and added a "Post-build amendments" note at the top.

### Verification
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).
- `npm test --prefix backend`: 6/6 static tests passed, 0 test assertions modified; 10 MySQL integration tests skipped here (no Docker/MySQL in sandbox — re-run locally against Docker MySQL before merging).
- `node --check` on `db.js`, `seed.js`, `fetch-nominatim.js`: passed.

---

## Session 2026-11-22 — Visual direction overhaul (`DESIGN.md` & `DS-001`–`DS-004` mocks)

### What was asked
1. **Step 1:** Update `docs/design/DESIGN.md` to replace the sterile slate/teal/cyan palette and monospace typography with the approved Warm Cream (`#F5EFE6`) & Deep Forest Green (`#143D2B`) Light Mode, Neutral Charcoal (`#0E100F`) & Forest Green (`#1F6B47`) Dark Mode, `Fraunces` display typography (`-0.02em`), and `DM Sans` (`tabular-nums`) UI/numeric typography, while preserving all StudRide domain invariants and `DS-001`–`DS-004` specs.
2. **Step 2 (after user confirmation):** Create/update all 4 HTML mocks (`DS-001` through `DS-004`) in `docs/design/mocks/` strictly implementing `DESIGN.md`, run `ledger-lint.py`, and update `AI_LOG.md`.

### Changes recorded
| File | Action | Contents |
|---|---|---|
| `docs/design/DESIGN.md` | Updated | Warm Cream / Deep Forest Green light tokens, Neutral Charcoal / Forest Green dark tokens, `Fraunces` + `DM Sans` (`tabular-nums`) typography (zero monospace), exact `38×38px` (`rx="10"`) SVG brand mark spec, domain invariants, and `DS-001`–`DS-004` specs |
| `docs/design/mocks/DS-001-tokens-brand.html` | Created | Brand lockup (light & dark), full color swatch boards, `Fraunces` + `DM Sans` (`tabular-nums`) specimens, domain badge primitives, working Light/Dark toggle |
| `docs/design/mocks/DS-002-landing-search.html` | Created | Editorial split hero with Carpathian forest road SVG illustration, integrated search card (`1 km (Implicit)`, `3 km`, `5 km` chips per `D-017`), popular Romanian corridors, toggleable `default` / `loading` / `error` states |
| `docs/design/mocks/DS-003-auth.html` | Created | Tabbed Login & Register card with live Romanian university domain validator (`Validat pe domeniu (nu identitate verificată)` per `D-004`), optional private gender selector (`D-018`), toggleable `default` / `loading` / `error` / `success` states |
| `docs/design/mocks/DS-004-search-results.html` | Updated | Travel-ticket ride cards with horizontal route arc, expandable intermediate stops (`D-005`), perforated right-hand stub (`lei` + `Rezervă segment`, 1 seat/passenger per `D-019`), female driver `Women-only` ride (`D-018`), `Anulare recentă` dual reputation (`D-016`), 6-stop `Bacău → București` route, synced sticky topographic Romania map (`D-009` cache badge) + `D-010` fuel split box, and all 4 toggleable states (`success`, `loading`, `empty`, `error`) |
| `AI_LOG.md` | Updated | Logged 2026-11-22 design tokens and `DS-001`–`DS-004` mock implementation session |

- Run `python3 docs/agents/tools/ledger-lint.py` (passed, 0 errors).

### Brand mark & route node marker refinement (2026-11-22)
- Removed all mustard/amber yellow (`#C88228`, `#E5A94C`, `var(--color-accent)`) from the `38×38px` (`rx="10"`) StudRide SVG brand mark and from all route origin/destination/intermediate stop markers across `docs/design/DESIGN.md` and `DS-001`–`DS-004`.
- Brand mark uses Deep Forest Green (`#143D2B` light / `#1F6B47` dark), Warm Cream (`#FCF9F4`) for the graduation cap & tassel, and soft Sage Mint (`#9AD6B6`) + Warm Cream (`#FCF9F4`) for the curved 3-stop dotted route line and stop markers.
- Route origin & destination markers (timelines, route arcs, topographic map pins, and hero road stops) now use a Forest Green & Soft Sage double-ring (`#143D2B` + `#B7DEC9` light / `#34A86B` + `rgba(52, 168, 107, 0.28)` dark), with muted intermediate stop dots (`#5E7368` light / `#8C9992` dark).
- Scoped Warm Amber (`#C88228` / `#E5A94C`) strictly to driver star ratings (`★`) and subtle decorative warmth, never on route nodes or the logo.

---

## Session 2026-11-22 (Part 2) — Slice 2: Core Business Logic (`feat/segment-core-logic`)

### What was planned & built
1. **Pure Segment Availability (`backend/src/domain/segmentAvailability.js`):** Half-open `stop_order` interval overlap (`[pickupOrder, dropoffOrder)` against active segments), soft-removed stop resolution (`removed_at IS NOT NULL`), capacity counting restricted to `confirmed` + `pending_reconfirmation` (`D-005`, `D-019`), and selective competing `pending` booking partitioning (`D-003`).
2. **Pure Proportional Segment Pricing & Reconfirmation Deadline (`backend/src/domain/segmentPricing.js`):** Exact `BigInt` rational `round_half_up` implementation of `D-010`, `validateTripCostCap` (summing only `confirmed` + `pending_reconfirmation`), and `computeReconfirmDeadline` (`D-007`).
3. **Transactional Booking Acceptance (`backend/src/services/bookingAcceptanceService.js`):** Raw SQL (`mysql2/promise`) InnoDB transaction with canonical `SELECT ... FOR UPDATE` lock order (`rides` → `ride_stops` → `bookings`), lazy expiry (`pending -> expired` at departure) and lazy lapse (`pending_reconfirmation -> expired` past `reconfirm_deadline`) with idempotent notifications (`notifications.idempotency_key`), guards (`ride.status === 'active'`, driver ownership, non-removed pickup/dropoff stops, `D-010` cost cap), and selective auto-rejection of saturated competing `pending` bookings.
4. **Tests (written first — TDD):**
   - `backend/tests/domain.test.js` (15 deterministic unit tests covering all `D-005`, `D-010`, and `D-007` behaviors).
   - `backend/tests/bookingAcceptance.test.js` (4 MySQL integration tests on dedicated throwaway DB `studride_test_bookings`: 2-connection `Promise.all` concurrency, selective auto-rejection, lazy lapse + idempotent driver notification, and acceptance guards).

### Verification
- Red run confirmed `domain.test.js` failed on missing modules; green run: **21 passed | 14 skipped (35)** (`15/15` `domain.test.js` + `6/6` static `database.test.js`; `10` DB + `4` bookingAcceptance MySQL integration tests skipped here because MySQL is unreachable in sandbox — to be verified locally against `docker compose up -d`).
- `0` test assertions modified; `python3 docs/agents/tools/ledger-lint.py` passed (`✓ ledger ok`).

### 3-Specialist Parallel Review & Fixes (2026-11-22)
Parallel read-only review (Performance & SQL Specialist, Security & Invariant Engineer, Domain & Edge-Case Auditor) surfaced 7 issues, all fixed on `feat/segment-core-logic`:
1. **Persisted lazy reconciliation on domain errors:** Committed `reconcileRideBookings` updates/notifications before rethrowing `BookingDomainError` so departure-time expirations and `pending_reconfirmation` lapses are never rolled back.
2. **Authorization & `D-019` guards:** Added `users.is_suspended` checks for driver & passenger (`D-013`, `D-016`), self-booking guard, and duplicate active booking guard per passenger per ride (`D-019`).
3. **Strict `D-003` selective rejection:** Restricted `findCompetingPendingBookingsToReject` to segments whose capacity *just* dropped from `> 0` to `0` (`pre.freeSeats > 0 && post.freeSeats === 0`).
4. **SQL batching & index alignment:** Replaced N+1 loops with batched `UPDATE ... WHERE id IN (?)` and multi-row `INSERT INTO notifications (...) VALUES ? ON DUPLICATE KEY UPDATE id = id`; dropped `ORDER BY id ASC` from the locked `bookings` query (sorting in JS).
5. **Input validation & edge cases:** Normalized/validated positive integer IDs (`rideId`, `bookingId`, `driverId`), validated active `b.price_lei` in `validateTripCostCap`, allowed `pickupDistKm === dropoffDistKm` (`0` lei), rejected numeric `declaredTripCost` with `> 2` decimal places, and guarded soft-removed stops in `getAvailableSeatsForRange`.
6. **Regression tests:** Added unit tests (`domain.test.js`: 18 passing) and MySQL integration tests (`bookingAcceptance.test.js`: 6 integration tests including error-code concurrency check, persisted departure-time expiry, and suspended/self/duplicate guards).

---

## Session 2026-11-22 (Part 3) — Slice 3: Express API Foundation, Auth (JWT + RBAC), OpenAPI & CI (`feat/express-auth-ci`)

### What was planned & built
1. **Ledger updates (`Q-002`, `Q-005`):** Marked `Q-002` and `Q-005` as `answered` in `docs/agents/OPEN-QUESTIONS.md` with the accredited Romanian university root + subdomain + `EXTRA_UNIVERSITY_DOMAINS` rule (`D-004`).
2. **Express API & Middleware (`D-002`, `D-013`, `D-014`):** Added `express`, `cors`, `helmet`, `zod`, `jsonwebtoken`, `swagger-ui-express`, and devDependency `supertest`. Built `backend/src/app.js` (injectable `pool` factory), `backend/src/server.js` (startup `migrate()`/`seed()` + graceful shutdown), `backend/src/middleware/validate.js` (Zod), `backend/src/middleware/errorHandler.js`, `GET /api/health` (`200 { status: 'ok', db: 'up' }` / `503`), and OpenAPI 3.0 spec at `GET /api/openapi.json` & `GET /api/docs`.
3. **Auth, University Domain Allowlist & Live-DB RBAC (`D-004`, `D-013`, `D-018`):** Built `backend/src/domain/universityDomains.js`, `backend/src/middleware/auth.js` (`signAccessToken`, `requireAuth` verifying live DB `role` & `is_suspended`, `requireRole`), and `backend/src/routes/auth.js` (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` with `bcryptjs` cost 10, `university_badge_note: "domain-validated (not identity-verified)"`, and optional `gender`).
4. **GitHub Actions CI (`D-015`):** Created `.github/workflows/ci.yml` with MySQL 8.0 service container running `npm test --prefix backend` and `python3 docs/agents/tools/ledger-lint.py` on `push` to `main` and `pull_request`.
5. **Tests (TDD):** Added `backend/tests/universityDomains.test.js` (5 unit tests) and `backend/tests/auth.test.js` (6 Supertest + MySQL integration tests on `studride_test_auth`).

### Verification
- TDD red run confirmed `universityDomains.test.js` failed on missing module; green run: **29 passed | 22 skipped (51)** (`5/5` `universityDomains.test.js`, `18/18` `domain.test.js`, `6/6` static `database.test.js`; `22` MySQL integration tests skipped in sandbox due to `ECONNREFUSED`).
- `0` test assertions changed; `node --check` passed on all 7 new backend modules; `python3 docs/agents/tools/ledger-lint.py --fix` & `ledger-lint.py` passed (`✓ ledger ok`).

### 3-Specialist Parallel Review & Fixes (Slice 3)
Parallel read-only review (Performance & SQL Specialist, Security & Invariant Engineer, Domain & Edge-Case Auditor) surfaced 6 issues, all fixed on `feat/express-auth-ci`:
1. **Express 5 `validateQuery` crash (`D-014`):** Redefined `req.query` via `Object.defineProperty` in `backend/src/middleware/validate.js` and added Supertest regression test (`backend/tests/validate.test.js`).
2. **Strict DNS label regex:** Replaced loose domain regex in `backend/src/domain/universityDomains.js` with `/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/` and added edge-case tests rejecting leading/consecutive dots, hyphen-bounded labels, and malformed `EXTRA_UNIVERSITY_DOMAINS`.
3. **Complete `D-004` badge disclosure:** Updated `UNIVERSITY_BADGE_NOTE` and `openapi.js` to `'domain-validated (not identity-verified; mailbox ownership unverified)'` and returned `null` when `!row.university_domain`.
4. **Security hardening:** Raised `JWT_SECRET` floor to `>= 32` UTF-8 bytes in `app.js`, defaulted `corsOrigin` to `false` (fail closed), enforced `<= 72` UTF-8 bytes on bcrypt passwords in Zod (`routes/auth.js`), added `permissions: { contents: read }` and passwordless `mysqladmin ping` healthcheck in `.github/workflows/ci.yml`.
5. **Server lifecycle robustness:** Added `shuttingDown` guard, `try/catch` around `pool.end()`, `server.closeIdleConnections?.()`, `server.on('error', ...)` cleanup, and a loud startup warning if `ADMIN_PASSWORD`/`MODERATOR_PASSWORD` are unset in `server.js`.
6. **Test & CI robustness:** Wrapped `migrateConn` in `try/finally` in `auth.test.js` and made `database.test.js`, `bookingAcceptance.test.js`, and `auth.test.js` fail loudly when `process.env.CI` is set and MySQL is unreachable.

---

## Session 2026-11-23 — Slice 4A: Geocoding Cache, Rides Publishing, Spatial Segment Search & Recurring Rides (`feat/rides-search-geocoding`)

### What was planned & built
1. **Ledger & Architecture updates (`D-020`, `C-001`, `PATTERN-002`, `PATTERN-003`):**
   - Recorded `D-020` (UTC storage in MySQL `DATETIME` with `Europe/Bucharest` wall-clock interpretation via native `Intl` for recurring ride `departure_time`, search `date`, and `D-016` same-day cancellation checks) in `docs/agents/DECISIONS.md`.
   - Recorded `C-001` (OpenStreetMap Nominatim usage policy: custom `User-Agent`, `<= 1` req/sec outbound throttling, MySQL cache persistence, zero throttling on cache hits or test mocks) in `docs/agents/CONTRACTS.md`.
   - Recorded candidate patterns `PATTERN-002` (isolated throwaway MySQL DB per integration test file) and `PATTERN-003` (injectable `fetchFn` and `nowFn`) in `docs/agents/PATTERNS.md`, and refreshed `docs/agents/ARCHITECTURE.md`.
2. **Pure Domain Modules (`D-006`, `D-016`, `D-017`, `D-020`):**
   - `backend/src/domain/geo.js`: `haversineKm` and `boundingBox` (SQL prefilter on `idx_stops_coords` before exact Haversine evaluation).
   - `backend/src/domain/recurrence.js`: `dayOfWeekName`, `ruleAppliesOn`, `bucharestLocalToUtc`, `bucharestDateOf`, `bucharestDayBounds`, and `buildInstanceTimes` (DST-aware `Europe/Bucharest` conversion using native `Intl.DateTimeFormat`).
   - `backend/src/domain/seriousnessScore.js`: `computeSeriousnessScore` (event-sourced replay from 100% with `-5` / `-3` penalties, `[0, 100]` clamping, and `+1` recovery per full 7 clean days), `isPublishingBanned` (7-day `driver_late_cancel` ban), and `isWithinLateCancelWindow`.
3. **Services & Express Routes (`D-003`, `D-005`, `D-006`, `D-009`, `D-010`, `D-014`, `D-016`, `D-017`, `D-018`):**
   - `backend/src/errors.js`: `ApiError(statusCode, code, message)` for clean 4xx/502 error handling.
   - `backend/src/services/geocodingService.js` & `backend/src/routes/geocoding.js`: `GET /api/geocoding/search` (`geocoding_cache` → `known_places` → Nominatim) and `GET /api/geocoding/reverse` (4-decimal rounded coords → `geocoding_cache` → Nominatim) with SHA-256 `query_hash` (`fwd:` / `rev:` namespace), injectable `fetchFn`, and outbound-only throttling (`C-001`).
   - `backend/src/services/rideService.js` & `backend/src/routes/rides.js`: `POST /api/rides` (Zod validation, server-assigned `stop_order` 10, 20, 30..., `D-018` `women_only` guard, `D-016` 7-day publishing ban guard), `GET /api/rides/:rideId` (public ride details, ordered active stops, per-segment availability + `D-010` proportional prices, driver summary with live `D-016` seriousness score and `D-004` badge note, safe confirmed passengers list), and `GET /api/rides` (spatial segment search with default `1 km` / max `5 km` radius per `D-017`, filters, lazy per-ride reconciliation in sorted short transactions, `free_seats >= 1`, and `segment_price_lei`).
   - `backend/src/services/recurringRideService.js` & `backend/src/routes/recurringRides.js`: `POST /api/recurring-rides`, `POST /api/recurring-rides/:ruleId/exceptions` (cancels concrete ride instance and all `pending`, `confirmed`, and `pending_reconfirmation` bookings, sends idempotent notifications, and records a `driver_late_cancel` infraction if seat-holding passengers exist within the same-day departure window), and on-demand materialisation (`INSERT IGNORE INTO rides` on `uq_rule_instance`, inserting `ride_stops` only when `affectedRows === 1`, skipping exception dates, suspended drivers, and 7-day-banned drivers).
   - Wired routers in `backend/src/app.js` and documented all 6 endpoints and schemas in `backend/src/openapi.js`.
4. **Tests (TDD):**
   - `backend/tests/geo.test.js` (8 unit tests), `backend/tests/recurrence.test.js` (12 unit tests), `backend/tests/seriousnessScore.test.js` (13 unit tests), and `backend/tests/rides.test.js` (32 Supertest + MySQL integration tests on `studride_test_rides`).

### Verification
- TDD red run confirmed `geo.test.js`, `recurrence.test.js`, and `seriousnessScore.test.js` failed on missing modules (`8ea8635`).
- Green run (`npm test --prefix backend`): **65 passed | 56 skipped (121)** in sandbox (`8/8` `geo.test.js`, `12/12` `recurrence.test.js`, `13/13` `seriousnessScore.test.js`, `18/18` `domain.test.js`, `5/5` `universityDomains.test.js`, `3/3` `validate.test.js`, `6/6` static `database.test.js`); full local Docker MySQL 8 run passed **100%** (0 skipped) after passing through explicit `ApiError` 5xx responses (`502 GEOCODING_UNAVAILABLE`) in `backend/src/middleware/errorHandler.js` (`06e9f49`).
- `python3 docs/agents/tools/ledger-lint.py --fix` and `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

### 3-Specialist Parallel Review & Fixes (Slice 4A)
Parallel read-only review (Performance & SQL Specialist, Security & Invariant Engineer, Domain & Edge-Case Auditor) verified transaction boundaries, `FOR SHARE`/`FOR UPDATE` + `INSERT IGNORE` concurrency locking, spatial index usage, auth/RBAC/PII boundaries, Zod coercion guards, and `C-001` Nominatim throttling, and surfaced 4 domain/edge-case findings, all fixed on `feat/rides-search-geocoding`:
1. **`searchRides` best available stop pair within `radiusKm` (`backend/src/services/rideService.js`):** Replaced single pre-availability `bestStopPair` selection with distance-ordered `candidateStopPairs`, choosing the closest `(pickup, dropoff)` pair within `radiusKm` that has `getAvailableSeatsForRange(...) >= 1` after lazy reconciliation (plus integration regression test in `rides.test.js`).
2. **Lazy reconciliation before `addException` cancellation (`backend/src/services/recurringRideService.js`):** Invoked `reconcileRideBookings(conn, { rideId: ride.id, ride, now })` inside the `addException` transaction before inspecting/cancelling bookings so an overdue `pending_reconfirmation` (`reconfirm_deadline <= now` per `D-007`) lapses to `expired` first and never falsely triggers a `driver_late_cancel` infraction (`D-016`) (plus integration regression test in `rides.test.js`).
3. **OpenAPI `RecurringRule` & `RuleStop` schemas (`backend/src/openapi.js`):** Added the 6 `RideOptions` fields (`available_seats`, `declared_trip_cost`, `luggage_allowed`, `pets_allowed`, `smoking_allowed`, `women_only`) to `RecurringRule.properties.rule` and added `RuleStop` (with `stop_order`) for `RecurringRule.properties.stops`.
4. **Europe/Bucharest spring-forward DST gap (`backend/src/domain/recurrence.js`):** Updated `bucharestLocalToUtc` so non-existent spring-forward wall-clock times (e.g. `03:30` on the last Sunday of March) resolve forward (`04:30` EEST / `01:30Z`) rather than stepping backward (`02:30` EET / `00:30Z`) (plus unit test in `recurrence.test.js`).

---

## Session 2026-11-23 (Part 2) — Slice 4B: Bookings Lifecycle, Driver Stop Editing (`D-007`), and Cancellations / Infractions (`D-016`) (`feat/bookings-stop-edits-cancellations`)

### What was planned & built
1. **Ledger & Architecture updates (`PATTERN-002`, `PATTERN-003`):**
   - Marked `PATTERN-002` and `PATTERN-003` as `Confirmed: 2026-11-23` in `docs/agents/PATTERNS.md`.
   - Updated `docs/agents/ARCHITECTURE.md` with `bookingService.js`, `routes/bookings.js`, and the new ride booking/stop-edit/cancel endpoints.
2. **Pure Domain Helpers (`backend/src/domain/seriousnessScore.js`, `D-016`):**
   - `isWithinPassengerLateCancelWindow`: strictly `< 4 hours` before departure (`0 < departureTime - now < 4h`).
   - `calculatePassengerCancellationFee`: 50% of booked segment `price_lei` with exact round-half-up, capped at `20` lei.
   - `hasRecentCancellationBadge`: `true` if a `driver_late_cancel` infraction occurred within the last 30 days (`"Anulare recentă"` badge).
3. **Transactional Booking Lifecycle (`backend/src/services/bookingService.js`, `bookingAcceptanceService.js`, `routes/bookings.js`, `routes/rides.js`):**
   - `POST /api/rides/:rideId/bookings`: locks `rides` -> `ride_stops` -> `bookings` (`FOR UPDATE`), runs `reconcileRideBookings`, enforces active future ride, blocks driver self-booking (`403 SELF_BOOKING_NOT_ALLOWED`), enforces `D-018` `women_only` (`403 WOMEN_ONLY_NOT_ALLOWED`), validates active ordered pickup/dropoff stops (`pickup.stop_order < dropoff.stop_order`), prevents duplicate non-terminal booking on the same ride (`409 DUPLICATE_ACTIVE_BOOKING`, `D-019`), verifies `>= 1` free seat (`D-005`) and `D-010` trip cost cap, locks `price_lei`, sets computed `expires_at = ride.departure_time` (`D-003`), and inserts idempotent driver notification `booking_requested:${bookingId}` (`D-011`).
   - `POST /api/bookings/:bookingId/accept`: wires `acceptBooking` (`SELECT FOR UPDATE` + lazy reconciliation + `D-003` selective competing auto-rejection) and adds idempotent passenger notification `booking_accepted:${bookingId}`.
   - `POST /api/bookings/:bookingId/reject`: rejects a `pending` booking inside a `FOR UPDATE` transaction after lazy reconciliation and sends idempotent notification `booking_rejected:${bookingId}`.
   - `GET /api/bookings/me` and `GET /api/rides/:rideId/bookings`: run `reconcileRidesLazily` first and return enriched booking payloads.
4. **Driver Stop / Schedule Editing & Passenger Reconfirmation (`backend/src/services/rideService.js`, `bookingService.js`, `D-007`, `D-010`, `D-011`):**
   - `PATCH / PUT /api/rides/:rideId/stops`: edits, inserts, and soft-removes stops inside a `FOR UPDATE` transaction after `reconcileRideBookings`. Preserves positive monotonic `stop_order` on soft-removed stops (`removed_at IS NOT NULL`) between active multiples-of-10 stops so `pending_reconfirmation` bookings referencing removed stops continue to reserve segment capacity in `segmentAvailability.js`. Keeps existing bookings' locked `price_lei` immutable (`D-007`, `D-010`), transitions affected `confirmed` bookings to `pending_reconfirmation` with `computeReconfirmDeadline` and idempotent notifications, and auto-rejects `pending` bookings referencing removed stops.
   - `POST /api/bookings/:bookingId/reconfirm`: blocks reconfirmation with `409 STOP_REMOVED` if the booking's own pickup or dropoff stop was soft-removed, lazily lapses overdue bookings (`409 BOOKING_NOT_PENDING_RECONFIRMATION`), and restores on-time bookings to `confirmed` with idempotent driver notification `booking_reconfirmed:${bookingId}`.
5. **Cancellations, Seriousness Infractions & 30-Day Badge (`D-016`, `D-011`, `D-020`):**
   - `POST /api/bookings/:bookingId/cancel`: cancels a passenger's non-terminal booking; records `passenger_late_cancel` (`-3` pp) and `cancellation_fee_lei` (`50%` capped at `20` lei) only when cancelling a `confirmed` booking `< 4h` before departure (`pending` and `pending_reconfirmation` are exempt).
   - `POST /api/rides/:rideId/cancel`: cancels an active future ride and all non-terminal bookings after `reconcileRideBookings`, notifies affected passengers idempotently, and records `driver_late_cancel` (`-5` pp) when seat-holding passengers exist on the `Europe/Bucharest` departure day.
   - Exposed `has_recent_cancellation_badge` on driver summaries in `GET /api/rides/:rideId` and `GET /api/rides`, and documented all 9 new endpoints and schemas in `backend/src/openapi.js`.
6. **Tests (TDD):**
   - `backend/tests/seriousnessScore.test.js` (6 new unit tests, 19 total).
   - `backend/tests/bookings.test.js` (9 Supertest + MySQL integration tests on dedicated throwaway DB `studride_test_bookings_api`).

### 3-Specialist Parallel Review & Fixes (Slice 4B)
Parallel read-only review (Performance & SQL Specialist, Security & Invariant Engineer, Domain & Edge-Case Auditor) verified canonical lock ordering (`rides` -> `ride_stops` -> `bookings` `FOR UPDATE`), commit-on-lazy-expiry, `D-013` auth/ownership boundaries, `D-018` `women_only` guards, `D-019` single-seat & duplicate active booking prevention, `D-016` infraction & fee conditions, and `openapi.js` accuracy across all 9 endpoints, and surfaced 3 multi-edit edge cases plus 1 rollback wrapper improvement, all fixed on `feat/bookings-stop-edits-cancellations`:
1. **Consecutive stop edits while already in `pending_reconfirmation` (`backend/src/services/rideService.js`):** Updated `editRideStops` to also re-evaluate existing `pending_reconfirmation` bookings when a second stop edit touches their route or changes `departure_time`, updating `reconfirm_deadline` via `computeReconfirmDeadline` and notifying the passenger.
2. **Capacity preservation when leading stops are soft-removed (`backend/src/services/rideService.js`):** Anchored soft-removed stops inside the active stop intervals using both surviving stop order bounds and `distance_from_origin_km` (clamped at index `0` so removed origin/leading stops sit inside the first active segment `[10, 20)` rather than `< 10`), ensuring `computeSegmentAvailability` continues to reserve the seat until `reconfirm_deadline` lapses.
3. **Notification keys across repeated edit/reconfirm cycles (`backend/src/services/rideService.js`, `backend/src/services/bookingService.js`):** Included `nowIso` in `stop_edit_reconfirm` keys and sequence suffixing on subsequent `booking_reconfirmed` notifications so repeated edit -> reconfirm -> edit -> reconfirm cycles never drop notifications on `ON DUPLICATE KEY UPDATE`.
4. **Defensive rollback wrapper (`backend/src/services/bookingAcceptanceService.js`):** Wrapped `await conn.rollback()` in `try/catch` to match `finishTx`.

---

## Session 2026-11-23 (Part 3) — Slice 5: Ride Chat, Notifications (`D-011`), Post-Arrival Mutual Ratings (`D-008`), and Moderation / Admin Suspension Cascade (`D-013`, `D-016`) (`feat/chat-notifications-reviews-moderation`)

### What was planned & built
1. **Ledger & Architecture updates (`PATTERN-002`, `PATTERN-003`):**
   - Promoted `PATTERN-002` (isolated throwaway MySQL DB per integration test file) and `PATTERN-003` (injectable `fetchFn` and `nowFn`) from `candidate` to `approved` in `docs/agents/PATTERNS.md`.
   - Updated `docs/agents/ARCHITECTURE.md` with the new Slice 5 services and routers.
2. **Ride Chat Messages (`backend/src/services/chatService.js`, `backend/src/routes/rides.js`, `D-011`, `D-013`, `D-014`):**
   - `GET /api/rides/:rideId/messages` and `POST /api/rides/:rideId/messages`: runs `reconcileRidesLazily` first so overdue `pending_reconfirmation` or `pending` bookings transition to `expired` before checking membership.
   - Enforces strict `D-011` participant membership (`isAuthorizedChatParticipant`: only the ride's driver and passengers with `confirmed` or `pending_reconfirmation` bookings; `403 FORBIDDEN` for `pending`, `cancelled`, `rejected`, `expired`, or outsiders).
   - Orders messages deterministically by `created_at ASC, id ASC`, returns safe sender summary (omitting `email`, `phone`, `gender`, `password_hash`), blocks posting to cancelled rides (`409 RIDE_NOT_ACTIVE`) while allowing the driver to read history, and fans out idempotent `chat_message` notifications to all other active chat participants.
3. **Notifications Polling & Read State (`backend/src/services/notificationService.js`, `backend/src/routes/notifications.js`, `D-011`, `D-013`, `D-014`):**
   - `GET /api/notifications`: reconciles lazy expirations/lapses on caller's rides first, supports `?unreadOnly=true|false`, and returns `{ notifications, unread_count }` ordered `created_at DESC, id DESC`.
   - `PATCH /api/notifications/:notificationId/read` (owner-checked, sets `is_read = TRUE`) and `POST /api/notifications/read-all` (marks all caller notifications `is_read = TRUE`).
4. **Post-Arrival Mutual Star Ratings & Public Reputation (`backend/src/services/reviewService.js`, `backend/src/routes/rides.js`, `backend/src/routes/users.js`, `D-008`, `D-013`, `D-014`, `D-016`):**
   - `POST /api/rides/:rideId/reviews`: reconciles lazy expirations/lapses first, blocks cancelled rides (`409 RIDE_CANCELLED`), locks submissions until `estimated_arrival_time <= now` (`403 REVIEW_BEFORE_ARRIVAL`), blocks self-reviews (`400 SELF_REVIEW_NOT_ALLOWED`), enforces mutual direction strictly between the driver and a `confirmed` passenger on that ride (`403 NOT_CONFIRMED_PARTICIPANT`), enforces 1 review per `(ride_id, reviewer_id, reviewed_user_id)` (`409 DUPLICATE_REVIEW`), and notifies the reviewed user.
   - `GET /api/users/:userId/reviews` (and `GET /api/users/:userId`): public endpoint returning `{ user, reviews }` with dual reputation metrics (`rating_average`, `rating_count`, `seriousness_score`, `has_university_badge`, `university_badge_note`, `has_recent_cancellation_badge`) and zero PII.
5. **Moderation Reports & Transactional Admin Suspension Cascade (`backend/src/services/moderationService.js`, `backend/src/routes/reports.js`, `backend/src/routes/admin.js`, `D-013`, `D-016`):**
   - `POST /api/reports`: requires at least one of `reported_user_id`, `ride_id`, or `message_id`, blocks self-reporting (`400`), and verifies referenced entities exist (`404`).
   - `GET /api/admin/reports` & `PATCH /api/admin/reports/:reportId` (`moderator`, `admin`).
   - `GET /api/admin/users` (`moderator`, `admin`): lists users with email, seriousness scores, infraction counts, star ratings, and suspension status (`password_hash` omitted).
   - `POST /api/admin/users/:userId/suspend` & `POST /api/admin/users/:userId/unsuspend` (`moderator`, `admin`): enforces role hierarchy (`canModerateTargetUser`), locks affected active future rides in ascending `ride.id` order (`FOR UPDATE`), calls `reconcileRideBookings` before cancelling non-terminal bookings, cancels upcoming published rides (notifying passengers), cancels upcoming passenger bookings (freeing segment seats and notifying drivers), and assesses **zero** `user_infractions` or `cancellation_fee_lei` (`D-016`).
   - `POST /api/admin/rides/:rideId/cancel` (`moderator`, `admin`), `PATCH /api/admin/users/:userId/role` (`admin` only), and `GET /api/admin/stats` (`admin` only).
   - Documented all new endpoints and schemas in `backend/src/openapi.js`.
6. **Tests (TDD):**
   - `backend/tests/communityModeration.test.js`: 4 pure unit tests + 4 comprehensive Supertest + MySQL integration tests on isolated throwaway DB `studride_test_community_mod`.

### 3-Specialist Parallel Review & Fixes (Slice 5)
Parallel read-only review (Performance & SQL Specialist, Security & Invariant Engineer, Domain & Edge-Case Auditor) verified canonical lock ordering (`users` -> ascending `ride.id` `rides` -> `bookings` `FOR UPDATE`), `reconcileRideBookings` execution before cascade cancellations, strict `D-011` chat membership & immediate `403` revocation, `D-008` post-arrival mutual ratings, `D-016` zero infractions/fees on moderation suspension cascade, `D-013` live-DB RBAC, `D-014` Zod validation, and strict PII boundaries, and surfaced 4 findings, all fixed on `feat/chat-notifications-reviews-moderation`:
1. **`moderateCancelRide` past-ride guard & commit-on-lazy-expiry (`backend/src/services/moderationService.js`):** Blocked cancelling rides that have already departed (`new Date(ride.departure_time).getTime() <= now.getTime()` -> `409 RIDE_ALREADY_DEPARTED`) so completed historical trips cannot be retroactively cancelled to lock out `D-008` post-arrival ratings, and committed `reconcileRideBookings` lazy expirations/lapses before rethrowing `ApiError` (`hasReconciledChanges && !hasMutatedTarget`).
2. **Indirect self-report & cross-entity mismatch guards in `createReport` (`backend/src/services/moderationService.js`):** Checked `ride.driver_id === user.id` (when reporting a ride directly) and `message.sender_id === user.id` (`400 SELF_REPORT_NOT_ALLOWED`), and verified `message.ride_id === ride_id` (`400 REPORT_TARGET_MISMATCH`) when both `ride_id` and `message_id` are supplied.
3. **Defense-in-depth & repeat-call notification idempotency (`backend/src/services/moderationService.js`):** Explicitly rejected non-moderator/non-admin actors in `canModerateTargetUser` (`403 FORBIDDEN`) and emitted `account_suspended` / `account_unsuspended` notifications only when `target.is_suspended` actually transitions (`false -> true` or `true -> false`).
4. **OpenAPI spec alignment (`backend/src/openapi.js`):** Added `minLength: 1` to `reason` on `POST /api/admin/users/{userId}/suspend` and `POST /api/admin/rides/{rideId}/cancel`, and documented `400` responses for invalid path parameters on `PATCH /api/notifications/{notificationId}/read` and `POST /api/admin/rides/{rideId}/cancel`.

---

## Session 2026-11-23 (Part 4) — Slice 6: Frontend Foundation, Auth, Ride Search & Details, and Publish Ride (Single & Recurring) (`feat/frontend-foundation-search-publish`)

### What was planned & built
1. **Design Mocks, Registry & Ledger (`DS-005`, `DS-006`, `DS-010`, `PATTERN-001`):**
   - Created HTML mocks `docs/design/mocks/DS-005-ride-details.html`, `docs/design/mocks/DS-006-publish-ride.html`, and `docs/design/mocks/DS-010-public-profile.html` following the Warm Cream / Deep Forest Green light tokens and Neutral Charcoal / Forest Green dark tokens (`DS-001`).
   - Updated `docs/design/DESIGN.md` and `docs/design/registry.yaml` (`DS-001`–`DS-006`, `DS-010` marked `implemented`), and marked `PATTERN-001` `Confirmed: 2026-11-23` in `docs/agents/PATTERNS.md`.
2. **Batched Backend Search Card Enrichment (`backend/src/services/rideService.js`, `backend/src/openapi.js`):**
   - Enriched `searchRides()` (`GET /api/rides`) with batched SQL queries (zero N+1 queries) to return `driver.rating_average`, `driver.rating_count`, `driver.seriousness_score`, `declared_trip_cost`, `stops`, and `price_lei` (preserving `segment_price_lei` and zero PII exposure), and added a dedicated integration test in `backend/tests/rides.test.js`.
3. **React 19 + Vite SPA Foundation (`frontend/`, `D-001`, `D-002`, `D-004`, `D-013`, `D-014`):**
   - Configured `frontend/package.json`, `frontend/vite.config.js` (proxying `/api` to `process.env.VITE_API_PROXY_TARGET || 'http://localhost:3001'`), `frontend/index.html` (`<html lang="ro">`, JSON-LD `WebSite` schema, `Fraunces` + `DM Sans` fonts), and `frontend/src/tokens.css` (zero raw hex in React components, zero `dangerouslySetInnerHTML`).
   - Built `frontend/src/api/client.js` (`apiRequest`, `ApiError`, JWT Bearer header injection from `localStorage`), `frontend/src/context/ThemeContext.jsx` (light/dark toggle persisted in `localStorage` with `prefers-color-scheme` fallback), `frontend/src/context/AuthContext.jsx` (hydrated via `GET /api/auth/me`, handling `401` and `403 ACCOUNT_SUSPENDED`), and `frontend/src/hooks/useDocumentMeta.js` (per-route `<title>` and `<meta name="description">`).
4. **Core Screens (`DS-002`, `DS-003`, `DS-004`, `DS-005`, `DS-006`, `DS-010`):**
   - `LandingSearchPage.jsx` (`/` — `DS-002`) & `SearchResultsPage.jsx` (`/rides` — `DS-004`): debounced geocoding autocomplete (`GeocodeAutocomplete.jsx`, `GET /api/geocoding/search`), radius selector (`1/3/5 km`, `D-017`), `womenOnly` & `universityOnly` filters, travel-ticket ride cards with dual reputation (`D-016`), 30-day `"Anulare recentă"` badge, expandable stops (`D-005`), dynamic `price_lei` (`D-010`), topographic `RouteMap.jsx`, and transparent fuel-split breakdown box.
   - `AuthPage.jsx` (`/login` — `DS-003`): tabbed Register & Login card with live Romanian university domain detector (`Validat pe domeniu (nu identitate verificată)` per `D-004`), optional private gender selector (`D-018`), and inline validation.
   - `RideDetailsPage.jsx` (`/rides/:rideId` — `DS-005`) & `PublicProfilePage.jsx` (`/profile/:userId` — `DS-010`): ordered stop timeline with per-segment availability and dynamic `D-010` segment pricing, interactive pickup/drop-off segment selector, driver reputation card, confirmed passengers list, and public profile reviews (`GET /api/users/:userId/reviews`).
   - `PublishRidePage.jsx` (`/publish` — `DS-006`): single ride (`POST /api/rides`) and recurring rule (`POST /api/recurring-rides`, `D-006`, `D-020`) modes, dynamic stop builder with forward autocomplete + map click reverse geocoding (`D-009`), vehicle fuel consumption calculator feeding `declared_trip_cost`, live `D-010` seat cost cap preview, and `women_only` toggle gated by `user.gender === 'female'` (`D-018`).
5. **Tests & CI (`frontend/tests/`, `.github/workflows/ci.yml`):**
   - Added 13 Vitest unit/component tests across 4 files (`apiAndAuth.test.jsx`, `AuthPage.test.jsx`, `RideSearchAndDetails.test.jsx`, `PublishRidePage.test.jsx`) and added frontend test + production build steps to GitHub Actions CI (`D-015`).

### Manual Browser QA Fixes (Slice 6)
1. **Removed all internal ledger/spec IDs from user-facing UI copy (`frontend/index.html`, `frontend/src/**`):** Replaced every rendered occurrence of `D-001`..`D-020`, `DS-001`..`DS-010`, `SURVEY.md`, `P18`, and `Slice 7` in visible text, badges, tooltips, `<title>`, `<meta name="description">`, and `aria-label` attributes with natural Romanian copy, and added a Vitest regression guard in `frontend/tests/RideSearchAndDetails.test.jsx`.
2. **Idempotent demo-data seed (`backend/src/db/seedDemo.js`, `npm run seed:demo --prefix backend`):** Added a standalone idempotent demo seed script (kept separate from `backend/database/seed.js` so all backend tests remain untouched) that populates 4 demo university drivers (including a female driver with a `women_only` ride), 5 upcoming multi-stop rides across popular Romanian student corridors (Sibiu↔Cluj-Napoca, Sibiu→Brașov→București, Timișoara→Deva→Sibiu, Brașov→București), and sample completed reviews. Documented in `README.md`.

### 3-Specialist Parallel Review & Fixes (Slice 6)
Parallel read-only review (Performance Specialist, Security Engineer, SEO & GEO Expert) verified zero N+1 SQL queries in `searchRides()`, zero XSS (`D-014`), zero PII exposure on public endpoints, `D-018` `women_only` guards, `<html lang="ro">`, JSON-LD `WebSite` structured data, unique per-route `<title>` & `<meta name="description">`, and semantic HTML5 landmarks, and surfaced 12 concrete improvements, all fixed on `feat/frontend-foundation-search-publish`:
1. **Eliminated duplicate `GET /api/rides` requests & added `AbortController` (`frontend/src/pages/SearchResultsPage.jsx`):** Drove search fetches cleanly from a single `useEffect` with `AbortController` cleanup, removing double-fetches on radius chip clicks and defaulting `date` to `""` (all upcoming rides) when omitted.
2. **Resolved typed origin/destination against `KNOWN_SURVEY_PLACES` (`frontend/src/pages/LandingSearchPage.jsx`, `frontend/src/domain/bucharestTime.js`):** Added `resolveKnownSurveyPlace` (case- and diacritics-insensitive) so typing a city without clicking the autocomplete dropdown never submits stale coordinates.
3. **`GeocodeAutocomplete` abort guards & outside-click / `Escape` close (`frontend/src/components/GeocodeAutocomplete.jsx`):** Guarded `catch`/`finally` with `if (controller.signal.aborted) return;` and closed the suggestions listbox on `Escape` and outside `mousedown`.
4. **Skipped redundant `onBlur` geocoding (`frontend/src/pages/PublishRidePage.jsx`):** Skipped `/api/geocoding/search` calls on stop `onBlur` when `city_name` already matches `KNOWN_SURVEY_PLACES` and coordinates are populated.
5. **Pre-grouped `allStops` and `allBookings` into `Map`s (`backend/src/services/rideService.js`):** Eliminated inner `O(R × S)` and `O(R × B)` `.filter()` scans inside `searchRides()`.
6. **DST-aware `Europe/Bucharest` offset in `buildIsoTimestampFromDateAndTime` (`frontend/src/domain/bucharestTime.js`, `D-020`):** Mirrored `bucharestLocalToUtc` (`Intl.DateTimeFormat`, handling both winter `+02:00` EET and summer `+03:00` EEST) and threw `RangeError` on invalid dates instead of fabricating `Date.now() + 1h` (plus unit test in `frontend/tests/apiAndAuth.test.jsx`).
7. **Mid-session `401` / `403 ACCOUNT_SUSPENDED` cleanup (`frontend/src/api/client.js`, `frontend/src/context/AuthContext.jsx`, `D-013`):** Registered `setAuthFailureListener` so any mid-session `401` or `403 ACCOUNT_SUSPENDED` on protected API calls clears `studride_jwt` from `localStorage`, resets `user` to `null`, and surfaces the error (plus component test in `frontend/tests/apiAndAuth.test.jsx`).
8. **Credential hygiene (`frontend/src/pages/AuthPage.jsx`, `backend/src/db/seedDemo.js`):** Defaulted password fields in `AuthPage.jsx` to `''` and replaced the fallback password literal in `seedDemo.js` with `process.env.DEMO_USER_PASSWORD || crypto.randomBytes(16).toString('base64url')`.
9. **Error-state `<h1>` headings (`frontend/src/pages/RideDetailsPage.jsx`, `frontend/src/pages/PublicProfilePage.jsx`):** Added explicit `<h1>` headings to the error/not-found views on both dynamic pages.
10. **WAI-ARIA combobox/listbox attributes (`frontend/src/components/GeocodeAutocomplete.jsx`):** Added `role="combobox"`, `aria-autocomplete="list"`, `aria-expanded`, and `aria-controls` on the `<input>` and `role="option"` on suggestion items.
11. **Clean Romanian labels (`frontend/src/pages/PublishRidePage.jsx`):** Replaced `Valabil de la (start_date)`, `Până la (end_date opțional)`, `Ora plecării (Europe/Bucharest)`, and `Additivitate exactă` with `Valabil de la`, `Până la (opțional)`, `Ora plecării (ora României)`, and `Aditivitate exactă`.
12. **`aria-pressed` on toggle chips (`LandingSearchPage.jsx`, `SearchResultsPage.jsx`, `PublishRidePage.jsx`):** Added `aria-pressed` to radius chips and recurring weekday toggle buttons.

---

## Session 2026-11-24 — Slice 7: Frontend Bookings, Passenger & Driver Dashboard (`D-007`, `D-016`), Ride Chat & Notifications (`D-011`), and Post-Arrival Mutual Reviews (`D-008`) (`feat/frontend-bookings-dashboard-chat-reviews`)

### What was planned & built
1. **Design Mocks & Registry (`DS-007`, `DS-008`):**
   - Created theme-toggleable HTML mocks `docs/design/mocks/DS-007-dashboard-notifications.html` and `docs/design/mocks/DS-008-ride-chat-reviews.html` using `DS-001` tokens.
   - Updated `docs/design/registry.yaml` (`DS-007` and `DS-008` marked `implemented`; `DS-009` kept as `draft` for Slice 8) and `docs/design/DESIGN.md`.
2. **Backend Batched Dashboard Reads & Post-Arrival Ride Completion (`backend/src/services/rideService.js`, `recurringRideService.js`, `bookingService.js`, `routes/rides.js`, `routes/recurringRides.js`, `openapi.js`):**
   - Added `GET /api/rides/me` (`listMyDrivenRides`): runs `reconcileRidesLazily` on the caller's published rides and batches `ride_stops` and non-PII `bookings` via `IN (?)` + `Map` grouping (zero N+1 SQL queries).
   - Added `GET /api/recurring-rides/me` (`listMyRecurringRules`): lists the caller's recurring rules with batched template `stops` and `exceptions` via `IN (?)` + `Map` grouping.
   - Added `POST /api/rides/:rideId/complete` (`completeRide`): inside a `FOR UPDATE` transaction (after `reconcileRideBookings`), requires `ride.status === 'active'` and `estimated_arrival_time <= now` (`409 RIDE_BEFORE_ARRIVAL`, consistent with `D-008` review eligibility) and transitions `rides.status` to `'completed'`.
   - Enriched `BOOKING_SELECT_SQL` (`booking.ride`) with `driver_name` and `driver_has_university_badge`, documented the 3 endpoints in `backend/src/openapi.js`, and added an integration test in `backend/tests/bookings.test.js` (leaving all 145 existing backend test assertions untouched).
3. **Real Booking Submission on `/rides/:rideId` (`frontend/src/pages/RideDetailsPage.jsx`, `D-005`, `D-010`, `D-018`, `D-019`):**
   - Replaced the Slice 6 preview CTA with live `POST /api/rides/:rideId/bookings` (`ridesApi.createBooking`), computing minimum `free_seats` across the selected stop range, enforcing `women_only` and self-booking guards, redirecting unauthenticated visitors to `/login`, refreshing ride details with `AbortController`, and linking directly to `/rides/:rideId/chat` and `/dashboard`.
4. **Passenger & Driver Dashboard + Notifications Inbox (`frontend/src/pages/DashboardPage.jsx`, `frontend/src/components/Navbar.jsx`, `D-006`, `D-007`, `D-011`, `D-016`):**
   - Built WAI-ARIA tabbed `/dashboard` (`role="tablist"`, `role="tab"`, `aria-selected`, `role="tabpanel"`) and `/notifications` route:
     - *Passenger tab:* displays bookings (`GET /api/bookings/me`) across all lifecycle statuses, `D-007` reconfirmation (`POST /api/bookings/:id/reconfirm`) and free cancellation, two-step cancellation confirmation with explicit `< 4h` Romanian penalty & fee warning (`-3` pp and `50%` capped at `20` lei per `D-016`), chat links, and post-arrival driver rating trigger.
     - *Driver tab:* lists published rides (`GET /api/rides/me`) and recurring rules (`GET /api/recurring-rides/me`), supports accepting/rejecting pending requests (`POST /api/bookings/:id/accept` & `/reject`), inline stop/schedule editing (`PATCH /api/rides/:rideId/stops`), ride cancellation with same-day penalty warning (`POST /api/rides/:rideId/cancel`), marking rides completed after arrival (`POST /api/rides/:rideId/complete`), post-arrival passenger rating trigger, and recurring rule skip-date exceptions (`POST /api/recurring-rides/:ruleId/exceptions`).
     - *Notifications tab & Navbar badge:* polls unread count in `Navbar.jsx` with `AbortController`, supports unread-only filtering, single mark-as-read (`PATCH /api/notifications/:id/read`), and mark-all-read (`POST /api/notifications/read-all`).
5. **Ride Chat & Mutual Review Modal (`frontend/src/pages/RideChatPage.jsx`, `frontend/src/components/ReviewModal.jsx`, `D-008`, `D-011`, `D-014`):**
   - Built `/rides/:rideId/chat` with `AbortController`-backed 8-second polling (`GET / POST /api/rides/:rideId/messages`), inline `pending_reconfirmation` deadline banner, `403` access-revoked view with `<h1>`, and zero `dangerouslySetInnerHTML`.
   - Built accessible `ReviewModal.jsx` (`role="dialog"`, `aria-modal="true"`, `Escape`-key close) submitting `POST /api/rides/:rideId/reviews` (`1–5` stars + optional comment) and linking to the reviewed user's public profile.
6. **Tests (`frontend/tests/BookingsDashboardChatReviews.test.jsx`):**
   - Added 4 comprehensive Vitest component tests covering real booking submission, passenger dashboard (reconfirm, `< 4h` late-cancel warning, review modal), driver dashboard (accept booking, edit stops, complete ride, mark notification read), ride chat (message sending + XSS escaping), and zero internal spec/ledger IDs in user-facing DOM copy.

### 3-Specialist Parallel Review & Fixes (Slice 7)
Parallel read-only review (Security & Privacy Specialist, Performance & Concurrency Specialist, SEO/GEO & Accessibility Specialist) verified IDOR/RBAC controls, `FOR UPDATE` transactional locking and commit-on-lazy-expiry in `completeRide`, route ordering (`/me` before `/:rideId`), batched SQL queries in `listMyDrivenRides` and `listMyRecurringRules`, zero PII leaks, zero XSS, and zero internal spec/ledger IDs in visible UI copy, and surfaced 6 High, 11 Medium, and 5 actionable Low findings, all fixed on `feat/frontend-bookings-dashboard-chat-reviews`:
1. **Decoupled notification filter reloads & shared `AbortController` in `DashboardPage` (`HIGH-1`, `HIGH-2`):** Kept `loadDashboardData` independent of `unreadOnlyFilter`, added a dedicated `handleToggleUnreadOnly` calling only `GET /api/notifications`, and managed `activeControllerRef` across mount and all 8 mutation handlers.
2. **Lightweight message-only 8s chat polling & shared `AbortController` in `RideChatPage` (`HIGH-3`, `MEDIUM-4`):** Changed the 8-second poll to call `pollMessagesOnly` (`GET /api/rides/:rideId/messages` only) with a shared `activeControllerRef`, and added `activeControllerRef` to `RideDetailsPage`.
3. **`ReviewModal` focus management, Tab trap & re-render persistence (`HIGH-4`, `LOW-1`):** Separated the form-reset effect (`[isOpen, rideId, reviewedUserId]`) from `onClose` so parent re-renders never wipe typed comments, and added initial focus, `Tab`/`Shift+Tab` focus trapping, and focus restoration on close.
4. **WAI-ARIA roving `tabIndex`, arrow-key navigation & touch hit targets (`HIGH-5`, `HIGH-6`, `MEDIUM-6`, `MEDIUM-7`, `MEDIUM-8`, `MEDIUM-9`, `MEDIUM-10`, `MEDIUM-11`):** Added roving `tabIndex` and `ArrowLeft`/`ArrowRight` navigation across `DashboardPage`, `PublishRidePage`, and `AuthPage`; set `min-height: 44px` on `.btn`, `.tab-btn`, and `.radio-card` plus `@media (pointer: coarse)` `44×44px` on `.chip-btn`; derived `<title>` and `<h1>` from `activeTab` in `DashboardPage`; added `.sr-only`, `--color-backdrop`, `onFocus` card selection on `SearchResultsPage`, `role="status"` live regions, and `<meta name="description">` / WAI-ARIA tabpanel attributes in `DS-007` and `DS-008` mocks.
5. **`D-007` stop-removal guard on `RideChatPage` & `D-020`/`D-009` stop editor fixes on `DashboardPage` (`MEDIUM-1`, `MEDIUM-2`, `MEDIUM-3`):** Checked `pickup_stop_removed || dropoff_stop_removed` in `RideChatPage`'s reconfirmation banner (disabling reconfirm and adding `"Anulează gratuit"`), added `formatBucharestIsoDate` in `bucharestTime.js` for the inline stop editor date, and wired `resolveKnownSurveyPlace` + `geocodingApi.search` on blur when editing stop cities.
6. **Backend single-pass `rides` query & OpenAPI / code hygiene (`MEDIUM-5`, `LOW-2`, `LOW-3`, `LOW-4`, `LOW-5`):** Eliminated the duplicate `SELECT` on `rides` in `listMyDrivenRides`, added `exceptions` to `RecurringRule` in `openapi.js`, reused `auth` in `recurringRides.js`, removed unused `note` props on `UniversityBadge`, and renamed `id="d010-preview-heading"` to `id="cost-cap-preview-heading"` (keeping `data-testid="d010-seat-cap"`).

---

## Session 2026-11-25 — Slice 8: Admin/Moderation UI (`DS-009`), Shared Reporting Modal (`DS-011`), Enriched Reports Contract (`C-002`), and Production Docker / Render Deploy Readiness (`D-021`) (`feat/slice-8-admin-and-deploy`)

### What was planned & built
1. **Ledger & Architecture updates (`D-021`, `C-002`, `Q-004`, `PATTERN-004`, `PATTERN-005`):**
   - Recorded `D-021` (single-image Express + Vite SPA production container running as non-root `USER node`, `TRUST_PROXY`, `FORCE_HTTPS` `308` redirect with `/api/health` exempt, HSTS, Helmet CSP permitting `https://*.tile.openstreetmap.org` and Google Fonts without `'unsafe-inline'` scripts, `DATABASE_URL` + `DB_SSL` support, and in-memory per-user report rate limiting) in `docs/agents/DECISIONS.md`.
   - Recorded `C-002` (fixed 7-value report reason enum, `409 REPORT_ALREADY_PENDING` deduplication per `(reporter, target)`, and single `LEFT JOIN` enriched `GET /api/admin/reports` response with zero sensitive PII) in `docs/agents/CONTRACTS.md`.
   - Marked `Q-004` as `answered` (Render Docker Web Service + managed MySQL 8 via `render.yaml`) in `docs/agents/OPEN-QUESTIONS.md`.
   - Added candidate patterns `PATTERN-004` (accessible WAI-ARIA modal dialog with focus trap, Escape close, and focus restoration) and `PATTERN-005` (single-query JOIN or `IN`-batched list endpoints preventing UI N+1 fan-out) in `docs/agents/PATTERNS.md`, and updated `docs/agents/ARCHITECTURE.md`.
2. **Backend Enriched Moderation, Deduplication, Rate Limiting & Production Hardening (`backend/src/`, `C-002`, `D-013`, `D-014`, `D-021`):**
   - `backend/src/domain/reportReasons.js` & `backend/src/routes/reports.js`: enforced fixed Zod enum `REPORT_REASONS` (`spam`, `harassment`, `unsafe_driving`, `no_show`, `fake_profile`, `inappropriate_content`, `other`) and per-user in-memory rate limiting (`backend/src/middleware/rateLimit.js`, disabled by default when `NODE_ENV=test`).
   - `backend/src/services/moderationService.js` & `backend/src/routes/admin.js`: added `<=>` null-safe pending duplicate check (`409 REPORT_ALREADY_PENDING`), enriched `listReports` with a single `LEFT JOIN` query (`reporter`, `reported_user`, `ride`, 280-char `message` excerpt, `resolved_by_name`, plus `limit`), and added escaped-`LIKE` `q` search + `limit` (with `IN (?)` scoped aggregates) to `listUsersForModeration`.
   - `backend/src/middleware/production.js`, `backend/src/app.js`, `backend/src/db.js`, & `backend/src/openapi.js`: added `parseTrustProxy`, `buildHelmetOptions`, `httpsRedirect`, `mountFrontend` (immutable cache on hashed `/assets/*`, `no-cache` on `index.html` fallback, never shadowing `/api/*`), `parseDatabaseUrl` (`DATABASE_URL` + `DB_SSL`), and updated OpenAPI 3.0 schemas.
3. **Frontend Moderation Dashboard (`DS-009`) & Shared Report Modal (`DS-011`) (`frontend/src/`):**
   - Built `ReportModal.jsx` and wired reporting triggers into `RideDetailsPage.jsx` (for non-driver logged-in users), `PublicProfilePage.jsx` (for non-self logged-in users, plus upgraded profile fetch cleanup to `AbortController`), and per-message reporting in `RideChatPage.jsx` (for messages from other participants).
   - Built `AdminPage.jsx` at `/admin` and added the role-gated `"Moderare"` link in `Navbar.jsx` (visible only to `moderator` and `admin`). Enforced UX guard (403 alert with zero `/api/admin/*` calls for regular users; moderators skip admin-only `/api/admin/stats` and role promotion buttons; admins see platform stats cards, report resolution/dismissal, ride cancellation confirmation dialog, user search, suspension cascade confirmation dialog, and role promotion/demotion).
   - Created `docs/design/mocks/DS-009-admin-moderation.html` and updated `docs/design/registry.yaml` (`DS-009` and `DS-011` marked `implemented`).
4. **Docker, Compose, Render & CI (`Dockerfile`, `.dockerignore`, `docker-compose.yml`, `render.yaml`, `.env.example`, `.github/workflows/ci.yml`, `README.md`):**
   - Added multi-stage root `Dockerfile`, `.dockerignore`, `render.yaml` Blueprint, full-stack `docker-compose.yml` (`db` + `app`), Docker image build step in GitHub Actions CI, and production deployment instructions in `README.md`.
5. **Tests:**
   - Added 22 backend tests in `backend/tests/productionAndReporting.test.js` (plus 409 dedupe & enriched report assertions in `backend/tests/communityModeration.test.js`).
   - Added 4 comprehensive frontend integration tests in `frontend/tests/AdminAndReporting.test.jsx`.

### 3-Specialist Parallel Review & Fixes (Slice 8)
Parallel read-only review (Security & RBAC Specialist, Performance/Query & Concurrency Specialist, Accessibility/UX & Design-Token Specialist) verified zero N+1 queries, Helmet CSP & HSTS, live-DB RBAC, and design token adherence, and surfaced 7 High, 9 Medium, and 6 Low findings, all fixed on `feat/slice-8-admin-and-deploy`:
1. **Unwrapped `{ stats }` envelope on `AdminPage.jsx` (`HIGH-1`):** Updated `loadStats` in `AdminPage.jsx` to read `res?.stats ?? res ?? null` (matching `GET /api/admin/stats` `{ stats }` response) and updated the `AdminAndReporting.test.jsx` mock to return `{ stats: SAMPLE_STATS }`.
2. **Enforced `canModerateTargetUser` in `moderateCancelRide` & blocked self-resolution in `resolveOrDismissReport` (`HIGH-2`):** Checked the ride driver's role and ID via `canModerateTargetUser` before cancelling a ride administratively, and blocked moderators/admins from resolving or dismissing reports targeting themselves or their own rides/messages (`400 SELF_MODERATION_NOT_ALLOWED`).
3. **Bounded `O(1)` eviction & throttled sweeps in `createRateLimiter` (`HIGH-3`):** Throttled expired-bucket scans and evicted the oldest insertion-ordered key (`buckets.keys().next().value`) in `O(1)` when `buckets.size >= maxKeys`.
4. **Transactional reporter lock & participant guard in `createReport` (`HIGH-4`, `MEDIUM-3`):** Wrapped `createReport` in `withTransaction` locking the reporter's `users` row (`FOR UPDATE`) to prevent duplicate-pending TOCTOU races, and verified that reporters of a `message_id` are either the driver or a booking participant on `message.ride_id` (`403 FORBIDDEN` otherwise).
5. **WAI-ARIA confirm dialog focus trap / restoration & roving tab navigation in `AdminPage.jsx` (`HIGH-5`, `HIGH-6`, `MEDIUM-5`, `LOW-4`, `LOW-5`):** Added `previousFocusRef` focus restoration and `Tab`/`Shift+Tab` focus trapping to `confirmAction` in `AdminPage.jsx`, added roving `tabIndex` and `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard navigation on the `role="tablist"` container, awaited `loadStats()` in mutation handlers, cleared banners on tab switches, added `role="status" aria-live="polite"` to loading stats, and added synchronous double-submit guards (`if (busyActionKey) return;` / `if (submitting) return;` / `bookingActionBusy` in `RideChatPage.jsx`).
6. **Hardened `httpsRedirect`, PII stripping, SQL `ESCAPE`, transactions, and Docker/mock polish (`HIGH-7`, `MEDIUM-1`, `MEDIUM-2`, `MEDIUM-4`, `MEDIUM-7`, `MEDIUM-8`, `MEDIUM-9`, `LOW-1`, `LOW-2`, `LOW-3`, `LOW-6`):** Validated `Host` header format and normalized protocol-relative paths in `httpsRedirect()`, defaulted `trustProxy` to `1` when `forceHttps` is enabled without explicit `TRUST_PROXY`, stripped private `gender` (`D-018`) and `phone` from `formatModerationUser` / `AdminUserSummary`, added explicit `ESCAPE '\\\\'` on `LIKE` in `listUsersForModeration`, wrapped `unsuspendUser`, `changeUserRole`, and `resolveOrDismissReport` in `FOR UPDATE` transactions, parallelized `getPlatformStats` with `Promise.all`, kept `/app` read-only for `USER node` in `Dockerfile`, bound `127.0.0.1` in `docker-compose.yml`, documented `DS-009` and `DS-011` in `docs/design/DESIGN.md`, and stripped `(DS-009)` from `<title>` while adding responsive rules, `:focus-visible`, `<caption class="sr-only">`, and `D-004` badge disclosure to `docs/design/mocks/DS-009-admin-moderation.html`.

---

## Session 2026-11-26 — Lighthouse Performance Optimization on `/` (Route Code Splitting & Express Gzip Compression)

### What was planned & built
1. **Route-level code splitting (`frontend/src/App.jsx`):**
   - Kept `Navbar`, `Footer`, and `LandingSearchPage` (`/`) eagerly loaded so the home search screen renders immediately without a suspense waterfall.
   - Converted all 8 secondary route pages (`AuthPage`, `SearchResultsPage`, `RideDetailsPage`, `PublicProfilePage`, `PublishRidePage`, `DashboardPage`, `RideChatPage`, `AdminPage`) to `React.lazy` dynamic imports wrapped in `<Suspense>` with an accessible `role="status" aria-live="polite"` fallback using `--space-xl`, `--space-lg`, and `--color-text-muted` tokens from `frontend/src/tokens.css`.
2. **Standard Google Fonts stylesheet restored (`frontend/index.html`, `frontend/src/main.jsx`):**
   - Tried deferring Google Fonts via `media="print"` + JS flip in `main.jsx`, which delayed font application until after React mounted and pushed Desktop LCP later. Restored the standard `<link rel="stylesheet">` with `preconnect` and `&display=swap` in `frontend/index.html` and removed the `google-fonts-css` media-flipping block from `frontend/src/main.jsx`.
3. **Express HTTP Gzip Compression (`backend/package.json`, `backend/src/app.js`, `backend/tests/productionAndReporting.test.js`):**
   - Installed `compression` in `backend` and mounted `app.use(compression())` in `backend/src/app.js` so static SPA assets (`~294 kB` JS -> `~93 kB` gzip; `~24 kB` CSS -> `~4.6 kB` gzip) and `/api/*` JSON responses are served with `Content-Encoding: gzip`.
   - Added a Supertest test in `backend/tests/productionAndReporting.test.js` verifying `Content-Encoding: gzip` and `Vary: Accept-Encoding` on responses above the 1 KB threshold.

### Verification
- `npm test --prefix backend`: **9 test files passed (101 passed, including 26/26 in `productionAndReporting.test.js`; 71 MySQL integration tests skipped in sandbox)**, 0 existing test assertions modified.
- `npm test --prefix frontend`: **6 test files passed, 25/25 tests passed** (0 test assertions modified).
- `npm run build --prefix frontend`: succeeded, splitting ~140 kB of secondary route and modal/map modules (`DashboardPage` 31.92 kB, `AdminPage` 22.62 kB, `PublishRidePage` 17.30 kB, `RideDetailsPage` 13.50 kB, `SearchResultsPage` 12.73 kB, `RideChatPage` 10.43 kB, `AuthPage` 9.34 kB, `ReportModal` 5.39 kB, `PublicProfilePage` 5.24 kB, `ReviewModal` 4.87 kB, `RouteMap` 3.65 kB) out of the entry bundle (`index-*.js` reduced to 293.76 kB / 93.04 kB gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-11-26 (Part 2) — AuthPage Registration & Login Copy Refinement

### What was planned & built
1. **Concise non-repetitive registration/login copy (`frontend/src/pages/AuthPage.jsx`):**
   - Updated the aside heading (`Călătorește cu alți studenți`), intro paragraph (`Îți poți crea cont cu orice adresă de email, în câteva secunde, și poți rezerva sau publica curse pe segmente.`), and the 3 policy cards (`✓ Email universitar`, `Curse Women-only`, `Reputație din prima zi`) so the intro and first card no longer repeat each other while preserving the `D-004` transparency note (`fără verificare de buletin sau confirmare pe mail`).
   - Updated the green live university domain preview box (`.domain-detector.matched`) to match the UI badge label (`✓ ${matchedUni.universityName} — Email universitar` / `Pe profil îți va apărea bifa „Email universitar” pe baza adresei de facultate (fără verificare de buletin).`).
2. **Test assertion alignment (`frontend/tests/AuthPage.test.jsx`):**
   - Updated the live university domain badge hint assertion in `frontend/tests/AuthPage.test.jsx` to match the new green domain preview wording.

### Verification
- `npm test --prefix frontend`: **6 test files passed, 25/25 tests passed** (`3/3` in `AuthPage.test.jsx`).
- `npm run build --prefix frontend`: succeeded cleanly (`AuthPage-*.js` 9.14 kB / 3.31 kB gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-11-26 (Part 3) — Search Results Empty-State UX & Map Fallback Fix

### What was planned & built
1. **Removed hardcoded `Cluj-Napoca → Sibiu` fallback from `RouteMap.jsx` (`frontend/src/components/RouteMap.jsx`):**
   - Removed the 4-stop hardcoded `Cluj-Napoca → Turda → Alba Iulia → Sibiu` fallback array and returned `null` when `stops` contains fewer than 2 valid stop entries.
2. **Hidden map sidebar on empty results & enhanced empty-state actions (`frontend/src/pages/SearchResultsPage.jsx`):**
   - Conditionally rendered `<aside className="map-column">` only when `selectedRide` is present (`rides.length > 0`, auto-selecting the first ride), switching `.main-layout` to a single-column grid when `rides.length === 0`.
   - Removed the `"România · Coridor Studențesc"` / `"Selectează o cursă pentru a vedea opririle"` fallback title and subtitle (preventing the duplicated `"Hartă topografică România · România · Coridor Studențesc"` header).
   - Updated the empty-state card (`rides.length === 0`) with actions to expand the search radius (`Extinde la 3 km`, `Extinde la 5 km`), clear active optional filters (`Resetează filtrele`), or publish a ride on `/publish` (`Publică o cursă`).
3. **Frontend test coverage (`frontend/tests/RideSearchAndDetails.test.jsx`):**
   - Added a test verifying that when `GET /api/rides` returns `{ rides: [] }`, the map sidebar and hardcoded fallback cities/headers are absent and the empty-state actions (`Extinde la 3 km`, `Extinde la 5 km`, `Resetează filtrele`, and link to `/publish`) are rendered.

### Verification
- `npm test --prefix frontend`: **6 test files passed, 26/26 tests passed** (`5/5` in `RideSearchAndDetails.test.jsx`).
- `npm run build --prefix frontend`: succeeded cleanly (`SearchResultsPage-*.js` 13.07 kB / 4.36 kB gzip; `RouteMap-*.js` 3.49 kB / 1.52 kB gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-11-30 — Interactive Leaflet + OpenStreetMap RouteMap (`RouteMap.jsx`)

### What was planned & built
1. **Replaced static diagonal SVG with real interactive Leaflet + OpenStreetMap map (`frontend/src/components/RouteMap.jsx`):**
   - Imported `L` from `'leaflet'` and `'leaflet/dist/leaflet.css'`.
   - Validated that `stops` has at least 2 stops with finite numeric `Number(s.latitude)` and `Number(s.longitude)` (returning `null` otherwise).
   - Mounted an interactive Leaflet map inside a `320px` container ref using OpenStreetMap tiles (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`, already permitted by `D-021` Helmet CSP) and SVG vector rendering (`preferCanvas: false` so both browsers and Vitest/jsdom work cleanly).
   - On every update of `stops` or `radiusKm`, cleared the `L.layerGroup` and rendered:
     - Dashed `L.circle` search radius rings (`Number(radiusKm) * 1000` meters, `D-017`) around origin and destination stops,
     - `L.polyline` connecting the ordered stops' real `[latitude, longitude]` coordinates,
     - `L.circleMarker` nodes (distinct double-ring terminal markers vs intermediate markers, avoiding broken Vite default PNG marker icons) with tooltips (`city_name`) and popups (`location_name`),
     - Automatic `map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 })` with safe headless fallback (`map.setView`).
   - Bound `map.on('click')` to `onMapClickCoordinate` returning 5-decimal geographic `{ lat, lng }` coordinates (`D-009`), moved the route `title`/`subtitle` summary into a clean footer bar below the map container so it never overlaps Leaflet's OSM attribution, and called `map.remove()` on unmount.
2. **Verified all `RouteMap` callers (`SearchResultsPage.jsx`, `RideDetailsPage.jsx`, `PublishRidePage.jsx`):**
   - Verified every stop passed into `RouteMap` across all 3 pages includes numeric `latitude` and `longitude`.
3. **Unit test coverage (`frontend/tests/RideSearchAndDetails.test.jsx`):**
   - Added a unit test verifying `RouteMap` returns `null` when fewer than 2 valid stops or non-numeric coordinates are supplied, and mounts a real `.leaflet-container` with `.leaflet-pane` layers when valid coordinates are provided.

### Verification
- `npm test --prefix frontend`: **6 test files passed, 27/27 tests passed** (`6/6` in `RideSearchAndDetails.test.jsx`).
- `npm run build --prefix frontend`: succeeded cleanly; because secondary route pages are lazy-loaded via `React.lazy`, Leaflet (`RouteMap-*.js` `153.09 kB` / `44.90 kB` gzip and `RouteMap-*.css` `15.61 kB` / `6.46 kB` gzip) is code-split into its own on-demand chunk and never loaded on `/`.
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-11-30 (Part 2) — OpenStreetMap 403 Tile Block Fix (`Referrer-Policy` + Canonical Tile URL) & Short-Route Bounds/Tooltip Framing

### What was planned & built
1. **Helmet `Referrer-Policy` & CSP `img-src` update (`backend/src/middleware/production.js`, `backend/tests/productionAndReporting.test.js`):**
   - Set `referrerPolicy: { policy: 'strict-origin-when-cross-origin' }` in `buildHelmetOptions` so requests to OpenStreetMap tile servers send the `Origin`/`Referer` header required by the OSM Tile Usage Policy (Helmet's default `no-referrer` triggered 403 "Access blocked" on `tile.openstreetmap.org`).
   - Added `'https://tile.openstreetmap.org'` alongside `'https://*.tile.openstreetmap.org'` in `contentSecurityPolicy.directives['img-src']`.
   - Updated `backend/tests/productionAndReporting.test.js` to assert `Referrer-Policy: strict-origin-when-cross-origin` and both OSM tile origins in `Content-Security-Policy`.
2. **Canonical OSM tile URL, `invalidateSize` + `fitBounds`, and non-overlapping terminal tooltips (`frontend/src/components/RouteMap.jsx`):**
   - Switched from the deprecated `{s}.tile.openstreetmap.org` subdomain pattern to `'https://tile.openstreetmap.org/{z}/{x}/{y}.png'` and set `tile.referrerPolicy = 'strict-origin-when-cross-origin'` on `tileloadstart`.
   - Called `map.invalidateSize({ animate: false })` immediately and inside `requestAnimationFrame`, extended bounds with the origin/destination radius circles, and increased `fitBounds` `maxZoom` to `14` (`padding: [40, 40]`) so short corridors like Sibiu → Ocna Sibiului zoom cleanly.
   - Positioned permanent tooltips on opposite sides for terminal stops (`direction: 'top'` for origin, `direction: 'bottom'` for destination, and alternating `'top'`/`'bottom'` hover tooltips for intermediate stops) so nearby city labels never overlap.

### Verification
- `npm test --prefix backend`: **9 test files passed (101 passed, including 26/26 in `productionAndReporting.test.js`; 71 MySQL integration tests skipped in sandbox)**.
- `npm test --prefix frontend`: **6 test files passed, 27/27 tests passed**.
- `npm run build --prefix frontend`: succeeded cleanly (`RouteMap-*.js` `153.85 kB` / `45.18 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-11-30 (Part 3) — Documentation, Provided REST API Contract (`C-003`), and `SUBMISSION.md`

### What was planned & built
1. **Updated `README.md`:**
   - Added an **Architecture** section with a Mermaid diagram depicting the React 19 + Vite + Leaflet SPA, Express REST API (Helmet CSP, Gzip, Zod, JWT + live-DB RBAC, pure domain modules, transactional services, OpenAPI 3.0), MySQL 8 database (15 normalized tables, raw SQL migrations, idempotent seed, `SELECT FOR UPDATE`), and external OpenStreetMap services (rate-limited Nominatim geocoding + `tile.openstreetmap.org`).
   - Updated the live deployment section to Railway (`https://proiectweb1-production.up.railway.app/` and `/api/docs`) alongside local `.env.example` and `docker compose up --build` instructions.
   - Added a **What is done / What is not done** section transparently documenting implemented features and known project trade-offs (`D-004` domain-allowlist university badge without SMTP/ID verification, `D-011` in-app-only notifications, `D-009` single-hit remote Nominatim cache-miss fallback, and `D-010` fixed `available_seats`/`declared_trip_cost` after ride publication).
2. **Added provided contract `C-003` (`docs/agents/CONTRACTS.md`):**
   - Recorded `C-003 · StudRide REST API v1 and OpenAPI 3.0 specification` (`status: approved`, `Confirmed: 2026-11-30`) covering all StudRide REST endpoints and linking to `backend/src/openapi.js`, `/api/openapi.json`, and `/api/docs`.
3. **Created `SUBMISSION.md`:**
   - Created `SUBMISSION.md` in the repository root for Darius-David Mitaichie (`# SUBMISSION · P18 · Darius-David Mitaichie`) with the live Railway URL, GitHub repository, test account notes, local run & test commands, survey variables, the 5-item **Self-check Definition of Done** table with verified file/line/test references (`PARTIAL` on item 1 pending tomorrow's 5 real colleague accounts and live booking; `OK` on items 2–5), **Ce nu am terminat și de ce**, and **Cum verifici twist-ul în 2 minute**.

### Verification
- Verified all test file line numbers referenced in `SUBMISSION.md` against `backend/tests/domain.test.js`, `backend/tests/bookings.test.js`, `backend/tests/recurrence.test.js`, `backend/tests/rides.test.js`, `backend/tests/database.test.js`, `backend/tests/communityModeration.test.js`, and `SURVEY.md`.
- `python3 docs/agents/tools/ledger-lint.py --fix` and `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-11-30 (Part 4) — Mobile `input[type="date"]` Alignment & Overflow Fix (`tokens.css`)

### What was planned & built
1. **Constrained `.search-grid` items, `.field` containers, and `input[type="date"]` / `input[type="time"]` on mobile (`frontend/src/tokens.css`):**
   - Added `min-width: 0; max-width: 100%;` on `.field` and `.search-grid > *` so `1fr` CSS Grid columns never overflow horizontally on narrow mobile viewports (`<= 680px`).
   - Added `max-width: 100%; min-width: 0; box-sizing: border-box;` on `.input, .select` and explicit rules for `input[type="date"].input` / `input[type="time"].input` (plus `::-webkit-date-and-time-value` and `::-webkit-datetime-edit`) so mobile WebKit/Blink date inputs stay flush inside their parent card.

### Verification
- `npm test --prefix frontend`: **6 test files passed, 27/27 tests passed**.
- `npm run build --prefix frontend`: succeeded cleanly (`index-*.css` `24.68 kB` / `4.69 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-11-30 (Part 5) — Mobile-Only Smooth Scroll to Search Results / Empty State on `/rides` (`SearchResultsPage.jsx`)

### What was planned & built
1. **Mobile-only `scrollIntoView` on `.results-column` (`frontend/src/pages/SearchResultsPage.jsx`):**
   - Attached `resultsRef` to `<section ref={resultsRef} className="results-column">`.
   - Added `scrollToResultsOnMobile` checking `window.matchMedia('(max-width: 680px)')?.matches === true` and `typeof resultsRef.current?.scrollIntoView === 'function'` before calling `resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })`.
   - Triggered `scrollToResultsOnMobile()` on `handleManualSearchClick` and whenever a search loading cycle finishes (`loading` transitions from `true` to `false`), leaving desktop (`> 680px`) and unauthenticated public search untouched.
2. **Test assertion verification (`frontend/tests/RideSearchAndDetails.test.jsx`):**
   - Verified both `0 curse disponibile` and `Nicio cursă găsită pe acest segment` headings in the empty-state test on `/rides`.

### Verification
- `npm test --prefix frontend`: **6 test files passed, 27/27 tests passed** (`6/6` in `RideSearchAndDetails.test.jsx`).
- `npm run build --prefix frontend`: succeeded cleanly (`SearchResultsPage-*.js` `13.47 kB` / `4.55 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-11-30 (Part 6) — Mobile Framing Refinement on `/rides` and `/login` (`tokens.css`, `SearchResultsPage.jsx`, `AuthPage.jsx`)

### What was planned & built
1. **Mobile results & empty-state framing on `/rides` (`frontend/src/tokens.css`, `frontend/src/pages/SearchResultsPage.jsx`):**
   - Added `scroll-margin-top: 1.25rem` on `.results-column` so scrolling into view never clips the top of `.results-header` or `Nicio cursă găsită pe acest segment`.
   - Extracted `.empty-results-card` and `.empty-results-actions` classes in `tokens.css` (`width: auto; flex: 0 1 auto;` with compact mobile button sizing at `max-width: 680px`) so the empty-state action buttons wrap cleanly on mobile instead of stretching into full-width stacked blocks.
2. **Mobile-first form ordering & scroll-to-top on `/login` (`frontend/src/tokens.css`, `frontend/src/pages/AuthPage.jsx`):**
   - Placed `.auth-card` first on mobile (`order: -1` at `max-width: 680px` with tightened `.auth-shell` padding) so visitors sent to `/login` see the registration/login tabs and form immediately at the top, with `.auth-aside` rendered right below.
   - Added a guarded `window.scrollTo({ top: 0, left: 0, behavior: 'auto' })` `useEffect` on `AuthPage` mount.

### Verification
- `npm test --prefix frontend`: **6 test files passed, 27/27 tests passed**.
- `npm run build --prefix frontend`: succeeded cleanly (`index-*.css` `25.39 kB` / `4.81 kB` gzip; `SearchResultsPage-*.js` `13.28 kB` / `4.50 kB` gzip; `AuthPage-*.js` `9.28 kB` / `3.38 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-11-30 (Part 7) — Global Route Scroll-to-Top (`App.jsx`) & Mobile Header Clearance (`tokens.css`)

### What was planned & built
1. **Global route-change scroll-to-top (`frontend/src/App.jsx`):**
   - Added a `useLocation()` effect in `App.jsx` (`[location.pathname, location.search]`) that calls `window.scrollTo({ top: 0, left: 0, behavior: 'auto' })` (wrapped in `try/catch` for headless/jsdom environments) whenever the user navigates between routes or search queries, preventing pages from starting mid-scroll.
2. **Mobile header clearance & overflow protection (`frontend/src/tokens.css`):**
   - At `max-width: 680px`, set `scroll-margin-top: 8.5rem` on `.main-layout`, `.results-column`, `.auth-shell`, `section[id]`, `.card`, and `.auth-card` so any `scrollIntoView` clears the wrapped sticky mobile `.app-header`.
   - Added `padding: var(--space-md)` on `.main-layout` and `min-width: 0; max-width: 100%;` on `.main-layout > *`, `.results-column > *`, and `.card` at `max-width: 680px`.

### Verification
- `npm test --prefix frontend`: **6 test files passed, 27/27 tests passed**.
- `npm run build --prefix frontend`: succeeded cleanly (`index-*.css` `25.56 kB` / `4.85 kB` gzip; `index-*.js` `293.98 kB` / `93.12 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-11-30 (Part 8) — Authenticated `"Profilul meu"` Navbar Link & Slimmer Mobile Header (`Navbar.jsx`, `tokens.css`)

### What was planned & built
1. **`"Profilul meu"` label & grouped navigation/header-actions (`frontend/src/components/Navbar.jsx`):**
   - Replaced `{user.full_name}` with `"Profilul meu"` on the `/profile/${user.id}` link when `user` is signed in.
   - Grouped navigation links inside `.nav-links` and account/theme controls inside `.header-actions` (with `.nav-account-link` on `"Profilul meu"` / `"Autentificare / Cont nou"`) so on mobile (`max-width: 680px`) the brand (`order: 1`) and the primary account link (`order: 2`, `margin-left: auto`) sit on the same top row while `.nav-links` (`order: 3`) and `.header-theme-btn` / `.header-logout-btn` (`order: 4`) wrap compactly below.
2. **Slimmer mobile header & `6rem` scroll-margin-top (`frontend/src/tokens.css`):**
   - Tightened `.app-header`, `.nav-container`, `.nav-links`, and `.header-actions` vertical padding and gaps at `max-width: 680px` (32×32px brand icon, hidden subtitle on mobile, compact link/button pills).
   - Updated `scroll-margin-top` on `.main-layout`, `.results-column`, `.auth-shell`, `section[id]`, `.card`, and `.auth-card` at `max-width: 680px` to `6rem` to match the slimmer mobile header.

### Verification
- `npm test --prefix frontend`: **6 test files passed, 27/27 tests passed**.
- `npm run build --prefix frontend`: succeeded cleanly (`index-*.css` `26.25 kB` / `5.01 kB` gzip; `index-*.js` `294.15 kB` / `93.16 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-11-30 (Part 9) — Mobile Vertical Scale, Compact Empty-State Card & `overflow-x: clip` (`tokens.css`)

### What was planned & built
1. **Tightened mobile vertical spacing & empty-state card density (`frontend/src/tokens.css`, `max-width: 680px`):**
   - Reduced `.main-layout` padding to `0.65rem 0.75rem 1.25rem` (`gap: 0.75rem`), `.search-section` padding to `0.65rem 0.75rem`, `.results-column` gap to `0.65rem`, and `.results-count` font-size to `1.15rem`.
   - Compacted `.card` and `.empty-results-card` padding to `0.85rem` (`gap: 0.35rem`), scaled `.empty-results-card h2` to `1.05rem` and `.empty-results-card p` to `0.8125rem`, and tightened `.empty-results-actions .btn` (`padding: 0.35rem 0.7rem; min-height: 36px; gap: 0.35rem`) so the empty-state card fits comfortably within the mobile viewport height.
   - Added `overflow-x: clip` on `html, body, #root` and `.main-layout` at `max-width: 680px` to prevent horizontal overflow while preserving sticky header positioning.

### Verification
- `npm test --prefix frontend`: **6 test files passed, 27/27 tests passed**.
- `npm run build --prefix frontend`: succeeded cleanly (`index-*.css` `26.58 kB` / `5.11 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-11-30 (Part 10) — Centered & Fit-Content `.nav-account-link` Pill (`tokens.css`)

### What was planned & built
1. **Constrained & centered `.nav-account-link` ("Profilul meu" / "Autentificare / Cont nou") (`frontend/src/tokens.css`):**
   - Added base `.nav-account-link` rules (`display: inline-flex; align-items: center; justify-content: center; width: fit-content; max-width: fit-content; flex: 0 0 auto; align-self: center; line-height: 1.2; white-space: nowrap; box-sizing: border-box; text-align: center;`) so the account pill never stretches or inflates upon signing in.
   - At `@media (max-width: 680px)`, kept `.nav-container` with `align-items: center;` and tuned `.nav-account-link` with `padding: 0.35rem 0.7rem`, `min-height: 32px`, `height: auto`, `align-self: center`, and `margin-left: auto;` so it sits centered on the top row alongside `StudRide`.

### Verification
- `npm test --prefix frontend`: **6 test files passed, 27/27 tests passed**.
- `npm run build --prefix frontend`: succeeded cleanly (`index-*.css` `27.03 kB` / `5.16 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-11-30 (Part 11) — Prevent Automatic Mobile Browser Input Zoom (`16px` Font Size on Mobile Form Controls in `tokens.css`)

### What was planned & built
1. **Prevented mobile browser auto-zoom on input focus (`frontend/src/tokens.css`, `@media (max-width: 680px)`):**
   - Set `font-size: 16px; max-width: 100%; box-sizing: border-box;` on `.input`, `.select`, `input`, `select`, and `textarea` (including `:focus`) at `max-width: 680px` so mobile browsers never auto-zoom when focusing email or form fields.

### Verification
- `npm test --prefix frontend`: **6 test files passed, 27/27 tests passed**.
- `npm run build --prefix frontend`: succeeded cleanly (`index-*.css` `27.19 kB` / `5.20 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-11-30 (Part 12) — Mobile `/rides` Scroll Header Clearance (`11rem`), Post-Load `requestAnimationFrame` Scroll & Compact Ticket Cards (`tokens.css`, `SearchResultsPage.jsx`)

### What was planned & built
1. **Increased mobile `scroll-margin-top` to `11rem` & compacted mobile ride cards (`frontend/src/tokens.css`, `@media (max-width: 680px)`):**
   - Raised `scroll-margin-top` on `.results-column`, `.results-header`, `.main-layout`, `.auth-shell`, `section[id]`, `.card`, and `.auth-card` to `11rem` at `max-width: 680px` so `.results-header` (available rides count) and the first ride card sit completely clear below the wrapped sticky mobile `.app-header`.
   - Compacted `.ticket-main` (`padding: 0.75rem; gap: 0.6rem`), `.ticket-stub` (`padding: 0.65rem 0.75rem`), `.ep-time` (`1rem`), `.ep-city` (`1rem`), and `.stub-amount` (`1.55rem`) on mobile so ride cards fit comfortably within the mobile viewport.
2. **Post-load `requestAnimationFrame` scroll on `/rides` (`frontend/src/pages/SearchResultsPage.jsx`):**
   - Triggered `scrollToResultsOnMobile()` both immediately when `loading` transitions from `true` to `false` and once inside a `requestAnimationFrame` callback (with `cancelAnimationFrame` cleanup) so `.results-header` and the rendered cards have their final layout dimensions before scrolling.

### Verification
- `npm test --prefix frontend`: **6 test files passed, 27/27 tests passed**.
- `npm run build --prefix frontend`: succeeded cleanly (`index-*.css` `27.38 kB` / `5.24 kB` gzip; `SearchResultsPage-*.js` `13.54 kB` / `4.57 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-11-30 (Part 13) — Responsive Mobile Dynamic Stops Builder on `/publish` (`PublishRidePage.jsx`, `tokens.css`)

### What was planned & built
1. **Responsive `.publish-stop-row` and form grids (`frontend/src/pages/PublishRidePage.jsx`, `frontend/src/tokens.css`):**
   - Replaced the fixed 5-column inline grid (`1fr 1.2fr 110px 130px auto`) on stop rows in `PublishRidePage.jsx` with `.publish-stop-row` (and `.publish-schedule-single`, `.publish-schedule-recurring`, `.publish-cost-grid`).
   - Added `min-width: 0; max-width: 100%;` on `.publish-stop-row > *` and `white-space: normal; line-height: 1.25;` on `.publish-stop-row .field label` so stop labels never overlap.
   - At `@media (max-width: 680px)`, switched `.publish-stop-row` to a clean 2-column grid (`grid-template-columns: 1fr 1fr; gap: 0.5rem; padding: 0.75rem`) where the city (`Origine`/`Oprire`/`Destinație`) and `Punct de întâlnire` fields span full width (`grid-column: 1 / -1`), `Distanță (km)` and `+ Minute de la start` sit side-by-side at comfortable 50% width, and `.publish-stop-remove` aligns cleanly at the bottom right (or hides when `:empty`). Also made `.publish-schedule-single`, `.publish-schedule-recurring` (`1fr`), and `.publish-cost-grid` (`1fr 1fr`) responsive on mobile.

### Verification
- `npm test --prefix frontend`: **6 test files passed, 27/27 tests passed** (`3/3` in `PublishRidePage.test.jsx`).
- `npm run build --prefix frontend`: succeeded cleanly (`index-*.css` `28.62 kB` / `5.44 kB` gzip; `PublishRidePage-*.js` `16.98 kB` / `5.04 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-11-30 (Part 14) — Renamed Stops Builder Heading to `"2. Opririle traseului"` (`PublishRidePage.jsx`)

### What was planned & built
1. **Updated stops section heading (`frontend/src/pages/PublishRidePage.jsx`):**
   - Renamed the `#stops-builder-heading` text from `"2. Constructor dinamic de opriri ({stops.length} opriri)"` to `"2. Opririle traseului ({stops.length} opriri)"`, preserving the stop counter and `"+ Adaugă oprire intermediară"` button.

### Verification
- `npm test --prefix frontend`: **6 test files passed, 27/27 tests passed** (`3/3` in `PublishRidePage.test.jsx`).
- `npm run build --prefix frontend`: succeeded cleanly (`PublishRidePage-*.js` `16.97 kB` / `5.03 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-11-30 (Part 15) — Editable Stop Distance & Offset Inputs Without Forced Leading Zeros (`PublishRidePage.jsx`)

### What was planned & built
1. **Allowed temporary empty text & stripped leading zeros in stop distance/offset inputs (`frontend/src/pages/PublishRidePage.jsx`):**
   - Kept `idx === 0` (`Origine`) locked at `0` (`disabled={idx === 0}`).
   - Added `handleStopNumericInputChange` and `handleStopNumericInputBlur` for stops `idx > 0` (`distance_from_origin_km` and `offset_minutes`): while typing, empty input (`""`) is preserved so the user can erase and retype values without `Number("")` immediately forcing `0` mid-keystroke, and leading zeros before digits (e.g. `032` -> `32`) are stripped automatically.
   - On `onBlur` (and during form validation/submission and live cost preview), empty or non-finite values normalize cleanly to `Math.max(0, Number(raw) || 0)`.

### Verification
- `npm test --prefix frontend`: **6 test files passed, 27/27 tests passed** (`3/3` in `PublishRidePage.test.jsx`).
- `npm run build --prefix frontend`: succeeded cleanly (`PublishRidePage-*.js` `17.48 kB` / `5.22 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-11-30 (Part 16) — Editable Scalar Numeric Inputs (`availableSeats`, `consumptionL100`, `fuelPriceLei`, `declaredTripCost`) Without Forced Leading Zeros (`PublishRidePage.jsx`)

### What was planned & built
1. **Applied draft numeric input editing & leading-zero stripping to all remaining numeric fields (`frontend/src/pages/PublishRidePage.jsx`):**
   - Added `handleScalarNumericChange` and `handleScalarNumericBlur` for `#pub-seats` (`availableSeats`), `#pub-cons` (`consumptionL100`), `#pub-fuel-price` (`fuelPriceLei`), and `#pub-cost` (`declaredTripCost`).
   - While typing (`onChange`), empty string `""` is preserved so the user can backspace and retype cleanly without `Number("")` forcing `0` mid-keystroke, and leading zeros before digits (`raw.replace(/^0+(?=\d)/, '')`, e.g. `04` -> `4`, `07.5` -> `7.5`, while keeping `0.5` intact) are stripped automatically.
   - On `onBlur` (and via `safeAvailableSeats`, `safeDeclaredTripCost`, `safeConsumptionL100`, `safeFuelPriceLei` during live cost preview, fuel calculator, and form submission), empty or non-finite values normalize to valid bounded numbers (`1..8` integer for seats, `>= 0` for fuel consumption, fuel price, and declared cost).

### Verification
- `npm test --prefix frontend`: **6 test files passed, 27/27 tests passed** (`3/3` in `PublishRidePage.test.jsx`).
- `npm run build --prefix frontend`: succeeded cleanly (`PublishRidePage-*.js` `18.02 kB` / `5.42 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-11-30 (Part 17) — Responsive Inline Stop Editor & Draft Numeric Inputs in `DashboardPage.jsx` + Mobile Stop Timeline Wrapping in `RideDetailsPage.jsx`

### What was planned & built
1. **Responsive inline stop editor & draft numeric inputs (`frontend/src/pages/DashboardPage.jsx`):**
   - Replaced the inline 5-column grid (`gridTemplateColumns: '1fr 1.2fr 100px 120px auto'`) on stop rows inside `"Editor opriri și orar cursă"` with `.publish-stop-row` and `.publish-stop-remove` from `tokens.css`, and replaced the departure date/time 2-column grid with `.publish-schedule-single` so on `@media (max-width: 680px)` city and meeting-point fields span full width, labels wrap cleanly without overlapping, and `Km` / `+ Minute` inputs sit side-by-side at comfortable width.
   - Added `handleEditStopNumericChange` and `handleEditStopNumericBlur` for `distance_from_origin_km` and `estimated_offset_minutes` (`idx > 0`), allowing temporary empty `""` while erasing, stripping leading zeros before digits (`raw.replace(/^0+(?=\d)/, '')`), keeping `idx === 0` locked at `0`, and normalizing to `Math.max(0, Number(raw) || 0)` on `onBlur` and inside `handleSaveEditedStops`.
2. **Stop timeline mobile wrapping protection (`frontend/src/pages/RideDetailsPage.jsx`):**
   - Updated the stop timeline row grid (`line 267`) from `gridTemplateColumns: '64px 18px 1fr auto'` to `gridTemplateColumns: '64px 18px minmax(0, 1fr) auto'` and added `style={{ minWidth: 0, overflowWrap: 'anywhere' }}` on the stop city/location column so long meeting-point text wraps cleanly without clipping on narrow screens.

### Verification
- `npm test --prefix frontend`: **6 test files passed, 27/27 tests passed** (`5/5` in `BookingsDashboardChatReviews.test.jsx`, `6/6` in `RideSearchAndDetails.test.jsx`).
- `npm run build --prefix frontend`: succeeded cleanly (`DashboardPage-*.js` `32.30 kB` / `8.42 kB` gzip; `RideDetailsPage-*.js` `13.56 kB` / `4.39 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-11-30 (Part 18) — Responsive Mobile Confirmation & Alert Banners (`.status-banner`, `.status-banner-actions` across `tokens.css`, `DashboardPage.jsx`, `RideChatPage.jsx`, `RideDetailsPage.jsx`)

### What was planned & built
1. **Responsive `.status-banner` & `.status-banner-actions` rules (`frontend/src/tokens.css`):**
   - Added `flex-wrap: wrap` on `.status-banner`, `min-width: 0; flex: 1 1 220px;` on `.status-banner > :first-child`, and a dedicated `.status-banner-actions` class (`display: flex; align-items: center; flex-wrap: wrap; gap: 0.5rem; flex: 0 0 auto;`).
   - At `@media (max-width: 680px)`, set `.status-banner` to stack vertically (`flex-direction: column; align-items: stretch; gap: 0.65rem`) with full-width text and action buttons (`.status-banner-actions { width: 100%; } .status-banner-actions .btn { flex: 1 1 auto; }`), and tightened `.dashboard-shell` mobile padding (`0.75rem 0.75rem 1.5rem; gap: 0.85rem`).
2. **Applied responsive text + action container structure to all confirmation and action banners (`DashboardPage.jsx`, `RideChatPage.jsx`, `RideDetailsPage.jsx`):**
   - Updated the ride cancellation confirmation banner (`"Confirmi anularea cursei..."`), booking cancellation confirmation banner (`"Confirmi anularea rezervării..."`), and route-change reconfirmation banner in `DashboardPage.jsx` (and `RideChatPage.jsx` / `RideDetailsPage.jsx`) with `style={{ minWidth: 0, flex: '1 1 220px' }}` on the text container and `className="status-banner-actions"` on the button row so confirmation messages never squeeze into a narrow column next to action buttons.

### Verification
- `npm test --prefix frontend`: **6 test files passed, 27/27 tests passed** (`5/5` in `BookingsDashboardChatReviews.test.jsx`, `6/6` in `RideSearchAndDetails.test.jsx`).
- `npm run build --prefix frontend`: succeeded cleanly (`index-*.css` `29.05 kB` / `5.52 kB` gzip; `DashboardPage-*.js` `32.39 kB` / `8.44 kB` gzip; `RideDetailsPage-*.js` `13.75 kB` / `4.43 kB` gzip; `RideChatPage-*.js` `10.45 kB` / `3.49 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-11-30 (Part 19) — Automatic 15s Background Polling & Tab-Focus Refresh for Notifications (`Navbar.jsx`, `DashboardPage.jsx`)

### What was planned & built
1. **Tab-visibility-aware polling & focus refresh in Navbar (`frontend/src/components/Navbar.jsx`):**
   - Guarded the 15-second (`15000` ms) unread notifications polling callback (`loadUnread`) with `if (typeof document !== 'undefined' && document.hidden) return;` so background tabs do not waste requests.
   - Added `visibilitychange` (`document.visibilityState === 'visible'`) and `window` `focus` listeners that immediately refresh the unread count badge when the user returns to the tab, with full cleanup of `clearInterval`, event listeners, and `AbortController` on logout or unmount.
2. **Silent background polling & tab-focus refresh for the notifications list (`frontend/src/pages/DashboardPage.jsx`):**
   - Added `refreshNotificationsSilently` (using `notifControllerRef` and respecting `unreadOnlyRef.current`) to silently update `notifications` and `unreadCount` without triggering loading spinners or error banners.
   - Configured a 15-second (`15000` ms) interval while the tab is visible (`!document.hidden`) plus `visibilitychange` (`document.visibilityState === 'visible'`) and `window` `focus` listeners when `user` is authenticated, cleaning up all timers, listeners, and in-flight requests on logout or unmount.

### Verification
- `npm test --prefix frontend`: **6 test files passed, 27/27 tests passed** (`5/5` in `BookingsDashboardChatReviews.test.jsx`).
- `npm run build --prefix frontend`: succeeded cleanly (`DashboardPage-*.js` `33.37 kB` / `8.67 kB` gzip; `index-*.js` `294.63 kB` / `93.26 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-12-01 (Part 20) — Preserve Searched Segment (`pickupStopId` & `dropoffStopId`) from `SearchResultsPage.jsx` to `RideDetailsPage.jsx`

### What was planned & built
1. **Append `?pickupStopId=...&dropoffStopId=...` on search result links (`frontend/src/pages/SearchResultsPage.jsx`):**
   - Extracted `pickupId` (`ride.pickup_stop?.id ?? ride.matched_pickup_stop?.id ?? ride.pickup_stop_id`) and `dropoffId` (`ride.dropoff_stop?.id ?? ride.matched_dropoff_stop?.id ?? ride.dropoff_stop_id`) on each search result item.
   - Updated the `"Detalii & Rezervă"` `<Link>` to navigate to `/rides/${ride.ride_id}?pickupStopId=${encodeURIComponent(pickupId)}&dropoffStopId=${encodeURIComponent(dropoffId)}` whenever both stop IDs are present.
2. **Pre-select matched pickup and dropoff stops in `"Selectează segmentul tău"` (`frontend/src/pages/RideDetailsPage.jsx`):**
   - Read `pickupStopId` and `dropoffStopId` from `useSearchParams()`.
   - When `data.stops` loads, if valid matching `pickupStopId` and `dropoffStopId` exist in `data.stops` with `matchedPickup.stop_order < matchedDropoff.stop_order`, pre-selects those stop IDs for `pickupStopId` and `dropoffStopId`; otherwise falls back to `data.stops[0].id` and `data.stops[data.stops.length - 1].id`.
3. **Added integration test (`frontend/tests/RideSearchAndDetails.test.jsx`):**
   - Added test `'preserves pickupStopId and dropoffStopId query params from SearchResultsPage into RideDetailsPage segment selector'` verifying that clicking `"Detalii & Rezervă"` on a sub-segment search result (`Turda -> Sibiu`, stop IDs `102` and `104`) pre-selects `102` and `104` in `RideDetailsPage`.

### Verification
- `npm test --prefix frontend`: **6 test files passed, 28/28 tests passed** (`7/7` in `RideSearchAndDetails.test.jsx`).
- `npm run build --prefix frontend`: succeeded cleanly (`SearchResultsPage-*.js` `13.91 kB` / `4.68 kB` gzip; `RideDetailsPage-*.js` `14.10 kB` / `4.57 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-12-01 (Part 21) — Clarified Full-Route Per-Seat Price Labels on Popular Corridor Showcase Cards (`LandingSearchPage.jsx`)

### What was planned & built
1. **Updated popular route showcase price labels (`frontend/src/pages/LandingSearchPage.jsx`):**
   - Replaced the misleading `lei / segment` suffix on the `"Rute frecvente din comunitatea studențească"` cards (`Cluj-Napoca → Sibiu`, `Bacău → București`, `Timișoara → Sibiu`) and the hero corridor caption (`168 km`) with `lei / loc (traseu complet)` (`38 lei / loc (traseu complet)`, `65 lei / loc (traseu complet)`, `59 lei / loc (traseu complet)`) so it accurately reflects full-route per-seat pricing.

### Verification
- `npm test --prefix frontend`: **6 test files passed, 28/28 tests passed**.
- `npm run build --prefix frontend`: succeeded cleanly (`index-*.js` `294.68 kB` / `93.26 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-12-01 (Part 22) — Persist Active Search Criteria in URL Search Params & Restore on Browser Back (`SearchResultsPage.jsx`, `RideDetailsPage.jsx`)

### What was planned & built
1. **URL search-param persistence and external history sync (`frontend/src/pages/SearchResultsPage.jsx`):**
   - Added `parseSearchStateFromParams` and `buildSearchUrlParams` so search state (`originText`, `destText`, `originCoords`, `destCoords`, `date`, `radiusKm`, `womenOnly`, `universityOnly`) initializes from `useSearchParams()` whenever query params are present (falling back to default `Sibiu -> Cluj-Napoca` only when absent) and stays synchronized if URL search params change via browser Back/Forward.
   - Added `persistSearchParams(..., { replace: true })` and wired it to every search execution and filter update (`GeocodeAutocomplete` selection, `"Caută curse"`, date input, radius chips, empty-state `"Extinde la 3 km"` / `"Extinde la 5 km"`, `womenOnly` / `universityOnly` toggles, and `"Resetează filtrele"`), and passed `state={{ fromSearch }}` on the `"Detalii & Rezervă"` `<Link>`.
2. **History-aware back navigation (`frontend/src/pages/RideDetailsPage.jsx`):**
   - Replaced the static `<Link to="/rides">Înapoi la căutare</Link>` with `handleBackToSearch`, which calls `navigate(-1)` when router history is available (`location.key !== 'default'`), falling back to `location.state?.fromSearch` or `'/rides'`.
3. **Added integration test (`frontend/tests/RideSearchAndDetails.test.jsx`):**
   - Added `'persists active search criteria in URL search params and restores them when navigating back from RideDetailsPage'` verifying that searching `Turda -> Alba Iulia` with `date=2026-12-04` and `radiusKm=3` persists to URL search params and is fully restored after navigating to `/rides/42` and pressing Back.

### Verification
- `npm test --prefix frontend`: **6 test files passed, 29/29 tests passed** (`8/8` in `RideSearchAndDetails.test.jsx`).
- `npm run build --prefix frontend`: succeeded cleanly (`SearchResultsPage-*.js` `15.86 kB` / `5.35 kB` gzip; `RideDetailsPage-*.js` `14.30 kB` / `4.64 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-12-01 (Part 23) — Direct `"Vezi profilul"`, `"Acceptă"`, and `"Respinge"` Actions on Incoming Booking-Request Notifications (`notificationService.js`, `openapi.js`, `DashboardPage.jsx`)

### What was planned & built
1. **Read-only `LEFT JOIN bookings` enrichment on `GET /api/notifications` & `PATCH /api/notifications/:notificationId/read` (`backend/src/services/notificationService.js`, `backend/src/openapi.js`):**
   - Enriched `NOTIFICATION_SELECT_SQL` with a read-only `LEFT JOIN bookings b` (matching `n.type = 'booking_requested' AND n.idempotency_key REGEXP '^booking_requested:[0-9]+$' AND b.id = CAST(SUBSTRING_INDEX(n.idempotency_key, ':', -1) AS UNSIGNED)`) and `LEFT JOIN rides r ON r.id = b.ride_id` (gated by `r.driver_id = n.user_id`) so incoming driver booking-request notifications include `booking_id`, `passenger_id`, and live `booking_status` without any schema migration.
   - Documented the nullable `booking_id`, `passenger_id`, and `booking_status` fields on the `Notification` schema in `backend/src/openapi.js`.
2. **Inline `"Vezi profilul"`, `"Acceptă"`, and `"Respinge"` actions on notification cards (`frontend/src/pages/DashboardPage.jsx`, rendered at `/notifications` and the `"Notificări"` tab):**
   - Rendered a `"Vezi profilul"` `<Link>` pointing to `/profile/${passengerId}` whenever `passenger_id` is available on a `booking_requested` notification.
   - When `booking_status` is `'pending'` (and not yet resolved locally), rendered `"Acceptă"` (`POST /api/bookings/${bookingId}/accept` + `PATCH /api/notifications/${notif.id}/read`) and `"Respinge"` (`POST /api/bookings/${bookingId}/reject` + `PATCH /api/notifications/${notif.id}/read`), disabling buttons while in flight, showing inline `"Cerere acceptată"` / `"Cerere respinsă"` feedback on success, and displaying clean Romanian error messages while hiding stale action buttons on backend error (`409` already processed / no free seats).
   - Rendered status badges (`Cerere acceptată`, `Cerere respinsă`, `Rezervare anulată`, `Cerere expirată`, `Reconfirmare necesară`) instead of active Accept/Reject buttons when `booking_status` from the API is already resolved.
3. **Added backend & frontend tests (`backend/tests/communityModeration.test.js`, `frontend/tests/BookingsDashboardChatReviews.test.jsx`):**
   - Added unit and MySQL integration tests in `communityModeration.test.js` verifying `booking_id`, `passenger_id`, and live `booking_status` enrichment on `GET /api/notifications`.
   - Added frontend test in `BookingsDashboardChatReviews.test.jsx` covering `"Vezi profilul"` (`/profile/:id`), `"Acceptă"`, `"Respinge"`, resolved `booking_status` badges, and hiding stale buttons on `409 NO_SEATS_AVAILABLE`.

### Verification
- `npm test --prefix backend` (`--no-file-parallelism` against local MySQL 8): **13 test files passed, 174/174 tests passed** (`10/10` in `communityModeration.test.js`).
- `npm test --prefix frontend`: **6 test files passed, 30/30 tests passed** (`6/6` in `BookingsDashboardChatReviews.test.jsx`).
- `npm run build --prefix frontend`: succeeded cleanly (`DashboardPage-*.js` `36.97 kB` / `9.65 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).

---

## Session 2026-12-01 (Part 24) — Exact `/rides` Navbar Active State (`end`) & Inline `"Reconfirmă locul"` / `"Anulează gratuit"` Actions on Stop-Edit Reconfirmation Notifications

### What was planned & built
1. **Exact `/rides` active state in Navbar (`frontend/src/components/Navbar.jsx`):**
   - Added the `end` prop on `<NavLink to="/rides" end>` so `"Caută cursă"` is highlighted only on `/rides` (including `/rides?...`) and no longer falsely highlighted on `/rides/:rideId` or `/rides/:rideId/chat`.
2. **Read-only stop-edit reconfirmation enrichment (`backend/src/services/notificationService.js`, `backend/src/openapi.js`):**
   - Extended `NOTIFICATION_SELECT_SQL` (`LEFT JOIN bookings b` + `LEFT JOIN ride_stops ps` + `LEFT JOIN ride_stops ds`) to enrich stop-edit reconfirmation notifications (`n.type IN ('stop_edit_reconfirm_required', 'stop_edit_reconfirm')`, matching `n.idempotency_key REGEXP '^stop_edit_reconfirm:[0-9]+(:.*)?$'`, gated by `b.passenger_id = n.user_id`) with `booking_id`, `passenger_id`, live `booking_status`, `reconfirm_deadline`, and boolean `stop_removed` (`ps.removed_at IS NOT NULL OR ds.removed_at IS NOT NULL`).
   - Documented `reconfirm_deadline` and `stop_removed` on `Notification` in `backend/src/openapi.js`.
3. **Inline `"Reconfirmă locul"` & `"Anulează gratuit"` actions (`frontend/src/pages/DashboardPage.jsx`):**
   - When `booking_status === 'pending_reconfirmation'` (and not yet resolved locally), renders inline `"Reconfirmă locul"` (`POST /api/bookings/${bookingId}/reconfirm` + `PATCH /api/notifications/${notif.id}/read`, shown only when `!notif.stop_removed`) and `"Anulează gratuit"` (`POST /api/bookings/${bookingId}/cancel` + `PATCH /api/notifications/${notif.id}/read`), disabling buttons while submitting, updating local status on success, and clearing stale buttons with natural Romanian error messages on 4xx/409 errors.
   - Renders clear Romanian status badges (`Loc reconfirmat`, `Rezervare anulată`, `Reconfirmare expirată`, `Cerere respinsă`) when `booking_status` is already resolved.
4. **Added unit & integration tests (`backend/tests/communityModeration.test.js`, `frontend/tests/BookingsDashboardChatReviews.test.jsx`):**
   - Added backend unit and live MySQL 8 integration tests verifying `reconfirm_deadline` and `stop_removed` enrichment across stop edits, reconfirmation, and free cancellation.
   - Added frontend tests covering `<NavLink to="/rides" end>` on `/rides` vs `/rides/42` and `/rides/42/chat`, plus inline `"Reconfirmă locul"` / `"Anulează gratuit"`, `stop_removed` hiding, resolved badges, and `409` stale handling.

### Verification
- `npm test --prefix backend` (`--no-file-parallelism` against local MySQL 8): **13 test files passed, 176/176 tests passed** (`12/12` in `communityModeration.test.js`).
- `npm test --prefix frontend`: **6 test files passed, 32/32 tests passed** (`8/8` in `BookingsDashboardChatReviews.test.jsx`).
- `npm run build --prefix frontend`: succeeded cleanly (`DashboardPage-*.js` `39.72 kB` / `10.11 kB` gzip).
- `python3 docs/agents/tools/ledger-lint.py`: passed (`✓ ledger ok`).








