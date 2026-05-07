package com.hotel.reservation.admin.dto;

import java.math.BigDecimal;

public record AdminBookingRoomOptionResponse(
        Integer roomId,
        Integer hotelId,
        String hotelName,
        String city,
        String roomType,
        BigDecimal basePrice,
        BigDecimal rate,
        Integer maxGuests,
        String status
) {
}
