# AGENTS.md

This file is the minimum required operating context for any new coding agent session in this repository.
Do not assume prior chat history exists.
If this file conflicts with memory from another context window, trust this file and the current code on disk.

No document can guarantee zero errors in every future change, but this file is designed to remove the known context-loss failures that have already happened in this project.

## Project Summary

- Name: Global Hotel Reservation Engine
- Frontend: Next.js 14, React 18, TypeScript, Tailwind CSS
- Backend: Spring Boot 3.3, Java 17, Spring Security, JWT
- Databases:
  - SQL Server for auth, bookings, reports
  - MongoDB for hotel catalog search
- Main runtime entrypoint: `docker compose up --build -d`
- Current guest UX supports:
  - browse the homepage as a landing page with hero, featured stays, services, experience gallery, stats, articles, and CTA
  - navigate to `/hotels` to view every hotel currently in the chain, with data backed by SQL `Hotels` plus Mongo catalog images, descriptions, amenities, and tags
  - navigate to `/search` to search by admin-managed destination dropdown, guest count, room count, and stay dates
  - open a stay detail page from search results
  - choose between two stay-detail booking tabs: Smart Stay Bundle recommendations or normal room-type booking
  - choose room types and quantities on the stay detail page without seeing internal room numbers
  - book one or multiple selected room types from the detail flow while the frontend maps them to backend room IDs internally
  - choose admin-managed paid add-on services such as spa, breakfast, and airport transfer during the stay-detail booking flow
  - use Smart Stay Bundle recommendations on the stay detail page to compare explainable value, balanced, and premium bundles based on live rooms, admin-managed add-on services, trip purpose, budget, and estimated cancellation fee
  - view a Personalized Stay Timeline on the stay detail page that updates from the selected room types, add-on services, trip purpose, stay dates, total estimate, and cancellation-fee estimate
  - review a pre-payment confirmation popup that summarizes selected room types, included services, stay dates, guest capacity, and amount due before the booking request is sent
  - redirect to the frontend `/payment-gateway` sandbox after the backend confirms the booking; this is a mock payment handoff, not a real provider integration yet
  - cancel a future booking from `/history` only after requesting an email OTP, reviewing the cancellation fee, and confirming with the 6-digit OTP
  - see admin-updated booking statuses in `/history`, including `CHECKED_IN` displayed as `Đã nhận phòng` / `Checked in`
  - view and edit account email/phone on `/account`
  - change password from authenticated account management screens after entering the current password
  - verify a customer email with a 6-digit OTP sent through SMTP before booking is allowed
  - display admin-managed hotel tags from the MongoDB catalog
- Current admin UX supports:
  - view each customer account from `/admin`
  - manage rooms with separate `BasePrice` and current `Rate` values so price-trigger demos can clearly show the baseline, current price, and percentage delta
  - expand a customer account to inspect that customer's bookings, purchased add-on snapshots, stay dates, current room, booking totals, and booking status
  - update a customer's booking status to confirmed, checked in, completed, or cancelled from `/admin`
  - cancel a customer's booking from the admin side
  - move or upgrade a customer's booking to another available room in the same hotel for the same stay period

## Repository Layout

- `frontend/`: Next.js application
- `backend/`: Spring Boot API
- `db/sql/`: SQL Server schema and seed scripts
- `db/mongo/`: Mongo seed scripts
- `docker-compose.yml`: full local stack

## Read This First In A New Context Window

Before making assumptions, always inspect these files first:

1. `AGENTS.md`
2. `docker-compose.yml`
3. `backend/src/main/resources/application.properties`
4. Any files directly related to the user task

If the task touches auth, booking, Docker, or database bootstrap, also inspect:

1. `backend/src/main/java/com/hotel/reservation/shared/config/JwtSecurityConfig.java`
2. `backend/src/main/java/com/hotel/reservation/shared/security/JwtAuthenticationFilter.java`
3. `backend/src/main/java/com/hotel/reservation/auth/service/CustomerAuthService.java`
4. `backend/src/main/java/com/hotel/reservation/booking/service/BookingService.java`
5. `backend/src/main/java/com/hotel/reservation/booking/service/AddOnServiceCatalogService.java`
6. `backend/src/main/java/com/hotel/reservation/shared/config/AddOnServiceSchemaUpdater.java`
7. `frontend/app/api/catalog/search/route.ts`
8. `db/sql/init.sql`

If the task touches the new stay-discovery UI/UX flow, also inspect:

1. `frontend/app/page.tsx` (homepage landing page — no search form)
2. `frontend/app/hotels/page.tsx` (customer-facing all-hotels chain page)
3. `frontend/app/search/page.tsx` (dedicated search page with RoomSearchPanel and results)
4. `frontend/app/stays/[hotelId]/page.tsx`
5. `frontend/components/StayDetailClient.tsx`
6. `frontend/components/RoomSearchPanel.tsx`
7. `frontend/components/BookingButton.tsx`
8. `frontend/app/api/hotels/route.ts`
9. `frontend/app/api/stays/search/route.ts`
10. `frontend/app/api/stays/[hotelId]/route.ts`
11. `frontend/app/api/stays/destinations/route.ts`
12. `frontend/lib/stays.ts`
13. `backend/src/main/java/com/hotel/reservation/guest/controller/GuestController.java`
14. `backend/src/main/java/com/hotel/reservation/guest/service/GuestService.java`
15. `backend/src/main/java/com/hotel/reservation/guest/repository/GuestQueryRepository.java`
16. `backend/src/main/java/com/hotel/reservation/guest/dto/ChainHotelResponse.java`
17. `backend/src/main/java/com/hotel/reservation/shared/config/RoomCapacitySchemaUpdater.java`
18. `backend/src/main/java/com/hotel/reservation/shared/config/SeedBookingOwnerRepair.java`

If the task touches guest/admin UI copy, localization, or mojibake cleanup, also inspect:

1. `frontend/components/AdminConsole.tsx`
2. `frontend/components/TopBar.tsx`
3. `frontend/components/AuthPanel.tsx`
4. `frontend/components/RoomSearchPanel.tsx`
5. `frontend/components/BookingButton.tsx`
6. `frontend/app/login/page.tsx`
7. `frontend/app/account/page.tsx`
8. `frontend/app/history/page.tsx`
9. `frontend/lib/stays.ts`

## Known-Good Runtime State

The stack has already been verified to run successfully in Docker with these host URLs:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:8080`
- SQL Server: `localhost:1433`
- MongoDB: `localhost:27017`

As of `2026-04-20`, the full stack was rebuilt and re-verified in Docker after adding the new stay-discovery and detail booking flow. The long-running containers were healthy:

- `global-hotel-backend`
- `global-hotel-frontend`
- `global-hotel-sqlserver`
- `global-hotel-mongo`

And the one-shot init container exited successfully:

- `global-hotel-sqlserver-init`

As of `2026-04-21`, the frontend stay-discovery and admin UI copy was re-normalized to natural Vietnamese. Additional known-good checks from that pass:

- `npm run build` succeeded in `frontend/`
- `docker compose ps` showed `global-hotel-backend` and `global-hotel-frontend` as `Up`
- `GET /api/guest/stays/search?city=Da%20Nang&guests=4&rooms=1` returned `200`
- `GET /api/stays/search?city=Da%20Nang&guests=4&rooms=1` returned `200`
- `GET /api/stays/2` returned `200`
- `GET /api/catalog/search?city=Nha%20Trang` returned `200`

As of `2026-04-24`, the admin-managed hotel tag and destination dropdown flow was rebuilt and re-verified in Docker. Additional known-good checks from that pass:

- `npm run build` succeeded in `frontend/`
- `docker compose up --build -d backend frontend` succeeded
- `docker compose ps` showed `global-hotel-backend` and `global-hotel-frontend` as `Up`
- `GET /api/guest/stays/destinations` returned `200`
- `GET /api/stays/destinations` returned `200`
- `GET /api/guest/stays/search?city=Da%20Nang&guests=4&rooms=1` returned `200`
- `GET /api/stays/search?city=Da%20Nang&guests=4&rooms=1` returned `200`
- `GET /api/guest/stays/2` returned `200`
- `GET /api/stays/2` returned `200`
- Admin hotel tag save was tested through `PUT /api/admin/hotels/{hotelId}` and restored to its original tag list after verification.

As of `2026-04-26`, the stay detail UX was rebuilt so users choose room types and quantities instead of seeing or selecting internal room numbers. The detail page still sends `/api/bookings/batch` with concrete `roomIds` internally for one or more selected rooms and handles stale or invalid tokens with a login-specific message instead of the generic booking failure. Additional known-good checks from that pass:

- `npm run build` succeeded in `frontend/`
- `docker compose up --build -d frontend` succeeded
- `docker compose ps` showed `global-hotel-backend` and `global-hotel-frontend` as `Up`
- `GET /api/guest/home` returned `200`
- `GET /api/stays/2?checkInDate=2027-01-20&checkOutDate=2027-01-22` through the Next route returned `200`
- `GET /api/stays/search?city=Nha%20Trang&guests=4&rooms=2&checkInDate=2027-04-10&checkOutDate=2027-04-12` through the Next route returned `200`
- `GET /api/stays/destinations` through the Next route returned `200`
- `GET /api/catalog/search?city=Nha%20Trang` through the Next route returned `200`
- `POST /api/bookings/batch` with two selected rooms returned `CONFIRMED`
- `POST /api/bookings/batch` with an invalid JWT returned `401`
- Browser render verification with Playwright using Microsoft Edge confirmed desktop and mobile room-type selection, no room-number text leaks, and no horizontal overflow.

As of `2026-04-27`, the stay detail booking CTA now opens a pre-payment review popup before sending `/api/bookings/batch`. When the customer confirms the popup, the frontend submits the backend booking request, stores a short-lived payment session in `sessionStorage`, and redirects to `/payment-gateway?session=...`. The gateway page is intentionally a simulated/sandbox handoff so a real provider such as VNPay, MoMo, or Stripe can be wired later without placing provider secrets in the browser. Additional known-good checks from that pass:

- `npm run build` succeeded in `frontend/`
- `docker compose up --build -d` succeeded
- `docker compose ps` showed `global-hotel-backend`, `global-hotel-frontend`, `global-hotel-sqlserver`, and `global-hotel-mongo` as `Up`
- `global-hotel-sqlserver-init` exited after `Database already initialized. Skipping SQL bootstrap.`
- `GET /api/guest/home` returned `200`
- `GET /api/guest/stays/destinations` returned `200`
- `GET /api/stays/destinations` through the Next route returned `200`
- `GET /api/stays/1?checkInDate=2028-12-15&checkOutDate=2028-12-16` through the Next route returned `200`
- `GET /api/stays/search?city=Nha%20Trang&guests=4&rooms=2&checkInDate=2027-04-10&checkOutDate=2027-04-12` through the Next route returned `200`
- `GET /payment-gateway` returned `200`
- Edge headless CDP verified the end-to-end UI path: select room type quantity, open the popup, confirm no `Room #` text leaks, click `Đồng ý và thanh toán`, redirect to `/payment-gateway`, see selected room/service summary, and complete the simulated payment.
- The same validation created customer `codex-payment-20260427154156@example.com` and booking `#8005` for `2028-12-16` to `2028-12-17`; `GET /api/guest/bookings/history` for that customer returned `200`.
- Admin login still worked and `GET /api/admin/reports/top-revenue` returned `200`.

