package com.hotel.reservation.admin.dto;

import java.math.BigDecimal;

public record AdminOverviewResponse(
        long hotelCount,
        long roomCount,
        long availableRoomCount,
        long customerCount,
        long adminCount,
        long bookingCount,
        BigDecimal totalRevenue
) {
}
