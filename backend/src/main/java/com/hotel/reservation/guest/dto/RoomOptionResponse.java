package com.hotel.reservation.guest.dto;

import java.math.BigDecimal;

public record RoomOptionResponse(
        Integer roomId,
        String roomType,
        BigDecimal rate,
        String status,
        Integer maxGuests
) {
}