As of `2026-04-27`, customer accounts now require email verification before booking. `/account` shows the logged-in customer's account details, lets them update email or phone, sends OTP through SMTP, and verifies the 6-digit OTP through authenticated backend endpoints. Backend booking APIs enforce this rule; the frontend message is only UX. Additional known-good checks from that pass:

- `docker compose build backend` succeeded
- `npm run build` succeeded in `frontend/`
- `docker compose up --build -d backend frontend` succeeded
- `docker compose ps` showed `global-hotel-backend`, `global-hotel-frontend`, `global-hotel-sqlserver`, and `global-hotel-mongo` as `Up`
- SQL Server `Customers` table had `EmailVerified`, `EmailVerificationCodeHash`, `EmailVerificationExpiresAt`, and `EmailVerificationRequestedAt`
- Admin profile returned `emailVerified=true`
- `GET /account` returned `200`
- An admin-created unverified test customer returned `403 ACCOUNT_NOT_VERIFIED` when calling `POST /api/bookings`
- `POST /api/auth/verification/send` returned success and sent OTP through SMTP for that test customer
- After marking the test customer verified for runtime validation, `POST /api/bookings` returned `CONFIRMED` and `POST /api/bookings/batch` returned `CONFIRMED`
- `PUT /api/auth/profile` updated phone while preserving verified status
- `PUT /api/auth/profile` updated email, returned a fresh token, reset `emailVerified=false`, and sent an OTP to the new email
- Edge headless CDP verified `/account` renders logged-in account details, the verified badge, and editable email/phone inputs
- Core proxy routes still returned `200`: `GET /api/guest/home`, `GET /api/stays/destinations`, `GET /api/catalog/search?city=Nha%20Trang`, and `GET /api/stays/search?city=Da%20Nang&guests=4&rooms=1`

As of `2026-04-30`, unauthenticated stay-detail booking now redirects to login instead of opening the pre-payment popup or only showing an inline login hint. `/login?redirect=...` returns a customer to the original stay detail URL after successful customer login. `/account` now includes a change-password control backed by `PUT /api/auth/profile/password`, which requires the authenticated customer's current password before saving the new password hash. Additional known-good checks from that pass:

- `npm run build` succeeded in `frontend/`
- `docker compose build backend` succeeded
- `docker compose up --build -d backend frontend` succeeded
- `docker compose up --build -d frontend` succeeded after the stay-detail disabled-state correction
- `docker compose ps` showed `global-hotel-backend`, `global-hotel-frontend`, `global-hotel-sqlserver`, and `global-hotel-mongo` as `Up`
- `global-hotel-sqlserver-init` exited after `Database already initialized. Skipping SQL bootstrap.`
- Core routes returned `200`: `GET /api/guest/home`, `GET /api/catalog/search?city=Nha%20Trang`, `GET /api/stays/destinations`, `GET /api/stays/1?checkInDate=2028-12-15&checkOutDate=2028-12-16`, and `GET /account`
- `PUT /api/auth/profile/password` rejected a wrong current password with `400`
- `PUT /api/auth/profile/password` accepted the correct current password for test customer `#6006`
- Login with the old password for that test customer failed, and login with the new password returned `200` with a token
- Edge headless CDP verified the logged-out stay-detail flow: choose one room type, click `Xác nhận đặt phòng`, land on `/login?redirect=/stays/1?...`
- Edge headless CDP verified login from `/login?redirect=...` returned to `/stays/1?checkInDate=2028-12-15&checkOutDate=2028-12-16&guests=2&rooms=1`
- Edge headless CDP verified authenticated `/account` shows the `Đổi mật khẩu` button
- Case-sensitive source search found no mojibake markers `Ã`, `â€`, or `�` in `frontend/app`, `frontend/components`, or `frontend/lib`

As of `2026-04-30`, paid add-on services and OTP-based booking cancellation were added. Add-on services live in SQL Server, are exposed to guests through `GET /api/guest/add-on-services`, are managed by admins through `/api/admin/add-on-services`, and are snapshotted into each booking through `BookingAddOnServices` so old bookings keep the purchased service name and price. Future bookings can be cancelled from `/history`; the backend sends a cancellation OTP by SMTP, charges a 20% cancellation fee, stores `CancellationFee` and `CancelledAt`, and changes `BookingStatus` to `CANCELLED` only after OTP confirmation. Additional known-good checks from that pass:

- `npm run build` succeeded in `frontend/`
- `docker compose build backend` succeeded
- `docker compose up --build -d backend frontend` succeeded
- `docker compose ps` showed `global-hotel-backend`, `global-hotel-frontend`, `global-hotel-sqlserver`, and `global-hotel-mongo` as `Up`
- `global-hotel-sqlserver-init` exited after `Database already initialized. Skipping SQL bootstrap.`
- Core routes returned `200`: `GET /api/guest/home`, `GET /api/guest/add-on-services`, `GET /api/stays/destinations`, `GET /api/catalog/search?city=Nha%20Trang`, `GET /history`, and `GET /stays/1?city=Nha%20Trang&guests=2&rooms=1&checkInDate=2031-04-10&checkOutDate=2031-04-12`
- Admin add-on CRUD was verified through `GET`, `POST`, `PUT`, and soft-delete `DELETE /api/admin/add-on-services/{serviceId}`; the temporary verification service was removed afterward.
- `POST /api/bookings/batch` with service ID `2` quantity `2` returned `roomTotal=10400000`, `addOnTotal=500000`, `totalPrice=10900000`, and one service snapshot.
- `GET /api/guest/bookings/history` for that verification customer returned the purchased service snapshot.
- `POST /api/bookings/{bookingId}/cancellation/request` returned a 20% cancellation quote and sent an OTP through SMTP.
- `POST /api/bookings/{bookingId}/cancellation/confirm` returned `CANCELLED`, stored the cancellation fee, and history returned `CANCELLED`; temporary verification customers/bookings were removed afterward.
- Edge headless CDP verified the search summary under the search form now renders with a light teal background instead of `bg-slate-950`, the stay detail page shows `DỊCH VỤ MUA THÊM`, `Bữa sáng buffet`, and no horizontal overflow.
- Case-sensitive source search found no mojibake markers `Ã`, `â€`, or `�` in `frontend/app`, `frontend/components`, or `frontend/lib`

As of `2026-05-01`, a full-stack project integrity audit was performed, including backend logic, frontend build, Docker configuration, database schema alignment, security config, and API proxy routes. One operator-precedence bug was found and fixed in `frontend/app/account/page.tsx` line 173: `response.status === 401 || response.status === 403 && ...` was corrected to `(response.status === 401 || response.status === 403) && ...` to properly group the OR before the AND. Afterward, the frontend UI color scheme was redesigned to fix the monotone teal/mint problem where all sections looked identical. The new palette assigns distinct hues per section: indigo/violet for room selection state, rose/coral for add-on services, amber/gold for pricing and recommendations, and dark navy for emphasis sections. Additional known-good checks from that pass:

