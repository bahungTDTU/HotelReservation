package com.hotel.reservation.booking.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record BookingCancellationResponse(
        Integer bookingId,
        String status,
        BigDecimal totalPrice,
        BigDecimal cancellationFee,
        BigDecimal refundAmount,
        LocalDateTime cancelledAt
) {
}
