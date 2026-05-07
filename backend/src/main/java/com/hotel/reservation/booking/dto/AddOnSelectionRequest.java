package com.hotel.reservation.booking.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record AddOnSelectionRequest(
        @NotNull @Positive Integer serviceId,
        @Positive Integer quantity
) {
}
