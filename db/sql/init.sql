-- Author: Nguyen Ba Hung (523K0006) - Module: Infrastructure & Core Backend
IF DB_ID('HotelReservationDB') IS NULL
BEGIN
    CREATE DATABASE HotelReservationDB;
END
GO

USE HotelReservationDB;
GO

IF OBJECT_ID('dbo.RateChangeLogs', 'U') IS NOT NULL DROP TABLE dbo.RateChangeLogs;
IF OBJECT_ID('dbo.BookingCancellationOtps', 'U') IS NOT NULL DROP TABLE dbo.BookingCancellationOtps;
IF OBJECT_ID('dbo.BookingAddOnServices', 'U') IS NOT NULL DROP TABLE dbo.BookingAddOnServices;
IF OBJECT_ID('dbo.Bookings', 'U') IS NOT NULL DROP TABLE dbo.Bookings;
IF OBJECT_ID('dbo.AddOnServices', 'U') IS NOT NULL DROP TABLE dbo.AddOnServices;
IF OBJECT_ID('dbo.Customers', 'U') IS NOT NULL DROP TABLE dbo.Customers;
IF OBJECT_ID('dbo.Rooms', 'U') IS NOT NULL DROP TABLE dbo.Rooms;
IF OBJECT_ID('dbo.Hotels', 'U') IS NOT NULL DROP TABLE dbo.Hotels;
GO

CREATE TABLE dbo.Hotels (
    HotelID INT IDENTITY(1,1) PRIMARY KEY,
    City NVARCHAR(100) NOT NULL,
    Name NVARCHAR(200) NOT NULL
);
GO

CREATE TABLE dbo.Rooms (
    RoomID INT IDENTITY(1,1) PRIMARY KEY,
    HotelID INT NOT NULL,
    RoomType NVARCHAR(100) NOT NULL,
    BasePrice DECIMAL(18,2) NOT NULL,
    Rate DECIMAL(18,2) NOT NULL,
    MaxGuests INT NOT NULL DEFAULT 2,
    Status NVARCHAR(30) NOT NULL DEFAULT 'Available',
    CONSTRAINT FK_Rooms_Hotels FOREIGN KEY (HotelID) REFERENCES dbo.Hotels(HotelID)
);
GO

