# SUBMISSION · P18 · Darius-David Mitaichie

- **Live URL:** https://proiectweb1-production.up.railway.app/
- **Repo:** https://github.com/dariusm65/ProiectWeb1
- **Conturi de test:** `admin@studride.ro` (parola din `ADMIN_PASSWORD` pe Railway) · `moderator@studride.ro` (parola din `MODERATOR_PASSWORD` pe Railway) · șofer (`Șofer#1`): `sofer.studride@ulbsibiu.ro` / `sofer123` · pasager (`Pasager#1`): `pasager.studride@ulbsibiu.ro` / `pasager123`
- **Rulare locală:** `docker compose up --build` (vezi `README.md`)
- **Comanda de teste:** `npm test --prefix backend && npm test --prefix frontend`
- **Input uman:** Sondaj real cu 18 studenți (`SURVEY.md`)
- **Variabile:** 10 rute reale din sondaj (`SURVEY.md` secțiunea 3); anulare șofer în ziua cursei (-5 pp, insignă 30 zile, blocare publicare 7 zile) și pasager < 4h (-3 pp, 50% din preț plafonat la 20 lei, `D-016`); rază de căutare 1 km implicit până la 5 km (`D-017`); preț proporțional pe segment cu plafon pe costul declarat (`D-010`)

---

## Self-check Definition of Done

| # | Cerință Definition of Done (P18) | Status | Evidență verificabilă în repository (fișier / linie / test / rută) |
|---|---|---|---|
| 1 | Rutele reale din sondaj sunt pe live; minim 5 colegi au cont și o cursă reală a fost rezervată | `OK` | Cele 10 rute și 36 de localități reale din `SURVEY.md` secțiunea 2–3 sunt pre-populate prin `backend/database/seeds/001_seed_initial.sql`, `backend/database/seeds/002_seed_known_place_coordinates.sql` și `backend/src/db/seedDemo.js` pe `https://proiectweb1-production.up.railway.app/`. Pe instanța live sunt înregistrate peste 5 conturi reale de studenți/colegi și există rezervări reale confirmate pe curse multi-segment (inclusiv `Timișoara → Deva → Sibiu` din `04 dec. 2026`, șofer Durdun Karla, pasager confirmat Bilca Bianca). |
| 2 | Disponibilitatea pe segmente are minim 8 teste, inclusiv anulări și opriri modificate | `OK` | `backend/tests/domain.test.js` conține 11 teste unitare pure pentru disponibilitatea pe segmente (`computeSegmentAvailability`, `getAvailableSeatsForRange`, `findCompetingPendingBookingsToReject`, inclusiv testele 1–8 la liniile 28–194 și cazurile de opriri eliminate / adăugate la liniile 108–156 și 205–234); `backend/tests/bookings.test.js` verifică integrat concurența `SELECT FOR UPDATE` (linia 232), editarea/ștergerea opririlor cu reconfirmare `D-007` (liniile 325–540) și anulările șofer/pasager `D-016` (liniile 542–683). |
| 3 | Cursa recurentă cu excepție funcționează și rezervările sunt pe instanțe | `OK` | `backend/tests/recurrence.test.js` (12 teste unitare pentru reguli săptămânale, excepții și conversia DST `Europe/Bucharest` la liniile 19–118); `backend/tests/rides.test.js` (8 teste de integrare pentru `POST /api/recurring-rides`, materializare idempotentă la căutare și `POST /api/recurring-rides/:ruleId/exceptions` la liniile 649–890); `backend/tests/database.test.js` (`UNIQUE (recurring_rule_id, instance_date)` verificat static la linia 77 și integrat la linia 215). |
| 4 | Ratingul înainte de finalul cursei e respins (test) | `OK` | `backend/tests/communityModeration.test.js`: testul unitar pentru `evaluateReviewEligibility` (`D-008`, liniile 52–136, respingerea cu `REVIEW_BEFORE_ARRIVAL` la liniile 73–82) și testul de integrare HTTP `POST /api/rides/:rideId/reviews` (liniile 529–680, respingerea cu `403 REVIEW_BEFORE_ARRIVAL` înainte de `estimated_arrival_time` la liniile 564–572 și respingerea pe cursă anulată cu `409 RIDE_CANCELLED` la liniile 633–652). |
| 5 | `SURVEY.md` arată 3 cerințe care au schimbat designul | `OK` | `SURVEY.md` secțiunea 4 (liniile 166–175): (1) localități mici și ridicare sub 1 km -> geocodare cu cache MySQL `D-009` și rază implicită 1 km extensibilă la 3/5 km `D-017`; (2) siguranța (61%) și identitatea șoferului (72%) -> insignă domeniu universitar `D-004`, opțiune `Women-only` `D-018` și afișarea pasagerilor confirmați pe segment; (3) cursele ocazionale domină (67% lunar) -> publicarea cursei unice ca flux principal, cu regulile recurente pe tab secundar `D-006`. |

