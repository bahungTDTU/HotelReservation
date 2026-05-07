package com.hotel.reservation.admin.repository;

import com.hotel.reservation.admin.dto.AdminBookingResponse;
import com.hotel.reservation.admin.dto.AdminBookingRoomOptionResponse;
import com.hotel.reservation.admin.dto.AdminCustomerResponse;
import com.hotel.reservation.admin.dto.AdminHotelResponse;
import com.hotel.reservation.admin.dto.AdminOverviewResponse;
import com.hotel.reservation.admin.dto.AdminRoomResponse;
import com.hotel.reservation.booking.dto.BookedAddOnServiceResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;

@Repository
public class AdminQueryRepository {

    private final JdbcTemplate jdbcTemplate;

    public AdminQueryRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public AdminOverviewResponse getOverview() {
        String sql = """
                SELECT
                    (SELECT COUNT(*) FROM Hotels) AS HotelCount,
                    (SELECT COUNT(*) FROM Rooms) AS RoomCount,
                    (SELECT COUNT(*) FROM Rooms WHERE Status = 'Available') AS AvailableRoomCount,
                    (SELECT COUNT(*) FROM Customers) AS CustomerCount,
                    (SELECT COUNT(*) FROM Customers WHERE Role = 'ADMIN') AS AdminCount,
                    (SELECT COUNT(*) FROM Bookings) AS BookingCount,
                    COALESCE((SELECT SUM(TotalPrice) FROM Bookings), 0) AS TotalRevenue
                """;
        return jdbcTemplate.queryForObject(sql, (rs, rowNum) -> new AdminOverviewResponse(
                rs.getLong("HotelCount"),
                rs.getLong("RoomCount"),
                rs.getLong("AvailableRoomCount"),
                rs.getLong("CustomerCount"),
                rs.getLong("AdminCount"),
                rs.getLong("BookingCount"),
                rs.getBigDecimal("TotalRevenue")
        ));
    }

    public List<AdminHotelResponse> listHotels() {
        String sql = """
                SELECT
                    h.HotelID,
                    h.Name,
                    h.City,
                    COUNT(r.RoomID) AS TotalRooms,
                    SUM(CASE WHEN r.Status = 'Available' THEN 1 ELSE 0 END) AS AvailableRooms,
                    MIN(r.Rate) AS StartingRate,
                    MAX(r.Rate) AS EndingRate
                FROM Hotels h
                LEFT JOIN Rooms r ON r.HotelID = h.HotelID
                GROUP BY h.HotelID, h.Name, h.City
                ORDER BY h.City, h.Name
                """;
        return jdbcTemplate.query(sql, (rs, rowNum) -> new AdminHotelResponse(
                rs.getInt("HotelID"),
                rs.getString("Name"),
                rs.getString("City"),
                null,
                List.of(),
                List.of(),
                List.of(),
                rs.getLong("TotalRooms"),
                rs.getLong("AvailableRooms"),
                rs.getBigDecimal("StartingRate"),
                rs.getBigDecimal("EndingRate")
        ));
    }

    public List<AdminRoomResponse> listRooms() {
        String sql = """
                SELECT
                    r.RoomID,
                    h.HotelID,
                    h.Name AS HotelName,
                    h.City,
                    r.RoomType,
                    r.BasePrice,
                    r.Rate,
                    r.MaxGuests,
                    r.Status
                FROM Rooms r
                INNER JOIN Hotels h ON h.HotelID = r.HotelID
                ORDER BY h.City, h.Name, r.RoomID
                """;
        return jdbcTemplate.query(sql, (rs, rowNum) -> new AdminRoomResponse(
                rs.getInt("RoomID"),
                rs.getInt("HotelID"),
                rs.getString("HotelName"),
                rs.getString("City"),
                rs.getString("RoomType"),
                rs.getBigDecimal("BasePrice"),
                rs.getBigDecimal("Rate"),
                rs.getInt("MaxGuests"),
                rs.getString("Status")
        ));
    }