CREATE TABLE dbo.Customers (
    CustomerID INT IDENTITY(1,1) PRIMARY KEY,
    FullName NVARCHAR(200) NOT NULL,
    Email NVARCHAR(255) NOT NULL UNIQUE,
    Phone NVARCHAR(30) NOT NULL,
    PasswordHash NVARCHAR(255) NOT NULL,
    Role NVARCHAR(30) NOT NULL DEFAULT 'CUSTOMER',
    EmailVerified BIT NOT NULL DEFAULT 0,
    EmailVerificationCodeHash NVARCHAR(255) NULL,
    EmailVerificationExpiresAt DATETIME2 NULL,
    EmailVerificationRequestedAt DATETIME2 NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

CREATE TABLE dbo.Bookings (
    BookingID INT IDENTITY(1,1) PRIMARY KEY,
    RoomID INT NOT NULL,
    UserID INT NOT NULL,
    TotalPrice DECIMAL(18,2) NOT NULL,
    BookingDate DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CheckInDate DATE NOT NULL,
    CheckOutDate DATE NOT NULL,
    BookingStatus NVARCHAR(30) NOT NULL DEFAULT 'CONFIRMED',
    CancellationFee DECIMAL(18,2) NULL,
    CancelledAt DATETIME2 NULL,
    CONSTRAINT FK_Bookings_Rooms FOREIGN KEY (RoomID) REFERENCES dbo.Rooms(RoomID)
);
GO

CREATE TABLE dbo.AddOnServices (
    ServiceID INT IDENTITY(1,1) PRIMARY KEY,
    Name NVARCHAR(120) NOT NULL,
    Description NVARCHAR(500) NULL,
    Price DECIMAL(18,2) NOT NULL,
    Active BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

CREATE TABLE dbo.BookingAddOnServices (
    BookingServiceID INT IDENTITY(1,1) PRIMARY KEY,
    BookingID INT NOT NULL,
    ServiceID INT NOT NULL,
    ServiceName NVARCHAR(120) NOT NULL,
    Price DECIMAL(18,2) NOT NULL,
    Quantity INT NOT NULL DEFAULT 1,
    CONSTRAINT FK_BookingAddOnServices_Bookings FOREIGN KEY (BookingID) REFERENCES dbo.Bookings(BookingID),
    CONSTRAINT FK_BookingAddOnServices_AddOnServices FOREIGN KEY (ServiceID) REFERENCES dbo.AddOnServices(ServiceID)
);
GO

CREATE TABLE dbo.BookingCancellationOtps (
    CancellationOtpID INT IDENTITY(1,1) PRIMARY KEY,
    BookingID INT NOT NULL,
    CustomerID INT NOT NULL,
    CodeHash NVARCHAR(255) NOT NULL,
    ExpiresAt DATETIME2 NOT NULL,
    RequestedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UsedAt DATETIME2 NULL,
    CONSTRAINT FK_BookingCancellationOtps_Bookings FOREIGN KEY (BookingID) REFERENCES dbo.Bookings(BookingID)
);
GO

CREATE TABLE dbo.RateChangeLogs (
    LogID INT IDENTITY(1,1) PRIMARY KEY,
    RoomID INT NOT NULL,
    BasePrice DECIMAL(18,2) NOT NULL,
    OldRate DECIMAL(18,2) NOT NULL,
    NewRate DECIMAL(18,2) NOT NULL,
    ChangePercent DECIMAL(9,2) NOT NULL,
    ChangeDirection NVARCHAR(20) NOT NULL,
    ChangeTime DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_RateChangeLogs_Rooms FOREIGN KEY (RoomID) REFERENCES dbo.Rooms(RoomID)
);
GO

CREATE INDEX IX_Rooms_HotelID_Status ON dbo.Rooms(HotelID, Status);
CREATE INDEX IX_Bookings_RoomID_BookingDate ON dbo.Bookings(RoomID, BookingDate DESC);
CREATE INDEX IX_Bookings_RoomID_StayPeriod ON dbo.Bookings(RoomID, CheckInDate, CheckOutDate, BookingStatus);
GO

CREATE OR ALTER TRIGGER dbo.trg_RoomRateAlert
ON dbo.Rooms
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO dbo.RateChangeLogs (RoomID, BasePrice, OldRate, NewRate, ChangePercent, ChangeDirection, ChangeTime)
    SELECT
        i.RoomID,
        i.BasePrice,
        d.Rate,
        i.Rate,
        CAST(((i.Rate - i.BasePrice) * 100.0 / i.BasePrice) AS DECIMAL(9,2)),
        CASE
            WHEN i.Rate > i.BasePrice THEN N'INCREASE'
            WHEN i.Rate < i.BasePrice THEN N'DECREASE'
            ELSE N'UNCHANGED'
        END,
        SYSUTCDATETIME()
    FROM inserted i
    INNER JOIN deleted d ON d.RoomID = i.RoomID
    WHERE i.BasePrice > 0
      AND i.Rate <> d.Rate
      AND (
          (d.Rate > 0 AND (i.Rate > d.Rate * 1.5 OR i.Rate < d.Rate * 0.5))
          OR i.Rate > i.BasePrice * 1.5
          OR i.Rate < i.BasePrice * 0.5
      );
END;
GO

;WITH QuarterlyRevenue AS (
    SELECT
        h.HotelID,
        h.Name AS HotelName,
        r.RoomID,
        DATEPART(YEAR, b.BookingDate) AS BookingYear,
        DATEPART(QUARTER, b.BookingDate) AS BookingQuarter,
        SUM(b.TotalPrice) AS Revenue,
        DENSE_RANK() OVER (
            PARTITION BY h.HotelID, DATEPART(YEAR, b.BookingDate), DATEPART(QUARTER, b.BookingDate)
            ORDER BY SUM(b.TotalPrice) DESC
        ) AS RevenueRank
    FROM dbo.Bookings b
    INNER JOIN dbo.Rooms r ON r.RoomID = b.RoomID
    INNER JOIN dbo.Hotels h ON h.HotelID = r.HotelID
    GROUP BY h.HotelID, h.Name, r.RoomID, DATEPART(YEAR, b.BookingDate), DATEPART(QUARTER, b.BookingDate)
)
SELECT TOP 3 * FROM QuarterlyRevenue WHERE RevenueRank <= 3 ORDER BY HotelID, BookingYear, BookingQuarter, RevenueRank;
GO

INSERT INTO dbo.Hotels (City, Name) VALUES
(N'Nha Trang', N'Vinpearl Luxury Nha Trang'),
(N'Da Nang', N'Grand Ocean Resort'),
(N'Ho Chi Minh City', N'Sapphire City Hotel');
GO

INSERT INTO dbo.Rooms (HotelID, RoomType, BasePrice, Rate, MaxGuests, Status) VALUES
(1, N'Deluxe Ocean View', 3200000, 3200000, 2, N'Available'),
(1, N'Executive Suite', 5200000, 5200000, 3, N'Available'),
(1, N'Family Lagoon Suite', 6100000, 6100000, 4, N'Available'),
(2, N'Family Room', 2800000, 2800000, 4, N'Available'),
(2, N'Presidential Suite', 9800000, 9800000, 6, N'Available'),
(2, N'Ocean Villa', 4600000, 4600000, 4, N'Available'),
(3, N'Standard King', 1800000, 1800000, 2, N'Available'),
(3, N'Executive Twin', 2600000, 2600000, 3, N'Available');
GO

INSERT INTO dbo.AddOnServices (Name, Description, Price, Active) VALUES
(N'Gói spa thư giãn', N'Một lượt spa chăm sóc cơ thể trong kỳ lưu trú.', 450000, 1),
(N'Bữa sáng buffet', N'Buffet sáng mỗi khách cho một ngày lưu trú.', 250000, 1),
(N'Đưa đón sân bay', N'Dịch vụ xe riêng một chiều giữa sân bay và khách sạn.', 650000, 1);
GO

INSERT INTO dbo.Bookings (RoomID, UserID, TotalPrice, BookingDate, CheckInDate, CheckOutDate, BookingStatus) VALUES
(1, -1001, 6400000, '2026-05-01T10:00:00', '2026-05-01', '2026-05-03', N'CONFIRMED'),
(3, -1002, 5600000, '2026-05-10T10:00:00', '2026-05-10', '2026-05-12', N'CONFIRMED'),
(5, -1003, 3600000, '2026-06-01T10:00:00', '2026-06-01', '2026-06-03', N'PENDING');
GO
