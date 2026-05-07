package com.hotel.reservation.report.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record RevenueReportRow(
        Integer hotelId,
        String hotelName,
        String city,
        Integer roomId,
        Integer bookingYear,
        Integer bookingQuarter,
        Integer bookingMonth,
        LocalDate bookingDate,
        String periodType,
        String periodLabel,
        BigDecimal revenue,
        Integer revenueRank
) {
}
