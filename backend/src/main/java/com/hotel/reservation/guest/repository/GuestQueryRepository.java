// Author: Nguyen Ba Hung (523K0006) - Module: Infrastructure, Core Backend & Advanced SQL
package com.hotel.reservation.guest.repository;

import com.hotel.reservation.guest.dto.BookingHistoryResponse;
import com.hotel.reservation.booking.dto.BookedAddOnServiceResponse;
import com.hotel.reservation.guest.dto.ChainHotelResponse;
import com.hotel.reservation.guest.dto.HotelSummaryResponse;
import com.hotel.reservation.guest.dto.RoomSearchResponse;
import com.hotel.reservation.guest.dto.RoomOptionResponse;
import com.hotel.reservation.guest.dto.StayDetailSummaryResponse;
import com.hotel.reservation.guest.dto.StaySearchResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public class GuestQueryRepository {

    private final JdbcTemplate jdbcTemplate;

    public GuestQueryRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<RoomSearchResponse> searchRooms(String city, String roomType) {
        String sql = """
                SELECT r.RoomID, h.HotelID, h.Name AS HotelName, h.City, r.RoomType, r.Rate, r.Status
                FROM Rooms r
                INNER JOIN Hotels h ON h.HotelID = r.HotelID
                WHERE (? IS NULL OR ? = '' OR h.City LIKE '%' + ? + '%')
                  AND (? IS NULL OR ? = '' OR r.RoomType LIKE '%' + ? + '%')
                ORDER BY h.City, h.Name, r.Rate
                """;
        return jdbcTemplate.query(sql, new Object[]{city, city, city, roomType, roomType, roomType}, (rs, rowNum) ->
                new RoomSearchResponse(
                        rs.getInt("RoomID"),
                        rs.getInt("HotelID"),
                        rs.getString("HotelName"),
                        rs.getString("City"),
                        rs.getString("RoomType"),
                        rs.getBigDecimal("Rate"),
                        rs.getString("Status")
                ));
    }

    public List<StaySearchResponse> searchStays(String city, int guests, int rooms, LocalDate checkInDate, LocalDate checkOutDate) {
        String sql = """
                WITH RankedAvailableRooms AS (
                    SELECT
                        h.HotelID,
                        h.Name,
                        h.City,
                        r.RoomID,
                        r.Rate,
                        r.MaxGuests,
                        ROW_NUMBER() OVER (
                            PARTITION BY h.HotelID
                            ORDER BY r.MaxGuests DESC, r.Rate ASC, r.RoomID ASC
                        ) AS RoomRank
                    FROM Rooms r
                    INNER JOIN Hotels h ON h.HotelID = r.HotelID
                    WHERE r.Status = 'Available'
                      AND NOT EXISTS (
                          SELECT 1
                          FROM Bookings b
                          WHERE b.RoomID = r.RoomID
                            AND UPPER(COALESCE(b.BookingStatus, 'CONFIRMED')) <> 'CANCELLED'
                            AND b.CheckInDate < ?
                            AND b.CheckOutDate > ?
                      )
                      AND (? IS NULL OR ? = '' OR h.City LIKE '%' + ? + '%')
                ),
                Aggregated AS (
                    SELECT
                        HotelID,
                        COUNT(*) AS AvailableRoomCount,
                        MIN(Rate) AS StartingRate,
                        MAX(Rate) AS EndingRate,
                        SUM(CASE WHEN RoomRank <= ? THEN MaxGuests ELSE 0 END) AS RecommendedGuestCapacity,
                        SUM(CASE WHEN RoomRank <= ? THEN 1 ELSE 0 END) AS RecommendedRoomCount
                    FROM RankedAvailableRooms
                    GROUP BY HotelID
                )
                SELECT
                    a.HotelID,
                    info.Name,
                    info.City,
                    a.AvailableRoomCount,
                    a.RecommendedRoomCount,
                    a.RecommendedGuestCapacity,
                    a.StartingRate,
                    a.EndingRate
                FROM Aggregated a
                INNER JOIN (
                    SELECT DISTINCT HotelID, Name, City
                    FROM RankedAvailableRooms
                ) info ON info.HotelID = a.HotelID
                WHERE a.RecommendedRoomCount >= ?
                  AND a.RecommendedGuestCapacity >= ?
                ORDER BY a.StartingRate ASC, a.AvailableRoomCount DESC, info.Name ASC
                """;
        return jdbcTemplate.query(
                sql,
                new Object[]{checkOutDate, checkInDate, city, city, city, rooms, rooms, rooms, guests},
                (rs, rowNum) -> new StaySearchResponse(
                        rs.getInt("HotelID"),
                        rs.getString("Name"),
                        rs.getString("City"),
                        rs.getInt("AvailableRoomCount"),
                        rs.getInt("RecommendedRoomCount"),
                        rs.getInt("RecommendedGuestCapacity"),
                        rs.getBigDecimal("StartingRate"),
                        rs.getBigDecimal("EndingRate"),
                        null,
                        List.of(),
                        List.of(),
                        List.of()
                )
        );
    }

    public List<String> listStayDestinations() {
        String sql = """
                SELECT DISTINCT City
                FROM Hotels
                WHERE City IS NOT NULL
                  AND LTRIM(RTRIM(City)) <> ''
                ORDER BY City
                """;
        return jdbcTemplate.query(sql, (rs, rowNum) -> rs.getString("City"));
    }

    public List<HotelSummaryResponse> listHotels() {
        return jdbcTemplate.query("SELECT HotelID, Name, City FROM Hotels ORDER BY City, Name",
                (rs, rowNum) -> new HotelSummaryResponse(
                        rs.getInt("HotelID"),
                        rs.getString("Name"),
                        rs.getString("City")
                ));
    }

    public StayDetailSummaryResponse findStaySummary(Integer hotelId, LocalDate checkInDate, LocalDate checkOutDate) {
        String sql = """
                SELECT
                    h.HotelID,
                    h.Name,
                    h.City,
                    COUNT(r.RoomID) AS AvailableRoomCount,
                    MIN(r.Rate) AS StartingRate,
                    MAX(r.Rate) AS EndingRate
                FROM Hotels h
                LEFT JOIN Rooms r ON r.HotelID = h.HotelID
                    AND r.Status = 'Available'
                    AND NOT EXISTS (
                        SELECT 1
                        FROM Bookings b
                        WHERE b.RoomID = r.RoomID
                          AND UPPER(COALESCE(b.BookingStatus, 'CONFIRMED')) <> 'CANCELLED'
                          AND b.CheckInDate < ?
                          AND b.CheckOutDate > ?
                    )
                WHERE h.HotelID = ?
                GROUP BY h.HotelID, h.Name, h.City
                """;
        List<StayDetailSummaryResponse> items = jdbcTemplate.query(sql, new Object[]{checkOutDate, checkInDate, hotelId}, (rs, rowNum) ->
                new StayDetailSummaryResponse(
                        rs.getInt("HotelID"),
                        rs.getString("Name"),
                        rs.getString("City"),
                        rs.getInt("AvailableRoomCount"),
                        rs.getBigDecimal("StartingRate"),
                        rs.getBigDecimal("EndingRate")
                ));
        return items.stream().findFirst().orElse(null);
    }

    public List<RoomOptionResponse> listAvailableRoomsByHotel(Integer hotelId, LocalDate checkInDate, LocalDate checkOutDate) {
        String sql = """
                SELECT RoomID, RoomType, Rate, Status, MaxGuests
                FROM Rooms
                WHERE HotelID = ?
                  AND Status = 'Available'
                  AND NOT EXISTS (
                      SELECT 1
                      FROM Bookings b
                      WHERE b.RoomID = Rooms.RoomID
                        AND UPPER(COALESCE(b.BookingStatus, 'CONFIRMED')) <> 'CANCELLED'
                        AND b.CheckInDate < ?
                        AND b.CheckOutDate > ?
                  )
                ORDER BY MaxGuests DESC, Rate ASC, RoomID ASC
                """;
        return jdbcTemplate.query(sql, new Object[]{hotelId, checkOutDate, checkInDate}, (rs, rowNum) ->
                new RoomOptionResponse(
                        rs.getInt("RoomID"),
                        rs.getString("RoomType"),
                        rs.getBigDecimal("Rate"),
                        rs.getString("Status"),
                        rs.getInt("MaxGuests")
                ));
    }

    public List<BookingHistoryResponse> getBookingHistory(Integer userId) {
        String sql = """
                SELECT
                    b.BookingID,
                    b.RoomID,
                    h.Name AS HotelName,
                    h.City,
                    b.TotalPrice,
                    b.BookingDate,
                    b.CheckInDate,
                    b.CheckOutDate,
                    b.BookingStatus,
                    b.CancellationFee,
                    b.CancelledAt
                FROM Bookings b
                INNER JOIN Rooms r ON r.RoomID = b.RoomID
                INNER JOIN Hotels h ON h.HotelID = r.HotelID
                WHERE (? IS NULL OR b.UserID = ?)
                ORDER BY b.BookingDate DESC
                """;
        return jdbcTemplate.query(sql, new Object[]{userId, userId}, (rs, rowNum) ->
                new BookingHistoryResponse(
                        rs.getInt("BookingID"),
                        rs.getInt("RoomID"),
                        rs.getString("HotelName"),
                        rs.getString("City"),
                        rs.getBigDecimal("TotalPrice"),
                        rs.getTimestamp("BookingDate").toLocalDateTime(),
                        rs.getDate("CheckInDate").toLocalDate(),
                        rs.getDate("CheckOutDate").toLocalDate(),
                        rs.getString("BookingStatus"),
                        rs.getBigDecimal("CancellationFee"),
                        rs.getTimestamp("CancelledAt") == null ? null : rs.getTimestamp("CancelledAt").toLocalDateTime(),
                        listBookingAddOns(rs.getInt("BookingID"))
                ));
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
        return jdbcTemplate.query(sql, new Object[]{bookingId}, (rs, rowNum) ->
                new BookedAddOnServiceResponse(
                        rs.getInt("ServiceID"),
                        rs.getString("ServiceName"),
                        rs.getBigDecimal("Price"),
                        rs.getInt("Quantity"),
                        rs.getBigDecimal("TotalPrice")
                ));
    }

    public List<ChainHotelResponse> listChainHotels(String chainKey) {
        String sql = """
                SELECT
                    h.HotelID,
                    h.Name,
                    h.City,
                    COUNT(r.RoomID) AS RoomCount,
                    MIN(r.Rate) AS StartingRate,
                    MAX(r.Rate) AS EndingRate
                FROM Hotels h
                LEFT JOIN Rooms r ON r.HotelID = h.HotelID
                WHERE ? IS NULL
                   OR ? = ''
                   OR h.Name LIKE '%' + ? + '%'
                   OR h.City LIKE '%' + ? + '%'
                GROUP BY h.HotelID, h.Name, h.City
                ORDER BY h.City, h.Name
                """;
        return jdbcTemplate.query(sql, new Object[]{chainKey, chainKey, chainKey, chainKey}, (rs, rowNum) ->
                new ChainHotelResponse(
                        rs.getInt("HotelID"),
                        rs.getString("Name"),
                        rs.getString("City"),
                        rs.getInt("RoomCount"),
                        rs.getBigDecimal("StartingRate"),
                        rs.getBigDecimal("EndingRate"),
                        null,
                        List.of(),
                        List.of(),
                        List.of()
                ));
    }
}
