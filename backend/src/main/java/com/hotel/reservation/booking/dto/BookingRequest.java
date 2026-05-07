// Author: Nguyen Ba Hung (523K0006) - Module: Infrastructure, Core Backend & Advanced SQL
package com.hotel.reservation.booking.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record BookingRequest(
        @NotNull @Positive Integer roomId,
        BigDecimal totalPrice,
        LocalDate checkInDate,
        LocalDate checkOutDate,
        List<AddOnSelectionRequest> services
) {
}