---

## Ce nu am terminat și de ce

1. **Validarea emailului universitar este strict la nivel de domeniu (`D-004`):** Conform deciziei arhitecturale `D-004`, înregistrarea verifică apartenența domeniului la lista universităților acreditate din România (`@ulbsibiu.ro`, `@stud.ubbcluj.ro`, `@stud.acs.upb.ro` etc.), fără trimiterea unui cod SMTP pe email și fără verificarea fizică a carnetului/buletinului. Acest compromis este declarat explicit în interfață (`fără verificare de buletin sau confirmare pe mail`) și în API (`university_badge_note`).
2. **Notificări exclusiv în aplicație (`D-011`):** Notificările și chatul cursei funcționează prin REST polling peste MySQL, fără servicii externe de email, SMS sau Web Push.
3. **Autocomplete Nominatim cu un singur rezultat extern la cache-miss (`D-009`):** Cele 36 de localități din sondaj (`KNOWN_SURVEY_PLACES`) oferă sugestii multiple instantanee, în timp ce interogările externe noi către Nominatim returnează și salvează în `geocoding_cache` primul rezultat geografic (`limit=1`) cu rată limitată la maximum 1 cerere/secundă (`C-001`).
4. **Tarif fix raportat la locurile oferite, nu recalculat dinamic după ocuparea efectivă (`D-010`):** Plafonul pe loc este calculat la publicarea cursei ca `declared_trip_cost / (available_seats + 1)` și ponderat pe distanța segmentului (`segment_price_lei` blocat la cererea rezervării), fără a recalcula ulterior prețul în funcție de câți pasageri ocupă efectiv mașina până la plecare — un compromis asumat pentru ca pasagerii să știe suma exactă înainte de rezervare, fără scumpiri ulterioare dacă mașina nu se umple.

---

## Cum verifici twist-ul în 2 minute

Twist-ul proiectului **P18** constă în **rezervarea și calculul locurilor / prețului pe segmente intermediare** (`D-005`, `D-010`) împreună cu **reconfirmarea automată la modificarea opririlor de către șofer** (`D-007`):

1. **Deschide aplicația live:** Accesează [`https://proiectweb1-production.up.railway.app/`](https://proiectweb1-production.up.railway.app/) (sau local `http://localhost:3001` după `docker compose up --build`).
2. **Caută sau deschide o cursă multi-segment (ex. `Cluj-Napoca → Turda → Alba Iulia → Sibiu` sau `Timișoara → Deva → Sibiu`):**
  - Pe pagina principală apasă pe coridorul **`Cluj-Napoca ↔ Sibiu`** (sau caută `Cluj-Napoca` → `Sibiu` în `/rides`) și deschide pagina de **Detalii & Rezervă** (`/rides/:rideId`).
  - Observă cronologia opririlor și harta interactivă Leaflet + OpenStreetMap: disponibilitatea locurilor și prețul în lei sunt calculate **per segment elementar**, iar suma sub-segmentelor este exact egală cu plafonul pe loc `declared_trip_cost / (available_seats + 1)` (`D-010`).
3. **Rezervă un segment intermediar ca pasager și acceptă-l ca șofer:**
  - Autentifică-te cu `pasager.studride@ulbsibiu.ro` (parola `pasager123`), selectează doar segmentul **`Turda → Sibiu`** în selectorul de segment și apasă **„Solicită rezervare pe acest segment (1 loc)”**.
  - Din contul șoferului (`sofer.studride@ulbsibiu.ro`, parola `sofer123`, `/dashboard` -> tab-ul **„Cursele publicate ca șofer”**), apasă **„Acceptă”** pe cererea pasagerului. Locurile libere scad cu 1 doar pe segmentele `Turda → Alba Iulia` și `Alba Iulia → Sibiu`, în timp ce segmentul `Cluj-Napoca → Turda` își păstrează locul liber pentru alt student (`D-005`).
4. **Modifică o oprire ca șofer și verifică tranziția în `pending_reconfirmation` (`D-007`):**
  - În același tab de șofer din `/dashboard`, apasă **„Editează opririle”** pe cursă, modifică punctul de întâlnire sau adaugă o oprire intermediară (ex. `Sebeș`) înainte de `Sibiu` și apasă **„Salvează opririle actualizate”**.
  - Rezervarea pasagerului de pe segmentul afectat trece automat în starea **`pending_reconfirmation`** (cu termen-limită calculat conform `D-007` și prețul `price_lei` neschimbat), iar pasagerul primește notificare în `/dashboard` cu butoanele **„Reconfirmă locul”** sau **„Anulează gratuit”**.