- `docker compose down` then `docker compose up --build -d` succeeded
- `docker compose ps` showed `global-hotel-backend`, `global-hotel-frontend`, `global-hotel-sqlserver`, and `global-hotel-mongo` as `Up`
- `global-hotel-sqlserver-init` exited after `Database already initialized. Skipping SQL bootstrap.`
- Backend log had **0 ERROR, 0 WARN**; Spring Boot started in 6.3s on port 8080
- Frontend Next.js 15.5.15 build compiled successfully with 0 errors; all 13 routes generated
- Core API routes returned `200`: `GET /api/guest/home`, `GET /api/guest/stays/destinations`, `GET /api/guest/stays/search?city=Da%20Nang&guests=4&rooms=1`, `GET /api/guest/add-on-services`
- Frontend pages returned `200`: `GET /`, `GET /login`, `GET /account`
- Frontend proxy routes returned `200`: `GET /api/stays/destinations`, `GET /api/stays/search?city=Nha%20Trang&guests=4&rooms=2&checkInDate=2027-04-10&checkOutDate=2027-04-12`, `GET /api/stays/2?checkInDate=2027-01-20&checkOutDate=2027-01-22`, `GET /api/catalog/search?city=Nha%20Trang`
- Browser render verification confirmed the new color differentiation: indigo selection counter, violet capacity card, rose add-on section, amber recommendation badges, and dark navy homepage bottom section
- Case-sensitive source search found no mojibake markers `Ã`, `â€`, or `�` in `frontend/app`, `frontend/components`, or `frontend/lib`
- Files changed in this pass:
  - `frontend/app/account/page.tsx` — operator precedence fix (line 173)
  - `frontend/components/StayDetailClient.tsx` — selection counter (teal→indigo), room card active state (teal→indigo), sidebar stat cards (teal→indigo, cyan→violet), add-on section (amber→rose)
  - `frontend/app/page.tsx` — homepage bottom section (white→dark navy gradient)
  - `frontend/app/history/page.tsx` — add-on services display (amber→rose)

As of `2026-05-01` (second pass), the homepage bottom auth/login section was removed and replaced with 5 premium decorative sections inspired by luxury hotel sites like Vinpearl. The `AuthPanel` import and `isLoggedIn` state were removed from `page.tsx` since they were only used in the deleted bottom section. The new sections are: (1) Services Grid — 6 cards with distinct gradient colors showcasing spa, dining, pool, transfer, gym, and concierge; (2) Experience Gallery — asymmetric image grid using Unsplash photos with text overlays; (3) Stats Bar — dark parallax background with key numbers (500+ rooms, 50+ destinations, 10K+ guests, 24/7 support); (4) Articles — 3 magazine-style cards about Nha Trang, Da Nang, and room selection tips; (5) CTA Banner — gradient navy-to-teal banner with "Khám phá ngay" button. All new sections have full Vietnamese and English bilingual copy. Additional known-good checks from that pass:

- `npm run build` succeeded in `frontend/` (via Docker build stage) with 0 errors; all 13 routes generated
- `docker compose up --build -d frontend` succeeded
- `docker compose ps` showed all 4 containers as `Up`
- Browser render verification confirmed all 5 new sections render correctly: services grid with 6 distinct-color cards, experience gallery with 5 images, stats bar with dark overlay, 3 article cards with tag badges, and CTA banner with gradient
- The bottom of the homepage no longer shows any login form or `AuthPanel`
- Files changed in this pass:
  - `frontend/app/page.tsx` — removed `AuthPanel` import, `isLoggedIn` state, `syncSession` logic, auth-related copy entries; replaced bottom section with 5 new decorative sections and added ~30 new bilingual copy entries

As of `2026-05-01` (third pass), the admin console now includes a "Homepage" management section that lets admins edit all homepage decorative content (services, stats, articles, CTA banner) through an inline form. Data is stored in MongoDB `HomepageConfig` collection with `_id: "homepage"` and served through `GET /api/guest/homepage-config` (public) and `PUT /api/admin/homepage-config` (admin-only). The homepage reads from this API at load time and falls back to hardcoded defaults when no config exists. The admin sidebar was also made scrollable with `max-h-[calc(100vh-7rem)] overflow-y-auto` to accommodate the new tab. Additional known-good checks from that pass:

- `npm run build` succeeded in `frontend/` with 0 errors; 14 routes generated
- `docker compose up --build -d backend frontend` succeeded
- `docker compose ps` showed all 4 containers as `Up`
- `GET /api/guest/homepage-config` returned `200` with saved config data
- `GET /api/homepage-config` through Next route returned `200`
- `PUT /api/admin/homepage-config` saved config to MongoDB successfully
- Core routes returned `200`: `GET /`, `GET /login`, `GET /api/stays/destinations`, `GET /api/guest/home`
- Files changed in this pass:
  - `backend/.../catalog/document/HomepageConfig.java` — new MongoDB document with ServiceCard, StatItem, ArticleCard, ExperienceImage, CtaBanner inner classes
  - `backend/.../catalog/repository/HomepageConfigRepository.java` — new Spring Data MongoDB repository
  - `backend/.../guest/controller/GuestController.java` — added `GET /api/guest/homepage-config` public endpoint
  - `backend/.../admin/controller/AdminManagementController.java` — added `GET /api/admin/homepage-config` and `PUT /api/admin/homepage-config` admin endpoints
  - `backend/.../shared/config/JwtSecurityConfig.java` — added `/api/guest/homepage-config` to permitAll GET list
  - `frontend/app/api/homepage-config/route.ts` — new Next.js proxy route
  - `frontend/app/page.tsx` — added `hpConfig` state, fetch, and used admin data with fallback defaults for services/stats/articles/CTA
  - `frontend/components/AdminConsole.tsx` — added "homepage" section ID, sidebar entry, hpConfig state, and full CRUD forms for services/stats/articles/CTA with save handler

As of `2026-05-04`, a final submission-readiness pass was run for first-open ZIP behavior and report quality. The Docker email path now defaults to demo log mode, so OTP flows do not require a private SMTP account in the submitted archive. If `APP_MAIL_DELIVERY_MODE=log`, verification and cancellation OTP values are written to backend logs; set `APP_MAIL_DELIVERY_MODE=smtp` plus `SMTP_USERNAME` and `SMTP_PASSWORD` only when real email sending is required. `.dockerignore` files were added for `frontend/` and `backend/` so generated folders such as `frontend/node_modules`, `frontend/.next`, and backend `target` are not copied into Docker build contexts. The Next proxy route `frontend/app/api/homepage-config/route.ts` now treats an empty backend homepage-config response as `200 null`, allowing a clean MongoDB volume to use homepage defaults instead of returning `503`. Additional known-good checks from that pass:

- `docker compose config --quiet` succeeded
- `docker compose up --build -d` succeeded
- Frontend Docker build succeeded with 16 generated routes
- Backend Docker build succeeded with Maven `-DskipTests package`
- `docker compose ps` showed `global-hotel-backend`, `global-hotel-frontend`, `global-hotel-sqlserver`, and `global-hotel-mongo` as `Up`
- Main-stack routes returned `200`: `GET /api/guest/home`, `GET /api/guest/stays/destinations`, `GET /api/guest/add-on-services`, `GET /api/guest/homepage-config`, `GET /`, `GET /search`, `GET /hotels`, `GET /api/homepage-config`, `GET /api/stays/destinations`, `GET /api/stays/search`, `GET /api/stays/2`, `GET /api/catalog/search`
- Admin login with `admin@globalhotel.com` / `Admin@12345` returned role `ADMIN`; authenticated `GET /api/admin/reports/top-revenue` returned `200`; unauthenticated admin report access returned `401`
- Registering a new customer in default Docker mode returned success and logged the verification OTP in backend logs without SMTP credentials
- A temporary clean-stack first-run check was executed under a separate Compose project and alternate ports with fresh SQL/Mongo volumes; SQL initialized `HotelReservationDB`, Mongo seeded `HotelCatalog`, clean-stack guest/backend/proxy routes returned `200`, admin seed login worked, and OTP demo logging worked. The temporary clean-stack volumes were removed afterward.
- `outputs/main.pdf` was regenerated from `main.tex`; the PDF has 26 pages, a one-page title page, list of tables, list of figures, architecture/ERD diagrams, and embedded UI screenshots from `artifacts/`
- `npm audit --omit=dev --json` reported 0 high and 0 critical vulnerabilities; 2 moderate inherited `next`/`postcss` findings remain, with npm suggesting an invalid major-version downgrade rather than a safe patch.

Known-good core flows:

