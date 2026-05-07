package com.hotel.reservation.report.dto;

import com.hotel.reservation.shared.exception.BadRequestException;

import java.util.Locale;

public enum RevenueReportPeriod {
    QUARTER,
    YEAR,
    MONTH,
    DAY;

    public static RevenueReportPeriod from(String value) {
        if (value == null || value.isBlank()) {
            return QUARTER;
        }

        try {
            return RevenueReportPeriod.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Unsupported report period. Use QUARTER, YEAR, MONTH, or DAY.");
        }
    }
}