    public List<AdminCustomerResponse> listCustomers() {
        String sql = """
                SELECT
                    c.CustomerID,
                    c.FullName,
                    c.Email,
                    c.Phone,
                    c.Role,
                    c.CreatedAt,
                    COUNT(b.BookingID) AS BookingCount,
                    COALESCE(SUM(b.TotalPrice), 0) AS LifetimeValue
                FROM Customers c
                LEFT JOIN Bookings b ON b.UserID = c.CustomerID
                GROUP BY c.CustomerID, c.FullName, c.Email, c.Phone, c.Role, c.CreatedAt
                ORDER BY c.CreatedAt DESC, c.CustomerID DESC
                """;
        return jdbcTemplate.query(sql, (rs, rowNum) -> new AdminCustomerResponse(
                rs.getInt("CustomerID"),
                rs.getString("FullName"),
                rs.getString("Email"),
                rs.getString("Phone"),
                rs.getString("Role"),
                rs.getTimestamp("CreatedAt").toLocalDateTime(),
                rs.getLong("BookingCount"),
                rs.getBigDecimal("LifetimeValue")
        ));
    }

    public List<AdminBookingResponse> listCustomerBookings(Integer customerId) {
        String sql = """
                SELECT
                    b.BookingID,
                    c.CustomerID,
                    c.FullName AS CustomerName,
                    c.Email AS CustomerEmail,
                    c.Phone AS CustomerPhone,
                    r.RoomID,
                    h.HotelID,
                    h.Name AS HotelName,
                    h.City,
                    r.RoomType,
                    r.BasePrice,
                    r.Rate,
                    r.MaxGuests,
                    r.Rate * DATEDIFF(day, b.CheckInDate, b.CheckOutDate) AS RoomTotalPrice,
                    COALESCE((
                        SELECT SUM(bas.Price * bas.Quantity)
                        FROM BookingAddOnServices bas
                        WHERE bas.BookingID = b.BookingID
                    ), 0) AS ServiceTotalPrice,
                    b.TotalPrice,
                    b.BookingDate,
                    b.CheckInDate,
                    b.CheckOutDate,
                    b.BookingStatus,
                    b.CancellationFee,
                    b.CancelledAt
                FROM Bookings b
                INNER JOIN Customers c ON c.CustomerID = b.UserID
                INNER JOIN Rooms r ON r.RoomID = b.RoomID
                INNER JOIN Hotels h ON h.HotelID = r.HotelID
                WHERE c.CustomerID = ?
                ORDER BY b.BookingDate DESC, b.BookingID DESC
                """;
        return queryBookings(sql, customerId);
    }

    public Optional<AdminBookingResponse> findBooking(Integer bookingId) {
        String sql = """
                SELECT
                    b.BookingID,
                    c.CustomerID,
                    c.FullName AS CustomerName,
                    c.Email AS CustomerEmail,
                    c.Phone AS CustomerPhone,
                    r.RoomID,
                    h.HotelID,
                    h.Name AS HotelName,
                    h.City,
                    r.RoomType,
                    r.BasePrice,
                    r.Rate,
                    r.MaxGuests,
                    r.Rate * DATEDIFF(day, b.CheckInDate, b.CheckOutDate) AS RoomTotalPrice,
                    COALESCE((
                        SELECT SUM(bas.Price * bas.Quantity)
                        FROM BookingAddOnServices bas
                        WHERE bas.BookingID = b.BookingID
                    ), 0) AS ServiceTotalPrice,
                    b.TotalPrice,
                    b.BookingDate,
                    b.CheckInDate,
                    b.CheckOutDate,
                    b.BookingStatus,
                    b.CancellationFee,
                    b.CancelledAt
                FROM Bookings b
                INNER JOIN Customers c ON c.CustomerID = b.UserID
                INNER JOIN Rooms r ON r.RoomID = b.RoomID
                INNER JOIN Hotels h ON h.HotelID = r.HotelID
                WHERE b.BookingID = ?
                """;
        return queryBookings(sql, bookingId).stream().findFirst();
    }

