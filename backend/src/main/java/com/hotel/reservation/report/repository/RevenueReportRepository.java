// Author: Nguyen Ba Hung (523K0006) - Module: Infrastructure, Core Backend & Advanced SQL
package com.hotel.reservation.report.repository;

import com.hotel.reservation.report.dto.RevenueReportPeriod;
import com.hotel.reservation.report.dto.RevenueReportRow;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Date;
import java.util.ArrayList;
import java.util.List;

@Repository
public class RevenueReportRepository {

    private final JdbcTemplate jdbcTemplate;

    public RevenueReportRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<RevenueReportRow> findTopRevenueRoomsByQuarter() {
        return findTopRevenueRooms(RevenueReportPeriod.QUARTER, null, null, null, null);
    }

    public List<RevenueReportRow> findTopRevenueRooms(
            RevenueReportPeriod period,
            Integer year,
            Integer quarter,
            Integer month,
            java.time.LocalDate date
    ) {
        QuerySpec querySpec = buildQuery(period, year, quarter, month, date);
        return jdbcTemplate.query(querySpec.sql(), querySpec.params().toArray(), (rs, rowNum) -> new RevenueReportRow(
                rs.getInt("hotelId"),
                rs.getString("hotelName"),
                rs.getString("city"),
                rs.getInt("roomId"),
                rs.getObject("bookingYear", Integer.class),
                rs.getObject("bookingQuarter", Integer.class),
                rs.getObject("bookingMonth", Integer.class),
                rs.getDate("bookingDate") != null ? rs.getDate("bookingDate").toLocalDate() : null,
                rs.getString("periodType"),
                rs.getString("periodLabel"),
                rs.getBigDecimal("revenue"),
                rs.getInt("revenueRank")
        ));
    }

    private QuerySpec buildQuery(
            RevenueReportPeriod period,
            Integer year,
            Integer quarter,
            Integer month,
            java.time.LocalDate date
    ) {
        return switch (period) {
            case YEAR -> buildYearQuery(year);
            case MONTH -> buildMonthQuery(year, month);
            case DAY -> buildDayQuery(date);
            case QUARTER -> buildQuarterQuery(year, quarter);
        };
    }

    private QuerySpec buildQuarterQuery(Integer year, Integer quarter) {
        List<String> filters = new ArrayList<>();
        List<Object> params = new ArrayList<>();

        if (year != null) {
            filters.add("DATEPART(YEAR, b.BookingDate) = ?");
            params.add(year);
        }
        if (quarter != null) {
            filters.add("DATEPART(QUARTER, b.BookingDate) = ?");
            params.add(quarter);
        }

        StringBuilder sql = new StringBuilder("""
                WITH RevenueByPeriod AS (
                    SELECT
                        h.HotelID AS hotelId,
                        h.Name AS hotelName,
                        h.City AS city,
                        r.RoomID AS roomId,
                        DATEPART(YEAR, b.BookingDate) AS bookingYear,
                        DATEPART(QUARTER, b.BookingDate) AS bookingQuarter,
                        CAST(NULL AS INT) AS bookingMonth,
                        CAST(NULL AS DATE) AS bookingDate,
                        SUM(b.TotalPrice) AS revenue,
                        DENSE_RANK() OVER (
                            PARTITION BY h.HotelID, DATEPART(YEAR, b.BookingDate), DATEPART(QUARTER, b.BookingDate)
                            ORDER BY SUM(b.TotalPrice) DESC
                        ) AS revenueRank
                    FROM Bookings b
                    INNER JOIN Rooms r ON r.RoomID = b.RoomID
                    INNER JOIN Hotels h ON h.HotelID = r.HotelID
                """);

        appendFilters(sql, filters);

        sql.append("""
                    GROUP BY h.HotelID, h.Name, h.City, r.RoomID, DATEPART(YEAR, b.BookingDate), DATEPART(QUARTER, b.BookingDate)
                )
                SELECT
                    hotelId,
                    hotelName,
                    city,
                    roomId,
                    bookingYear,
                    bookingQuarter,
                    bookingMonth,
                    bookingDate,
                    'QUARTER' AS periodType,
                    CONCAT('Q', bookingQuarter, ' / ', bookingYear) AS periodLabel,
                    revenue,
                    revenueRank
                FROM RevenueByPeriod
                WHERE revenueRank <= 3
                ORDER BY hotelId, bookingYear, bookingQuarter, revenueRank;
                """);

        return new QuerySpec(sql.toString(), params);
    }

    private QuerySpec buildYearQuery(Integer year) {
        String sql = """
                WITH RevenueByPeriod AS (
                    SELECT
                        h.HotelID AS hotelId,
                        h.Name AS hotelName,
                        h.City AS city,
                        r.RoomID AS roomId,
                        DATEPART(YEAR, b.BookingDate) AS bookingYear,
                        CAST(NULL AS INT) AS bookingQuarter,
                        CAST(NULL AS INT) AS bookingMonth,
                        CAST(NULL AS DATE) AS bookingDate,
                        SUM(b.TotalPrice) AS revenue,
                        DENSE_RANK() OVER (
                            PARTITION BY h.HotelID, DATEPART(YEAR, b.BookingDate)
                            ORDER BY SUM(b.TotalPrice) DESC
                        ) AS revenueRank
                    FROM Bookings b
                    INNER JOIN Rooms r ON r.RoomID = b.RoomID
                    INNER JOIN Hotels h ON h.HotelID = r.HotelID
                    WHERE DATEPART(YEAR, b.BookingDate) = ?
                    GROUP BY h.HotelID, h.Name, h.City, r.RoomID, DATEPART(YEAR, b.BookingDate)
                )
                SELECT
                    hotelId,
                    hotelName,
                    city,
                    roomId,
                    bookingYear,
                    bookingQuarter,
                    bookingMonth,
                    bookingDate,
                    'YEAR' AS periodType,
                    CAST(bookingYear AS VARCHAR(4)) AS periodLabel,
                    revenue,
                    revenueRank
                FROM RevenueByPeriod
                WHERE revenueRank <= 3
                ORDER BY hotelId, bookingYear, revenueRank;
                """;

        return new QuerySpec(sql, List.of(year));
    }