- `GET /api/guest/home`
- `GET /api/guest/chains`
- `GET /api/guest/rooms/search`
- `GET /api/guest/stays/search`
- `GET /api/guest/stays/destinations`
- `GET /api/guest/stays/{hotelId}`
- `GET /api/catalog/search`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/profile`
- `PUT /api/auth/profile`
- `PUT /api/auth/profile/password`
- `POST /api/auth/verification/send`
- `POST /api/auth/verification/confirm`
- `GET /api/guest/add-on-services`
- `POST /api/bookings`
- `POST /api/bookings/batch`
- `POST /api/bookings/{bookingId}/cancellation/request`
- `POST /api/bookings/{bookingId}/cancellation/confirm`
- `GET /payment-gateway`
- `GET /api/guest/bookings/history`
- `GET /api/guest/homepage-config`
- `GET /api/admin/add-on-services`
- `POST /api/admin/add-on-services`
- `PUT /api/admin/add-on-services/{serviceId}`
- `DELETE /api/admin/add-on-services/{serviceId}`
- `GET /api/admin/reports/top-revenue`
- `GET /api/admin/homepage-config`
- `PUT /api/admin/homepage-config`
- `GET /api/admin/customers/{customerId}/bookings`
- `GET /api/admin/bookings/{bookingId}/room-options`
- `PUT /api/admin/bookings/{bookingId}/status`
- `PUT /api/admin/bookings/{bookingId}/room`
- `GET /api/catalog/search` through Next route at `frontend/app/api/catalog/search/route.ts`
- `GET /api/stays/search` through Next route at `frontend/app/api/stays/search/route.ts`
- `GET /api/stays/[hotelId]` through Next route at `frontend/app/api/stays/[hotelId]/route.ts`
- `GET /api/stays/destinations` through Next route at `frontend/app/api/stays/destinations/route.ts`
- `GET /api/hotels` through Next route at `frontend/app/api/hotels/route.ts`
- `GET /api/homepage-config` through Next route at `frontend/app/api/homepage-config/route.ts`

## Hard Invariants

These are not optional. Do not break them unless the user explicitly asks for a redesign.

### Auth and Authorization

- Never trust `customerId` from the client for profile, booking history, or booking ownership.
- Resolve identity from JWT on the backend.
- Never allow public registration to create `ADMIN`.
- Admin endpoints must require admin role on the backend, not only in the frontend.
- Customer booking APIs must reject unverified accounts on the backend with `ACCOUNT_NOT_VERIFIED`.
- Password changes must require an authenticated JWT and the correct current password on the backend.
- OTP verification state lives in SQL `Customers`, not localStorage. Frontend `emailVerified` is display state only.
- SMTP credentials must stay in runtime configuration/environment variables; do not copy mail passwords into frontend code or API responses.
- Default Docker OTP delivery is demo log mode. Do not reintroduce real SMTP usernames or app passwords as fallbacks in `docker-compose.yml`; use `APP_MAIL_DELIVERY_MODE=smtp` with runtime environment variables for real email.

### Booking Flow

- Booking ownership comes from authenticated user context.
- Booking is allowed only after the authenticated customer's email is verified.
- Room availability must be enforced on the backend.
- A repeated booking on the same room should fail with conflict once the room is no longer available.
- The stay detail page may let the customer choose multiple rooms, but each room must still be locked and validated on the backend.
- The stay detail page should present room types and quantities to customers, not internal room IDs or labels such as `Room #2003`.
- The frontend may map selected room-type quantities to concrete `roomIds` internally, but customer-facing copy and confirmation should stay room-type based.
- Paid add-on service prices must be read from SQL on the backend; never trust a client-supplied add-on price.
- Booking add-ons must be snapshotted into `BookingAddOnServices` with service name, price, and quantity so later admin edits do not rewrite old booking history.
- Smart Stay Bundle is an explainable recommendation layer on the stay-detail page and lives in its own booking tab apart from the normal room-type selector. It may preselect room IDs and add-on service quantities internally, but user-facing copy must stay room-type/service based and the backend must still confirm ownership, availability, and final price.
- Personalized Stay Timeline is a frontend presentation layer generated from selected room types, selected add-on services, trip purpose, stay dates, total estimate, and the 20% cancellation-fee estimate. It must not become the source of truth for booking price, availability, ownership, or room assignment, and it must never display internal room IDs.
- The pre-payment confirmation popup is only a customer-facing review step; backend booking ownership, availability locking, and final price confirmation must still happen through the authenticated booking API.
- The current `/payment-gateway` route is a sandbox frontend handoff fed by `sessionStorage` after a successful booking response. A real payment provider integration must create/verify payment sessions server-side and must not expose provider secrets in frontend code.
- If a guest without `customerToken` clicks the stay-detail booking CTA, the frontend redirects to `/login?redirect=...` before opening the pre-payment popup.
- Do not trust `totalPrice` from the client as the source of truth for the final booking price.
- Future booking cancellation must require authenticated ownership, an email OTP, and backend-side fee calculation before changing `BookingStatus` to `CANCELLED`.
- Cancellation currently charges 20% of the booking total, including purchased add-on services.
- Admin-side booking cancellation is allowed from `/admin` without the customer OTP flow, but it must require an admin JWT on the backend, set `BookingStatus=CANCELLED`, and record `CancellationFee` plus `CancelledAt`.
- Admin-side booking status updates may set `CHECKED_IN` for a customer who has received the room. `CHECKED_IN` is an active booking status, so it must still block overlapping availability and must be visible to the customer through `/history`.
- Admin-side room changes or upgrades must require an admin JWT, keep the booking inside the same hotel, only offer currently available rooms with no overlapping active booking for the same stay dates, and recompute the booking total on the backend from the replacement room rate plus existing add-on snapshots.
- `Rooms.BasePrice` is the room's baseline/reference price for admin display and trigger auditing. `Rooms.Rate` is the current selling rate and remains the source for booking totals, stay search sorting, and admin room-change price recomputation.
- Room-rate trigger logs must include `BasePrice`, `OldRate`, `NewRate`, `ChangePercent`, and `ChangeDirection` so the >50% price change is easy to demonstrate in SQL Server.
- `POST /api/bookings` must remain compatible for single-room booking.
- `POST /api/bookings/batch` is the detail-page flow for one or more selected rooms.

### Stay Discovery Flow

- Search results for the new flow must be derived from backend availability, not frontend-only filtering.
- The `/hotels` chain page must list hotels from backend/admin-managed SQL data and enrich display from Mongo catalog metadata; do not hard-code the hotel list in the frontend.
- Guest destination choices must come from backend/admin-created `Hotels.City` values, not hard-coded frontend demo locations.
- Matching logic for `guests` and `rooms` depends on SQL room availability plus `MaxGuests`.
- The detail page must show actual currently available rooms for the selected hotel.
- Do not regress the Next.js proxy routes for stay search/detail; they are part of the working Docker flow.
- Hotel tags are admin-managed catalog metadata stored in MongoDB alongside descriptions, amenities, and images.

### Frontend Copy And Localization

- User-facing guest/admin UI copy in the updated stay-discovery and admin flow must remain valid UTF-8 Vietnamese; do not reintroduce mojibake or mixed English CTA labels unless a term is intentionally technical.
- Reuse the display helpers in `frontend/lib/stays.ts` for city labels, amenities, room status, role labels, booking status, and persisted catalog descriptions instead of scattering ad-hoc translations across components.
- Do not assume changing `db/mongo/` seed files will update text shown in an existing Docker volume; current persisted catalog data may still contain older English descriptions or placeholder image URLs, so render-time normalization may still be required.

### Frontend UI Color Palette

- The frontend uses a deliberate multi-hue color system so each functional section is visually distinct. Do not revert to monotone teal/mint for everything.
- Current color assignments as of `2026-05-01`:
  - **Teal (`#0f766e` / teal-*)**: Brand identity, navigation eyebrows, primary section headings, hero overlay gradients.
  - **Indigo/Violet (indigo-* / violet-*)**: Room selection state — selection counter banner, room card active ring/border, selected room count badge, sidebar "selected rooms" stat card, sidebar "capacity" stat card (violet).
  - **Rose/Coral (rose-*)**: Add-on services — add-on section background, service card borders, service price text, selected service badges. Used in both `StayDetailClient.tsx` and `history/page.tsx`.
  - **Amber/Gold (amber-*)**: Pricing, recommendations, and best-fit suggestions — price badges in room cards, recommendation banners, apply-recommendation button.
  - **Dark Navy (`#0f172a` / slate-950)**: High-emphasis sections — total price card in sidebar, booking notes panel, homepage bottom auth/ready section.
- When adding new UI sections, pick a hue that contrasts with adjacent sections rather than reusing the nearest existing color.
- Keep conditional color switching for guide/status sections: emerald for ready state, amber for pending state.
- Text rendered directly on top of hotel/homepage imagery should use `frontend/components/AdaptiveImageOverlay.tsx` so the text tone can switch between light and dark based on sampled image luminance. Keep the dark-overlay fallback for external images that cannot be sampled because of CORS.

### SQL Server Schema

- SQL column names are defined in PascalCase, not snake_case.
- Hibernate must preserve explicit column names from entities.
- Current required setting:
  - `spring.jpa.hibernate.naming.physical-strategy=org.hibernate.boot.model.naming.PhysicalNamingStrategyStandardImpl`
- `Rooms.MaxGuests` now exists and is required by the stay-discovery flow.
- `Rooms.BasePrice` now exists and is required by the room-rate audit flow. Existing SQL volumes should be repaired by `RoomPriceSchemaUpdater`, not by assuming `db/sql/init.sql` reruns.
- `RateChangeLogs` includes `BasePrice`, `OldRate`, `NewRate`, `ChangePercent`, `ChangeDirection`, and `ChangeTime`; `trg_RoomRateAlert` writes this log when `Rooms.Rate` changes by more than 50% against the previous rate or the base-price threshold.
- `Customers.EmailVerified`, `Customers.EmailVerificationCodeHash`, `Customers.EmailVerificationExpiresAt`, and `Customers.EmailVerificationRequestedAt` are required by the OTP verification flow.
- `AddOnServices`, `BookingAddOnServices`, and `BookingCancellationOtps` are required by the paid add-on and cancellation flow.
- `Bookings.CancellationFee` and `Bookings.CancelledAt` are required for cancellation history and fee reporting.
- `Bookings.BookingStatus` is string-based. Current admin-supported values include `CONFIRMED`, `CHECKED_IN`, `COMPLETED`, and `CANCELLED`; backend compatibility also accepts `PENDING` and `BOOKED`.

