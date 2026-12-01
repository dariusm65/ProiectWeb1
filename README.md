# P18 · Student Carpooling with Segment Matching

Laboratory project for Web Technologies — ULBS (Universitatea „Lucian Blaga" din Sibiu).

> **Survey data:** 18 responses, 13–18 Nov 2026. Full results and design decisions in [`SURVEY.md`](SURVEY.md).

---

## Scope

A web platform that lets students share rides between campus and home cities. Drivers publish rides with ordered intermediate stops; passengers search by origin -> destination -> date and book a seat on the exact segment they need. Seat availability is calculated per segment, not per ride, so a seat freed mid-route becomes bookable on the remaining segments.

### What is in scope
- Driver: publish single or recurring rides (rule + exceptions, instances materialised on demand); ordered stops with geocoded coordinates; preferences (luggage, pets, smoking, women-only).
- Passenger: search within a configurable radius; book a segment; reconfirm if a stop changes.
- Booking lifecycle: `pending -> confirmed / rejected / cancelled / pending_reconfirmation / expired`; cancellation policy from survey.
- Per-ride chat and in-app notifications (REST polling). Chat access restricted strictly to driver and `confirmed` / `pending_reconfirmation` passengers; immediately revoked upon cancellation, rejection, expiry, or lapse.
- Mutual ratings after ride completion; profile with star rating, ride count, seriousness score %, and domain-validated university badge.
- Reports on users, rides, and chat messages; moderator and admin panels.
- Transparent cost-splitting per segment; total paid by passengers <= driver's declared trip cost.
- Optional women-only rides based on self-declared private gender (`female` required to publish or book); categorized as lowest priority (2/18 survey respondents) and first candidate to cut if schedule requires.

### What is explicitly out of scope
- Online payments or money transfers — settlement is offline between students.
- Multi-seat bookings — every booking request is strictly for 1 seat per student account.
- External email / SMS / push notifications — in-app only.
- Turn-by-turn GPS navigation or live vehicle tracking.
- Social login (Google / Facebook) or document / photo uploads.
- Native mobile apps — responsive web only.

---

## Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js (JavaScript) |
| Backend | Express + REST API |
| API docs | OpenAPI / Swagger |
| Frontend | React (JavaScript) + Vite (SPA) |
| Map / Geocoding | Leaflet + Nominatim/Photon (forward & reverse geocoding) |
| Database | MySQL 8 |
| DB driver | `mysql2` — raw SQL, no ORM |
| Auth | JWT stored in `localStorage` |
| Real-time | REST polling (chat + notifications) |
| Testing | Vitest + Supertest |
| Dev environment | `npm run dev` (Vite + Express) with MySQL in Docker Compose |
| Grading / demo | `docker compose up` (MySQL + Express + React) |
| Production | Live URL on Railway (`https://proiectweb1-production.up.railway.app/`) |

---

## Architecture

```mermaid
flowchart LR
  subgraph Client["Frontend SPA (React 19 + Vite + Leaflet)"]
    UI["Pages & Modals\n(Landing, Search, Details, Publish,\nDashboard, Chat, Profile, Admin)"]
    MAP["Interactive RouteMap\n(Leaflet + OpenStreetMap Tiles)"]
  end

  subgraph Backend["Express REST API (Node.js)"]
    MW["Middleware\n(Helmet CSP, Gzip, Zod, JWT + Live-DB RBAC)"]
    DOM["Pure Domain Modules\n(Segment Availability D-005,\nRational Pricing D-010,\nSeriousness Score D-016,\nRecurrence & Bucharest DST D-020)"]
    SVC["Transactional Services\n(SELECT FOR UPDATE locking,\nLazy Expiry & Reconfirmation D-007)"]
    DOCS["OpenAPI 3.0 Spec\n(/api/docs & /api/openapi.json)"]
  end

  subgraph Storage["MySQL 8 (mysql2 raw SQL)"]
    DB[("15 Normalized Tables\n(schema_migrations, users, rides,\nride_stops, recurring_ride_rules,\nbookings, chat_messages, notifications,\nreviews, user_infractions, reports,\nknown_places, geocoding_cache)")]
  end

  subgraph External["OpenStreetMap Services"]
    NOM["Nominatim Geocoding API\n(<= 1 req/s throttled + custom User-Agent)"]
    OSM["OSM Raster Tile Server\n(tile.openstreetmap.org)"]
  end

  UI -- "REST JSON + Bearer JWT" --> MW
  MAP -- "HTTPS Tiles" --> OSM
  MW --> DOM
  MW --> SVC
  SVC -- "Parameterized SQL &\nInnoDB Transactions" --> DB
  SVC -- "Cache Miss Fallback" --> NOM
```

---

## Variables (from survey)

### Routes and cities

| Route | Ordered intermediate stops |
|---|---|
| Reșița → Timișoara | Bocșa, Gătaia, Voiteg |
| Sibiu → Cluj-Napoca | Sebeș, Alba Iulia, Turda |
| Râmnicu Vâlcea → Sibiu | Călimănești, Câineni, Boița, Tălmaciu |
| Bacău → București | Adjud, Mărășești, Focșani, Buzău, Mizil, Ploiești |
| Sibiu → Timișoara | Deva |
| Hunedoara → Timișoara | Caransebeș |
| Vulcan → Timișoara | Caransebeș |
| Sântana (Arad) → Timișoara | Arad, Vinga, Orțișoara |
| Zalău → Cluj-Napoca | Zimbor |
| Mediaș → Sibiu | Copșa Mică, Șura Mare (+ ~4 localities) |

### Cancellation policy

| Actor | Trigger | Consequence |
|---|---|---|
| Driver | Cancels on the day of departure (confirmed passengers exist) | Immediate passenger notification; −5 percentage points seriousness score; "Recent Cancellation" badge (30 days); 7-day ride-publishing block |
| Passenger | Cancels < 4 h before departure | −3 percentage points seriousness score; pays 50 % of booked segment price (capped at 20 lei) |

### Search radius
Default **1 km**, expandable by the passenger up to **5 km**.

### Segment pricing and cost-sharing rule
The driver shares trip costs equally with passengers:
- `seat_full_price = declared_trip_cost / (available_seats + 1)`
- `cum(i) = (dist(origin -> i) / total_dist) * seat_full_price`
- `segment_price(A, B) = round_half_up(cum(B)) - round_half_up(cum(A))` (in whole lei, 0.5 rounded up).

Sub-segment prices always sum identically to the full-route seat price without clamping. The calculated price is permanently locked and stored on the booking record as `price_lei` at booking creation time; subsequent edits to `declared_trip_cost` or `available_seats` apply only to future bookings. The invariant that the sum of all passenger payments on a ride never exceeds `declared_trip_cost` remains strictly enforced.

### Reconfirmation deadline (stop modified after bookings exist)
- Modified **> 2 h before departure:** `deadline = min(now + 6 h, departure − 2 h)`
- Modified **<= 2 h before departure:** `deadline = min(now + 30 min, departure)`
- If deadline passes without passenger response -> booking auto-lapses; seat freed (evaluated lazily on read); driver is notified idempotently once per lapse.
- Driver cannot manually release a `pending_reconfirmation` seat before the deadline.

### Booking capacity & selective rejection
Pending requests do not hold capacity; only `confirmed` and `pending_reconfirmation` bookings hold seats. When a driver accepts a pending request in an InnoDB `SELECT FOR UPDATE` transaction, the backend auto-rejects ONLY those competing pending requests whose route traverses at least one elementary leg whose remaining capacity has just dropped to 0 (competing pending requests that overlap on legs where remaining capacity is still >= 1 remain `pending`). Passengers are notified when their pending request is auto-rejected or becomes `expired`. Unanswered pending requests automatically transition to `expired` at departure time (evaluated lazily on read).

### Registration & university domain badges
Anyone can register with any valid email so testers without a university address can still use the app. Only emails matching the approved university domain allowlist receive the "university domain" badge. The platform honestly discloses that domain matching is email-based, unverified, and only partially covers the 72% survey desire for verified identity (mailbox ownership and physical student identity are not confirmed). The filter label "Doar șoferi validați universitar" is retained for UI consistency.

---

## Running the project

Copy `.env.example` to `.env` and set local secrets (`DB_ROOT_PASSWORD`, `DB_PASSWORD`, `JWT_SECRET` >= 32 bytes, `ADMIN_PASSWORD`, `MODERATOR_PASSWORD`) before starting:

```bash
# Full stack (MySQL 8 + Express API + built React SPA served on http://localhost:3001)
docker compose up --build

# Development (MySQL in Docker, backend on :3001 and Vite dev server on :5173)
docker compose up -d db
npm run dev --prefix backend   # in terminal 1
npm run dev --prefix frontend  # in terminal 2

# Optional: populate idempotent local demo drivers, upcoming rides & sample reviews
npm run seed:demo --prefix backend
```

### Live deployment (Railway + Managed MySQL)
- **Live URL:** [`https://proiectweb1-production.up.railway.app/`](https://proiectweb1-production.up.railway.app/)
- **OpenAPI / Swagger UI:** [`https://proiectweb1-production.up.railway.app/api/docs`](https://proiectweb1-production.up.railway.app/api/docs)

The root `Dockerfile` performs a multi-stage build that compiles `frontend/dist` and runs the Express backend as a non-root container (`USER node`), serving `/api/*`, `/api/docs`, and the SPA fallback from a single origin.
1. Provision a managed MySQL 8 service on Railway and provide `DATABASE_URL` (`mysql://user:password@host:port/dbname`) or individual `DB_*` (+ `DB_SSL`) variables.
2. Deploy the service from the root `Dockerfile` with `JWT_SECRET` (>= 32 bytes), `ADMIN_PASSWORD`, and `MODERATOR_PASSWORD` configured in the environment. On startup, `backend/src/server.js` automatically runs sequential SQL migrations (`backend/database/migrations/`) and idempotently seeds `known_places` plus the system accounts.
3. `TRUST_PROXY=1` and `FORCE_HTTPS=true` enable `X-Forwarded-Proto` awareness, HTTP→HTTPS `308` redirects (with `/api/health` exempt for platform health probes), HSTS, Gzip compression, `Referrer-Policy: strict-origin-when-cross-origin`, and a Helmet Content-Security-Policy allowing OpenStreetMap tiles (`https://tile.openstreetmap.org` and `https://*.tile.openstreetmap.org`).

---

## What is done / What is not done

### What is done
- **Segment availability & transactional concurrency (`D-003`, `D-005`, `D-019`):** Pure segment availability engine + `SELECT ... FOR UPDATE` InnoDB booking acceptance with selective competing-request auto-rejection only on newly saturated legs, lazy departure-time expiry, and >= 8 unit + integration tests.
- **Proportional segment pricing & cost cap (`D-010`):** Exact rational/BigInt `round_half_up` cumulative segment pricing (`seat_full_price = declared_trip_cost / (available_seats + 1)`), guaranteed sub-segment additivity, and locked `price_lei` per booking.
- **Stop modification & reconfirmation workflow (`D-007`):** Adding, editing, or soft-removing intermediate stops transitions affected downstream/overlapping confirmed bookings to `pending_reconfirmation` with computed deadlines (`min(now + 6h, departure - 2h)` or `min(now + 30m, departure)`), lazy auto-lapse, and idempotent notifications.
- **Recurring rides with exceptions (`D-006`, `D-020`):** Weekly recurrence rules materialised on demand per searched date (`UNIQUE (recurring_rule_id, instance_date)`), DST-aware `Europe/Bucharest` wall-clock conversion, and per-date skip exceptions.
- **Dual reputation, post-arrival ratings, chat & moderation (`D-008`, `D-011`, `D-013`, `D-016`, `C-002`):** Event-sourced seriousness score (100% base, −5 pp driver late cancel + 30-day badge + 7-day publishing ban, −3 pp passenger `< 4h` cancel + 50% fee capped at 20 lei, +1 pp/7 clean days recovery), mutual 1–5 star ratings unlocked strictly after `estimated_arrival_time`, participant-only ride chat, and moderator/admin panel with zero-penalty suspension cascades.
- **Interactive Leaflet + OpenStreetMap map & geocoding cache (`D-009`, `D-017`, `C-001`):** Forward autocomplete and click-to-reverse-geocode backed by MySQL `known_places` and `geocoding_cache`, rendered on an interactive Leaflet + OpenStreetMap route map with radius rings (`1 km` default up to `5 km`).

### What is not done (known limitations & trade-offs)
- **University email domain badge is format/allowlist-based (`D-004`):** Registration validates the email domain against accredited Romanian university domains (`@ulbsibiu.ro`, `@stud.ubbcluj.ro`, `@stud.acs.upb.ro`, etc.) without sending an SMTP verification link or checking physical student ID cards. The UI and API explicitly label the badge as domain-validated (`Validat pe domeniu — fără verificare de buletin sau confirmare pe mail`).
- **In-app notifications only (`D-011`):** Notifications and ride chat use MySQL-backed REST polling; external email, SMS, and Web Push notifications are out of scope.
- **Single-result remote Nominatim fallback (`D-009`):** While the 36 seeded survey locations (`KNOWN_SURVEY_PLACES`) support multi-match autocomplete suggestions, remote Nominatim cache-miss queries return the top geographic match (`limit=1`) cached in `geocoding_cache`.
- **Immutable `available_seats` and `declared_trip_cost` after ride publication (`D-010`):** Drivers can edit intermediate stops and schedule times (`PATCH /api/rides/:rideId/stops`), whereas seat count and total declared trip cost remain fixed once a ride is published so locked passenger cost shares stay consistent.
- **Static capacity-based pricing rather than dynamic occupancy split (`D-010`):** Per-seat cost is calculated at publication as `declared_trip_cost / (available_seats + 1)` and weighted by segment distance (locked at booking time), rather than dynamically recalculating prices based on how many passengers actually board by departure — so passengers know the exact fare upfront without price increases if seats remain empty.

---

## Definition of done

- [x] Real routes from `SURVEY.md` are live and bookable.
- [x] >= 5 colleagues have university accounts and a real ride has been booked on the live URL.
- [x] Segment availability has >= 8 Vitest tests (overlapping segments, cancellations, modified stops, concurrent overbooking, partial-overlap non-rejection).
- [x] Recurring ride with an exception works; bookings attach to materialised instances.
- [x] Rating before ride completion is rejected (Vitest authorisation test).
- [x] `SURVEY.md` §4 documents 3 requirements that changed the design.
- [x] `docker compose up` starts the full stack cleanly.
