package com.hotel.reservation.shared.config;

import jakarta.annotation.PostConstruct;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class BookingStayPeriodSchemaUpdater {

    private final JdbcTemplate jdbcTemplate;

    public BookingStayPeriodSchemaUpdater(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @PostConstruct
    public void ensureBookingStayPeriodColumns() {
        ensureDateColumn("CheckInDate");
        ensureDateColumn("CheckOutDate");

        jdbcTemplate.execute("""
                UPDATE dbo.Bookings
                SET CheckInDate = CAST(BookingDate AS DATE)
                WHERE CheckInDate IS NULL
                """);
        jdbcTemplate.execute("""
                UPDATE dbo.Bookings
                SET CheckOutDate = DATEADD(DAY, 1, CheckInDate)
                WHERE CheckOutDate IS NULL
                """);
        jdbcTemplate.execute("""
                UPDATE dbo.Bookings
                SET CheckOutDate = DATEADD(DAY, 1, CheckInDate)
                WHERE CheckOutDate <= CheckInDate
                """);
        jdbcTemplate.execute("""
                UPDATE dbo.Bookings
                SET BookingStatus = 'CONFIRMED'
                WHERE BookingStatus IS NULL OR LTRIM(RTRIM(BookingStatus)) = ''
                """);

        alterDateColumnToRequired("CheckInDate");
        alterDateColumnToRequired("CheckOutDate");
        ensureOverlapIndex();
        releaseRoomsBookedByLegacyReservationFlow();
    }

    private void ensureDateColumn(String columnName) {
        Integer columnCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Bookings') AND name = ?",
                Integer.class,
                columnName
        );

        if (columnCount == null || columnCount == 0) {
            jdbcTemplate.execute("ALTER TABLE dbo.Bookings ADD " + columnName + " DATE NULL");
        }
    }

    private void alterDateColumnToRequired(String columnName) {
        jdbcTemplate.execute("ALTER TABLE dbo.Bookings ALTER COLUMN " + columnName + " DATE NOT NULL");
    }

    private void ensureOverlapIndex() {
        Integer indexCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM sys.indexes WHERE object_id = OBJECT_ID('dbo.Bookings') AND name = 'IX_Bookings_RoomID_StayPeriod'",
                Integer.class
        );

        if (indexCount == null || indexCount == 0) {
            jdbcTemplate.execute("""
                    CREATE INDEX IX_Bookings_RoomID_StayPeriod
                    ON dbo.Bookings(RoomID, CheckInDate, CheckOutDate, BookingStatus)
                    """);
        }
    }

    private void releaseRoomsBookedByLegacyReservationFlow() {
        jdbcTemplate.execute("""
                UPDATE r
                SET Status = 'Available'
                FROM dbo.Rooms r
                WHERE r.Status = 'Booked'
                  AND EXISTS (
                      SELECT 1
                      FROM dbo.Bookings b
                      WHERE b.RoomID = r.RoomID
                  )
                """);
    }
}