### Frontend API Proxying

- In Docker, server-side frontend code must not call backend through `localhost`.
- `frontend/app/api/catalog/search/route.ts` must use:
  - `INTERNAL_API_BASE_URL=http://backend:8080/api` for server-to-server calls inside Docker
  - `NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api` for browser calls from host
- The same Docker rule applies to:
  - `frontend/app/api/stays/search/route.ts`
  - `frontend/app/api/stays/[hotelId]/route.ts`
  - `frontend/app/api/stays/destinations/route.ts`

### Database Bootstrap Safety

- `sqlserver-init` must not wipe an existing database on every recreate.
- `docker-compose.yml` currently skips SQL bootstrap if `HotelReservationDB` already exists.
- `docker-compose.yml` reads runtime values from `.env`; commit `.env.example`, but never commit a real `.env`.
- `MSSQL_SA_PASSWORD` must be shared consistently by `sqlserver`, `sqlserver-init`, and backend `SPRING_DATASOURCE_PASSWORD`.
- Keep `APP_MAIL_DELIVERY_MODE=log` as the default Docker handoff path so OTP flows work without private SMTP credentials.
- Do not revert that guard unless the user explicitly asks for destructive reset behavior.
- Because SQL bootstrap is skipped on existing databases, schema or seed fixes for existing volumes must be handled by safe backend startup repairs, not by assuming `init.sql` will rerun.
- `CustomerVerificationSchemaUpdater` safely adds/backfills the customer verification columns for existing SQL volumes.
- `AddOnServiceSchemaUpdater` safely adds add-on service tables, cancellation OTP tables, cancellation columns, and default active services for existing SQL volumes.

## Startup Checklist

When starting in a new context window, use this exact sequence:

1. Check Docker:
   - `docker version`
   - `docker compose version`
2. Start stack:
   - `docker compose up --build -d`
3. Confirm services:
   - `docker compose ps`
4. If something looks unhealthy, inspect logs:
   - `docker logs --tail 200 global-hotel-backend`
   - `docker logs --tail 200 global-hotel-frontend`
   - `docker logs --tail 200 global-hotel-sqlserver-init`
   - `docker logs --tail 200 global-hotel-sqlserver`
   - `docker logs --tail 200 global-hotel-mongo`

## Verification Checklist

After changing code that affects runtime behavior, verify at least these:

1. `GET http://localhost:8080/api/guest/home`
2. `GET http://localhost:8080/api/catalog/search?city=Nha%20Trang`
3. `GET http://localhost:3000/api/catalog/search?city=Nha%20Trang`
4. `GET http://localhost:8080/api/guest/stays/search?city=Da%20Nang&guests=4&rooms=1`
5. `GET http://localhost:3000/api/stays/search?city=Da%20Nang&guests=4&rooms=1`
6. `GET http://localhost:8080/api/guest/stays/destinations`
7. `GET http://localhost:3000/api/stays/destinations`
8. `GET http://localhost:8080/api/guest/stays/2`
9. Register a fresh user
10. Login as admin:
   - Email: `admin@globalhotel.com`
   - Password: `Admin@12345`
11. Create one booking with an authenticated customer
12. Check booking history for that customer
13. Check admin revenue report

If the task changes UI copy, localization, or error messaging, also verify:

14. `npm run build` inside `frontend/`
15. Search updated frontend source for mojibake markers such as `Ã`, `â€`, or `�`
16. Re-hit the stay proxy routes so Next route error messages and fallback copy are still correct:
   - `GET http://localhost:3000/api/stays/search?city=Da%20Nang&guests=4&rooms=1`
   - `GET http://localhost:3000/api/stays/2`
   - `GET http://localhost:3000/api/stays/destinations`
   - `GET http://localhost:3000/api/catalog/search?city=Nha%20Trang`

If a request fails immediately after a rebuild, verify whether the backend is still booting before concluding there is a code regression.

## Known Failure Modes And Fixes

### Failure: backend crashes with invalid column names like `created_at`

Cause:
- Hibernate naming strategy converted explicit entity field names into snake_case SQL names.

Fix:
- Keep `PhysicalNamingStrategyStandardImpl` in `application.properties`.

### Failure: backend crashes on startup with `Invalid column name 'MaxGuests'`

Cause:
- SQL Server parsed a migration batch that referenced `MaxGuests` before the new column existed.

Fix:
- Keep `RoomCapacitySchemaUpdater` using separate steps:
  - detect whether the column exists
  - run `ALTER TABLE` only if missing
  - then run a separate `UPDATE`
- Do not collapse the add-column and backfill logic into one SQL batch that references `MaxGuests` before the schema change is visible.

### Failure: frontend route `/api/catalog/search` returns 500 inside Docker

Cause:
- Server-side Next route tried to call `http://localhost:8080`, which points to the frontend container itself, not the backend container.

Fix:
- Keep `INTERNAL_API_BASE_URL=http://backend:8080/api` in `docker-compose.yml`.
- Keep fallback handling in `frontend/app/api/catalog/search/route.ts`.

### Failure: SQL data disappears after a rebuild

Cause:
- SQL bootstrap script was rerun and dropped tables.

Fix:
- Keep the `DB_ID('HotelReservationDB')` existence guard in `sqlserver-init`.
- Do not run `docker compose down -v` unless the user explicitly wants full reset.

### Failure: a newly registered customer sees old seeded bookings in booking history

Cause:
- Demo rows in `Bookings` used positive `UserID` values that overlapped with real customer IDs created later.

Fix:
- Keep demo booking owners on negative placeholder IDs in `db/sql/init.sql`.
- Keep `backend/src/main/java/com/hotel/reservation/shared/config/SeedBookingOwnerRepair.java` so existing persisted databases are repaired safely at startup.

### Failure: frontend route briefly errors after rebuild, then works later

Cause:
- Frontend called backend before backend finished booting.

Fix:
- Retry after backend reaches `Up` state.
- Keep graceful fallback in the Next route instead of uncaught upstream errors.

### Failure: guest/admin UI shows English copy or broken Vietnamese after a copy-only change

Cause:
- Some user-facing strings still came from persisted Mongo catalog data or stale component literals instead of the centralized frontend formatting helpers.
- In Windows editing flows, a file may also be saved with the wrong encoding and produce mojibake.

Fix:
- Keep user-facing frontend files saved as UTF-8.
- Route display text through `frontend/lib/stays.ts` helpers such as:
  - `formatCityLabel`
  - `formatHotelTag`
  - `formatAmenity`
  - `formatStayDescription`
  - `formatRoomStatus`
  - `formatRole`
  - `formatBookingStatus`
- Do not rely on editing Mongo seed files alone to update current visible copy on an existing persisted volume.

### Failure: booking returns `ACCOUNT_NOT_VERIFIED`

Cause:
- The authenticated customer has not completed email OTP verification, or their email was changed and verification was reset.

Fix:
- Use `/account` to send a new OTP and verify the account.
- Keep backend enforcement in `BookingService`; do not bypass the rule in the frontend.

### Failure: logged-out booking button does not redirect to login

Cause:
- The stay-detail page can accidentally pass login-required as a disabled reason, which disables the booking button before `BookingButton` can run its redirect logic.

Fix:
- Keep the login-required text in the stay-detail status area.
- Do not disable `BookingButton` solely because the user is logged out; let `BookingButton` redirect to `/login?redirect=...` when `customerToken` is missing.

### Failure: OTP email cannot be sent

Cause:
- SMTP username/password, Gmail app password formatting, or network access is wrong.

Fix:
- Check backend env vars in `docker-compose.yml`: `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD`, and `APP_MAIL_FROM`.
- Gmail app passwords are configured for SMTP at runtime; keep them out of frontend code and API responses.

### Failure: add-on services do not appear on the stay detail page

Cause:
- The SQL volume predates `AddOnServices`, the backend did not finish startup, or all add-on services were soft-deleted.

Fix:
- Confirm `AddOnServiceSchemaUpdater` ran by restarting backend and checking `GET /api/guest/add-on-services`.
- Re-enable or create services from the admin console rather than hard-coding frontend service cards.

### Failure: cancellation OTP confirm fails

Cause:
- The OTP expired, the customer typed the wrong 6-digit code, the booking is already cancelled, or the booking check-in date is not in the future.

Fix:
- Request a fresh OTP from `/history`.
- Keep ownership checks and 20% fee calculation in `BookingService`; do not mark bookings cancelled directly from the frontend.

## Data And State Warnings