    public List<AdminBookingRoomOptionResponse> listAvailableRoomOptionsForBooking(Integer bookingId) {
        String sql = """
                SELECT
                    candidate.RoomID,
                    h.HotelID,
                    h.Name AS HotelName,
                    h.City,
                    candidate.RoomType,
                    candidate.BasePrice,
                    candidate.Rate,
                    candidate.MaxGuests,
                    candidate.Status
                FROM Bookings target
                INNER JOIN Rooms currentRoom ON currentRoom.RoomID = target.RoomID
                INNER JOIN Rooms candidate ON candidate.HotelID = currentRoom.HotelID
                INNER JOIN Hotels h ON h.HotelID = candidate.HotelID
                WHERE target.BookingID = ?
                  AND candidate.RoomID <> currentRoom.RoomID
                  AND candidate.Status = 'Available'
                  AND NOT EXISTS (
                      SELECT 1
                      FROM Bookings otherBooking
                      WHERE otherBooking.RoomID = candidate.RoomID
                        AND otherBooking.BookingID <> target.BookingID
                        AND UPPER(COALESCE(otherBooking.BookingStatus, 'CONFIRMED')) <> 'CANCELLED'
                        AND otherBooking.CheckInDate < target.CheckOutDate
                        AND otherBooking.CheckOutDate > target.CheckInDate
                  )
                ORDER BY candidate.Rate ASC, candidate.MaxGuests DESC, candidate.RoomID ASC
                """;
        return jdbcTemplate.query(sql, new Object[]{bookingId}, (rs, rowNum) -> new AdminBookingRoomOptionResponse(
                rs.getInt("RoomID"),
                rs.getInt("HotelID"),
                rs.getString("HotelName"),
                rs.getString("City"),
                rs.getString("RoomType"),
                rs.getBigDecimal("BasePrice"),
                rs.getBigDecimal("Rate"),
                rs.getInt("MaxGuests"),
                rs.getString("Status")
        ));
    }

    public boolean roomHasRateChangeLogs(Integer roomId) {
        String sql = """
                SELECT CASE
                    WHEN EXISTS (SELECT 1 FROM RateChangeLogs WHERE RoomID = ?) THEN CAST(1 AS BIT)
                    ELSE CAST(0 AS BIT)
                END
                """;
        Boolean result = jdbcTemplate.queryForObject(sql, Boolean.class, roomId);
        return Boolean.TRUE.equals(result);
    }

    private List<AdminBookingResponse> queryBookings(String sql, Object... params) {
        return jdbcTemplate.query(sql, params, (rs, rowNum) -> {
            Integer bookingId = rs.getInt("BookingID");
            Timestamp cancelledAt = rs.getTimestamp("CancelledAt");
            return new AdminBookingResponse(
                    bookingId,
                    rs.getInt("CustomerID"),
                    rs.getString("CustomerName"),
                    rs.getString("CustomerEmail"),
                    rs.getString("CustomerPhone"),
                    rs.getInt("RoomID"),
                    rs.getInt("HotelID"),
                    rs.getString("HotelName"),
                    rs.getString("City"),
                    rs.getString("RoomType"),
                    rs.getBigDecimal("BasePrice"),
                    rs.getBigDecimal("Rate"),
                    rs.getInt("MaxGuests"),
                    rs.getBigDecimal("RoomTotalPrice"),
                    rs.getBigDecimal("ServiceTotalPrice"),
                    rs.getBigDecimal("TotalPrice"),
                    rs.getTimestamp("BookingDate").toLocalDateTime(),
                    rs.getDate("CheckInDate").toLocalDate(),
                    rs.getDate("CheckOutDate").toLocalDate(),
                    rs.getString("BookingStatus"),
                    rs.getBigDecimal("CancellationFee"),
                    cancelledAt == null ? null : cancelledAt.toLocalDateTime(),
                    listBookingAddOns(bookingId)
            );
        });
    }

    private List<BookedAddOnServiceResponse> listBookingAddOns(Integer bookingId) {
        String sql = """
                SELECT
                    ServiceID,
                    ServiceName,
                    Price,
                    Quantity,
                    Price * Quantity AS TotalPrice
                FROM BookingAddOnServices
                WHERE BookingID = ?
                ORDER BY BookingServiceID ASC
                """;
        return jdbcTemplate.query(sql, new Object[]{bookingId}, (rs, rowNum) -> new BookedAddOnServiceResponse(
                rs.getInt("ServiceID"),
                rs.getString("ServiceName"),
                rs.getBigDecimal("Price"),
                rs.getInt("Quantity"),
                rs.getBigDecimal("TotalPrice")
        ));
    }
}
