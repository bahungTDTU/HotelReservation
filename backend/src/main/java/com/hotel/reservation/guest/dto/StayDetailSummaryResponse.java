package com.hotel.reservation.guest.dto;

import java.math.BigDecimal;

public record StayDetailSummaryResponse(
        Integer hotelId,
        String name,
        String city,
        Integer availableRoomCount,
        BigDecimal startingRate,
        BigDecimal endingRate
) {
}
