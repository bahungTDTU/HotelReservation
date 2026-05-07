// Author: Nguyen Ba Hung (523K0006) - Module: Infrastructure, Core Backend & Advanced SQL
package com.hotel.reservation.booking.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record BookingResponse(
        Integer bookingId,
        Integer roomId,
        Integer userId,
        BigDecimal roomTotal,
        BigDecimal addOnTotal,
        BigDecimal totalPrice,
        LocalDateTime bookingDate,
        LocalDate checkInDate,
        LocalDate checkOutDate,
        String status,
        List<BookedAddOnServiceResponse> services
) {
}
