# Global Hotel Reservation Engine - Use Case Diagram and ERD

These diagrams are based on the current repository schema and controller/service behavior:

- SQL Server: `db/sql/init.sql` plus startup schema updaters.
- MongoDB: `HotelCatalog` and `HomepageConfig` documents.
- Main backend modules: guest discovery, auth/profile/OTP, booking, admin management, catalog, and revenue reports.

## Use Case Diagram

The PlantUML source is also available at `outputs/diagrams/use-case-diagram.puml`.

```mermaid
flowchart LR
    Visitor[Guest / Visitor]
    Customer[Authenticated Customer]
    Admin[Admin]
    Email[Email OTP Service<br/>log or SMTP]
    Payment[Payment Gateway Sandbox]

    subgraph System[Global Hotel Reservation Engine]
      subgraph Discovery[Guest Discovery]
        UC_Home([Browse homepage])
        UC_Hotels([View all hotels])
        UC_Search([Search stays by destination, dates, guests, rooms])
        UC_Detail([View stay detail])
        UC_Catalog([Compare catalog images, tags, amenities])
      end

      subgraph Account[Account]
        UC_Register([Register customer account])
        UC_Login([Login])
        UC_Profile([View/update profile])
        UC_Password([Change password])
        UC_EmailOtp([Request email OTP])
        UC_EmailConfirm([Confirm email OTP])
      end

      subgraph Booking[Booking]
        UC_Manual([Choose manual room-type booking tab])
        UC_Smart([Use Smart Stay Bundle])
        UC_SelectRooms([Select room types and quantities])
        UC_AddOns([Select paid add-on services])
        UC_Review([Review pre-payment confirmation])
        UC_CreateBooking([Create single or batch booking])
        UC_Lock([Backend availability lock and price calculation])
        UC_Snapshot([Snapshot purchased add-on services])
        UC_Payment([Open sandbox payment handoff])
      end

      subgraph AfterBooking[Customer After Booking]
        UC_History([View booking history])
        UC_CancelRequest([Request cancellation quote and OTP])
        UC_CancelConfirm([Confirm cancellation OTP])
        UC_CancelPersist([Persist fee and cancelled status])
      end

      subgraph AdminMgmt[Admin Management]
        UC_AdminOverview([View dashboard overview])
        UC_ManageHotels([Manage hotels and Mongo catalog content])
        UC_ManageRooms([Manage rooms, rates, capacity, status])
        UC_ManageCustomers([Manage customer accounts])
        UC_InspectBookings([Inspect customer bookings])
        UC_UpdateStatus([Update booking status])
        UC_MoveRoom([Move or upgrade booking room])
        UC_ManageAddOns([Manage add-on services])
        UC_HomepageConfig([Manage homepage content])
        UC_Revenue([View revenue reports])
      end
    end

    Visitor --> UC_Home
    Visitor --> UC_Hotels
    Visitor --> UC_Search
    Visitor --> UC_Detail
    Visitor --> UC_Catalog
    Visitor --> UC_Register
    Visitor --> UC_Login

    Customer --> UC_Profile
    Customer --> UC_Password
    Customer --> UC_EmailOtp
    Customer --> UC_EmailConfirm
    Customer --> UC_Manual
    Customer --> UC_Smart
    Customer --> UC_SelectRooms
    Customer --> UC_AddOns
    Customer --> UC_Review
    Customer --> UC_CreateBooking
    Customer --> UC_History
    Customer --> UC_CancelRequest
    Customer --> UC_CancelConfirm

    Admin --> UC_Login
    Admin --> UC_AdminOverview
    Admin --> UC_ManageHotels
    Admin --> UC_ManageRooms
    Admin --> UC_ManageCustomers
    Admin --> UC_InspectBookings
    Admin --> UC_UpdateStatus
    Admin --> UC_MoveRoom
    Admin --> UC_ManageAddOns
    Admin --> UC_HomepageConfig
    Admin --> UC_Revenue

    UC_Search -. include .-> UC_Catalog
    UC_Detail -. include .-> UC_Catalog
    UC_Smart -. include .-> UC_SelectRooms
    UC_Manual -. include .-> UC_SelectRooms
    UC_Review -. include .-> UC_CreateBooking
    UC_CreateBooking -. include .-> UC_Lock
    UC_CreateBooking -. include .-> UC_Snapshot
    UC_CreateBooking -. include .-> UC_Payment
    UC_CancelRequest -. include .-> UC_CancelConfirm
    UC_CancelConfirm -. include .-> UC_CancelPersist

    Email --> UC_EmailOtp
    Email --> UC_EmailConfirm
    Email --> UC_CancelRequest
    Email --> UC_CancelConfirm
    Payment --> UC_Payment
```

