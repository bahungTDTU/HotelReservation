// Author: Nguyen Ba Hung (523K0006) - Module: Infrastructure, Core Backend & Advanced SQL
package com.hotel.reservation.guest.dto;

import com.hotel.reservation.booking.dto.BookedAddOnServiceResponse;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record BookingHistoryResponse(
        Integer bookingId,
        Integer roomId,
        String hotelName,
        String city,
        BigDecimal totalPrice,
        LocalDateTime bookingDate,
        LocalDate checkInDate,
        LocalDate checkOutDate,
        String status,
        BigDecimal cancellationFee,
        LocalDateTime cancelledAt,
        List<BookedAddOnServiceResponse> services
) {
}
