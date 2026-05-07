# AI Audit Log

This file records the AI-assisted work used to build and polish the Topic 14 project. It is a transparent summary, not a replacement for code review, runtime testing, or the individual technical defense.

## Representative Prompt Categories

| Area | AI-assisted work | Human verification performed |
| --- | --- | --- |
| Architecture | Compared SQL Server and MongoDB responsibilities for a hotel reservation system using polyglot persistence. | Checked that bookings, customers, add-ons, cancellations, and reports stay in SQL Server while hotel catalog and homepage content stay in MongoDB. |
| Booking safety | Implemented and reviewed pessimistic locking, overlapping-stay checks, and room-type booking UX that hides internal room IDs. | Verified backend locking code, API conflict behavior, and guest-facing copy that avoids `Room #...` labels. |
| Topic 14 requirements | Mapped the topic brief to concrete code: SQL locks, Mongo catalog search, price-change trigger, and window-function revenue ranking. | Cross-checked `RoomRepository`, `BookingService`, `db/sql/init.sql`, catalog repositories, and report repositories. |
| Authentication and authorization | Added JWT role checks, customer profile ownership, email verification, password change, and admin-only APIs. | Confirmed admin endpoints require `ROLE_ADMIN` and booking/profile/history derive the customer from JWT. |
| Frontend UX | Iterated guest search, stay detail, Smart Stay Bundle, add-on services, cancellation history, account management, and admin console screens. | Built the frontend and used browser checks/screenshots for desktop/mobile layout and overflow issues. |
| Report writing | Drafted the English final report, compliance matrix, architecture/database sections, and individual technical defense structure. | Compiled the PDF, checked section order, verified the logo/screenshot assets, and matched the report to the rubric. |

## Architecture Patterns Documented

- Polyglot persistence: SQL Server for ACID booking transactions, MongoDB for flexible hotel catalog search and homepage content.
- Concurrency control: pessimistic locking with SQL Server row locks to avoid double-booking.
- Security: JWT-based authentication with role claims for `CUSTOMER` and `ADMIN`.
- Frontend security UX: login redirect, profile/history guards, and a separate admin portal.
- Reporting: SQL window functions for period-based revenue ranking.
- Trigger auditing: SQL trigger for room-rate changes greater than 50 percent.

## Verification Summary

- Verified the booking transaction path remains SQL-only and locked before writing.
- Verified MongoDB search remains read-optimized and schema-flexible.
- Verified JWT generation embeds `role` and `customerId` claims.
- Verified `/api/admin/**` is protected by `ROLE_ADMIN` in Spring Security.
- Verified unauthenticated stay-detail booking redirects to `/login?redirect=...`.
- Verified account email verification and cancellation OTPs can run in demo log mode when SMTP is not configured.
- Verified the final report uses `main.tex`, `assets/tdtu-logo.png`, `artifacts/`, and `outputs/main.pdf`.

## Credentials Added for Demo

Default admin account seeded by backend startup:

- Email: `admin@globalhotel.com`
- Password: `Admin@12345`

## Notes for the Grading Team

- The stack starts with `docker compose up --build -d`.
- On a fresh Docker volume, SQL Server initialization scripts create the database, schema, seed data, trigger, and add-on service records.
- OTP email delivery defaults to demo log mode, so no private SMTP password is required in the submitted ZIP.
- JWT authentication is stored in localStorage for the frontend demo flow.
- AI was used for implementation assistance, review, copy editing, and report drafting; the team remains responsible for explaining and modifying the code during defense.