- Docker volumes persist data between runs.
- Local data may no longer match initial seed exactly, because verification may have created customers or bookings.
- Do not assume a pristine database unless you explicitly reset it.
- Do not reset data without telling the user.
- Because existing SQL and Mongo volumes persist, changing `init.sql` or Mongo seed files does not automatically update current local data.
- Current local data already includes at least one verification customer and at least one verification booking created during Docker validation on `2026-04-20`.
- Current local data also includes a `2026-04-27` payment-flow verification customer and at least one booking for a far-future stay date created while validating the popup-to-gateway handoff.
- Current local data also includes `2026-04-27` account-verification test customers and verification bookings created while validating unverified booking rejection, OTP sending, profile update, and verified booking success.
- Current local data also includes `2026-04-30` password-change and login-redirect test customers created while validating `/api/auth/profile/password` and `/login?redirect=...`.
- `2026-05-01` full-stack audit did not create any new test customers or bookings; it only fixed code and rebuilt existing containers.
- Mongo catalog data in an existing persisted volume may still contain older `example.com` image URLs even if seed files on disk were updated later.
- Stay search endpoints can legitimately return `200` with an empty array when the persisted database currently has no rooms matching availability; do not treat `[]` by itself as a proxy regression.
- `db/mongo/init.js` is a redundant duplicate of `db/mongo/init-mongo.js` and can be removed for repository cleanliness without affecting runtime behavior.

## Safe Commands

Use these first:

```powershell
docker compose ps
```

```powershell
docker compose up --build -d
```

```powershell
docker logs --tail 200 global-hotel-backend
```

```powershell
docker logs --tail 200 global-hotel-frontend
```

## Commands To Treat As Destructive

Do not run these unless the user explicitly asks for data reset:

- `docker compose down -v`
- Manual execution of `db/sql/init.sql` against an existing database
- Any command that drops SQL tables or Docker volumes

## Working Style For Any New Agent

- Read code before editing.
- Prefer fixing root cause over patching symptoms.
- Preserve API contracts unless the user asked to change them.
- After editing, rebuild only the affected services first when possible.
- Report:
  - what changed
  - what was verified
  - what remains unverified
- If Docker runtime behavior changes, capture `docker compose ps` plus the relevant container logs before claiming the stack is healthy.
- For stay-discovery or booking-flow changes, verify both backend endpoints and the frontend proxy routes.

As of `2026-05-02`, the search functionality was moved from the homepage to a dedicated `/search` page. The homepage is now a clean landing page with hero, featured stays, and decorative sections. The CTA button links to `/search`. TopBar navigation was updated to include "Trang chủ" (Home), "Tìm phòng" (Search), "Tài khoản" (Account), and "Lịch sử" (History). Additional known-good checks from that pass:

- `npm run build` succeeded in `frontend/` with 0 errors; 14 routes generated (now includes `/search`)
- `docker compose up --build -d frontend` succeeded
- `docker compose ps` showed `global-hotel-backend`, `global-hotel-frontend`, `global-hotel-sqlserver`, and `global-hotel-mongo` as `Up`
- Core routes returned `200`: `GET /`, `GET /search`, `GET /login`, `GET /account`, `GET /history`
- API proxy routes returned `200`: `GET /api/stays/destinations`, `GET /api/stays/search?city=Nha%20Trang&guests=4&rooms=2&checkInDate=2027-04-10&checkOutDate=2027-04-12`, `GET /api/stays/2?checkInDate=2027-01-20&checkOutDate=2027-01-22`, `GET /api/catalog/search?city=Nha%20Trang`
- Backend routes returned `200`: `GET /api/guest/home`, `GET /api/guest/stays/destinations`
- Browser render verification confirmed: homepage has NO search form, hero with CTA to `/search`, featured hotel cards, decorative sections; `/search` page has search panel with destination dropdown, results rendering, and "View details" links to `/stays/[hotelId]`
- Files changed in this pass:
  - `frontend/app/search/page.tsx` — new dedicated search page with RoomSearchPanel, destination quick-buttons, results cards, URL parameter support with Suspense wrapper
  - `frontend/app/page.tsx` — simplified to landing page: removed RoomSearchPanel import, search state, handleSearch, results rendering; kept hero, featured stays, services, gallery, stats, articles, CTA
  - `frontend/components/TopBar.tsx` — added "Tìm phòng" / "Search" link, renamed "Khám phá" to "Trang chủ"

As of `2026-05-02` (second pass), the stay detail page now gates on stay dates when the user navigates directly without search parameters. When no `checkInDate`/`checkOutDate` are in the URL, the page shows a prominent date picker with "Check availability" button before loading any room data. After the user confirms dates, the full hotel detail loads. If no rooms are available for the chosen period, an amber notification banner is shown but the hotel information (name, description, tags, amenities, images) remains visible. The user can always click "Change dates" in the trip summary card to return to the date picker. If the URL already contains dates (e.g. from the search page), the date picker is skipped entirely. Additional known-good checks from that pass:

- `npm run build` succeeded in `frontend/` with 0 errors; 14 routes generated
- `docker compose up --build -d frontend` succeeded
- `docker compose ps` showed all 4 containers as `Up`
- Browser render verification confirmed:
  - `GET /stays/1` (no dates) shows date picker gate with "Choose your stay dates" header, check-in/check-out inputs, and "Check availability" button
  - After selecting dates and clicking "Check availability", the full hotel detail loads with room types, trip summary, and availability count
  - "Change dates" button in trip summary returns to the date picker
  - `GET /stays/1?checkInDate=2027-01-20&checkOutDate=2027-01-22` (with dates) skips the date picker and loads detail directly
- Files changed in this pass:
  - `frontend/components/StayDetailClient.tsx` — added `hasDatesFromUrl`, `editCheckIn`/`editCheckOut` state, `datesConfirmed` gate, `handleConfirmDates`/`handleChangeDates` handlers, date picker gate UI, no-rooms amber notification banner, "Change dates" button in trip card; back link now points to `/search` instead of `/`

As of `2026-05-03`, customers can open `/hotels` to view every hotel currently in the chain. The page is linked from `TopBar` as "Khách sạn" / "Hotels" and the homepage "Xem tất cả khách sạn" link now routes there instead of `/search`. Data comes from SQL `Hotels` through public `GET /api/guest/chains`, with room counts and rate ranges from SQL `Rooms`, and display metadata enriched from Mongo catalog records. Additional known-good checks from that pass:

- `docker version` and `docker compose version` succeeded
- `docker compose up --build -d` succeeded at session start
- `docker compose build backend` succeeded
- `npm run build` succeeded in `frontend/` with 0 errors; 16 routes generated
- `docker compose up --build -d backend frontend` succeeded
- `docker compose ps` showed `global-hotel-backend`, `global-hotel-frontend`, `global-hotel-sqlserver`, and `global-hotel-mongo` as `Up`
- Backend route returned `200`: `GET /api/guest/chains`
- Next proxy route returned `200`: `GET /api/hotels`
- Frontend pages returned `200`: `GET /hotels`, `GET /`
- Edge headless CDP verified desktop and mobile `/hotels` render: the nav link exists and is active, hotel cards render from live data, and there is no horizontal overflow.
- Files changed in this pass:
  - `backend/src/main/java/com/hotel/reservation/guest/dto/ChainHotelResponse.java` — new enriched public hotel-list DTO
  - `backend/src/main/java/com/hotel/reservation/guest/controller/GuestController.java` — `/api/guest/chains` now returns enriched chain hotel data
  - `backend/src/main/java/com/hotel/reservation/guest/service/GuestService.java` — enriches chain hotels with Mongo catalog descriptions, tags, amenities, and images
  - `backend/src/main/java/com/hotel/reservation/guest/repository/GuestQueryRepository.java` — chain hotel query now includes room count and rate range
  - `frontend/app/api/hotels/route.ts` — new Next.js proxy route for chain hotels
  - `frontend/app/hotels/page.tsx` — new customer-facing all-hotels page with search, destination filter, stats, cards, and detail/search links
  - `frontend/components/TopBar.tsx` — added "Khách sạn" / "Hotels" navigation link
  - `frontend/app/page.tsx` — featured-section "view all hotels" link now points to `/hotels`
  - `frontend/lib/stays.ts` — added `ChainHotel` type
  - `AGENTS.md` — documented the new `/hotels` flow and verification contract

As of `2026-05-03` (second pass), the stay detail page includes a unique Smart Stay Bundle recommendation layer. It generates three explainable bundles from live available rooms and SQL-backed add-on services: value, balanced, and premium. Customers can choose a trip purpose, enter a maximum budget, see room total, service total, total estimate, and a 20% cancellation-fee estimate, then apply a bundle to preselect room types and add-on service quantities. The feature stays frontend-side and recommendation-only; `/api/bookings/batch` still performs backend ownership, availability locking, email-verification enforcement, and final price confirmation. Additional known-good checks from that pass:

