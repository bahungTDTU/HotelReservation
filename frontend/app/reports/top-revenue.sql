WITH QuarterlyRevenue AS (
    SELECT
        h.HotelID,
        h.Name AS HotelName,
        r.RoomID,
        r.RoomCode,
        DATEPART(YEAR, b.BookingDate) AS BookingYear,
        DATEPART(QUARTER, b.BookingDate) AS BookingQuarter,
        SUM(b.TotalPrice) AS TotalRevenue
    FROM Bookings b
    INNER JOIN Rooms r ON b.RoomID = r.RoomID
    INNER JOIN Hotels h ON r.HotelID = h.HotelID
    GROUP BY
        h.HotelID,
        h.Name,
        r.RoomID,
        r.RoomCode,
        DATEPART(YEAR, b.BookingDate),
        DATEPART(QUARTER, b.BookingDate)
), RankedRevenue AS (
    SELECT
        HotelID,
        HotelName,
        RoomID,
        RoomCode,
        BookingYear,
        BookingQuarter,
        TotalRevenue,
        DENSE_RANK() OVER (
            PARTITION BY HotelID, BookingYear, BookingQuarter
            ORDER BY TotalRevenue DESC
        ) AS RevenueRank
    FROM QuarterlyRevenue
)
SELECT
    HotelID,
    HotelName,
    RoomID,
    RoomCode,
    BookingYear,
    BookingQuarter,
    TotalRevenue,
    RevenueRank
FROM RankedRevenue
WHERE RevenueRank <= 3
ORDER BY HotelID, BookingYear, BookingQuarter, RevenueRank;
