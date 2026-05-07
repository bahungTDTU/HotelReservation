package com.hotel.reservation.shared.config;

import jakarta.annotation.PostConstruct;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class SeedBookingOwnerRepair {

    private final JdbcTemplate jdbcTemplate;

    public SeedBookingOwnerRepair(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @PostConstruct
    public void moveLegacySeedBookingsAwayFromRealCustomers() {
        jdbcTemplate.update(
                "UPDATE dbo.Bookings SET UserID = -1001 WHERE BookingID = 1 AND UserID = 1001"
        );
        jdbcTemplate.update(
                "UPDATE dbo.Bookings SET UserID = -1002 WHERE BookingID = 2 AND UserID = 1002"
        );
        jdbcTemplate.update(
                "UPDATE dbo.Bookings SET UserID = -1003 WHERE BookingID = 3 AND UserID = 1003"
        );
    }
}