- `npm run build` succeeded in `frontend/` with 0 errors; 16 routes generated
- `docker compose up --build -d frontend` succeeded
- `docker compose ps` showed `global-hotel-backend`, `global-hotel-frontend`, `global-hotel-sqlserver`, and `global-hotel-mongo` as `Up`
- Core routes returned `200`: `GET /stays/1?city=Nha%20Trang&guests=4&rooms=2&checkInDate=2028-12-15&checkOutDate=2028-12-16`, `GET /api/stays/1?checkInDate=2028-12-15&checkOutDate=2028-12-16`, and `GET /api/guest/add-on-services`
- Edge headless CDP verified desktop and mobile Smart Stay Bundle render: all three bundles appear, trip purpose and budget controls work, applying a bundle selects rooms/services, estimated cancellation fee appears, no internal room-number text leaks, and no horizontal overflow.
- Case-sensitive source search found no mojibake markers `Ã`, `â€`, or `�` in `frontend/app`, `frontend/components`, or `frontend/lib`
- Files changed in this pass:
  - `frontend/components/StayDetailClient.tsx` — added Smart Stay Bundle state, bundle generation, service matching, budget/purpose controls, explainability cards, cancellation-fee estimate, and apply-bundle behavior
  - `AGENTS.md` — documented Smart Stay Bundle as part of the stay-detail booking contract

As of `2026-05-03` (third pass), the stay detail page includes a visible Personalized Stay Timeline below the add-on selector in the reservation sidebar. Before room selection it shows a waiting state. After a customer selects rooms manually or applies a Smart Stay Bundle, the timeline generates stay-day checkpoints for check-in, selected room types, selected services such as breakfast, airport transfer, and spa, trip-purpose rhythm, checkout, estimated total, and the current 20% cancellation-fee estimate. The feature is frontend-side and presentation-only; it must not change backend booking authority or reveal internal room IDs. Additional known-good checks from that pass:

- `npm run build` succeeded in `frontend/` with 0 errors; 16 routes generated
- `docker compose up --build -d frontend` succeeded
- `docker compose ps` showed `global-hotel-backend`, `global-hotel-frontend`, `global-hotel-sqlserver`, and `global-hotel-mongo` as `Up`
- Core routes returned `200`: `GET /stays/1?city=Nha%20Trang&guests=4&rooms=2&checkInDate=2028-12-15&checkOutDate=2028-12-16`, `GET /api/stays/1?checkInDate=2028-12-15&checkOutDate=2028-12-16`, and `GET /api/guest/add-on-services`
- Edge headless CDP verified desktop and mobile timeline render: applying the premium Smart Stay Bundle selects 2 rooms, timeline shows check-in, selected room types, breakfast, airport transfer, spa, checkout, estimated total, and cancellation-fee estimate; no internal room-number text leaks and no horizontal overflow.
- Case-sensitive source search found no mojibake markers `Ã`, `â€`, or `�` in `frontend/components/StayDetailClient.tsx`
- Files changed in this pass:
  - `frontend/components/StayDetailClient.tsx` — added Personalized Stay Timeline types, service matching, copy, derived timeline generation, and sidebar UI
  - `AGENTS.md` — documented Personalized Stay Timeline as a presentation-only stay-detail feature

As of `2026-05-03` (fourth pass), the stay detail page separates the recommendation flow and the normal booking flow into two customer-facing tabs. The default "Gợi ý đặt phòng" / "Booking recommendation" tab shows only Smart Stay Bundle cards. The "Đặt phòng bình thường" / "Normal booking" tab shows the manual room-type selector, selected-room count, status guide, and the quick best-fit room suggestion. The reservation sidebar remains shared so add-on services, Personalized Stay Timeline, and the final booking button continue to work no matter which tab selected the rooms. Additional known-good checks from that pass:

- `npm run build` succeeded in `frontend/` with 0 errors; 16 routes generated
- `docker compose up --build -d frontend` succeeded
- `docker compose ps` showed `global-hotel-backend`, `global-hotel-frontend`, `global-hotel-sqlserver`, and `global-hotel-mongo` as `Up`
- Core routes returned `200`: `GET /stays/1?city=Nha%20Trang&guests=4&rooms=2&checkInDate=2028-12-15&checkOutDate=2028-12-16`, `GET /api/stays/1?checkInDate=2028-12-15&checkOutDate=2028-12-16`, and `GET /api/guest/add-on-services`
- Edge headless CDP verified desktop and mobile tab behavior: default recommendation tab shows Smart Stay Bundle without the normal selector, switching to normal booking shows room-type cards and selected-room controls without bundle cards, switching back to recommendation and applying a bundle updates the shared sidebar/timeline, no internal room-number text leaks, and no horizontal overflow.
- Case-sensitive source search found no mojibake markers `Ã`, `â€`, or `�` in `frontend/components/StayDetailClient.tsx`
- Files changed in this pass:
  - `frontend/components/StayDetailClient.tsx` — added booking tab state, bilingual tab copy, segmented tab controls, and conditional rendering for recommendation vs normal booking flows
  - `AGENTS.md` — documented the two-tab stay-detail booking contract

As of `2026-05-03` (fifth pass), the admin console can expand each customer account and manage that customer's bookings. Admins can inspect booked room, stay dates, add-on snapshots, totals, and status, cancel a booking from the admin side, or move/upgrade the booking to another available room in the same hotel. Backend admin endpoints enforce admin JWT authorization, same-hotel room changes, overlap checks for the same stay period, backend-side total recalculation, and cancellation fee/cancelled-at recording. Additional known-good checks from that pass:

- `docker compose build backend` succeeded
- `npm run build` succeeded in `frontend/` with 0 errors; 16 routes generated
- `docker compose up --build -d backend frontend` and `docker compose up --build -d frontend` succeeded during verification
- `docker compose ps` showed `global-hotel-backend`, `global-hotel-frontend`, `global-hotel-sqlserver`, and `global-hotel-mongo` as `Up`
- `GET /api/guest/home` returned `200`
- `GET /admin` returned `200`
- Admin API validation created a temporary verified customer and booking, then verified `GET /api/admin/customers/{customerId}/bookings`, `GET /api/admin/bookings/{bookingId}/room-options`, `PUT /api/admin/bookings/{bookingId}/room`, and `PUT /api/admin/bookings/{bookingId}/status` with `CANCELLED`; the temporary customer and booking were deleted afterward
- Edge headless CDP verified desktop and mobile admin UI: customer search, `Xem booking`, booking detail expansion, room replacement controls, admin cancel control, and no horizontal overflow
- Case-sensitive source search found no mojibake markers `Ã`, `â€`, or `�` in `frontend/app`, `frontend/components`, or `frontend/lib`
- Files changed in this pass:
  - `backend/src/main/java/com/hotel/reservation/admin/dto/AdminBookingResponse.java` — new admin booking detail DTO
  - `backend/src/main/java/com/hotel/reservation/admin/dto/AdminBookingRoomChangeRequest.java` — new admin room-change request DTO
  - `backend/src/main/java/com/hotel/reservation/admin/dto/AdminBookingRoomOptionResponse.java` — new admin replacement-room DTO
  - `backend/src/main/java/com/hotel/reservation/admin/dto/AdminBookingStatusUpdateRequest.java` — new admin status update request DTO
  - `backend/src/main/java/com/hotel/reservation/admin/repository/AdminQueryRepository.java` — added customer booking, booking detail, add-on snapshot, and replacement-room queries
  - `backend/src/main/java/com/hotel/reservation/admin/service/AdminManagementService.java` — added admin booking status update and room change logic
  - `backend/src/main/java/com/hotel/reservation/admin/controller/AdminManagementController.java` — added admin booking management endpoints
  - `backend/src/main/java/com/hotel/reservation/booking/repository/BookingRepository.java` — added overlap check excluding the booking being edited
  - `frontend/components/AdminConsole.tsx` — added per-customer booking expansion, status controls, admin cancellation, room replacement controls, and responsive overflow fixes
  - `AGENTS.md` — documented the admin booking-management contract

As of `2026-05-04`, image-overlay text now uses adaptive contrast and admin booking statuses include `CHECKED_IN`. The frontend samples the relevant image region in `AdaptiveImageOverlay.tsx`, switches text tone between light and dark, and falls back to a dark overlay when external images cannot be sampled. Admins can set a customer's booking to `CHECKED_IN`; customers see it in `/history` as `Đã nhận phòng` / `Checked in`. Additional known-good checks from that pass:

- `npm run build` succeeded in `frontend/` with 0 errors; 16 routes generated
- `docker compose build backend` succeeded
- `docker compose up --build -d backend frontend` and `docker compose up --build -d frontend` succeeded during verification
- `docker compose ps` showed `global-hotel-backend`, `global-hotel-frontend`, `global-hotel-sqlserver`, and `global-hotel-mongo` as `Up`
- Core routes returned `200`: `GET /api/guest/home`, `GET /api/guest/stays/destinations`, frontend `/`, `/hotels`, and `/search`
- Admin/customer API validation created a temporary verified customer and booking, set `PUT /api/admin/bookings/{bookingId}/status` to `CHECKED_IN`, verified `GET /api/guest/bookings/history` returned `CHECKED_IN`, then deleted the temporary booking/customer
- Edge headless CDP verified `/`, `/hotels`, and `/search` on desktop/mobile: adaptive image overlays rendered with sampled `data-text-tone` values and no horizontal overflow
- Edge headless CDP verified `/history` with a temporary checked-in booking rendered `Đã nhận phòng` and no horizontal overflow; temporary data was deleted afterward
- Files changed in this pass:
  - `frontend/components/AdaptiveImageOverlay.tsx` — new reusable image overlay with luminance sampling, tone classes, and CORS-safe fallback
  - `frontend/app/page.tsx` — homepage hero, featured stays, experience gallery, stats, and article tags now use adaptive image contrast
  - `frontend/app/hotels/page.tsx` — chain hero and hotel cards now use adaptive image contrast
  - `frontend/app/search/page.tsx` — search result image cards now use adaptive image contrast
  - `frontend/lib/stays.ts` — added `CHECKED_IN` booking status labels
  - `frontend/components/AdminConsole.tsx` — added `CHECKED_IN` status option and tone
  - `frontend/app/history/page.tsx` — shows checked-in bookings and disables customer cancellation for checked-in status
  - `backend/src/main/java/com/hotel/reservation/admin/service/AdminManagementService.java` — accepts normalized `CHECKED_IN` as an admin booking status
  - `AGENTS.md` — documented adaptive image contrast and checked-in status contract

