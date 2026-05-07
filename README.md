# Global Hotel Reservation Engine

Project for **Advanced Database Systems - Topic 14: Hotel Reservation Engine**.

Team members:
- Nguyen Ba Hung - 523K0006
- Nguyen Bao Long - 523K0014

## Overview

Global Hotel Reservation Engine is a Dockerized hotel reservation platform using polyglot persistence:

- SQL Server stores transactional data such as customers, rooms, bookings, add-on purchases, cancellations, and reports.
- MongoDB stores flexible hotel catalog content and homepage configuration.
- Spring Boot exposes the backend API, authentication, authorization, booking rules, and reporting logic.
- Next.js provides the guest-facing website, booking flow, account pages, payment sandbox, and admin console.

## Main Features

Guest flows:
- Browse the homepage and all hotels in the chain.
- Search stays by admin-managed destination, guest count, room count, and stay dates.
- Open stay detail pages with Smart Stay Bundle recommendations and normal room-type booking tabs.
- Select room types and quantities without seeing internal room IDs.
- Add paid services such as breakfast, spa, and airport transfer.
- Review a pre-payment confirmation popup and continue to the sandbox payment gateway.
- Verify email by OTP before booking.
- View booking history and cancel eligible future bookings with OTP confirmation.

Admin flows:
- View customer accounts and customer booking details.
- Manage rooms, current rates, base prices, hotel metadata, add-on services, and homepage content.
- Update booking statuses, including checked-in status.
- Move or upgrade customer bookings to available rooms in the same hotel.
- View revenue reports backed by SQL window functions.

## Tech Stack

- Frontend: Next.js App Router, React 18, TypeScript, Tailwind CSS
- Backend: Spring Boot 3.3, Java 17, Spring Security, JWT
- SQL Database: Microsoft SQL Server 2022
- NoSQL Database: MongoDB
- Runtime: Docker and Docker Compose

## Topic 14 Alignment

The project implements the required advanced database behavior:

- SQL pessimistic locking during booking to prevent double-booking.
- MongoDB hotel catalog search for flexible read-heavy catalog data.
- SQL trigger logging for large room-rate changes.
- SQL window functions for room revenue ranking.
- Backend-authoritative price, availability, ownership, and cancellation rules.

## Repository Structure

- `frontend/` - Next.js frontend and API proxy routes
- `backend/` - Spring Boot REST API and business logic
- `db/sql/` - SQL Server schema, seed data, trigger, and initialization scripts
- `db/mongo/` - MongoDB seed scripts
- `artifacts/` - report screenshots used by `main.tex`
- `outputs/` - final report/supporting generated deliverables
- `docker-compose.yml` - full local stack orchestration
- `.env.example` - environment template for Docker Compose
- `AI_AUDIT_LOG.md` - AI usage and verification summary
- `AGENTS.md` - operating notes for future coding-agent sessions

## Prerequisites

Install:

- Git
- Docker Desktop with Docker Compose v2

Default ports used by the stack:

- Frontend: `3000`
- Backend: `8080`
- SQL Server: `1433`
- MongoDB: `27017`

If one of these ports is already in use, edit the matching value in `.env` before starting Docker Compose.

## Quick Start

Clone the repository:

```powershell
git clone https://github.com/bahungTDTU/HotelReservation.git
cd HotelReservation
```

Create your local environment file:

```powershell
Copy-Item .env.example .env
```

For macOS/Linux:

```bash
cp .env.example .env
```

Review `.env` before first run. For a local demo, the defaults are enough. For a shared or production-like deployment, change at least `MSSQL_SA_PASSWORD` and `APP_JWT_SECRET`.

Change `MSSQL_SA_PASSWORD` before the first run. If you change it after SQL Server has already created its Docker volume, reset the database volume or keep using the original password for that local volume.

Validate Compose configuration:

```powershell
docker compose config --quiet
```

Build and start the full stack:

```powershell
docker compose up --build -d
```

Check container status:

```powershell
docker compose ps
```

Open:

- Frontend: http://localhost:3000
- Backend API root: http://localhost:8080

The first run can take several minutes because Docker builds the frontend/backend images and SQL Server initializes the database.

## Environment Variables

The committed `.env.example` documents every variable needed by `docker-compose.yml`.

Important values:

