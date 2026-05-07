package com.hotel.reservation.booking.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record BatchBookedRoomResponse(
        Integer bookingId,
        Integer roomId,
        String roomType,
        BigDecimal rate,
        Integer maxGuests,
        BigDecimal totalPrice,
        LocalDateTime bookingDate,
        LocalDate checkInDate,
        LocalDate checkOutDate,
        String status
) {
}