As of `2026-05-05`, room pricing was split into `Rooms.BasePrice` and current `Rooms.Rate` so the price-trigger demo can show the baseline, old rate, new rate, percentage delta, and direction clearly. `Rate` remains the active selling rate used by booking totals, search sorting, and admin room-change recalculation. `RateChangeLogs` now stores `BasePrice`, `OldRate`, `NewRate`, `ChangePercent`, `ChangeDirection`, and `ChangeTime`; `RoomPriceSchemaUpdater` safely backfills existing SQL volumes and recreates `trg_RoomRateAlert`. Additional known-good checks from that pass:

- `docker compose build backend frontend` succeeded; frontend generated 16 routes
- `docker compose down -v` removed the project SQL Server and MongoDB volumes, then `docker compose up --build -d` recreated a fresh first-run stack
- `global-hotel-sqlserver-init` initialized `HotelReservationDB`; `global-hotel-backend`, `global-hotel-frontend`, `global-hotel-sqlserver`, and `global-hotel-mongo` were `Up`
- SQL verification showed `Rooms.BasePrice` and `Rooms.Rate` populated for all seeded rooms, and `RateChangeLogs` contained the new audit columns
- Trigger rollback demo updated `RoomID=1` to `Rate = BasePrice * 1.6`; `RateChangeLogs` showed `BasePrice=3200000`, `OldRate=3200000`, `NewRate=5120000`, `ChangePercent=60.00`, `ChangeDirection=INCREASE`, then rollback left `RateChangeLogs` with 0 rows
- Admin login worked and `GET /api/admin/rooms` returned room JSON with both `basePrice` and `rate`
- Core routes returned `200`: `GET /api/guest/home`, `GET /api/guest/stays/destinations`, `GET /api/catalog/search?city=Nha%20Trang`, `GET /api/guest/stays/search?city=Da%20Nang&guests=4&rooms=1`, frontend `/admin`, and Next proxy routes for stays/catalog
- Backend logs had no `ERROR`, `WARN`, or `Exception` entries during this verification pass
- Files changed in this pass:
  - `db/sql/init.sql` — added `Rooms.BasePrice`, expanded `RateChangeLogs`, updated seed data, and updated `trg_RoomRateAlert`
  - `backend/src/main/java/com/hotel/reservation/booking/entity/Room.java` — mapped `BasePrice`
  - `backend/src/main/java/com/hotel/reservation/shared/config/RoomPriceSchemaUpdater.java` — new safe schema repair and trigger recreation logic
  - `backend/src/main/java/com/hotel/reservation/admin/dto/AdminRoomRequest.java`, `AdminRoomBatchRequest.java`, `AdminRoomResponse.java`, `AdminBookingResponse.java`, and `AdminBookingRoomOptionResponse.java` — added base-price fields where admin room data is created or displayed
  - `backend/src/main/java/com/hotel/reservation/admin/repository/AdminQueryRepository.java` — selects and returns `BasePrice`
  - `backend/src/main/java/com/hotel/reservation/admin/service/AdminManagementService.java` — saves `BasePrice`, defaulting it to `Rate` for backward-compatible admin requests
  - `frontend/components/AdminConsole.tsx` — admin room cards and room form now show separate base price, current rate, and percentage delta
  - `AGENTS.md` — documented the `BasePrice`/`Rate` contract

As of `2026-05-05` (second pass), the admin room inventory UI was tightened for the `BasePrice`/`Rate` demo. Room-type group cards now separate inventory counts from the price-comparison panel, use readable label spacing for Vietnamese text, and keep clone buttons from wrapping. Additional known-good checks from that pass:

- `docker compose build frontend` succeeded; frontend generated 16 routes
- `docker compose up -d frontend` started the rebuilt frontend container
- Admin login with `admin@globalhotel.com` / `Admin@12345` returned role `ADMIN`; `GET /api/admin/rooms` returned 8 rooms with `basePrice` and `rate`
- Frontend `/admin` and `GET /api/stays/destinations` returned `200`
- Edge headless CDP verified `/admin#rooms` with no horizontal overflow; room inventory labels rendered in one line with 0 tall-label issues
- Files changed in this pass:
  - `frontend/components/AdminConsole.tsx` — rebuilt room inventory group cards into count tiles plus a dedicated base/current/delta price panel
  - `AGENTS.md` — documented the admin room UI verification

As of `2026-05-05` (third pass), admin edit/save actions preserve the current scroll position instead of jumping back to the top of `/admin`. The dashboard now avoids showing the full-page loading state for post-edit refreshes and restores the scroll position after hotel, room, customer, service, delete, booking-status, booking-room, and homepage-config updates. Additional known-good checks from that pass:

- `docker compose build frontend` succeeded; frontend generated 16 routes
- `docker compose up -d frontend` started the rebuilt frontend container
- Frontend `/admin` returned `200`; admin login with `admin@globalhotel.com` / `Admin@12345` returned role `ADMIN`
- Edge headless CDP verified a real room edit submit from `/admin`: scroll stayed near the room section (`scrollY=4026` before, `scrollY=4053` after), the full-page loading text did not appear, and there was no horizontal overflow
- Files changed in this pass:
  - `frontend/components/AdminConsole.tsx` — added scroll preservation around admin refreshes after edit/save/delete actions
  - `AGENTS.md` — documented the admin scroll-preservation behavior

As of `2026-05-05` (fourth pass), the `/hotels` page hero and hotel-card city badges were repaired for readable text contrast. `AdaptiveImageOverlay` now keys its contrast cache by both image URL and sampled region, supports an explicit `forcedTextTone`, and uses valid Tailwind opacity classes for overlay/muted text colors. The `/hotels` hero forces light text over the dark hero overlay, and top-left city badges use a stable white pill with dark text so labels such as `NHA TRANG` remain readable on bright sky images. Additional known-good checks from that pass:

- `docker compose build frontend` succeeded; frontend generated 16 routes
- `docker compose up -d frontend` started the rebuilt frontend container
- Frontend `/hotels` and `GET /api/hotels` returned `200`
- Edge headless CDP verified `/hotels`: hero body text computed as `rgba(255, 255, 255, 0.9)`, city badge text computed as `rgb(2, 6, 23)` on `rgba(255, 255, 255, 0.92)`, and no horizontal overflow
- Files changed in this pass:
  - `frontend/components/AdaptiveImageOverlay.tsx` — fixed contrast cache keying and invalid opacity classes
  - `frontend/app/hotels/page.tsx` — forced readable hero text and stabilized city badge contrast
  - `AGENTS.md` — documented the `/hotels` text-contrast repair

As of `2026-05-07`, the repository handoff was cleaned for GitHub publishing. The project root now has `.gitignore` and `.env.example`; README documents clone, env setup, Docker startup, OTP log mode, demo admin login, and reset behavior. `docker-compose.yml` reads host ports, SQL password, JWT secret, SMTP mode, and frontend API URLs from `.env` with demo-safe defaults, while keeping the SQL bootstrap existence guard intact. `frontend/Dockerfile` uses `npm ci` against `package-lock.json` for reproducible Docker builds. Generated dependency/build folders such as `frontend/node_modules`, `frontend/.next`, backend `target`, render folders, and local `.env` files should stay out of Git. Additional checks from that pass:

- `docker compose config --quiet` succeeded without a local `.env`
- `docker compose up --build -d` succeeded; frontend Docker build generated 16 routes and backend started on port 8080
- `docker compose ps` showed `global-hotel-backend`, `global-hotel-frontend`, `global-hotel-sqlserver`, and `global-hotel-mongo` as `Up`
- `global-hotel-sqlserver-init` exited after `Database already initialized. Skipping SQL bootstrap.`
- Frontend/backend routes returned `200`: `GET /`, `/search`, `/hotels`, `/api/stays/destinations`, `/api/stays/search`, `/api/stays/2`, `/api/catalog/search`, `/api/guest/home`, `/api/guest/stays/destinations`, and `/api/guest/add-on-services`
- Admin login with `admin@globalhotel.com` / `Admin@12345` returned role `ADMIN`
- Backend logs had no `ERROR`, `WARN`, or `Exception` entries during the check
- `npm audit --omit=dev --audit-level=high` reported no high or critical vulnerabilities; two moderate inherited `next`/`postcss` findings remain and npm's suggested forced fix is a breaking downgrade

## Handoff Rule

If you are a new context window, start by stating:

- what you believe the current stack state is
- which files you are using as source of truth
- which command you will run first to verify that belief

This avoids hallucinating project state from missing conversation history.
