package com.hotel.reservation.booking.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CancellationQuoteResponse(
        Integer bookingId,
        BigDecimal totalPrice,
        BigDecimal cancellationFee,
        BigDecimal refundAmount,
        Integer feePercent,
        LocalDateTime otpExpiresAt,
        String message
) {
}