## ERD

The Mermaid source is also available at `outputs/diagrams/erd.mmd`.

Notes:

- `Bookings.UserID` is the logical customer owner and maps to `Customers.CustomerID` in backend logic.
- `BookingCancellationOtps.CustomerID` is also a logical customer reference.
- `HotelCatalog.hotelId` links MongoDB catalog documents to SQL `Hotels.HotelID`.
- `HomepageConfig` is a standalone MongoDB document with embedded arrays for homepage content.

```mermaid
erDiagram
    HOTELS ||--o{ ROOMS : contains
    ROOMS ||--o{ BOOKINGS : booked_for
    CUSTOMERS ||--o{ BOOKINGS : owns_logically
    BOOKINGS ||--o{ BOOKING_ADD_ON_SERVICES : has_snapshots
    ADD_ON_SERVICES ||--o{ BOOKING_ADD_ON_SERVICES : source_service
    BOOKINGS ||--o{ BOOKING_CANCELLATION_OTPS : cancellation_otps
    CUSTOMERS ||--o{ BOOKING_CANCELLATION_OTPS : requests_logically
    ROOMS ||--o{ RATE_CHANGE_LOGS : price_change_logs
    HOTELS ||--o| HOTEL_CATALOG : catalog_document

    HOTELS {
        int HotelID PK
        nvarchar City
        nvarchar Name
    }

    ROOMS {
        int RoomID PK
        int HotelID FK
        nvarchar RoomType
        decimal BasePrice
        decimal Rate
        int MaxGuests
        nvarchar Status
    }

    CUSTOMERS {
        int CustomerID PK
        nvarchar FullName
        nvarchar Email UK
        nvarchar Phone
        nvarchar PasswordHash
        nvarchar Role
        bit EmailVerified
        nvarchar EmailVerificationCodeHash
        datetime EmailVerificationExpiresAt
        datetime EmailVerificationRequestedAt
        datetime CreatedAt
    }

    BOOKINGS {
        int BookingID PK
        int RoomID FK
        int UserID FK_LOGICAL
        decimal TotalPrice
        datetime BookingDate
        date CheckInDate
        date CheckOutDate
        nvarchar BookingStatus
        decimal CancellationFee
        datetime CancelledAt
    }

    ADD_ON_SERVICES {
        int ServiceID PK
        nvarchar Name
        nvarchar Description
        decimal Price
        bit Active
        datetime CreatedAt
    }

    BOOKING_ADD_ON_SERVICES {
        int BookingServiceID PK
        int BookingID FK
        int ServiceID FK
        nvarchar ServiceName
        decimal Price
        int Quantity
    }

    BOOKING_CANCELLATION_OTPS {
        int CancellationOtpID PK
        int BookingID FK
        int CustomerID FK_LOGICAL
        nvarchar CodeHash
        datetime ExpiresAt
        datetime RequestedAt
        datetime UsedAt
    }

    RATE_CHANGE_LOGS {
        int LogID PK
        int RoomID FK
        decimal BasePrice
        decimal OldRate
        decimal NewRate
        decimal ChangePercent
        nvarchar ChangeDirection
        datetime ChangeTime
    }

    HOTEL_CATALOG {
        string id PK
        int hotelId FK_LOGICAL
        string city
        string description
        string_list tags
        string_list amenities
        string_list images
    }

    HOMEPAGE_CONFIG {
        string id PK
        embedded_list services
        embedded_list stats
        embedded_list articles
        embedded_list experienceImages
        embedded cta
    }
```