    private QuerySpec buildMonthQuery(Integer year, Integer month) {
        String sql = """
                WITH RevenueByPeriod AS (
                    SELECT
                        h.HotelID AS hotelId,
                        h.Name AS hotelName,
                        h.City AS city,
                        r.RoomID AS roomId,
                        DATEPART(YEAR, b.BookingDate) AS bookingYear,
                        DATEPART(QUARTER, b.BookingDate) AS bookingQuarter,
                        DATEPART(MONTH, b.BookingDate) AS bookingMonth,
                        CAST(NULL AS DATE) AS bookingDate,
                        SUM(b.TotalPrice) AS revenue,
                        DENSE_RANK() OVER (
                            PARTITION BY h.HotelID, DATEPART(YEAR, b.BookingDate), DATEPART(MONTH, b.BookingDate)
                            ORDER BY SUM(b.TotalPrice) DESC
                        ) AS revenueRank
                    FROM Bookings b
                    INNER JOIN Rooms r ON r.RoomID = b.RoomID
                    INNER JOIN Hotels h ON h.HotelID = r.HotelID
                    WHERE DATEPART(YEAR, b.BookingDate) = ?
                      AND DATEPART(MONTH, b.BookingDate) = ?
                    GROUP BY
                        h.HotelID,
                        h.Name,
                        h.City,
                        r.RoomID,
                        DATEPART(YEAR, b.BookingDate),
                        DATEPART(QUARTER, b.BookingDate),
                        DATEPART(MONTH, b.BookingDate)
                )
                SELECT
                    hotelId,
                    hotelName,
                    city,
                    roomId,
                    bookingYear,
                    bookingQuarter,
                    bookingMonth,
                    bookingDate,
                    'MONTH' AS periodType,
                    CONCAT(RIGHT('0' + CAST(bookingMonth AS VARCHAR(2)), 2), ' / ', bookingYear) AS periodLabel,
                    revenue,
                    revenueRank
                FROM RevenueByPeriod
                WHERE revenueRank <= 3
                ORDER BY hotelId, bookingYear, bookingMonth, revenueRank;
                """;

        return new QuerySpec(sql, List.of(year, month));
    }

    private QuerySpec buildDayQuery(java.time.LocalDate date) {
        String sql = """
                WITH RevenueByPeriod AS (
                    SELECT
                        h.HotelID AS hotelId,
                        h.Name AS hotelName,
                        h.City AS city,
                        r.RoomID AS roomId,
                        DATEPART(YEAR, b.BookingDate) AS bookingYear,
                        DATEPART(QUARTER, b.BookingDate) AS bookingQuarter,
                        DATEPART(MONTH, b.BookingDate) AS bookingMonth,
                        CAST(b.BookingDate AS DATE) AS bookingDate,
                        SUM(b.TotalPrice) AS revenue,
                        DENSE_RANK() OVER (
                            PARTITION BY h.HotelID, CAST(b.BookingDate AS DATE)
                            ORDER BY SUM(b.TotalPrice) DESC
                        ) AS revenueRank
                    FROM Bookings b
                    INNER JOIN Rooms r ON r.RoomID = b.RoomID
                    INNER JOIN Hotels h ON h.HotelID = r.HotelID
                    WHERE CAST(b.BookingDate AS DATE) = ?
                    GROUP BY
                        h.HotelID,
                        h.Name,
                        h.City,
                        r.RoomID,
                        DATEPART(YEAR, b.BookingDate),
                        DATEPART(QUARTER, b.BookingDate),
                        DATEPART(MONTH, b.BookingDate),
                        CAST(b.BookingDate AS DATE)
                )
                SELECT
                    hotelId,
                    hotelName,
                    city,
                    roomId,
                    bookingYear,
                    bookingQuarter,
                    bookingMonth,
                    bookingDate,
                    'DAY' AS periodType,
                    CONVERT(VARCHAR(10), bookingDate, 23) AS periodLabel,
                    revenue,
                    revenueRank
                FROM RevenueByPeriod
                WHERE revenueRank <= 3
                ORDER BY hotelId, bookingDate, revenueRank;
                """;

        return new QuerySpec(sql, List.of(Date.valueOf(date)));
    }

    private void appendFilters(StringBuilder sql, List<String> filters) {
        if (!filters.isEmpty()) {
            sql.append("                    WHERE ")
                    .append(String.join(" AND ", filters))
                    .append(System.lineSeparator());
        }
    }

    private record QuerySpec(String sql, List<Object> params) {
    }
}