- `MSSQL_SA_PASSWORD` - SQL Server SA password. It must satisfy SQL Server password complexity rules.
- `APP_JWT_SECRET` - JWT signing secret. Replace it outside demo use.
- `APP_MAIL_DELIVERY_MODE` - `log` or `smtp`.
- `SMTP_USERNAME` and `SMTP_PASSWORD` - only needed when `APP_MAIL_DELIVERY_MODE=smtp`.
- `NEXT_PUBLIC_API_BASE_URL` - browser-to-backend URL from the host machine.
- `INTERNAL_API_BASE_URL` - server-side frontend-to-backend URL inside Docker. Keep the Docker default as `http://backend:8080/api`.

Do not commit `.env`; it is intentionally ignored by Git.

## Email and OTP Mode

The default Docker setup uses demo email delivery mode:

```env
APP_MAIL_DELIVERY_MODE=log
```

In this mode, account verification and cancellation OTP codes are written to backend logs instead of being sent through SMTP.

PowerShell:

```powershell
docker compose logs backend | Select-String -Pattern "OTP"
```

CMD:

```cmd
docker compose logs backend | findstr /i OTP
```

Use real SMTP only when needed:

```env
APP_MAIL_DELIVERY_MODE=smtp
SMTP_USERNAME=your-smtp-username
SMTP_PASSWORD=your-smtp-password
APP_MAIL_FROM=your-sender@example.com
```

## Demo Accounts

Default admin account:

- Email: `admin@globalhotel.com`
- Password: `Admin@12345`

Guests can register from the UI. In default log mode, read the OTP from backend logs and confirm verification from the account page before booking.

## Useful Checks

After startup, these should return successfully:

```powershell
Invoke-WebRequest http://localhost:3000 -UseBasicParsing
Invoke-WebRequest http://localhost:8080/api/guest/home -UseBasicParsing
Invoke-WebRequest http://localhost:3000/api/stays/destinations -UseBasicParsing
Invoke-WebRequest "http://localhost:3000/api/stays/search?city=Nha%20Trang&guests=2&rooms=1" -UseBasicParsing
```

Admin login can be tested from the UI at:

```text
http://localhost:3000/login
```

## Main API Endpoints

Auth:
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/profile`
- `PUT /api/auth/profile`
- `PUT /api/auth/profile/password`
- `POST /api/auth/verification/send`
- `POST /api/auth/verification/confirm`

Guest:
- `GET /api/guest/home`
- `GET /api/guest/chains`
- `GET /api/guest/homepage-config`
- `GET /api/guest/stays/destinations`
- `GET /api/guest/stays/search`
- `GET /api/guest/stays/{hotelId}`
- `GET /api/guest/add-on-services`
- `GET /api/guest/bookings/history`

Booking:
- `POST /api/bookings`
- `POST /api/bookings/batch`
- `POST /api/bookings/{bookingId}/cancellation/request`
- `POST /api/bookings/{bookingId}/cancellation/confirm`

Catalog:
- `GET /api/catalog/search`

Admin:
- `GET /api/admin/reports/top-revenue`
- `GET /api/admin/customers/{customerId}/bookings`
- `GET /api/admin/bookings/{bookingId}/room-options`
- `PUT /api/admin/bookings/{bookingId}/status`
- `PUT /api/admin/bookings/{bookingId}/room`
- `GET /api/admin/add-on-services`
- `POST /api/admin/add-on-services`
- `PUT /api/admin/add-on-services/{serviceId}`
- `DELETE /api/admin/add-on-services/{serviceId}`
- `GET /api/admin/homepage-config`
- `PUT /api/admin/homepage-config`

## Resetting Local Data

Docker volumes persist SQL Server and MongoDB data between runs.

Normal restart:

```powershell
docker compose down
docker compose up --build -d
```

Full database reset:

```powershell
docker compose down -v
docker compose up --build -d
```

Use the full reset only when you intentionally want to delete local SQL/Mongo data.

## Submission Notes

- The source repo should not include generated dependency/build folders such as `frontend/node_modules`, `frontend/.next`, or `backend/target`.
- Keep `.env` private and commit only `.env.example`.
- `outputs/main.pdf` is the final report artifact.
- `main.tex`, `assets/tdtu-logo.png`, `artifacts/`, and `outputs/payment-gateway-smoke.png` support report recompilation.
- `AI_AUDIT_LOG.md` summarizes AI-assisted work and verification.
